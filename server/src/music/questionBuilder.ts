import type { Settings } from '../../../shared/game.js';
import { normalizeArtistKey, normalizeTrackKey,primaryArtistName } from './normalizer.js';
export interface Track { id:string; title:string; artist:string; storeUrl?:string }
export interface Question { track:Track; options:{id:string;label:string}[]; correctId:string }
export function shuffle<T>(input: readonly T[], random:()=>number = Math.random): T[] {
 const a=[...input];
 for(let i=a.length-1;i>0;i--){const j=Math.floor(random()*(i+1)); [a[i],a[j]]=[a[j],a[i]];}
 return a;
}
export function buildQuestion(target:Track,pool:Track[],mode:Settings['mode'], random:()=>number=Math.random):Question|null {
 const artists=new Set([normalizeArtistKey(target.artist)]);
 const titles=new Set([normalizeTrackKey(target.title)]);
 if(artists.has('') || titles.has('')) return null;
 const chosen=[target];
 for(const t of shuffle(pool,random)){
  const a=normalizeArtistKey(t.artist), title=normalizeTrackKey(t.title);
  if(!a || !title || artists.has(a) || (mode==='GUESS_SONG' && titles.has(title))) continue;
  artists.add(a); titles.add(title); chosen.push(t);
  if(chosen.length===4) break;
 }
 if(chosen.length!==4) return null;
 let correctId='';
 const options=shuffle(chosen,random).map((t,i)=>{
  const id='opt_'+i; if(t===target) correctId=id;
  return {id,label:mode==='GUESS_ARTIST'?primaryArtistName(t.artist):t.title};
 });
 return {track:target,options,correctId};
}

