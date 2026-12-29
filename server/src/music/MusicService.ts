import type { Settings } from '../../../shared/game.js';
import { catalog } from './catalog.js';
import { buildQuestion, shuffle, type Question } from './questionBuilder.js';
import { normalizeTrackKey } from './normalizer.js';
import { synthesizeAsync } from './synthesisTask.js';
import { readManifest,readAudio,type AudioData } from './localLibrary.js';
import { discoverDeezer,trackMatchKey } from './providers/deezerCatalog.js';
export class MusicService {
 readonly audio=new Map<string,AudioData>();
 async prepare(settings:Settings,progress:(loaded:number,total:number,message:string)=>void):Promise<Question[]> {
  const manifest=process.env.MUSIC_LIBRARY_MANIFEST;
  const local=manifest?await readManifest(manifest,settings.theme):null;
  let pool=shuffle(local??catalog(settings.theme));
  if(process.env.DEEZER_METADATA==='1'){
   if(!local) throw new Error('Для игры с каталогом Deezer требуется библиотека разрешённых аудиофайлов');
   progress(0,1,'Поиск в каталоге Deezer');
   const discovered=await discoverDeezer(settings.theme);
   const matches=new Map(discovered.map(t=>[trackMatchKey(t),t]));
   pool=pool.flatMap(t=>{
    const match=matches.get(trackMatchKey(t));
    return match?[{...t,storeUrl:match.storeUrl}]:[];
   });
   if(pool.length<settings.roundsCount) throw new Error('Недостаточно локальных записей, совпавших с каталогом Deezer');
  }
  const files=new Map(local?.map(t=>[t.id,t.file]));
  const unique=new Set<string>();
  const candidates=pool.filter(t=>{const key=normalizeTrackKey(t.title);if(unique.has(key)) return false;unique.add(key);return true;});
  const queue=[...candidates]; const ready:typeof candidates=[];
  const concurrency=Math.max(1,Math.min(12,Number(process.env.MAX_PRELOAD_CONCURRENCY)||6));
  const reserveTarget=settings.roundsCount+20;
  progress(0,reserveTarget,'Подбор треков');
  while(queue.length && ready.length<reserveTarget){
   const batch=queue.splice(0,Math.min(concurrency,reserveTarget-ready.length));
   const prepared=await Promise.all(batch.map(async t=>{
    try {
     if(!this.audio.has(t.id)){
      await new Promise<void>(resolve=>setImmediate(resolve));
      if(manifest){
       const file=files.get(t.id);
       const data=file?await readAudio(file):null;
       if(!data) return null;
       this.audio.set(t.id,data);
      } else {
       const b=await synthesizeAsync(settings.theme,Number(t.id.split('_')[1]));
       if(b.length<=10000 || b[0]!==0xff || (b[1]&0xe0)!==0xe0) return null;
       this.audio.set(t.id,{bytes:b,mime:'audio/mpeg'});
      }
     }
     return t;
    } catch {return null;}
   }));
   for(const t of prepared) if(t) ready.push(t);
   progress(ready.length,reserveTarget,'Подготовка аудио и резерва');
  }
  const questions:Question[]=[];
  for(const t of ready){
   const q=buildQuestion(t,ready,settings.mode);
   if(q) questions.push(q);
   if(questions.length===settings.roundsCount) break;
  }
  if(questions.length!==settings.roundsCount) throw new Error('Недостаточно уникальных треков');
  return questions;
 }
}

