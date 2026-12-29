import express from 'express';
import { createServer } from 'node:http';
import { Server } from 'socket.io';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { RoomManager,lanAddress } from './room/RoomManager.js';
import { attachSockets } from './ws/socketHandler.js';
if(existsSync(resolve('.env'))) process.loadEnvFile(resolve('.env'));
const port=Number(process.env.PORT)||3000;
const app=express(),http=createServer(app),io=new Server(http);
const rooms=new RoomManager((code,state)=>io.to(code).emit('room:state_sync',state),port,4000,
 (code,event,payload)=>io.to(code).emit(event,payload));
attachSockets(io,rooms);
app.get('/api/audio/:trackId',(req,res)=>{
 const audio=rooms.music.audio.get(String(req.params.trackId));
 if(!audio){res.sendStatus(404);return;}
 const data=audio.bytes;
 res.set({'Content-Type':audio.mime,'Accept-Ranges':'bytes','Cache-Control':'public, max-age=3600'});
 const range=req.headers.range;
 if(range){
  const m=/^bytes=(\d*)-(\d*)$/.exec(range);
  let start=0,end=data.length-1;
  if(!m || (!m[1]&&!m[2])){res.status(416).set('Content-Range','bytes */'+data.length).end();return;}
  if(!m[1]){start=Math.max(0,data.length-Number(m[2]));}
  else {start=Number(m[1]);if(m[2]) end=Math.min(end,Number(m[2]));}
  if(!Number.isSafeInteger(start)||!Number.isSafeInteger(end)||start>end||start>=data.length){
   res.status(416).set('Content-Range','bytes */'+data.length).end();return;
  }
  res.status(206).set({'Content-Range':'bytes '+start+'-'+end+'/'+data.length,'Content-Length':String(end-start+1)}).end(data.subarray(start,end+1));return;
 }
 res.set('Content-Length',String(data.length)).end(data);
});
const dir=resolve('client-dist');
if(!existsSync(dir)) throw new Error('Сначала выполните npm run build');
app.use(express.static(dir));
app.get('/{*path}',(_req,res)=>res.sendFile(resolve(dir,'index.html')));
http.listen(port,process.env.HOST||'0.0.0.0',()=>{
 console.log('ПК: http://localhost:'+port);
 console.log('LAN: http://'+lanAddress()+':'+port);
});

