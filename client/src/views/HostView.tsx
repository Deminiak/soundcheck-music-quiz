import { useEffect,useRef,useState } from 'react';
import { Shell,JoinCard,Leaderboard,Timer } from '../components.js';
import { useRoom,useRemaining } from '../useRoom.js';
import { themeLabels } from '../../../shared/game.js';
import { createLocalPlayback } from '../localPlayback.js';
import type { PlaybackController } from '../playback.types.js';
export function HostView(){
 const {state,connected,error}=useRoom(true);
 const ms=useRemaining(state);
 const playback=useRef<PlaybackController|null>(null);
 const [unlocked,setUnlocked]=useState(false);
 const [audioError,setAudioError]=useState(false);
 const [playing,setPlaying]=useState(false);
 const phase=state?.phase, url=state?.round?.audioUrl;
 useEffect(()=>{
  const controller=createLocalPlayback(status=>{
   setPlaying(status==='playing');
   setAudioError(status==='error');
  });
  playback.current=controller;
  return ()=>{controller.dispose();playback.current=null;};
 },[]);
 function play(){
  const controller=playback.current;if(!controller||!url) return;
  setAudioError(false);
  controller.play({trackId:url.split('/').pop()!,roundIndex:state?.round?.index??0})
   .catch(()=>{setPlaying(false);setAudioError(true);});
 }
 async function unlock(){
  const controller=playback.current;if(!controller) return;
  try {
   await controller.unlock();
   setUnlocked(true);setAudioError(false);
   if(phase==='ROUND_ACTIVE') play();
  } catch {setAudioError(true);}
 }
 useEffect(()=>{
  const controller=playback.current;if(!controller) return;
  if(phase==='ROUND_ACTIVE'&&unlocked&&url){
   setAudioError(false);
   controller.play({trackId:url.split('/').pop()!,roundIndex:state?.round?.index??0})
    .catch(()=>{setPlaying(false);setAudioError(true);});
  } else {controller.pause();setPlaying(false);}
 },[phase,url,unlocked,state?.round?.index]);
 const connectedPlayers=state?.players.filter(p=>p.connected)??[];
 return <Shell>
  <main className="board">
   <div className="board-top"><span className="eyebrow"><span className="tiny-line"/> Экран ведущего</span><span className="connection"><i className={connected?'online':'offline'}/>{connected?'На связи':'Подключение'}</span></div>
   {!state?<div className="panel"><h2>Подключаем комнату</h2><p>{error||'Подождите немного…'}</p></div>:<>
    {!unlocked&&<div className="audio-banner"><span>◖))</span><div><strong>Включите звук на этом экране</strong><small>Разрешите воспроизведение перед началом игры.</small></div><button onClick={unlock}>Включить звук</button></div>}
    {phase==='LOBBY'&&<>
     <p className="muted">{state.library==='original'?'Демонстрационный каталог · оригинальные синтезированные композиции':'Локальный аудиокаталог'}</p>
     <section className="hero"><div className="hero-copy"><div className="pill"><span className="status-dot"/> Лобби открыто</div><h1>Музыкальный<br/><em>квиз</em></h1><p>Подключайтесь с телефона, выбирайте ответы и соревнуйтесь в музыке.</p></div><div className="record-art" aria-hidden="true"><div className="record-center"><span>♫</span></div></div></section>
     <div className="lobby-grid"><JoinCard state={state}/><section className="panel players-panel"><div className="section-heading"><div><span className="eyebrow">Участники</span><h2>Игроки</h2></div><span className="count">{connectedPlayers.length}</span></div>
      {state.players.length?<div className="chips">{state.players.map(p=><span className={'chip '+(!p.connected?'dim':'')} key={p.id}>{p.nickname}{p.isHost&&<small>Ведущий</small>}</span>)}</div>:<p className="muted">Ожидаем подключения игроков по QR-коду.</p>}
     </section></div>
     <section className="panel settings-summary"><div><span className="eyebrow">Параметры игры</span><h2>Настройки</h2></div><div className="summary-tags"><span>{themeLabels[state.settings.theme]}</span><span>{state.settings.mode==='GUESS_ARTIST'?'Исполнитель':'Трек'}</span><span>{state.settings.roundDurationSec} с</span><span>{state.settings.roundsCount} раундов</span></div><p className="muted">Настройки и запуск доступны ведущему на телефоне.</p></section>
    </>}
    {phase==='LOADING'&&<section className="panel loading"><span className="eyebrow">Подготовка</span><h1>Загружаем музыку</h1><p>{state.progress?.message}</p><div className="timer-track"><div style={{width:(state.progress?state.progress.loaded/state.progress.total*100:0)+'%'}}/></div><p>{state.progress?.loaded} / {state.progress?.total}</p></section>}
    {(phase==='ROUND_ACTIVE'||phase==='ROUND_RESULT')&&state.round&&<div className="game-grid">
     <section className="panel round-panel"><div className="round-header"><span className="eyebrow">Раунд {state.round.index+1} / {state.round.total}</span><Timer ms={ms} duration={state.round.durationMs}/></div>
      <h1 className="question-title">{state.round.mode==='GUESS_ARTIST'?'Угадай исполнителя':'Угадай трек'}</h1>
      <div className="audio-strip"><div className={'wave '+(playing?'moving':'')}>{Array.from({length:24},(_,i)=><i key={i} style={{height:(12+(i*17%30))+'px',animationDelay:(i%7)*0.07+'s'}}/>)}</div><span>{audioError?'Ошибка звука':playing?'Воспроизведение':'Пауза'}</span>{phase==='ROUND_ACTIVE'&&<button className="text-button" onClick={()=>unlocked?play():unlock()}>▶ Повторить</button>}</div>
      <div className="answers">{state.round.options.map((o,i)=><div className={'answer '+(state.result?.correctOptionId===o.id?'correct':'')} key={o.id}><span className="letter">{'ABCD'[i]}</span><strong>{o.label}</strong><div className="pick-chips">{state.picks.filter(p=>p.optionId===o.id).map(p=><small key={p.playerId}>{p.nickname}</small>)}</div></div>)}</div>
      {state.result&&<div className="result-line"><span className="eyebrow">Верный ответ</span><h2>{state.result.title}</h2><p>{state.result.artist}</p>{state.result.storeUrl&&<a href={state.result.storeUrl} target="_blank" rel="noreferrer">Открыть в Deezer ↗</a>}</div>}
     </section>
     <aside className="panel scoreboard"><span className="eyebrow">В реальном времени</span><h2>Рейтинг</h2><p className="muted">Ответили {state.picks.length} из {connectedPlayers.length}</p><Leaderboard players={state.players}/></aside>
    </div>}
    {phase==='GAME_OVER'&&<section className="panel final"><span className="eyebrow">Игра завершена</span><h1>Финальный рейтинг</h1><div className="podium">{state.players.slice(0,3).map((p,i)=><div key={p.id}><span>0{i+1}</span><strong>{p.nickname}</strong><small>{p.score} очков</small></div>)}</div><Leaderboard players={state.players}/><div className="stats">{state.players.map(p=><span key={p.id}>{p.nickname} · {p.correctCount} верных · {p.avgReactionMs===null?'—':(p.avgReactionMs/1000).toFixed(1)+' с'}</span>)}</div><p className="muted">Ведущий может начать новую игру на телефоне.</p></section>}
   </>}
  </main>
 </Shell>;
}

