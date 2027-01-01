const test = require('node:test');
const assert = require('node:assert/strict');
const {analyze,summary} = require('../core.js');
const row = (start, time, status=200) => ({
  startedDateTime:new Date(start).toISOString(), time, request:{url:'https://person:pass@demo.invalid/secret?q=foobar',method:'GET',headers:[{value:'private'}]},
  response:{status,bodySize:200,content:{mimeType:'application/json',text:'bodySecret'}},timings:{wait:time-10,receive:10,ssl:-1}
});
test('orders entries and measures wall time instead of summing parallel durations',()=>{
  const result=analyze({log:{entries:[row(100,300,500),row(0,200),row(400,50)]}});
  assert.equal(result.elapsed,450);
  assert.equal(result.peak,2);
  assert.equal(result.errors,1);
  assert.equal(result.rows[1].wait,290);
  assert.equal(result.rows[0].start,0);
  assert.equal(result.rows[0].host,'demo.invalid');
  assert.equal(result.rows[0].path,'/secret');
  assert.doesNotMatch(JSON.stringify(result),/foobar|person|pass|bodySecret|private/);
});
test('report omits host, path, queries and body even for malicious data',()=>{
  const e=row(0,50); e.request.method='MYSECRET'; e.response.content.mimeType='custom/secret';
  const text=summary(analyze({log:{entries:[e]}}));
  assert.doesNotMatch(text,/secret|demo.invalid|foobar|pass|private/i);
  assert.match(text,/50 ms/);
});
test('handles invalid rows and half-open intervals',()=>{
  assert.throws(()=>analyze({log:{entries:[]}}));
  const result=analyze({log:{entries:[null,{},row(0,10),row(10,15),row(24,-1)]}});
  assert.equal(result.skipped,3);
  assert.equal(result.peak,1);
});
