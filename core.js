'use strict';
const verbs=new Set(['GET','HEAD','POST','PUT','PATCH','DELETE','OPTIONS','CONNECT','TRACE']);
function analyze(har){
  const entries=har?.log?.entries;
  if(!Array.isArray(entries)||!entries.length) throw Error('Choose a HAR file with requests under log.entries.');
  if(entries.length>25000) throw Error('Please capture a smaller time range (up to 25,000 requests).');
  const rows=[];
  for(const entry of entries){
    const time=entry?.time, request=entry?.request;
    const start=typeof entry?.startedDateTime==='string'?Date.parse(entry.startedDateTime):NaN;
    if(!Number.isFinite(start)||!Number.isFinite(time)||time<0||typeof request?.url!=='string') continue;
    let url;
    try{url=new URL(request.url);}catch{continue}
    if(!['http:','https:'].includes(url.protocol)) continue;
    const status=entry.response?.status;
    const wait=entry.timings?.wait;
    const receive=entry.timings?.receive;
    const body=Number.isFinite(receive)&&receive>=0?Math.min(receive,time):0;
    rows.push({
      host:url.host, path:url.pathname, start, time, receive:body,
      method:verbs.has(request.method)?request.method:'OTHER',
      status:Number.isInteger(status)&&status>=100&&status<=599?status:0,
      wait:Number.isFinite(wait)&&wait>=0?Math.min(wait,time-body):0
    });
  }
  if(!rows.length) throw Error('No timed HTTP(S) requests found. Export the Network tab as HAR and try again.');
  rows.sort((a,b)=>a.start-b.start);
  const base=rows[0].start, events=[];
  let elapsed=0,peak=0,active=0,errors=0;
  rows.forEach((row,i)=>{
    row.id=i+1;
    row.start-=base;
    const end=row.start+row.time;
    elapsed=Math.max(elapsed,end);
    if(!row.status||row.status>=400) errors++;
    if(row.time>0) events.push([row.start,1],[end,-1]);
  });
  events.sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
  for(const [,delta] of events){active+=delta;peak=Math.max(active,peak);}
  const longest=rows.reduce((a,b)=>b.time>a.time?b:a);
  return {rows,longest,peak,elapsed,errors,skipped:entries.length-rows.length};
}
const ms=value=>Math.round(value)+' ms';
function summary(report){
  const {rows,elapsed,peak,errors,skipped}=report;
  const longest=rows.slice().sort((a,b)=>b.time-a.time).slice(0,10);
  return ['HARBEACON / TIMING REPORT','',rows.length+' HTTP(S) requests in '+ms(elapsed),
    'Peak parallel requests: '+peak,'HTTP 4xx/5xx or unavailable status: '+errors,
    'Skipped entries: '+skipped,'','Longest requests by total duration',
    ...longest.map(r=>`#${r.id}  ${r.method}  ${r.status||'N/A'}  ${ms(r.time)}  starts at +${ms(r.start)}  ${ms(r.wait)} waiting  ${ms(r.receive)} receiving`),
    '','IDs follow start order. Rounded milliseconds. No URLs, headers, cookies or payloads.'].join('\n');
}
if(typeof module!=='undefined') module.exports={analyze,summary};
