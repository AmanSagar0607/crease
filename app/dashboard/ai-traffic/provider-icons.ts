/** theSVG marks, served locally. Full source list: public/icons/ai-providers/README.md. */
export type ProviderIcon = { label: string; file: string; darkFile?: string };
const providers: Record<string, ProviderIcon> = {
  openai: { label: 'OpenAI', file: 'openai.svg', darkFile: 'openai-dark.svg' },
  claude: { label: 'Claude', file: 'claude.svg' },
  perplexity: { label: 'Perplexity', file: 'perplexity.svg' },
  google: { label: 'Google', file: 'google.svg' },
  gemini: { label: 'Gemini', file: 'gemini.svg' },
  microsoft: { label: 'Microsoft', file: 'microsoft.svg' },
  bing: { label: 'Bing', file: 'microsoft-bing.svg' },
  copilot: { label: 'Microsoft Copilot', file: 'microsoft-copilot.svg' },
  apple: { label: 'Apple', file: 'apple.svg', darkFile: 'apple-dark.svg' },
  amazon: { label: 'Amazon', file: 'amazon.svg' },
  meta: { label: 'Meta', file: 'meta.svg' },
  bytedance: { label: 'ByteDance', file: 'bytedance.svg' },
  duckduckgo: { label: 'DuckDuckGo', file: 'duckduckgo.svg' },
  commoncrawl: { label: 'Common Crawl', file: 'common-crawl.png' },
  you: { label: 'You.com', file: 'you-com.ico' },
  phind: { label: 'Phind', file: 'phind.svg' },
  poe: { label: 'Poe', file: 'poe.svg' },
};
const aliases: Record<string, string> = {};
for (const [provider, names] of Object.entries({
  openai: ['OpenAI', 'ChatGPT', 'OAI-SearchBot', 'ChatGPT-User', 'GPTBot'],
  claude: ['Anthropic', 'Claude', 'Claude-SearchBot', 'Claude-User', 'Claude-Agent', 'ClaudeBot'],
  perplexity: ['Perplexity', 'PerplexityBot', 'Perplexity-User'],
  google: ['Google', 'Google-Extended', 'GoogleOther', 'Googlebot'],
  gemini: ['Gemini'], microsoft: ['Microsoft'], bing: ['Bing', 'Bingbot'],
  copilot: ['Microsoft Copilot', 'Copilot'], apple: ['Apple', 'Applebot'],
  amazon: ['Amazon', 'Amazonbot'], meta: ['Meta', 'Meta-ExternalAgent', 'Meta-WebIndexer'],
  bytedance: ['ByteDance', 'Bytespider'], duckduckgo: ['DuckDuckGo', 'DuckDuckGo AI', 'DuckAssistBot'],
  commoncrawl: ['Common Crawl', 'CCBot'], you: ['You.com'], phind: ['Phind'], poe: ['Poe'],
})) for (const name of names) aliases[name.toLowerCase()] = provider;

export function providerIcon(name: string, organization?: string): ProviderIcon | null {
  const id = aliases[name.trim().toLowerCase()] || (organization && aliases[organization.trim().toLowerCase()]);
  return id ? providers[id] : null;
}
