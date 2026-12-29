import { useEffect,useRef,useState } from 'react';
import type { State,Ack } from '../../shared/game.js';
import { socket,request } from './socket.js';
export function useRoom(board:boolean){
 const [state,setState]=useState<State|null>(null);
 const [connected,setConnected]=useState(false);
 const [error,setError]=useState('');
 const [playerToken,setToken]=useState('');
 const [selfId,setSelfId]=useState('');
 const codeRef=useRef('');
 const accept=(a:Ack)=>{
  if(!a.ok){setError(a.error);return false;}
  codeRef.current=a.state.roomCode;setState(a.state);setError('');return true;
 };
 useEffect(()=>{
  let alive=true;
  const onState=(s:State)=>{if(alive&&s.roomCode===codeRef.current) setState(s);};
  const onConnect=async()=>{
   setConnected(true);
   if(board){
    const old=sessionStorage.getItem('boardRoom');
    let a:Ack=old?await request('room:watch',{roomCode:old}):{ok:false,error:''};
    if(!a.ok) a=await request('room:create',{});
    if(alive&&accept(a)&&a.ok) sessionStorage.setItem('boardRoom',a.state.roomCode);
   } else {
    const code=new URLSearchParams(location.search).get('room')?.toUpperCase()||'';
    const raw=sessionStorage.getItem('player:'+code);
    if(raw){
     try {
      const session=JSON.parse(raw) as {nickname:string;token:string};
      const a=await request('room:join',{roomCode:code,nickname:session.nickname,playerId:session.token});
      if(alive&&accept(a)&&a.ok){setToken(session.token);setSelfId(a.selfId||'');}
      else if(alive) sessionStorage.removeItem('player:'+code);
     } catch {sessionStorage.removeItem('player:'+code);}
    }
   }
  };
  const onDisconnect=()=>setConnected(false);
  socket.on('room:state_sync',onState);socket.on('connect',onConnect);socket.on('disconnect',onDisconnect);socket.connect();
  return ()=>{alive=false;socket.off('room:state_sync',onState);socket.off('connect',onConnect);socket.off('disconnect',onDisconnect);socket.disconnect();};
 },[board]);
 async function join(code:string,nickname:string){
  const a=await request('room:join',{roomCode:code.toUpperCase(),nickname});
  if(accept(a)&&a.ok&&a.playerId){
   sessionStorage.setItem('player:'+a.state.roomCode,JSON.stringify({nickname,token:a.playerId}));
   setToken(a.playerId);
   setSelfId(a.selfId||'');
   if(!board) history.replaceState(null,'','/play?room='+a.state.roomCode);
  }
 }
 async function action(event:string,data:object={}){
  const a=await request(event,{roomCode:codeRef.current,...data});accept(a);return a;
 }
 return {state,connected,error,setError,playerToken,selfId,join,action};
}
export function useRemaining(s:State|null){
 const [now,setNow]=useState(Date.now());
 const offset=useRef(0);
 useEffect(()=>{if(s) offset.current=s.serverNowMs-Date.now();},[s]);
 useEffect(()=>{const t=setInterval(()=>setNow(Date.now()),100);return ()=>clearInterval(t);},[]);
 return s?.round?Math.max(0,s.round.endsAtMs-(now+offset.current)):0;
}

