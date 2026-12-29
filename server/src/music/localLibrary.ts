import { readFile } from 'node:fs/promises';
import { dirname,resolve,extname } from 'node:path';
import { createHash } from 'node:crypto';
import { z } from 'zod';
import { themes,type Theme } from '../../../shared/game.js';
import type { Track } from './questionBuilder.js';
export interface AudioData { bytes:Buffer; mime:string }
const manifestSchema=z.array(z.object({
 title:z.string().min(1),artist:z.string().min(1),file:z.string().min(1),
 themes:z.array(z.enum(themes)).min(1)
}));
export interface LocalTrack extends Track { file:string }
export async function readManifest(path:string,theme:Theme):Promise<LocalTrack[]> {
 const full=resolve(path);
 const entries=manifestSchema.parse(JSON.parse(await readFile(full,'utf8')));
 return entries.filter(e=>e.themes.includes(theme)).map(e=>({
  id:'local_'+createHash('sha256').update(full+'\0'+e.file).digest('hex').slice(0,24),
  title:e.title,artist:e.artist,file:resolve(dirname(full),e.file)
 }));
}
export async function readAudio(file:string):Promise<AudioData|null>{
 try {
  const b=await readFile(file);
  if(b.length<=10000) return null;
  const ext=extname(file).toLowerCase();
  if(ext==='.mp3'&&(b.toString('ascii',0,3)==='ID3'||(b[0]===0xff&&(b[1]&0xe0)===0xe0))) return {bytes:b,mime:'audio/mpeg'};
  if((ext==='.m4a'||ext==='.mp4')&&b.toString('ascii',4,8)==='ftyp') return {bytes:b,mime:'audio/mp4'};
  if(ext==='.wav'&&b.toString('ascii',0,4)==='RIFF'&&b.toString('ascii',8,12)==='WAVE') return {bytes:b,mime:'audio/wav'};
  return null;
 } catch {return null;}
}

