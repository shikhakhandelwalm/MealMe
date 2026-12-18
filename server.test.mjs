import {test} from 'node:test';
import assert from 'node:assert/strict';
import {server} from './server.mjs';

const text='Pehle दो chamach suji roast karo';
const draft={title:'Suji',ingredients:['2 chamach suji'],method:['Roast suji'],pairing:'',questions:[]};
async function run(t, mock, speech){
  const app=server(mock,speech);
  await new Promise(resolve=>app.listen(0,'127.0.0.1',resolve));
  t.after(()=>app.close());
  return (path,body,origin='http://localhost:8081')=>fetch('http://127.0.0.1:'+app.address().port+path,
    {method:'POST',body,headers:{origin,'X-MealMe':'1'}});
}
test('audio and language hint reach transcription',async t=>{
  const post=await run(t,assert.fail,(bytes,hint)=>{
    assert.equal(hint,'hi');
    assert.equal(bytes.toString(),'mock');
    return text;
  });
  const form=new FormData();
  form.append('file',new Blob(['mock']),'test.wav');
  form.append('hint','hi');
  assert.deepEqual(await (await post('/transcribe',form)).json(),{text});
});
test('confirmed mixed-language text reaches strict recipe extraction unchanged',async t=>{
  const post=await run(t,(url,req)=>{
    assert.equal(url,'http://127.0.0.1:11434/api/chat');
    const body=JSON.parse(req.body);
    assert.equal(body.messages[1].content,text);
    assert.equal(body.format.additionalProperties,false);
    return Response.json({done:true,message:{content:JSON.stringify(draft)}});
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
test('local model unavailable never falls back to a cloud API',async t=>{
  let calls=0;
  const post=await run(t,()=>{calls++;throw Error()});
  assert.equal((await post('/recipe',JSON.stringify({transcript:text}))).status,502);
  assert.equal(calls,1);
});
