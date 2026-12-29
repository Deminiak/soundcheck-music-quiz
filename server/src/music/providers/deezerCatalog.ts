import { z } from 'zod';
import type { Theme } from '../../../../shared/game.js';
import { normalizeArtistKey,normalizeTrackKey } from '../normalizer.js';
import type { Track } from '../questionBuilder.js';
const terms:Record<Theme,string[]> = {
 russian_hits:['русские хиты','популярные русские песни'],
 russian_pop_rap:['русский поп','русский рэп'],
 russian_rock:['русский рок'],
 world_pop:['world pop hits','pop hits'],
 hip_hop_rnb:['hip hop hits','rnb hits'],
 rock_indie:['rock hits','indie rock'],
 electronic_dance:['dance hits','electronic hits'],
 eighties_nineties:['80s hits','90s hits']
};
const responseSchema=z.object({
 data:z.array(z.object({id:z.number().int().positive(),title:z.string(),
  artist:z.object({name:z.string()}),rank:z.number().optional()})).optional(),
 error:z.unknown().optional()
});
export interface DeezerTrack extends Track { storeUrl:string; rank:number }
export function parseDeezerCatalog(value:unknown):DeezerTrack[]{
 const parsed=responseSchema.parse(value);
 if(parsed.error||!parsed.data) throw new Error('Deezer вернул ошибку каталога');
 return parsed.data.filter(t=>normalizeArtistKey(t.artist.name)&&normalizeTrackKey(t.title))
 .map(t=>({id:'deezer_'+t.id,title:t.title,artist:t.artist.name,rank:t.rank??0,
  storeUrl:'https://www.deezer.com/track/'+t.id}));
}
export function trackMatchKey(t:{title:string;artist:string}):string {
 return normalizeArtistKey(t.artist)+'\0'+normalizeTrackKey(t.title);
}
export async function discoverDeezer(theme:Theme):Promise<DeezerTrack[]> {
 const results=await Promise.allSettled(terms[theme].map(async term=>{
  const url=new URL('https://api.deezer.com/search');
  url.search=new URLSearchParams({q:term,limit:'100'}).toString();
  const res=await fetch(url,{signal:AbortSignal.timeout(8000)});
  if(!res.ok) throw new Error('HTTP '+res.status);
  return parseDeezerCatalog(await res.json());
 }));
 const successful=results.filter((r):r is PromiseFulfilledResult<DeezerTrack[]>=>r.status==='fulfilled');
 if(!successful.length) throw new Error('Каталог Deezer недоступен');
 const unique=new Map<string,DeezerTrack>();
 for(const track of successful.flatMap(r=>r.value)){
  const key=trackMatchKey(track);
  if(!unique.has(key)||unique.get(key)!.rank<track.rank) unique.set(key,track);
 }
 return [...unique.values()].sort((a,b)=>b.rank-a.rank);
}
