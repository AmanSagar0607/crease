import socket
import unittest
from unittest.mock import patch

from favicons import IconLinks, PublicHTTPSConnection, discover_favicon, image_data, read_public_url


class FaviconTests(unittest.TestCase):
    def test_declared_icon_precedes_default(self):
        icon = b'\x00\x00\x01\x00icon'
        with patch('favicons.read_public_url', side_effect=[
            ('https://www.example.com/', b'<link rel="icon" href="/favicon.ico"><link rel="shortcut icon" href="/current.ico?v=2">'),
            ('https://www.example.com/current.ico?v=2', icon),
        ]) as fetch:
            self.assertEqual(discover_favicon('example.com'), image_data(icon))
            self.assertEqual(fetch.call_args.args[0], 'https://www.example.com/current.ico?v=2')

    def test_base_and_relative_icons(self):
        parser = IconLinks()
        parser.feed('<base href="/assets/"><link rel="icon" href="new.svg"><link rel="apple-touch-icon" href="touch.png">')
        self.assertEqual(parser.base, '/assets/')
        self.assertEqual(parser.icons, ['new.svg'])
        self.assertEqual(parser.touch_icons, ['touch.png'])

    def test_touch_icon_precedes_framework_default(self):
        icon = b'RIFF0000WEBPicon'
        with patch('favicons.read_public_url', side_effect=[
            ('https://example.com/', b'<link rel="icon" href="/favicon.ico"><link rel="apple-touch-icon" href="/brand.webp">'),
            ('https://example.com/brand.webp', icon),
        ]) as fetch:
            self.assertEqual(discover_favicon('example.com'), image_data(icon))
            self.assertEqual(fetch.call_args.args[0], 'https://example.com/brand.webp')

    def test_fallback_when_html_unavailable(self):
        icon = b'\x89PNG\r\n\x1a\nicon'
        with patch('favicons.read_public_url', side_effect=[
            OSError('unavailable'), ('https://example.com/favicon.ico', icon),
        ]) as fetch:
            self.assertEqual(discover_favicon('example.com'), image_data(icon))
            self.assertEqual(fetch.call_args.args[0], 'https://example.com/favicon.ico')

    def test_private_addresses_are_rejected_before_connect(self):
        for address in ('127.0.0.1', '169.254.169.254', '10.0.0.1', '::1'):
            with self.subTest(address=address), patch('socket.getaddrinfo', return_value=[
                (socket.AF_INET, socket.SOCK_STREAM, 6, '', (address, 443)),
            ]), patch('socket.create_connection') as connect:
                with self.assertRaises(ValueError):
                    PublicHTTPSConnection('example.com').connect()
                connect.assert_not_called()

    def test_unsafe_urls_are_rejected(self):
        for url in ('http://example.com/icon', 'https://user:pass@example.com/', 'https://example.com:8443/'):
            with self.subTest(url=url), self.assertRaises(ValueError):
                read_public_url(url, 1024)

    def test_html_and_active_svg_are_not_icons(self):
        self.assertIsNone(image_data(b'<html>not an image</html>'))
        self.assertIsNone(image_data(b'<svg><script>alert(1)</script></svg>'))
        self.assertTrue(image_data(b'<svg xmlns="http://www.w3.org/2000/svg"><path d="M0 0"/></svg>').startswith('data:image/svg+xml;'))


if __name__ == '__main__':
    unittest.main()
