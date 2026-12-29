import assert from 'node:assert/strict';
import { io,type Socket } from 'socket.io-client';
import { readFile } from 'node:fs/promises';
import { setTimeout as sleep } from 'node:timers/promises';
import { catalog } from '../src/music/catalog.js';
import type { Ack,State } from '../../shared/game.js';
const base=process.env.QUIZ_URL||'http://localhost:3000';
const sockets:Socket[]=[];
async function connect(){
 const s=io(base,{forceNew:true});sockets.push(s);
 await new Promise<void>((resolve,reject)=>{s.once('connect',()=>resolve());s.once('connect_error',reject);});
 return s;
}
function call(s:Socket,event:string,data:object):Promise<Ack>{
 return new Promise((resolve,reject)=>s.timeout(120000).emit(event,data,(err:Error|null,a:Ack)=>err?reject(err):resolve(a)));
}
function ok(a:Ack){if(!a.ok) throw new Error(a.error);return a;}
try{
 const mobile=await readFile('client/src/views/PlayerView.tsx','utf8');
 assert.doesNotMatch(mobile,/<audio|AudioContext|api.audio|preload/i);
 const board=await connect(),host=await connect(),guest=await connect();
 let latest:State|null=null;
 board.on('room:state_sync',(s:State)=>{latest=s;});
 const created=ok(await call(board,'room:create',{})),roomCode=created.state.roomCode;
 const joined=ok(await call(host,'room:join',{roomCode,nickname:'Host test'}));
 ok(await call(guest,'room:join',{roomCode,nickname:'Guest test'}));
 assert.equal(joined.state.players.find(p=>p.id===joined.selfId)?.isHost,true);
 assert.equal((await call(board,'host:start_game',{roomCode})).ok,false);
 ok(await call(host,'host:update_settings',{roomCode,settings:{mode:'GUESS_SONG',roundDurationSec:5}}));
 const started=ok(await call(host,'host:start_game',{roomCode}));
 latest=started.state;
 const url=base+started.state.round!.audioUrl;
 const full=await fetch(url);assert.equal(full.status,200);
 assert.ok((full.headers.get('content-type')||'').startsWith('audio/'));
 assert.equal(full.headers.get('accept-ranges'),'bytes');
 const bytes=Buffer.from(await full.arrayBuffer());assert.ok(bytes.length>10000);
 const partial=await fetch(url,{headers:{Range:'bytes=100-999'}});
 assert.equal(partial.status,206);
 assert.deepEqual(Buffer.from(await partial.arrayBuffer()),bytes.subarray(100,1000));
 const invalid=await fetch(url,{headers:{Range:'bytes=999999999-'}});assert.equal(invalid.status,416);
 async function waitFor(phase:State['phase'],index?:number):Promise<State>{
  const deadline=Date.now()+15000;
  while(Date.now()<deadline){
   const s=latest as State|null;
   if(s?.phase===phase&&(index===undefined||s.round?.index===index)) return s;
   await sleep(20);
  }
  throw new Error('Timeout waiting for '+phase+' '+index);
 }
 const pool=catalog('russian_hits');
 for(let i=0;i<10;i++){
  const s=await waitFor('ROUND_ACTIVE',i),round=s.round!;
  const id=round.audioUrl.split('/').pop();
  const track=pool.find(t=>t.id===id)!;
  const option=round.options.find(o=>o.label===track.title)!;
  assert.ok(option);
  ok(await call(host,'player:answer',{roomCode,roundIndex:i,optionId:option.id}));
  ok(await call(guest,'player:answer',{roomCode,roundIndex:i,optionId:option.id}));
  const result=await waitFor('ROUND_RESULT',i);
  assert.equal(result.result?.correctOptionId,option.id);
  assert.ok(result.players.every(p=>p.correctCount===i+1));
 }
 const final=await waitFor('GAME_OVER');
 assert.equal(final.players.length,2);
 const replay=ok(await call(host,'host:play_again',{roomCode}));
 assert.equal(replay.state.phase,'LOBBY');
 assert.ok(replay.state.players.every(p=>p.score===0));
 console.log('E2E passed: board, two players, 200/206/416, 10 rounds, scoring and replay');
} finally {for(const s of sockets) s.disconnect();}
