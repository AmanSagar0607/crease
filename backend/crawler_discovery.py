"""Cached logo discovery for observed, key-authenticated crawler claims.

Network metadata never determines a crawler's purpose or verified identity.
Only public HTTPS resources are fetched, through the existing pinned-DNS reader.
"""
import asyncio
from collections import OrderedDict
import json
import re
import time
from urllib.parse import urlsplit

from favicons import discover_favicon, image_data, read_public_url

REGISTRY_URL = 'https://cdn.jsdelivr.net/gh/glincker/thesvg@main/src/data/icons.json'
CDN_ORIGIN = 'https://cdn.jsdelivr.net/gh/glincker/thesvg@main/public'
_registry = {}
_registry_checked = 0
_registry_lock = asyncio.Lock()
_profiles = OrderedDict()
_pending = {}
MAX_PROFILES = 512
MAX_PENDING = 3


def normalized(value):
    return re.sub(r'[^a-z0-9]', '', value.lower())


def claimed_host(user_agent):
    """Use only a homepage explicitly present in the observed UA, never guess."""
    for match in re.finditer(r'https?://[^\s<>"\']+', user_agent[:1024], re.I):
        try:
            url = urlsplit(match.group(0).rstrip(').,;'))
            host = (url.hostname or '').lower().rstrip('.')
            if (not url.username and not url.password and url.port in (None, 80, 443)
                    and re.fullmatch(r'[a-z0-9](?:[a-z0-9.-]{0,251}[a-z0-9])?', host)
                    and '.' in host):
                return host
        except ValueError:
            continue
    return None


async def registry():
    global _registry, _registry_checked
    if time.monotonic() - _registry_checked < 21_600 and _registry_checked:
        return _registry
    async with _registry_lock:
        if time.monotonic() - _registry_checked < 21_600 and _registry_checked:
            return _registry
        try:
            _, content = await asyncio.wait_for(asyncio.to_thread(read_public_url, REGISTRY_URL, 8 * 1024 * 1024), 8)
            rows = json.loads(content)
            if not isinstance(rows, list):
                raise ValueError('Invalid icon registry')
            result = {}
            for row in rows[:15_000]:
                if not isinstance(row, dict):
                    continue
                variants = row.get('variants') or {}
                path = variants.get('default') if isinstance(variants, dict) else None
                if not isinstance(path, str) or not re.fullmatch(r'/icons/[a-z0-9-]+/[A-Za-z0-9-]+\.svg', path):
                    continue
                aliases = row.get('aliases', [])
                if isinstance(aliases, str):
                    aliases = [aliases]
                for label in [row.get('slug'), row.get('title'), *(aliases if isinstance(aliases, list) else [])]:
                    if isinstance(label, str) and normalized(label):
                        result.setdefault(normalized(label), path)
            if not result:
                raise ValueError('Empty icon registry')
            _registry = result
            _registry_checked = time.monotonic()
        except (OSError, ValueError, TimeoutError):
            # Keep last good registry; back off on upstream failures.
            _registry_checked = time.monotonic() - 21_300
        return _registry


async def _discover(name, organization, user_agent):
    host = claimed_host(user_agent)
    candidates = [name, organization, re.sub(r'(?:[-_]?)(?:searchbot|webindexer|crawler|spider|bot|agent|fetcher|user)$', '', name, flags=re.I)]
    if host:
        candidates.append(host.removeprefix('www.').split('.')[0])
    icons = await registry()
    path = next((icons[normalized(label)] for label in candidates
                 if label and normalized(label) not in ('unknown', 'unknownbot', 'unknownaiagent') and normalized(label) in icons), None)
    if path:
        try:
            source, content = await asyncio.wait_for(asyncio.to_thread(read_public_url, CDN_ORIGIN + path, 128 * 1024), 5)
            icon = image_data(content)
            if icon:
                return {'icon': icon, 'source': 'thesvg', 'source_url': source, 'claimed_domain': host}
        except (OSError, ValueError, TimeoutError):
            pass
    if host:
        try:
            icon = await asyncio.wait_for(asyncio.to_thread(discover_favicon, host), 10)
            if icon:
                return {'icon': icon, 'source': 'site_favicon', 'source_url': 'https://' + host, 'claimed_domain': host}
        except (OSError, ValueError, TimeoutError):
            pass
    return {'icon': None, 'source': None, 'source_url': None, 'claimed_domain': host}


async def provider_profile(project_id, name, organization, user_agent):
    key = (project_id, name)
    cached = _profiles.get(key)
    if cached and cached[0] > time.monotonic():
        _profiles.move_to_end(key)
        return cached[1]
    if key not in _pending and len(_pending) < MAX_PENDING:
        async def resolve():
            try:
                result = await _discover(name, organization, user_agent)
                value = {'name': name, 'status': 'ready', 'identity_verified': False, **result}
                _profiles[key] = (time.monotonic() + (86_400 if result['icon'] else 1_800), value)
                _profiles.move_to_end(key)
                while len(_profiles) > MAX_PROFILES:
                    _profiles.popitem(last=False)
            except Exception:
                _profiles[key] = (time.monotonic() + 300, {'name': name, 'status': 'ready', 'icon': None, 'identity_verified': False})
            finally:
                _pending.pop(key, None)
        _pending[key] = asyncio.create_task(resolve())
    return {'name': name, 'status': 'pending', 'icon': None, 'identity_verified': False}
