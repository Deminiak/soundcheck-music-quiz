import { z } from 'zod';
// Catalog metadata only. Audio is supplied separately by the operator.
export interface Metadata { title:string; artist:string }
const itunes=z.object({results:z.array(z.object({trackName:z.string().optional(),artistName:z.string().optional()}))});
const deezer=z.object({data:z.array(z.object({title:z.string(),artist:z.object({name:z.string()})}))});
const lastfm=z.object({tracks:z.object({track:z.array(z.object({name:z.string(),artist:z.object({name:z.string()})}))})});
async function json(url:URL):Promise<unknown>{
 const r=await fetch(url,{signal:AbortSignal.timeout(8000)});
 if(!r.ok) throw new Error('HTTP '+r.status);
 return r.json();
}
export async function searchMetadata(term:string,country='US',lastfmKey=''):Promise<Metadata[]>{
 const it=new URL('https://itunes.apple.com/search');
 it.search=new URLSearchParams({term,media:'music',entity:'song',limit:'50',country}).toString();
 const dz=new URL('https://api.deezer.com/search');
 dz.search=new URLSearchParams({q:term,limit:'50'}).toString();
 const jobs:Promise<Metadata[]>[]=[
  json(it).then(v=>itunes.parse(v).results.flatMap(t=>t.trackName&&t.artistName?[{title:t.trackName,artist:t.artistName}]:[])),
  json(dz).then(v=>deezer.parse(v).data.map(t=>({title:t.title,artist:t.artist.name})))
 ];
 if(lastfmKey){
  const lf=new URL('https://ws.audioscrobbler.com/2.0/');
  lf.search=new URLSearchParams({method:'tag.getTopTracks',tag:term,api_key:lastfmKey,format:'json',limit:'50'}).toString();
  jobs.push(json(lf).then(v=>lastfm.parse(v).tracks.track.map(t=>({title:t.name,artist:t.artist.name}))));
 }
 return (await Promise.allSettled(jobs)).flatMap(r=>r.status==='fulfilled'?r.value:[]);
}

