import type { Server,Socket } from 'socket.io';
import { z } from 'zod';
import { joinSchema,roomSchema,updateSchema,answerSchema,type Ack } from '../../../shared/game.js';
import { RoomManager } from '../room/RoomManager.js';
export function attachSockets(io:Server,rooms:RoomManager){
 io.on('connection',(socket:Socket)=>{
  const handle=(schema:z.ZodTypeAny,fn:(data:any)=>unknown)=>async(raw:unknown,ack?:(a:Ack)=>void)=>{
   try {const data=schema.parse(raw);const result=await fn(data);ack?.(result as Ack);}
   catch(e){const message=e instanceof Error?e.message:'Ошибка';ack?.({ok:false,error:message});socket.emit('room:error',{message});}
  };
  socket.on('room:create',handle(z.object({}),()=>{
   const code=rooms.create();socket.join(code);
   return {ok:true,roomCode:code,state:rooms.snapshot(code)};
  }));
  socket.on('room:watch',handle(roomSchema,({roomCode})=>{
   const code=roomCode.toUpperCase();const state=rooms.snapshot(code);socket.join(code);return {ok:true,state};
  }));
  socket.on('room:join',handle(joinSchema,({roomCode,nickname,playerId})=>{
   const code=roomCode.toUpperCase();const identity=rooms.join(code,nickname,playerId,socket.id);
   socket.join(code);return {ok:true,playerId:identity.token,selfId:identity.id,roomCode:code,state:rooms.snapshot(code)};
  }));
  socket.on('host:update_settings',handle(updateSchema,({roomCode,settings})=>{
   rooms.update(roomCode,socket.id,settings);return {ok:true,state:rooms.snapshot(roomCode)};
  }));
  socket.on('host:start_game',handle(roomSchema,async({roomCode})=>{
   await rooms.start(roomCode,socket.id);return {ok:true,state:rooms.snapshot(roomCode)};
  }));
  socket.on('host:play_again',handle(roomSchema,({roomCode})=>{
   rooms.again(roomCode,socket.id);return {ok:true,state:rooms.snapshot(roomCode)};
  }));
  socket.on('player:answer',handle(answerSchema,({roomCode,roundIndex,optionId})=>{
   rooms.answer(roomCode,socket.id,roundIndex,optionId);return {ok:true,state:rooms.snapshot(roomCode)};
  }));
  socket.on('disconnect',()=>rooms.disconnect(socket.id));
 });
}

