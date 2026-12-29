import { io } from 'socket.io-client';
import type { Ack } from '../../shared/game.js';
export const socket=io({autoConnect:false});
export function request(event:string,data:object):Promise<Ack>{
 return new Promise(resolve=>{
  if(!socket.connected){resolve({ok:false,error:'Нет соединения'});return;}
  socket.timeout(event==='host:start_game'?120000:15000).emit(event,data,(err:Error|null,reply:Ack)=>{
   resolve(err?{ok:false,error:'Сервер не ответил'}:reply);
  });
 });
}

