"""Normalize website addresses while preserving the complete hostname."""
import re
from urllib.parse import urlsplit


def normalize_project_domain(value):
    value = value.strip()
    if not value or any(character.isspace() for character in value) or '\\' in value:
        raise ValueError('Enter a domain or website URL, such as app.example.com')
    parsed = urlsplit(value if '://' in value else 'https://' + value)
    if parsed.scheme.lower() not in ('http', 'https') or parsed.username or parsed.password:
        raise ValueError('Enter an HTTP or HTTPS website URL without login details')
    if parsed.port is not None:
        raise ValueError('Enter a public hostname without a port')
    try:
        hostname = (parsed.hostname or '').rstrip('.').encode('idna').decode('ascii').lower()
    except UnicodeError:
        raise ValueError('Enter a valid hostname') from None
    label = r'[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?'
    if len(hostname) > 253 or not re.fullmatch(rf'{label}(?:\.{label})*', hostname):
        raise ValueError('Enter a valid hostname, such as app.example.com')
    return hostname
