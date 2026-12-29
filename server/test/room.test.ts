import test from 'node:test';
import assert from 'node:assert/strict';
import { RoomManager } from '../src/room/RoomManager.js';
import { transition } from '../src/room/stateMachine.js';
import { scoreAnswer,rankPlayers } from '../src/room/scoring.js';
import { catalog } from '../src/music/catalog.js';
import { buildQuestion } from '../src/music/questionBuilder.js';
import { setTimeout as sleep } from 'node:timers/promises';
test('score formula and ranking',()=>{
 assert.equal(scoreAnswer(true,0,10000),1000);
 assert.equal(scoreAnswer(true,5000,10000),625);
 assert.equal(scoreAnswer(true,10000,10000),250);
 assert.equal(scoreAnswer(false,0,10000),0);
 assert.deepEqual(rankPlayers([{score:5,correctCount:1,avgReactionMs:2},{score:5,correctCount:2,avgReactionMs:8},{score:5,correctCount:2,avgReactionMs:4}]).map(p=>p.avgReactionMs),[4,8,2]);
 assert.throws(()=>transition('LOBBY','GAME_OVER'));
});
test('authoritative answers, early finish, complete game and replay',async()=>{
 const rooms=new RoomManager(()=>{},3000,5);
 const pool=catalog('russian_hits');
 rooms.music.prepare=async()=>pool.slice(0,10).map(t=>buildQuestion(t,pool,'GUESS_ARTIST')!);
 const code=rooms.create();
 const host=rooms.join(code,'Ведущий',undefined,'socket1');
 rooms.join(code,'Игрок',undefined,'socket2');
 assert.throws(()=>rooms.update(code,'socket2',{roundsCount:10}));
 await rooms.start(code,'socket1');
 for(let i=0;i<10;i++){
  const r=rooms.get(code);assert.equal(r.phase,'ROUND_ACTIVE');
  const correct=r.questions[i].correctId;
  rooms.answer(code,'socket1',i,correct);
  assert.throws(()=>rooms.answer(code,'socket1',i,correct));
  rooms.answer(code,'socket2',i,correct);
  assert.equal(r.phase,'ROUND_RESULT');
  await sleep(12);
 }
 assert.equal(rooms.get(code).phase,'GAME_OVER');
 assert.equal(rooms.snapshot(code).players[0].correctCount,10);
 rooms.again(code,'socket1');
 assert.equal(rooms.snapshot(code).phase,'LOBBY');
 assert.equal(rooms.snapshot(code).players[0].score,0);
 rooms.disconnect('socket1');
 const rejoined=rooms.join(code,'Ведущий',host.token,'socket3');
 assert.equal(rejoined.id,host.id);
 assert.equal(rooms.snapshot(code).players.find(p=>p.id===host.id)?.isHost,true);
});
test('host transfers after lobby disconnect timeout',async()=>{
 const rooms=new RoomManager(()=>{});
 const code=rooms.create();rooms.join(code,'A',undefined,'a');
 const b=rooms.join(code,'B',undefined,'b');rooms.disconnect('a');
 await sleep(5100);
 assert.equal(rooms.snapshot(code).players.find(p=>p.id===b.id)?.isHost,true);
});

