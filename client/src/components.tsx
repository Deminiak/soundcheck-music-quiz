import { QRCodeSVG } from 'qrcode.react';
import type { Player,State } from '../../shared/game.js';
export function Brand(){
 return <div className="brand"><span className="brand-mark" aria-hidden="true"><i/><i/><i/><i/><i/></span><span>Soundcheck</span><span className="brand-tag">QUIZ</span></div>;
}
export function Shell({children}:{children:React.ReactNode}){
 return <div className="shell"><header className="topbar"><Brand/><span className="top-status"><span className="status-dot"/> Локальная игра</span></header>{children}</div>;
}
export function JoinCard({state}:{state:State}){
 const url=state.joinBase+'/play?room='+state.roomCode;
 const [copied,setCopied]=React.useState(false);
 async function copy(){try{await navigator.clipboard.writeText(url);setCopied(true);setTimeout(()=>setCopied(false),1800);}catch{window.prompt('Ссылка для входа',url);}}
 return <section className="panel join-card"><div className="qr"><QRCodeSVG value={url} size={132} marginSize={1}/></div><div className="join-info"><span className="eyebrow">Вход в комнату</span><strong className="room-code">{state.roomCode}</strong><button className="text-button" onClick={copy}>{copied?'Скопировано':'Скопировать ссылку'} <span>↗</span></button></div></section>;
}
export function Leaderboard({players}:{players:Player[]}){
 return <div className="leader-list">{players.length?players.map((p,i)=><div className="leader-row" key={p.id}><span className="rank">{String(i+1).padStart(2,'0')}</span><span className="leader-name">{p.nickname}{p.isHost&&<small>Ведущий</small>}</span><strong>{p.score.toLocaleString('ru-RU')}</strong></div>):<p className="muted">Игроки появятся после входа.</p>}</div>;
}
export function Timer({ms,duration}:{ms:number;duration:number}){
 return <div className="timer"><span className="timer-number">{Math.ceil(ms/1000)}<small> с</small></span><div className="timer-track"><div style={{width:Math.min(100,ms/duration*100)+'%'}}/></div></div>;
}
import React from 'react';

