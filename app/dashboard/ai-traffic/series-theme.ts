/** Application chart colors; provider logos retain their original artwork.
 * Anthropic orange family: https://github.com/anthropics/skills/blob/main/skills/brand-guidelines/SKILL.md
 * Microsoft blue: https://github.com/microsoft/fluentui/blob/master/packages/theme/src/colors/DefaultPalette.ts
 * Meta blue family: https://www.meta.com/design-at-meta/blog/designing-our-new-company-brand-meta/
 * Mint is a product chart convention, not OpenAI's official brand palette.
 * Terracotta and dark variants are adapted for contrast, rather than exact logo swatches.
 */
export const registryVersion = 1;
export const prefsVersion = 2;
export type GroupBy = 'bot' | 'vendor' | 'pages';
export type StyleContext = { schemaVersion?: number; vendorId?: string; groupBy?: GroupBy; mode?: 'light' | 'dark' | 'auto'; registryVersion?: number; prefsVersion?: number; tokenOverrides?: Record<string,string>; vendorOverrides?: Record<string,string>; botOverrides?: Record<string,string>; projectDefault?: string; preset?: Record<string,string> };
const registry: Record<string, [string,string]> = {
  openai: ['#087f6b','#6cdbc0'], anthropic: ['#a4472c','#e99b80'],
  meta: ['#0866df','#79afff'], microsoft: ['#0078d4','#70c9ef'],
  automation: ['#626262','#b8b8b8'], perplexity: ['#287b80','#85ced2'],
};
const aliases: Record<string,string> = {chatgpt:'openai','chatgpt-user':'openai','oai-searchbot':'openai',gptbot:'openai',claude:'anthropic','claude-user':'anthropic','claude-searchbot':'anthropic',claudebot:'anthropic','claude-agent':'anthropic','meta-webindexer':'meta','meta-externalagent':'meta',bingbot:'microsoft',bing:'microsoft',copilot:'microsoft','headless browser':'automation',playwright:'automation',puppeteer:'automation',perplexitybot:'perplexity','perplexity-user':'perplexity'};
export function sourceIdentity(source:string, organization?:string) { const botId=source.trim().toLowerCase(); const organizationId=organization?.trim().toLowerCase(); const vendorId=aliases[botId] || (registry[botId] ? botId : null) || (organizationId ? aliases[organizationId] || (registry[organizationId]?organizationId:null) : null); return {botId,vendorId,category:vendorId==='automation'?'automation':'source'}; }
export function canonicalSeriesKey(source:string, groupBy:GroupBy='bot', organization?:string) { const identity=sourceIdentity(source,organization); return groupBy==='pages'?source:groupBy==='vendor'?(identity.vendorId||identity.botId):identity.botId; }
export function seriesLabel(key:string, fallback=key) { const labels:Record<string,string>={openai:'OpenAI',anthropic:'Anthropic',meta:'Meta',microsoft:'Microsoft',automation:'Automation',perplexity:'Perplexity'};return labels[key]||fallback; }
const botRegistry=Object.fromEntries(Object.entries(aliases).map(([bot,vendor])=>[bot,registry[vendor]]));
const valid=(value:string|undefined)=>value && /^#[0-9a-f]{6}$/i.test(value)?value:undefined;
const warned=new Set<string>();
export function resolveSeriesStyle(seriesKey:string, ctx:StyleContext={}) {
  const identity=sourceIdentity(seriesKey),botId=identity.botId,vendorId=identity.vendorId||ctx.vendorId||null,dark=ctx.mode==='dark';
  const botHit=Boolean(botRegistry[botId]),vendorHit=Boolean(vendorId && registry[vendorId]);
  let hash=0;for(const char of seriesKey)hash=(hash*31+char.charCodeAt(0))>>>0;
  const choose=(pair:[string,string]|undefined)=>pair?(ctx.mode==='auto'?`light-dark(${pair[0]}, ${pair[1]})`:pair[dark?1:0]):undefined;
  const neutralHex=(base:number)=>'#'+(base+hash%25).toString(16).padStart(2,'0').repeat(3);
  const neutral=choose([neutralHex(85),neutralHex(170)])!;
  const candidates: [string,string|undefined][]=[['user token override',valid(ctx.tokenOverrides?.[seriesKey])],['user vendor override',valid(ctx.groupBy==='vendor'?ctx.vendorOverrides?.[vendorId||botId]:ctx.botOverrides?.[botId])||valid(ctx.vendorOverrides?.[vendorId||''])],['project default',valid(ctx.projectDefault)],['preset',valid(ctx.preset?.[seriesKey])],['registry',ctx.groupBy==='pages'?undefined:choose(ctx.groupBy==='vendor'?registry[vendorId||'']:botRegistry[botId]||registry[vendorId||''])],['hash fallback',neutral]];
  const [level,accent]=candidates.find(([,value])=>value)!;
  if(process.env.NODE_ENV!=='production' && level==='hash fallback' && !warned.has(seriesKey)){warned.add(seriesKey);console.warn(`[AI traffic colors] neutral fallback: ${seriesKey}`);}
  const mix=(amount:number)=>`color-mix(in srgb, ${accent} ${amount}%, var(--ai-paper))`;
  return {seriesKey,botId,vendorId,botHit,vendorHit,level,accent:accent!,accentStrong:accent!,tint:mix(10),tintHover:mix(16),border:accent!,areaFrom:accent!,areaTo:accent!,tooltipChip:accent!,sparkline:accent!,dash:undefined,marker:'circle' as const};
}

/** Legacy palettes are never forwarded. Current controlled settings need no storage access. */
export function migrateSeriesPreferences(input: unknown): StyleContext {
  if(!input || typeof input!=='object')return {schemaVersion:prefsVersion};
  const value=input as StyleContext;
  if(value.schemaVersion!==undefined && value.schemaVersion!==prefsVersion)return {schemaVersion:prefsVersion};
  const clean=(entries:Record<string,string>|undefined,groupBy:GroupBy)=>Object.fromEntries(Object.entries(entries||{}).filter(([,color])=>Boolean(valid(color))).map(([key,color])=>[canonicalSeriesKey(key,groupBy),color]));
  return {schemaVersion:prefsVersion,prefsVersion:value.prefsVersion,registryVersion:value.registryVersion,tokenOverrides:clean(value.tokenOverrides,'bot'),botOverrides:clean(value.botOverrides,'bot'),vendorOverrides:clean(value.vendorOverrides,'vendor'),preset:clean(value.preset,'bot'),projectDefault:valid(value.projectDefault)};
}
