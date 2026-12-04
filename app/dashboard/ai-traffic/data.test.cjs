const assert=require('node:assert/strict');
const {test}=require('node:test');
const fs=require('node:fs');
const path=require('node:path');
const Module=require('node:module');
const ts=require('typescript');
require.extensions['.ts']=(mod,file)=>mod._compile(ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,file);
const file=path.join(__dirname,'data.ts');
const compiled=ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
const mod=new Module(file,module);mod.filename=file;mod.paths=module.paths;mod._compile(compiled,file);
const {categoryOf,seriesColor,spikeIndices,percentChange,parseView,writeView,shapeTraffic,DEFAULT_VIEW}=mod.exports;
const empty=()=>({crawler_buckets:[],referral_sessions:[],referral_visitors:[],truncated:false});
const bucket=(crawler,path='/',count=1)=>({date:'2026-12-01T12:00:00Z',crawler,organization:'Test',category:'ai_assistant_fetcher',path,verification_status:'unverified',requests:count,first_seen:'2026-12-01T12:00:00Z',last_seen:'2026-12-01T12:00:00Z'});
const explorer=()=>({current:empty(),previous:empty(),collector_latest_at:null,limit:20000});
test('purpose mapping separates general search from unknown crawlers',()=>{assert.equal(categoryOf('ai_assistant_fetcher'),'answers');assert.equal(categoryOf('ai_search_crawler'),'indexing');assert.equal(categoryOf('ai_training_crawler'),'training');assert.equal(categoryOf('general_search_crawler'),'search');assert.equal(categoryOf('new_bot'),'other');});
test('stable colors, spikes and previous delta use recorded values',()=>{assert.equal(seriesColor('Claude'),seriesColor('Claude'));assert.equal(seriesColor('Claude'),'#a4472c');assert.equal(spikeIndices([0,0,0,0,0,0,20])[6],true);assert.equal(percentChange(12,10),'+20%');assert.equal(percentChange(5,0),'New in comparison');});
test('URL roundtrip preserves scope and large explicit selections plus compact exclusions',()=>{const source=new URLSearchParams('projectId=abc');const state={...DEFAULT_VIEW,selected:Array.from({length:1200},(_,i)=>`/page-${i}`),excluded:['/ignore'],compare:true,pinned:'/page-1'};const result=writeView(source,state);assert.equal(result.get('projectId'),'abc');assert.deepEqual(parseView(result),state);});
test('top eight and Other preserve total without fabricating series',()=>{const data=explorer();data.current.crawler_buckets=Array.from({length:12},(_,i)=>bucket(`crawler-${i}`,'/',i+1));const result=shapeTraffic(data,DEFAULT_VIEW,'2026-12-01','2026-12-01');assert.equal(result.series.length,9);assert.equal(result.series[8].id,'__other');assert.equal(result.total,78);assert.equal(result.points.reduce((sum,p)=>sum+p.total,0),78);assert.equal(result.points.reduce((sum,p)=>sum+Number(p.s8),0),10);});
test('unique pages and referral visitors deduplicate across source and time buckets',()=>{const data=explorer();data.current.crawler_buckets=[bucket('a'),bucket('b')];assert.equal(shapeTraffic(data,{...DEFAULT_VIEW,metric:'pages'},'2026-12-01','2026-12-01').total,1);data.current.referral_visitors=[{visitor_id:'v1',platform:'ChatGPT',path:'/',occurred_at:'2026-12-01T01:00:00Z'},{visitor_id:'v1',platform:'ChatGPT',path:'/blog',occurred_at:'2026-12-01T13:00:00Z'}];assert.equal(shapeTraffic(data,{...DEFAULT_VIEW,tab:'referrals',metric:'visitors'},'2026-12-01','2026-12-01').total,1);assert.equal(shapeTraffic(data,{...DEFAULT_VIEW,tab:'referrals',metric:'sessions'},'2026-12-01','2026-12-01').total,0);});
test('explicit empty selection and exclusions produce honest empty totals',()=>{const data=explorer();data.current.crawler_buckets=[bucket('a'),bucket('b')];assert.equal(shapeTraffic(data,{...DEFAULT_VIEW,selected:[]},'2026-12-01','2026-12-01').total,0);assert.equal(shapeTraffic(data,{...DEFAULT_VIEW,excluded:['a']},'2026-12-01','2026-12-01').total,1);});

test('All defaults include search and unknown bots',()=>{const data=explorer();data.current.crawler_buckets=[bucket('ChatGPT'),{...bucket('Bingbot'),category:'general_search_crawler'},{...bucket('FutureBot'),category:'unknown_bot'}];assert.equal(DEFAULT_VIEW.category,'all');assert.equal(shapeTraffic(data,DEFAULT_VIEW,'2026-12-01','2026-12-01').total,3);assert.equal(shapeTraffic(data,{...DEFAULT_VIEW,category:'search'},'2026-12-01','2026-12-01').total,1);});

const {canonicalSeriesKey,resolveSeriesStyle}=require('./series-theme.ts');
test('canonical identities and brand families remain stable in either grouping and mode',()=>{
 const sources=['ChatGPT-User','Headless browser','Meta-WebIndexer','Claude-User','Bingbot','AprycoBot','GPTBot','Perplexity-User'];
 for(const mode of ['light','dark'])for(const groupBy of ['bot','vendor'])for(const pinned of [true,false]){
  const styles=sources.map(source=>resolveSeriesStyle(canonicalSeriesKey(source,groupBy),{mode,groupBy}));
  for(const style of styles){assert.equal(style.accent,style.border);assert.equal(style.accent,style.sparkline);assert.equal(style.accent,style.tooltipChip);assert.ok(style.tint.includes(style.accent));}
  assert.equal(styles[3].vendorId,'anthropic');assert.equal(styles[2].vendorId,'meta');assert.equal(styles[4].vendorId,'microsoft');
  for(const style of [styles[1],styles[5]])assert.match(style.accent,/^#([0-9a-f]{2})\1\1$/);
 }
 assert.equal(canonicalSeriesKey('Claude-User','vendor'),'anthropic');
});
test('override and preset changes propagate without modifying source data',()=>{
 const key=canonicalSeriesKey('Claude-User');const ctx={tokenOverrides:{[key]:'#123456'},preset:{[key]:'#654321'}};
 assert.equal(resolveSeriesStyle(key,ctx).accent,'#123456');delete ctx.tokenOverrides[key];assert.equal(resolveSeriesStyle(key,ctx).accent,'#654321');
});
test('rendering components cannot introduce literal colors or palettes',()=>{
 for(const name of fs.readdirSync(__dirname).filter(name=>/(chart|rankedlist|tooltip|sparkline|legend|summary|toolbar|card).*\.(tsx|css)$/i.test(name)||name==='ai-traffic.module.css')){
  const text=fs.readFileSync(path.join(__dirname,name),'utf8');assert.doesNotMatch(text,/#(?:[0-9a-f]{3,8})\b|rgba?\(|hsla?\(|palette\s*[:=]\s*\[|schemeCategory|schemeTableau|scaleOrdinal/i,name);
 }
});

const luminance=hex=>{const c=hex.slice(1).match(/../g).map(v=>parseInt(v,16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);return c[0]*.2126+c[1]*.7152+c[2]*.0722;};
test('registry accents meet AA text contrast against chart paper',()=>{
 for(const mode of ['light','dark'])for(const source of ['ChatGPT','Claude','Meta-WebIndexer','Bingbot','Headless browser','AprycoBot','Perplexity']){
 const a=luminance(resolveSeriesStyle(canonicalSeriesKey(source),{mode}).accent),b=luminance(mode==='dark'?'#151515':'#ffffff');
 assert.ok((Math.max(a,b)+.05)/(Math.min(a,b)+.05)>=4.5,`${source} ${mode}`);
 }
});
test('vendor grouping, canonical legacy filters and pin URL preserve scope',()=>{
 const data=explorer();data.current.crawler_buckets=[bucket('ChatGPT-User'),bucket('GPTBot'),bucket('Claude-User')];
 const vendor=shapeTraffic(data,{...DEFAULT_VIEW,grouping:'vendor'},'2026-12-01','2026-12-01');assert.equal(vendor.rankings.find(r=>r.id==='openai').count,2);assert.equal(vendor.total,3);
 const filtered=shapeTraffic(data,{...DEFAULT_VIEW,selected:['Claude-User']},'2026-12-01','2026-12-01');assert.equal(filtered.total,1);assert.equal(filtered.series[0].id,'claude-user');
 const url=writeView(new URLSearchParams(),{...DEFAULT_VIEW,pinned:'Claude-User'});assert.equal(parseView(url).pinned,'claude-user');
});

test('legacy and invalid palettes cannot override first paint',()=>{
 const {migrateSeriesPreferences,prefsVersion}=require('./series-theme.ts');
 assert.deepEqual(migrateSeriesPreferences({schemaVersion:1,palette:['#4f46e5'],tokenOverrides:{claude:'#4f46e5'}}),{schemaVersion:prefsVersion});
 const current=migrateSeriesPreferences({schemaVersion:prefsVersion,palette:['#4f46e5'],tokenOverrides:{'Claude-User':'#123456',bad:'red'}});
 assert.equal(current.palette,undefined);assert.deepEqual(current.tokenOverrides,{'claude-user':'#123456'});
 assert.match(resolveSeriesStyle('claude-user',{mode:'auto'}).accent,/^light-dark/);
});

test('unknown bot token falls back to a known recorded organization',()=>{
 const data=explorer();data.current.crawler_buckets=[{...bucket('NewAnthropicToken'),organization:'Anthropic'}];
 const bot=shapeTraffic(data,DEFAULT_VIEW,'2026-12-01','2026-12-01');assert.equal(bot.rankings[0].color,'#a4472c');
 const vendor=shapeTraffic(data,{...DEFAULT_VIEW,grouping:'vendor'},'2026-12-01','2026-12-01');assert.equal(vendor.series[0].id,'anthropic');
});
