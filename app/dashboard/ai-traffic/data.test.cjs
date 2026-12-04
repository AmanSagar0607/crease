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
test('top five and Other preserve total without fabricating series',()=>{const data=explorer();data.current.crawler_buckets=Array.from({length:12},(_,i)=>bucket(`crawler-${i}`,'/',i+1));const result=shapeTraffic(data,DEFAULT_VIEW,'2026-12-01','2026-12-01');assert.equal(result.series.length,6);assert.equal(result.series[5].id,'__other');assert.equal(result.total,78);assert.equal(result.points.reduce((sum,p)=>sum+p.total,0),78);assert.equal(result.points.reduce((sum,p)=>sum+Number(p.s5),0),28);});
test('unique pages and referral visitors deduplicate across source and time buckets',()=>{const data=explorer();data.current.crawler_buckets=[bucket('a'),bucket('b')];assert.equal(shapeTraffic(data,{...DEFAULT_VIEW,metric:'pages'},'2026-12-01','2026-12-01').total,1);data.current.referral_visitors=[{visitor_id:'v1',platform:'ChatGPT',path:'/',occurred_at:'2026-12-01T01:00:00Z'},{visitor_id:'v1',platform:'ChatGPT',path:'/blog',occurred_at:'2026-12-01T13:00:00Z'}];assert.equal(shapeTraffic(data,{...DEFAULT_VIEW,tab:'referrals',metric:'visitors'},'2026-12-01','2026-12-01').total,1);assert.equal(shapeTraffic(data,{...DEFAULT_VIEW,tab:'referrals',metric:'sessions'},'2026-12-01','2026-12-01').total,0);});
test('explicit empty selection and exclusions produce honest empty totals',()=>{const data=explorer();data.current.crawler_buckets=[bucket('a'),bucket('b')];assert.equal(shapeTraffic(data,{...DEFAULT_VIEW,selected:[]},'2026-12-01','2026-12-01').total,0);assert.equal(shapeTraffic(data,{...DEFAULT_VIEW,excluded:['a']},'2026-12-01','2026-12-01').total,1);});

test('All defaults include search and unknown bots',()=>{const data=explorer();data.current.crawler_buckets=[bucket('ChatGPT'),{...bucket('Bingbot'),category:'general_search_crawler'},{...bucket('FutureBot'),category:'unknown_bot'}];assert.equal(DEFAULT_VIEW.category,'all');assert.equal(shapeTraffic(data,DEFAULT_VIEW,'2026-12-01','2026-12-01').total,3);assert.equal(shapeTraffic(data,{...DEFAULT_VIEW,category:'search'},'2026-12-01','2026-12-01').total,1);});

const {canonicalSeriesKey,resolveSeriesStyle}=require('./series-theme.ts');
const {DAY,HOUR,fitWindow,clampWindow,zoomWindow,panWindow,overviewWindow,autoGranularity,niceDomain,trimSeries,downsample,scaleValue,summarySentence}=require('./chart-model.ts');
const point=(day,total=0)=>({date:new Date(Date.UTC(2026,10,7)+day*DAY).toISOString(),total,previous:0,spike:false,s0:total});
test('auto fit pads sparse activity to seven days and retains range end',()=>{
 const full={from:Date.parse(point(0).date),to:Date.parse(point(28).date)};
 const points=Array.from({length:28},(_,i)=>point(i,i===26?21:i===27?16:0));
 assert.deepEqual(fitWindow(points,full),{from:full.to-7*DAY,to:full.to});
 assert.deepEqual(fitWindow(points.map((p,i)=>({...p,total:i>3?1:0})),full),full);
 assert.deepEqual(fitWindow([],full),full);
 assert.deepEqual(fitWindow([point(0,1)],{from:full.from,to:full.from+2*DAY}),{from:full.from,to:full.from+2*DAY});
});
test('granularity follows visible span and chart pixel budget',()=>{
 assert.equal(autoGranularity(48*HOUR),'hour');assert.equal(autoGranularity(49*HOUR),'day');assert.equal(autoGranularity(14*DAY,100),'day');
 assert.equal(autoGranularity(60*DAY,720),'day');assert.equal(autoGranularity(90*DAY,720),'week');assert.equal(autoGranularity(121*DAY),'week');assert.equal(autoGranularity(366*DAY),'month');
});
test('overview handles keep the opposite edge fixed and clamp at range and minimum limits',()=>{
 const full={from:0,to:30*DAY},range={from:20*DAY,to:27*DAY};
 assert.deepEqual(overviewWindow(range,full,'left',20*DAY,29*DAY),{from:27*DAY-6*HOUR,to:27*DAY});
 assert.deepEqual(overviewWindow(range,full,'left',20*DAY,-DAY),{from:0,to:27*DAY});
 assert.deepEqual(overviewWindow(range,full,'right',27*DAY,DAY),{from:20*DAY,to:20*DAY+6*HOUR});
 assert.deepEqual(overviewWindow(range,full,'right',27*DAY,40*DAY),{from:20*DAY,to:30*DAY});
 assert.deepEqual(overviewWindow(range,full,'pan',22*DAY,29*DAY),{from:23*DAY,to:30*DAY});
});
test('overview background selects in either direction, snaps to hours and clamps narrow selections',()=>{
 const full={from:0,to:30*DAY},range={from:20*DAY,to:27*DAY};
 assert.deepEqual(overviewWindow(range,full,'select',12*DAY,9*DAY),{from:9*DAY,to:12*DAY});
 assert.deepEqual(overviewWindow(range,full,'select',9*DAY,12*DAY),{from:9*DAY,to:12*DAY});
 assert.deepEqual(overviewWindow(range,full,'select',30*DAY-HOUR,30*DAY),{from:30*DAY-6*HOUR,to:30*DAY});
 assert.deepEqual(overviewWindow(range,full,'left',20*DAY,20*DAY+HOUR*.6),{from:20*DAY+HOUR,to:27*DAY});
});
test('zoom preserves pointer ratio, minimum, full limit; pan clamps without shrinking',()=>{
 const full={from:0,to:30*DAY},range={from:10*DAY,to:20*DAY};
 assert.deepEqual(zoomWindow(range,full,.5),{from:12.5*DAY,to:17.5*DAY});
 assert.deepEqual(zoomWindow(range,full,.5,10*DAY),{from:10*DAY,to:15*DAY});
 assert.deepEqual(zoomWindow(range,full,100),full);assert.equal(zoomWindow(range,full,.00001).to-zoomWindow(range,full,.00001).from,6*HOUR);
 assert.deepEqual(panWindow(range,full,-30*DAY),{from:0,to:10*DAY});assert.deepEqual(panWindow(range,full,30*DAY),{from:20*DAY,to:30*DAY});
 assert.deepEqual(clampWindow({from:-DAY,to:40*DAY},full),full);
});
test('visible domain uses headroom; trimming retains a zero on each side',()=>{
 assert.deepEqual(niceDomain(8),{max:10,ticks:[0,5,10]});assert.equal(niceDomain(0).max,1);assert.ok(niceDomain(21).max>=23.1);
 assert.deepEqual(trimSeries([point(0),point(1),point(2,3),point(3),point(4)],'s0'),[null,0,3,0,null]);
 assert.deepEqual(trimSeries([point(0),point(1)],'s0'),[null,null]);
});
test('square-root and share values retain zero semantics',()=>{
 assert.equal(scaleValue(9,20,'sqrt'),3);assert.equal(scaleValue(5,20,'share'),25);assert.equal(scaleValue(0,0,'share'),0);
});
test('downsampling 100k points preserves endpoint and independent source extrema',()=>{
 const points=Array.from({length:100000},(_,i)=>({...point(i,i===52123?100:1),s1:i===64123?80:0}));
 const started=performance.now(),result=downsample(points,720,['total','s1']);
 assert.equal(result[0],points[0]);assert.equal(result.at(-1),points.at(-1));assert.ok(result.includes(points[52123]));assert.ok(result.includes(points[64123]));assert.ok(result.length<=2882);
 assert.ok(performance.now()-started<1000);assert.equal(points.length,100000);
});
test('chart settings and validated window roundtrip without losing unrelated URL state',()=>{
 const state={...DEFAULT_VIEW,from:'2026-12-03T00:00:00.000Z',to:'2026-12-05T00:00:00.000Z',windowMode:'full',chartType:'area',scale:'sqrt',timezone:'local',smallMultiples:true,fitSelection:true,expandOther:true};
 const params=writeView(new URLSearchParams('projectId=a'),state);assert.deepEqual(parseView(params),state);assert.equal(params.get('projectId'),'a');
 assert.equal(parseView(new URLSearchParams('from=bad&to=2026-12-04')).from,null);assert.equal(parseView(new URLSearchParams('from=2026-12-05&to=2026-12-04')).to,null);
});
test('summary reports observed data and hourly aggregation survives a long selected range',()=>{
 assert.equal(summarySentence([point(26,21),point(27,16)],11,'requests','day'),'37 crawler requests · 11 sources · busiest day Dec 3 (21 requests)');
 const data=explorer();data.current.crawler_buckets=[bucket('ChatGPT','/',37)];
 const result=shapeTraffic(data,{...DEFAULT_VIEW,granularity:'hour'},'2026-11-07','2026-12-04');assert.equal(result.granularity,'hour');assert.equal(result.points.length,28*24);assert.equal(result.total,37);
 const pin=shapeTraffic({...data,current:{...data.current,crawler_buckets:Array.from({length:12},(_,i)=>bucket(`crawler-${i}`,'/',i+1))}},{...DEFAULT_VIEW,pinned:'crawler-0'},'2026-12-01','2026-12-01');assert.ok(pin.series.some(row=>row.id==='crawler-0'));
});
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

test('source details count only matching pages in the visible window', () => {
 const data=explorer();
 data.current.crawler_buckets=[bucket('Claude','/docs',6),bucket('Claude','/',2),bucket('Bingbot','/',20),{...bucket('Claude','/old',9),date:'2026-11-30T12:00:00Z'}];
 const range={from:Date.parse('2026-12-01T00:00:00Z'),to:Date.parse('2026-12-02T00:00:00Z')};
 assert.deepEqual(mod.exports.sourcePages(data,DEFAULT_VIEW,'claude',range),[{path:'/docs',count:6},{path:'/',count:2}]);
});
