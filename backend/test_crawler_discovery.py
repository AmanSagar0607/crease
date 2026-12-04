import asyncio
import json
import unittest
from unittest.mock import AsyncMock, patch

from sqlalchemy import text
import ai_traffic
import crawler_discovery as discovery
import favicons


class IdentityTests(unittest.TestCase):
    def test_future_product_names_are_preserved_without_verification(self):
        for name in ('AprycoBot', 'KeenableBot', 'FutureCrawler'):
            value = ai_traffic.classify_crawler(f'{name}/1.0 (+https://example.com/bot)')
            self.assertEqual(value['crawler_name'], name)
            self.assertEqual(value['category'], 'unknown_bot')
            self.assertEqual(value['verification_status'], 'unverified')
        self.assertEqual(ai_traffic.classify_crawler('HeadlessChrome/148.0')['crawler_name'], 'Headless browser')

    def test_known_purposes_remain_distinct(self):
        self.assertEqual(ai_traffic.classify_crawler('bingbot/2.0')['category'], 'general_search_crawler')
        self.assertEqual(ai_traffic.classify_crawler('PerplexityBot/1.0')['category'], 'ai_search_crawler')
        self.assertEqual(ai_traffic.classify_crawler('Perplexity-User/1.0')['category'], 'ai_assistant_fetcher')
        self.assertEqual(ai_traffic.classify_crawler('meta-webindexer/1.1')['organization'], 'Meta')

    def test_historical_resolution_does_not_add_accidental_sql_bindings(self):
        sql = ai_traffic.crawler_read_sql('SELECT crawler_name FROM ai_crawler_requests WHERE project_id=:project AND crawler_name=:name')
        self.assertEqual(set(text(sql).compile().params), {'project', 'name'})
        self.assertIn('Unknown bot', sql)
        self.assertIn('substring(user_agent', sql)
        self.assertIn('WHERE project_id=:project', sql)

    def test_homepage_must_be_explicit_and_without_credentials(self):
        self.assertEqual(discovery.claimed_host('FutureBot/1 (+https://example.com/bot)'), 'example.com')
        self.assertIsNone(discovery.claimed_host('FutureBot/1.0'))
        self.assertIsNone(discovery.claimed_host('FutureBot/1 (+https://secret@example.com/bot)'))

    def test_public_reader_rejects_private_addresses_before_connecting(self):
        with patch('favicons.socket.getaddrinfo', return_value=[(2, 1, 6, '', ('127.0.0.1', 443))]), patch('favicons.socket.create_connection') as connect:
            with self.assertRaises(ValueError):
                favicons.read_public_url('https://example.com/favicon.ico', 1024)
            connect.assert_not_called()


class DiscoveryTests(unittest.IsolatedAsyncioTestCase):
    async def test_registry_icon_is_validated_and_favicon_is_fallback(self):
        svg = b'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><path d="M0 0h10v10H0z"/></svg>'
        with patch.object(discovery, 'registry', AsyncMock(return_value={'future': '/icons/future/default.svg'})), patch.object(discovery, 'read_public_url', return_value=('https://cdn.jsdelivr.net/icon.svg', svg)), patch.object(discovery, 'discover_favicon') as favicon:
            result = await discovery._discover('FutureBot', 'Unknown', 'FutureBot/1 (+https://example.com/bot)')
            self.assertEqual(result['source'], 'thesvg')
            self.assertTrue(result['icon'].startswith('data:image/svg+xml;'))
            favicon.assert_not_called()
        with patch.object(discovery, 'registry', AsyncMock(return_value={})), patch.object(discovery, 'discover_favicon', return_value='data:image/png;base64,dGVzdA==') as favicon:
            result = await discovery._discover('FutureBot', 'Unknown', 'FutureBot/1 (+https://example.com/bot)')
            self.assertEqual(result['source'], 'site_favicon')
            favicon.assert_called_once_with('example.com')

    async def test_background_profile_is_deduplicated_cached_and_never_verifies_identity(self):
        discovery._profiles.clear()
        discovery._pending.clear()
        result = {'icon': 'data:image/png;base64,dGVzdA==', 'source': 'site_favicon'}
        with patch.object(discovery, '_discover', AsyncMock(return_value=result)) as fetch:
            self.assertEqual((await discovery.provider_profile('p', 'NewBot', 'Unknown', 'NewBot/1'))['status'], 'pending')
            await discovery.provider_profile('p', 'NewBot', 'Unknown', 'NewBot/1')
            await asyncio.gather(*discovery._pending.values())
            cached = await discovery.provider_profile('p', 'NewBot', 'Unknown', 'NewBot/1')
            self.assertEqual(cached['status'], 'ready')
            self.assertFalse(cached['identity_verified'])
            fetch.assert_awaited_once()


if __name__ == '__main__':
    unittest.main()
