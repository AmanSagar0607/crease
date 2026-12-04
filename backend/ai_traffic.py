"""Deterministic classification for observed AI referrers and crawler user agents.

A hostname or User-Agent match is evidence, not proof of crawler ownership. The
crawler result intentionally stays unverified until source IP validation exists.
"""
from __future__ import annotations

import re

AI_REFERRAL_DOMAINS = {
    'chatgpt.com': 'ChatGPT',
    'chat.openai.com': 'ChatGPT',
    'claude.ai': 'Claude',
    'perplexity.ai': 'Perplexity',
    'gemini.google.com': 'Gemini',
    'copilot.microsoft.com': 'Microsoft Copilot',
    'copilot.com': 'Microsoft Copilot',
    'you.com': 'You.com',
    'phind.com': 'Phind',
    'poe.com': 'Poe',
    'duck.ai': 'DuckDuckGo AI',
}

# Ordered from specific provider identifiers to broader generic bot evidence.
CRAWLER_REGISTRY = (
    (r'\bOAI-SearchBot\b', 'OAI-SearchBot', 'OpenAI', 'ai_search_crawler'),
    (r'\bChatGPT-User\b', 'ChatGPT-User', 'OpenAI', 'ai_assistant_fetcher'),
    (r'\bGPTBot\b', 'GPTBot', 'OpenAI', 'ai_training_crawler'),
    (r'\bClaude-SearchBot\b', 'Claude-SearchBot', 'Anthropic', 'ai_search_crawler'),
    (r'\bClaude-User\b', 'Claude-User', 'Anthropic', 'ai_assistant_fetcher'),
    (r'\bClaude-Agent\b', 'Claude-Agent', 'Anthropic', 'ai_assistant_fetcher'),
    (r'\bClaudeBot\b', 'ClaudeBot', 'Anthropic', 'ai_training_crawler'),
    (r'\bPerplexity-User\b', 'Perplexity-User', 'Perplexity', 'ai_assistant_fetcher'),
    (r'\bPerplexityBot\b', 'PerplexityBot', 'Perplexity', 'ai_search_crawler'),
    (r'\bDuckAssistBot\b', 'DuckAssistBot', 'DuckDuckGo', 'ai_search_crawler'),
    (r'\bGoogle-Extended\b', 'Google-Extended', 'Google', 'ai_training_crawler'),
    (r'\bGoogleOther\b', 'GoogleOther', 'Google', 'unknown_bot'),
    (r'\bGooglebot\b', 'Googlebot', 'Google', 'general_search_crawler'),
    (r'\bBingbot\b', 'Bingbot', 'Microsoft', 'general_search_crawler'),
    (r'\bApplebot\b', 'Applebot', 'Apple', 'general_search_crawler'),
    (r'\bAmazonbot\b', 'Amazonbot', 'Amazon', 'unknown_bot'),
    (r'\bMeta-ExternalAgent\b', 'Meta-ExternalAgent', 'Meta', 'unknown_bot'),
    (r'\bmeta-webindexer\b', 'Meta-WebIndexer', 'Meta', 'unknown_bot'),
    (r'\bSemrushBot\b', 'SemrushBot', 'Semrush', 'general_search_crawler'),
    (r'\bBytespider\b', 'Bytespider', 'ByteDance', 'ai_training_crawler'),
    (r'\bCCBot\b', 'CCBot', 'Common Crawl', 'unknown_bot'),
)

_CRAWLER_PATTERNS = tuple(
    (re.compile(pattern, re.IGNORECASE), name, organization, category)
    for pattern, name, organization, category in CRAWLER_REGISTRY
)
_GENERIC_BOT = re.compile(
    r'(?:\bbot\b|crawler|spider|crawl|slurp|scrapy|archiver|'
    r'headlesschrome|phantomjs|puppeteer|playwright|selenium|lighthouse|pagespeed|'
    r'pingdom|uptime|statuscake|gtmetrix|facebookexternalhit|slackbot|discordbot)',
    re.IGNORECASE,
)
_GENERIC_AI_AGENT = re.compile(
    r'\b(?!user-agent\b)[a-z][a-z0-9._-]*(?:agent|assistant|fetcher)\b',
    re.IGNORECASE,
)

# Preserve claimed product names instead of collapsing every new crawler into
# "Unknown bot". Names and homepage URLs are observations, never identity proof.
PRODUCT_PATTERN = r'([A-Za-z][A-Za-z0-9._-]*(?:bot|crawler|spider|agent|assistant|fetcher)[A-Za-z0-9._-]*)/'
_PRODUCT_TOKEN = re.compile(PRODUCT_PATTERN, re.IGNORECASE)


def claimed_product(user_agent):
    match = _PRODUCT_TOKEN.search(user_agent)
    return match.group(1)[:64] if match else None


def crawler_read_sql(sql):
    """Resolve historical generic rows at read time; no data rewrite/backfill."""
    if 'FROM ai_crawler_requests' not in sql:
        return sql
    generic = "crawler_name IN ('Unknown bot','Unknown AI agent')"
    def quoted(value):
        return "'" + value.replace("'", "''") + "'"
    def known_case(index, fallback):
        branches = []
        for pattern, name, organization, category in CRAWLER_REGISTRY:
            pattern = pattern.replace(r'\b', r'\y')
            branches.append(f'WHEN user_agent ~* {quoted(pattern)} THEN {quoted((name, organization, category)[index])}')
        return 'CASE ' + ' '.join(branches) + ' ELSE ' + fallback + ' END'
    # SQLAlchemy interprets :name even inside quoted regex literals. Avoid the
    # non-capturing-group colon; substring still returns the outermost capture.
    token = f"substring(user_agent from {quoted('(?i)' + PRODUCT_PATTERN.replace('(?:', '('))})"
    fallback = f"CASE WHEN user_agent ILIKE '%HeadlessChrome/%' THEN 'Headless browser' ELSE COALESCE(left({token},64),crawler_name) END"
    name = known_case(0, fallback)
    organization = known_case(1, 'organization')
    category = known_case(2, 'category')
    observed = f'''SELECT project_id,request_id,requested_at,
      CASE WHEN {generic} THEN {name} ELSE crawler_name END AS crawler_name,
      CASE WHEN {generic} THEN {organization} ELSE organization END AS organization,
      CASE WHEN {generic} THEN {category} ELSE category END AS category,
      hostname,path,method,status_code,user_agent,detection_method,verification_status
      FROM ai_crawler_requests WHERE project_id=:project'''
    return sql.replace('FROM ai_crawler_requests', f'FROM ({observed}) AS ai_crawler_requests')


def _matches_host(hostname: str, domain: str) -> bool:
    host = hostname.strip().lower().rstrip('.')
    return host == domain or host.endswith('.' + domain)


def classify_ai_referrer(hostname: str | None) -> str | None:
    """Map only reliably identifiable AI product hosts; ordinary search stays excluded."""
    if not isinstance(hostname, str) or not hostname.strip():
        return None
    host = hostname.strip().lower().rstrip('.')
    for domain, platform in AI_REFERRAL_DOMAINS.items():
        if _matches_host(host, domain):
            return platform
    return None


def classify_crawler(user_agent: str | None) -> dict[str, str] | None:
    """Return registry evidence for a bot-like UA; never calls it verified."""
    if not isinstance(user_agent, str) or not user_agent.strip():
        return None
    value = user_agent[:1024]
    for pattern, name, organization, category in _CRAWLER_PATTERNS:
        if pattern.search(value):
            return {
                'crawler_name': name,
                'organization': organization,
                'category': category,
                'detection_method': 'known_user_agent_match',
                'verification_status': 'unverified',
            }
    if _GENERIC_AI_AGENT.search(value):
        return {
            'crawler_name': claimed_product(value) or 'Unknown AI agent',
            'organization': 'Unknown',
            'category': 'ai_assistant_fetcher',
            'detection_method': 'generic_ai_agent_match',
            'verification_status': 'unverified',
        }
    if _GENERIC_BOT.search(value) or _PRODUCT_TOKEN.search(value):
        return {
            'crawler_name': claimed_product(value) or ('Headless browser' if 'headlesschrome/' in value.lower() else 'Unknown bot'),
            'organization': 'Unknown',
            'category': 'unknown_bot',
            'detection_method': 'generic_user_agent_match',
            'verification_status': 'unverified',
        }
    return None


def ai_referrer_case_sql(column: str) -> str:
    """Build a fixed-registry SQL CASE expression; ``column`` is an internal constant."""
    branches = []
    for domain, platform in AI_REFERRAL_DOMAINS.items():
        label = platform.replace("'", "''")
        safe_domain = domain.replace("'", "''")
        branches.append(
            f"WHEN lower({column}) = '{safe_domain}' OR lower({column}) LIKE '%.{safe_domain}' THEN '{label}'"
        )
    return 'CASE ' + ' '.join(branches) + ' ELSE NULL END'
