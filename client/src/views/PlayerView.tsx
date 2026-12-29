import { useState } from 'react';
import { useRoom,useRemaining } from '../useRoom.js';
import { Brand,Timer } from '../components.js';
import { themes,themeLabels,type Settings } from '../../../shared/game.js';
export function PlayerView(){
 const {state,connected,error,setError,playerToken,selfId,join,action}=useRoom(false);
 const [code,setCode]=useState(new URLSearchParams(location.search).get('room')?.toUpperCase()||'');
 const [nickname,setNickname]=useState('');
 const [busy,setBusy]=useState(false);
 const ms=useRemaining(state);
 const me=state?.players.find(p=>p.id===selfId);
 const picked=state?.picks.find(p=>p.playerId===selfId);
 async function doAction(event:string,data:object={}){setBusy(true);try{await action(event,data);}finally{setBusy(false);}}
 async function update(settings:Partial<Settings>){await doAction('host:update_settings',{settings});}
 if(state?.phase==='ROUND_ACTIVE'&&state.round&&playerToken){
  return <main className="mobile-round"><Timer ms={ms} duration={state.round.durationMs}/><div className="mobile-answers">{state.round.options.map((o,i)=><button key={o.id} className={picked?.optionId===o.id?'selected':''} disabled={!!picked||busy||!connected} onClick={()=>doAction('player:answer',{roundIndex:state.round!.index,optionId:o.id})}><span>{'ABCD'[i]}</span>{o.label}</button>)}</div>{(picked||error)&&<p className="mobile-note">{error||'Ответ отправлен'}</p>}</main>;
 }
 return <main className="phone"><Brand/>
  {!playerToken?<section className="panel phone-panel"><span className="eyebrow">Вход в игру</span><h1>Ваше имя</h1><form onSubmit={async e=>{e.preventDefault();await join(code.trim(),nickname.trim());}}>
   <label>Код комнаты<input value={code} onChange={e=>setCode(e.target.value.toUpperCase())} maxLength={6} required minLength={6}/></label>
   <label>Никнейм<input value={nickname} onChange={e=>setNickname(e.target.value)} maxLength={20} required placeholder="Как вас назвать?"/></label>
   <button className="primary" disabled={!connected}>Войти в комнату</button>
  </form></section>:<section className="panel phone-panel">
   <span className="eyebrow">Комната {state?.roomCode}</span>
   {state?.phase==='LOBBY'&&<><h1>Вы в игре!</h1><p className="muted">Смотрите на экран ведущего.</p>
    {me?.isHost&&<div className="host-controls"><h2>Настройки ведущего</h2>
     <label>Режим<select value={state.settings.mode} disabled={busy} onChange={e=>update({mode:e.target.value as Settings['mode']})}><option value="GUESS_ARTIST">Угадай исполнителя</option><option value="GUESS_SONG">Угадай трек</option></select></label>
     <label>Тема<select value={state.settings.theme} disabled={busy} onChange={e=>update({theme:e.target.value as Settings['theme']})}>{themes.map(t=><option key={t} value={t}>{themeLabels[t]}</option>)}</select></label>
     <label>Время раунда<select value={state.settings.roundDurationSec} disabled={busy} onChange={e=>update({roundDurationSec:Number(e.target.value) as Settings['roundDurationSec']})}>{[5,10,15,20].map(n=><option key={n} value={n}>{n} с</option>)}</select></label>
     <label>Раунды<select value={state.settings.roundsCount} disabled={busy} onChange={e=>update({roundsCount:Number(e.target.value) as Settings['roundsCount']})}>{[10,15,30].map(n=><option key={n} value={n}>{n}</option>)}</select></label>
     <button className="primary" disabled={busy||!connected} onClick={()=>doAction('host:start_game')}>Начать игру</button>
    </div>}
   </>}
   {state?.phase==='LOADING'&&<><h1>Загрузка</h1><p>{state.progress?.loaded} / {state.progress?.total}</p></>}
   {state?.phase==='ROUND_RESULT'&&<><h1>Итог раунда</h1><p>{state.result?.title} · {state.result?.artist}</p><strong>+{me?.lastRoundPoints??0} очков</strong></>}
   {state?.phase==='GAME_OVER'&&<><h1>Игра окончена</h1><p>Ваш счёт: {me?.score??0}</p>{me?.isHost&&<button className="primary" disabled={busy} onClick={()=>doAction('host:play_again')}>Играть снова</button>}</>}
  </section>}
  {error&&<p className="error">{error}</p>}{!connected&&<p className="muted">Восстанавливаем соединение…</p>}
 </main>;
}

