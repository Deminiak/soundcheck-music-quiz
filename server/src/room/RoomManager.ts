import { randomInt,randomUUID } from 'node:crypto';
import { networkInterfaces } from 'node:os';
import { defaultSettings,type Settings,type State,type Phase,type Player,type Pick,type Result } from '../../../shared/game.js';
import { MusicService } from '../music/MusicService.js';
import type { Question } from '../music/questionBuilder.js';
import { transition } from './stateMachine.js';
import { rankPlayers,scoreAnswer } from './scoring.js';
interface Member extends Player { token:string; socketId:string|null; joined:number; reactionTotal:number; answered:number; transfer?:ReturnType<typeof setTimeout> }
interface Room {
 code:string; phase:Phase; settings:Settings; players:Member[]; questions:Question[]; index:number;
 picks:Pick[]; result:Result|null; started:number; ends:number; timer?:ReturnType<typeof setTimeout>;
 progress:State['progress']; emptySince:number|null;
}
export function lanAddress():string {
 for(const entries of Object.values(networkInterfaces())) for(const e of entries??[]) if(e.family==='IPv4'&&!e.internal) return e.address;
 return 'localhost';
}
export class RoomManager {
 readonly rooms=new Map<string,Room>();
 readonly music=new MusicService();
 readonly joinBase:string;
 constructor(private publish:(code:string,state:State)=>void,port=3000,private resultMs=4000,
  private notify:(code:string,event:string,payload:unknown)=>void=()=>{}){
  this.joinBase='http://'+lanAddress()+':'+port;
  const sweep=setInterval(()=>{
   for(const [code,r] of this.rooms) if(r.emptySince && Date.now()-r.emptySince>15*60_000){
    if(r.timer) clearTimeout(r.timer);
    for(const p of r.players) if(p.transfer) clearTimeout(p.transfer);
    this.rooms.delete(code);
   }
  },60_000); sweep.unref();
 }
 create():string {
  const alphabet='ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; let code:string;
  do {code=Array.from({length:6},()=>alphabet[randomInt(alphabet.length)]).join('');} while(this.rooms.has(code));
  this.rooms.set(code,{code,phase:'LOBBY',settings:{...defaultSettings},players:[],questions:[],index:0,picks:[],result:null,started:0,ends:0,progress:null,emptySince:Date.now()});
  return code;
 }
 get(code:string):Room {const r=this.rooms.get(code.toUpperCase());if(!r) throw new Error('Комната не найдена');return r;}
 snapshot(code:string):State {
  const r=this.get(code), q=r.questions[r.index];
  return {roomCode:r.code,phase:r.phase,settings:{...r.settings},library:process.env.MUSIC_LIBRARY_MANIFEST?'local':'original',
   players:rankPlayers(r.players).map(({id,nickname,isHost,connected,score,correctCount,avgReactionMs,lastRoundPoints})=>({id,nickname,isHost,connected,score,correctCount,avgReactionMs,lastRoundPoints})),
   round:q&&(r.phase==='ROUND_ACTIVE'||r.phase==='ROUND_RESULT')?{index:r.index,total:r.settings.roundsCount,mode:r.settings.mode,audioUrl:'/api/audio/'+q.track.id,options:q.options,startedAtMs:r.started,endsAtMs:r.ends,durationMs:r.ends-r.started}:null,
   picks:[...r.picks],result:r.result,progress:r.progress,serverNowMs:Date.now(),joinBase:this.joinBase};
 }
 private emit(r:Room){this.publish(r.code,this.snapshot(r.code));}
 join(code:string,nickname:string,token:string|undefined,socketId:string):{token:string;id:string} {
  const r=this.get(code);
  let p=token?r.players.find(x=>x.token===token):undefined;
  if(token&&!p) throw new Error('Сессия игрока не найдена');
  if(p){
   if(p.transfer) clearTimeout(p.transfer);
   p.transfer=undefined;
   p.socketId=socketId;p.connected=true;
  } else {
   const name=nickname.trim();
   if(!name||name.length>20) throw new Error('Введите имя от 1 до 20 символов');
   if(r.phase!=='LOBBY') throw new Error('Игра уже началась');
   if(r.players.some(x=>x.connected&&x.nickname.toLocaleLowerCase()===name.toLocaleLowerCase())) throw new Error('Имя уже занято');
   p={id:randomUUID(),token:randomUUID(),socketId,nickname:name,isHost:!r.players.some(x=>x.isHost),connected:true,score:0,correctCount:0,avgReactionMs:null,lastRoundPoints:0,joined:Date.now(),reactionTotal:0,answered:0};
   r.players.push(p);
  }
  const oldHost=r.players.find(x=>x.isHost);
  if(oldHost&&!oldHost.connected&&!oldHost.transfer){oldHost.isHost=false;p.isHost=true;}
  r.emptySince=null;this.emit(r);return {token:p.token,id:p.id};
 }
 private member(r:Room,socketId:string):Member {
  const p=r.players.find(x=>x.socketId===socketId&&x.connected);
  if(!p) throw new Error('Сначала войдите в комнату');return p;
 }
 private host(r:Room,socketId:string){const p=this.member(r,socketId);if(!p.isHost) throw new Error('Доступно ведущему');}
 disconnect(socketId:string){
  for(const r of this.rooms.values()){
   const p=r.players.find(x=>x.socketId===socketId);if(!p) continue;
   p.connected=false;p.socketId=null;
   if(!r.players.some(x=>x.connected)) r.emptySince=Date.now();
   if(p.isHost){
    const delay=r.phase==='LOBBY'?5000:15000;
    p.transfer=setTimeout(()=>{
     p.transfer=undefined;
     if(p.connected||!p.isHost) return;
     const next=r.players.filter(x=>x.connected).sort((a,b)=>a.joined-b.joined)[0];
     if(next){p.isHost=false;next.isHost=true;this.emit(r);}
    },delay);p.transfer.unref();
   }
   if(r.phase==='ROUND_ACTIVE'&&r.players.filter(x=>x.connected).length>0&&this.allAnswered(r)) this.finish(r);
   else this.emit(r);
  }
 }
 update(code:string,socketId:string,settings:Partial<Settings>){
  const r=this.get(code);this.host(r,socketId);if(r.phase!=='LOBBY') throw new Error('Настройки доступны в лобби');
  r.settings={...r.settings,...settings};this.emit(r);
 }
 async start(code:string,socketId:string){
  const r=this.get(code);this.host(r,socketId);if(r.phase!=='LOBBY') throw new Error('Игра уже запущена');
  r.phase=transition(r.phase,'LOADING');r.progress={loaded:0,total:r.settings.roundsCount,message:'Подготовка'};this.emit(r);
  try {
   r.questions=await this.music.prepare(r.settings,(loaded,total,message)=>{
    r.progress={loaded,total,message};this.notify(r.code,'loading:progress',r.progress);this.emit(r);
   });
   r.index=0;r.progress=null;this.begin(r);
  } catch(e){r.phase=transition(r.phase,'LOBBY');r.progress=null;this.emit(r);throw e;}
 }
 private begin(r:Room){
  r.phase=transition(r.phase,'ROUND_ACTIVE');r.picks=[];r.result=null;
  r.started=Date.now();r.ends=r.started+r.settings.roundDurationSec*1000;
  for(const p of r.players) p.lastRoundPoints=0;
  r.timer=setTimeout(()=>this.finish(r),r.ends-Date.now());
  this.notify(r.code,'round:started',{...this.snapshot(r.code).round,roundIndex:r.index,serverNowMs:Date.now()});this.emit(r);
 }
 private allAnswered(r:Room){return r.players.filter(p=>p.connected).every(p=>r.picks.some(x=>x.playerId===p.id));}
 answer(code:string,socketId:string,index:number,optionId:string){
  const r=this.get(code),p=this.member(r,socketId);
  if(r.phase!=='ROUND_ACTIVE'||index!==r.index||Date.now()>=r.ends) throw new Error('Раунд завершён');
  if(r.picks.some(x=>x.playerId===p.id)) throw new Error('Ответ уже принят');
  if(!r.questions[r.index].options.some(x=>x.id===optionId)) throw new Error('Неизвестный вариант');
  const reaction=Math.max(0,Math.min(r.ends-r.started,Date.now()-r.started));
  const correct=optionId===r.questions[r.index].correctId;
  p.lastRoundPoints=scoreAnswer(correct,reaction,r.ends-r.started);p.score+=p.lastRoundPoints;
  p.answered++;p.reactionTotal+=reaction;p.avgReactionMs=Math.round(p.reactionTotal/p.answered);
  if(correct) p.correctCount++;
  r.picks.push({playerId:p.id,nickname:p.nickname,optionId});
  this.notify(r.code,'round:player_picked',{roundIndex:r.index,pick:{...r.picks[r.picks.length-1],submittedAtMs:Date.now()},answeredCount:r.picks.length,totalConnectedPlayers:r.players.filter(x=>x.connected).length});
  if(this.allAnswered(r)) this.finish(r);else this.emit(r);
 }
 private finish(r:Room){
  if(r.phase!=='ROUND_ACTIVE') return;
  if(r.timer) clearTimeout(r.timer);
  r.phase=transition(r.phase,'ROUND_RESULT');
  const q=r.questions[r.index];
  r.result={correctOptionId:q.correctId,title:q.track.title,artist:q.track.artist,storeUrl:q.track.storeUrl,points:Object.fromEntries(r.players.map(p=>[p.id,p.lastRoundPoints]))};
  this.notify(r.code,'round:ended',{...r.result,roundIndex:r.index,picks:r.picks,leaderboard:this.snapshot(r.code).players});
  this.emit(r);
  r.timer=setTimeout(()=>{
   if(r.index+1>=r.settings.roundsCount){r.phase=transition(r.phase,'GAME_OVER');this.notify(r.code,'game:over',{leaderboard:this.snapshot(r.code).players,totalRounds:r.settings.roundsCount});this.emit(r);}
   else {r.index++;this.begin(r);}
  },this.resultMs);
 }
 again(code:string,socketId:string){
  const r=this.get(code);this.host(r,socketId);if(r.phase!=='GAME_OVER') throw new Error('Игра ещё не завершена');
  r.phase=transition(r.phase,'LOBBY');r.index=0;r.questions=[];r.picks=[];r.result=null;
  for(const p of r.players){p.score=0;p.correctCount=0;p.avgReactionMs=null;p.reactionTotal=0;p.answered=0;p.lastRoundPoints=0;}
  this.emit(r);
 }
}

