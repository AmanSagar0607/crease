export type Endpoint = { group:string;method:'GET'|'POST';path:string;purpose:string;auth:string;serverOnly:boolean;docs:string;body?:object;response?:string };
export function endpoints(projectId:string):Endpoint[] {
  const project=`/api/projects/${encodeURIComponent(projectId)}`;
  return [
    {group:'Collect events',method:'POST',path:'/api/events',purpose:'Collect browser events from the verified project hostname.',auth:'Project ID + write key',serverOnly:false,docs:'/docs/collector-api',body:{projectId,events:[{id:'<unique-event-id>',name:'pageview',timestamp:'<ISO-8601 timestamp>',path:'/'}]},response:'{"accepted": <number>}'},
    {group:'Collect crawler requests',method:'POST',path:'/api/ai-crawlers',purpose:'Receive crawler observations from your site-side collector.',auth:'Crawler key',serverOnly:true,docs:'/docs#ai-crawlers',body:{projectId,requests:[{requestId:'<unique-request-id>',requestedAt:'<ISO-8601 timestamp>',hostname:'<tracked-hostname>',path:'/',method:'GET',userAgent:'<observed User-Agent>',statusCode:200}]},response:'{"accepted": <number>}'},
    {group:'Read analytics',method:'GET',path:`${project}/overview`,purpose:'Read the project overview and AI traffic report. Requires start and end dates.',auth:'Session',serverOnly:false,docs:'/docs/collector-api'},
    {group:'Read analytics',method:'GET',path:`${project}/ai-crawlers`,purpose:'Read paginated recorded crawler requests. Requires start and end dates.',auth:'Session',serverOnly:false,docs:'/docs#ai-crawlers'},
    {group:'Manage credentials',method:'POST',path:`${project}/ai-crawler-key`,purpose:'Generate or rotate the private crawler key. Invalidates the previous key immediately.',auth:'Session',serverOnly:false,docs:'/docs#ai-crawlers',response:'{"crawler_key": "<shown-once-secret>"}'},
    {group:'Manage credentials',method:'POST',path:`${project}/write-key`,purpose:'Rotate the browser tracker write key. Invalidates the previous key immediately.',auth:'Session',serverOnly:false,docs:'/docs/quickstart',response:'{"write_key": "<new-write-key>"}'},
  ];
}
export function endpointCurl(endpoint:Endpoint,base:string,domain:string,start:string,end:string) {
  const path=endpoint.path+(endpoint.method==='GET'?`?start=${start}&end=${end}`:'');
  const lines=[`curl -X ${endpoint.method} '${base}${path}'`];
  if(endpoint.auth==='Session')lines.push("  -H 'Cookie: __session=<owner-session-cookie>'");
  else lines.push(`  -H '${endpoint.serverOnly?'X-Zappa-Crawler-Key: <private-crawler-key>':'X-Zappa-Key: <project-write-key>'}'`);
  if(endpoint.method==='POST')lines.push(`  -H 'Origin: ${endpoint.auth==='Session'?new URL(base).origin:'https://'+domain}'`);
  if(endpoint.body)lines.push("  -H 'Content-Type: application/json'", `  --data '${JSON.stringify(endpoint.body)}'`);
  return lines.join(' \\\n');
}
