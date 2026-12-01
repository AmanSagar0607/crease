"""Discover and cache the icon currently declared by a public website."""
import asyncio
import base64
import http.client
import ipaddress
import socket
import ssl
from html.parser import HTMLParser
from urllib.parse import urljoin, urlsplit
from xml.etree import ElementTree


class IconLinks(HTMLParser):
    def __init__(self):
        super().__init__()
        self.base = None
        self.icons = []
        self.shortcut_icons = []
        self.touch_icons = []

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if tag == 'base' and self.base is None:
            self.base = attrs.get('href')
        if tag != 'link' or not attrs.get('href'):
            return
        rel = attrs.get('rel', '').lower().split()
        if 'icon' in rel and 'shortcut' in rel:
            self.shortcut_icons.append(attrs['href'])
        elif 'icon' in rel:
            self.icons.append(attrs['href'])
        elif 'apple-touch-icon' in rel:
            self.touch_icons.append(attrs['href'])


class PublicHTTPSConnection(http.client.HTTPSConnection):
    def connect(self):
        addresses = socket.getaddrinfo(self.host, self.port, type=socket.SOCK_STREAM)
        if not addresses or any(not ipaddress.ip_address(item[4][0]).is_global for item in addresses):
            raise ValueError('Favicon host must resolve to public addresses')
        # Pin the validated address while verifying TLS against the original hostname.
        connection = socket.create_connection((addresses[0][4][0], self.port), self.timeout)
        try:
            self.sock = self._context.wrap_socket(connection, server_hostname=self.host)
        except Exception:
            connection.close()
            raise


def read_public_url(url, limit):
    for _ in range(5):
        parsed = urlsplit(url)
        if parsed.scheme != 'https' or not parsed.hostname or parsed.username or parsed.password or parsed.port not in (None, 443):
            raise ValueError('Only public HTTPS favicon URLs are supported')
        connection = PublicHTTPSConnection(parsed.hostname, timeout=3, context=ssl.create_default_context())
        try:
            path = parsed.path or '/'
            if parsed.query:
                path += '?' + parsed.query
            connection.request('GET', path, headers={
                'User-Agent': 'Zappa-Favicon/1.0',
                'Cache-Control': 'no-cache',
                'Accept-Encoding': 'identity',
            })
            response = connection.getresponse()
            if response.status in (301, 302, 303, 307, 308):
                location = response.getheader('Location')
                if not location:
                    raise ValueError('Missing redirect location')
                url = urljoin(url, location)
                continue
            if response.status != 200:
                raise ValueError('Favicon request failed')
            content = response.read(limit + 1)
            if len(content) > limit:
                raise ValueError('Favicon response is too large')
            return url, content
        finally:
            connection.close()
    raise ValueError('Too many favicon redirects')


def image_data(content):
    mime = None
    if content.startswith(b'\x89PNG\r\n\x1a\n'):
        mime = 'image/png'
    elif content.startswith(b'\x00\x00\x01\x00'):
        mime = 'image/x-icon'
    elif content.startswith((b'GIF87a', b'GIF89a')):
        mime = 'image/gif'
    elif content.startswith(b'\xff\xd8\xff'):
        mime = 'image/jpeg'
    elif content.startswith(b'RIFF') and content[8:12] == b'WEBP':
        mime = 'image/webp'
    elif b'<!DOCTYPE' not in content.upper() and b'<!ENTITY' not in content.upper():
        try:
            root = ElementTree.fromstring(content)
            if root.tag.rsplit('}', 1)[-1] == 'svg':
                for element in root.iter():
                    if element.tag.rsplit('}', 1)[-1].lower() in ('script', 'foreignobject', 'image', 'use'):
                        return None
                    if any(key.lower().startswith('on') for key in element.attrib):
                        return None
                mime = 'image/svg+xml'
        except ElementTree.ParseError:
            pass
    if mime:
        return 'data:' + mime + ';base64,' + base64.b64encode(content).decode('ascii')
    return None


def discover_favicon(domain):
    origin = 'https://' + domain
    candidates = []
    try:
        page_url, html = read_public_url(origin, 512 * 1024)
        parser = IconLinks()
        parser.feed(html.decode('utf-8', errors='replace'))
        base = urljoin(page_url, parser.base or page_url)
        # Prefer explicitly branded touch/shortcut icons over framework defaults.
        candidates = [urljoin(base, href) for href in parser.touch_icons + parser.shortcut_icons + parser.icons]
        origin = urljoin(page_url, '/')
    except (OSError, ValueError, http.client.HTTPException):
        pass
    candidates = candidates[:7] + [urljoin(origin, '/favicon.ico')]
    for url in dict.fromkeys(candidates):
        try:
            _, content = read_public_url(url, 128 * 1024)
            icon = image_data(content)
            if icon:
                return icon
        except (OSError, ValueError, http.client.HTTPException):
            continue
    return None


async def fetch_project_favicon(domain):
    try:
        return await asyncio.wait_for(asyncio.to_thread(discover_favicon, domain), timeout=10)
    except (TimeoutError, OSError, ValueError):
        return None
