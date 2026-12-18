import {test} from 'node:test';
import assert from 'node:assert/strict';
import {server} from './server.mjs';

const text='Pehle दो chamach suji roast karo';
const draft={title:'Suji',ingredients:['2 chamach suji'],method:['Roast suji'],pairing:'',questions:[]};
async function run(t, mock, key='test'){
  const app=server(mock,key);
  await new Promise(resolve=>app.listen(0,'127.0.0.1',resolve));
  t.after(()=>app.close());
  return (path,body,origin='http://localhost:8081')=>fetch('http://127.0.0.1:'+app.address().port+path,
    {method:'POST',body,headers:{origin,'X-MealMe':'1'}});
}
test('audio and language hint reach transcription',async t=>{
  const post=await run(t,(url,{body})=>{
    assert.match(url,/audio\/transcriptions$/);
    assert.match(body.get('prompt'),/Hindi/);
    assert.equal(body.get('file').name,'test.wav');
    return Response.json({text});
  });
  const form=new FormData();
  form.append('file',new Blob(['mock']),'test.wav');
  form.append('hint','Hindi');
  assert.deepEqual(await (await post('/transcribe',form)).json(),{text});
});
test('confirmed mixed-language text reaches strict recipe extraction unchanged',async t=>{
  const post=await run(t,(_,req)=>{
    const body=JSON.parse(req.body);
    assert.equal(body.messages[1].content,text);
    assert.equal(body.response_format.json_schema.strict,true);
    return Response.json({choices:[{finish_reason:'stop',message:{content:JSON.stringify(draft)}}]});
  });
  assert.deepEqual(await (await post('/recipe',JSON.stringify({transcript:text}))).json(),draft);
});
test('rejects bad inputs, unexpected origins and malformed AI output',async t=>{
  const post=await run(t,()=>Response.json({}));
  assert.equal((await post('/recipe','{}')).status,400);
  assert.equal((await post('/transcribe',new FormData())).status,400);
  assert.equal((await post('/recipe','{}','https://other.example')).status,403);
  assert.equal((await post('/recipe',JSON.stringify({transcript:text}))).status,502);
});
test('missing secret fails before upload to provider',async t=>{
  const post=await run(t,()=>assert.fail(),'');
  assert.equal((await post('/recipe','{}')).status,503);
});
