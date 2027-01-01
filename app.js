'use strict';
const $=id=>document.getElementById(id);
let report, page=0, reading=0;
const pageSize=50;

function sample(){
  const data=[
    [0,320,158,74,'/'],[170,190,105,55,'/app.css'],[187,455,148,256,'/main.js'],
    [255,250,110,105,'/brand.woff2'],[350,910,766,73,'/api/search'],
    [444,345,155,145,'/cover.avif'],[500,75,55,15,'/api/status',503],[685,310,125,164,'/data.json'],
    [712,474,122,300,'/product.webp'],[846,486,421,30,'/api/events'],[1160,320,256,47,'/recommendations']
  ];
  load({log:{entries:data.map(([at,time,wait,receive,path,status=200])=>({
    startedDateTime:new Date(at).toISOString(),time,timings:{wait,receive},
    request:{url:'https://shop.example'+path,method:path==='/api/events'?'POST':'GET'},response:{status}
  }))}},true);
}
function load(trace,isSample){
  report=analyze(trace);
  $('source').textContent=(isSample?'SAMPLE / Storefront':'LOCAL / Imported trace')+(report.skipped?' · '+report.skipped+' skipped':'');
  $('alert').hidden=true;
  $('count').textContent=report.rows.length.toLocaleString();
  $('errors').textContent=report.errors;
  const r=report.longest;
  $('longest').textContent='Longest · #'+r.id+' took '+ms(r.time)+' · '+ms(r.wait)+' waiting';
  $('feedback').textContent='';
  $('peak').textContent=report.peak;
  $('end').textContent=$('elapsed').textContent=ms(report.elapsed);
  $('mid').textContent=ms(report.elapsed/2);
  $('sort').value='start';
  $('filter').value='all';
  $('reveal').checked=isSample;
  page=0;
  draw();
}
function node(tag,text,cls){
  const el=document.createElement(tag);
  el.textContent=text;
  if(cls) el.className=cls;
  return el;
}
function chart(row){
  const ns='http://www.w3.org/2000/svg';
  const svg=document.createElementNS(ns,'svg');
  svg.setAttribute('class','chart');
  svg.setAttribute('aria-hidden','true');
  let pos=row.start;
  const total=report.elapsed||1;
  for(const [duration,color] of [[row.time-row.wait-row.receive,'#61758d'],[row.wait,'#58ddc2'],[row.receive,'#9fa8ff']]){
    if(duration<=0) continue;
    const block=document.createElementNS(ns,'rect');
    block.setAttribute('x',100*pos/total+'%');
    block.setAttribute('width',100*duration/total+'%');
    block.setAttribute('height','100%');
    block.setAttribute('fill',color);
    svg.append(block);
    pos+=duration;
  }
  return svg;
}
function draw(){
  const key=$('sort').value;
  const rows=report.rows.filter(r=>{
    if($('filter').value==='errors') return r.status===0||r.status>=400;
    return $('filter').value!=='slow'||r.time>500;
  });
  if(key!=='start') rows.sort((a,b)=>b[key]-a[key]);
  const first=page*pageSize, end=Math.min(first+pageSize,rows.length);
  const list=$('rows');
  list.replaceChildren();
  if(!rows.length) list.append(node('p','No matching requests.'));
  for(const r of rows.slice(first,end)){
    const name=$('reveal').checked?r.host+r.path:'Request '+r.id;
    const label='#'+r.id+' '+r.method+' '+name;
    const line=node('button','','item');
    line.setAttribute('aria-expanded','false');
    line.append(node('span',label),node('span',r.status||'N/A',!r.status||r.status>=400?'bad':'good'),chart(r),node('span',ms(r.time)));
    const detail=node('div',label+' · Start +'+ms(r.start)+' · Other '+ms(r.time-r.wait-r.receive)+' · Waiting '+ms(r.wait)+' · Receiving '+ms(r.receive),'more');
    detail.hidden=true;
    line.onclick=()=>{
      detail.hidden=!detail.hidden;
      line.setAttribute('aria-expanded',String(!detail.hidden));
    };
    list.append(line,detail);
  }
  $('range').textContent=(rows.length?first+1:0)+'–'+end+' of '+rows.length;
  $('prev').disabled=page===0;
  $('next').disabled=end===rows.length;
}
async function read(file){
  if(!file) return;
  const request=++reading;
  try{
    if(file.size>20*1024*1024) throw Error('Choose a smaller file (20 MiB maximum).');
    const text=await file.text();
    if(request!==reading)return;
    load(JSON.parse(text.replace(/^\uFEFF/,'')),false);
  }catch(error){
    if(request!==reading)return;
    $('alert').hidden=false;
    $('alert').textContent=(error instanceof SyntaxError?'Invalid HAR JSON.':error.message)+' Previous view unchanged.';
  }
}
$('open').onclick=()=>$('file').click();
$('file').onchange=()=>{read($('file').files[0]);$('file').value='';};
$('reset').onclick=()=>{reading++;sample();};
document.ondragover=e=>{e.preventDefault();document.body.classList.add('drag');};
document.ondragleave=()=>document.body.classList.remove('drag');
document.ondrop=e=>{e.preventDefault();document.body.classList.remove('drag');read(e.dataTransfer.files[0]);};
$('prev').onclick=()=>{page--;draw();};
$('next').onclick=()=>{page++;draw();};
$('sort').onchange=$('filter').onchange=$('reveal').onchange=()=>{page=0;draw();};
$('inspect').onclick=()=>{
  $('filter').value='all';
  $('sort').value='time';
  page=0;
  draw();
  const row=$('rows').querySelector('button');
  row.click();
  row.focus();
};
$('copy').onclick=async()=>{
  try{
    await navigator.clipboard.writeText('```text\n'+summary(report)+'\n```');
    $('feedback').textContent='Timing report copied. Review it before sharing.';
  }catch{$('feedback').textContent='Clipboard unavailable. Export the text report instead.';}
};
$('export').onclick=()=>{
  const url=URL.createObjectURL(new Blob([summary(report)],{type:'text/plain'}));
  const link=document.createElement('a');
  link.href=url;link.download='timings.txt';link.click();
  setTimeout(()=>URL.revokeObjectURL(url),30000);
};
sample();
