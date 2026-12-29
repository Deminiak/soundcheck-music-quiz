import { themeIndex } from './catalog.js';
import type { Theme } from '../../../shared/game.js';
const rate=22050;
export function synthesize(theme:Theme,index:number):Buffer {
 const seconds=21, count=rate*seconds, pcm=Buffer.alloc(count*2), beat=60/(92+themeIndex[theme]*5+(index%7)*2);
 let seed=(index+1)*7919+(themeIndex[theme]+1)*104729;
 const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
 const scale=[0,2,3,5,7,8,10], root=48+(index%9);
 const notes=Array.from({length:Math.ceil(seconds/beat*2)+1},()=>Math.floor(rand()*7));
 const chords=Array.from({length:16},()=>Math.floor(rand()*4));
 const progression=[0,3,4,5];
 for(let i=0;i<count;i++){
  const t=i/rate, b=t/beat, step=Math.floor(b*2), local=(b*2-step)*beat/2;
  const degree=notes[step], midi=root+scale[degree]+12;
  const f=440*Math.pow(2,(midi-69)/12), phase=2*Math.PI*f*local;
  const env=Math.min(1,local*100)*Math.exp(-local*6);
  const chord=progression[chords[Math.floor(b/4)%16]], bassMidi=root+scale[chord]-12;
  const bf=440*Math.pow(2,(bassMidi-69)/12), bt=(b%1)*beat;
  const bass=Math.sin(2*Math.PI*bf*bt)*Math.min(1,bt*70)*Math.exp(-bt*3);
  const kick=Math.sin(2*Math.PI*(55*bt+35*(1-Math.exp(-bt*30))/30))*Math.exp(-bt*20);
  const lead=(Math.sin(phase)+0.23*Math.sin(phase*2+index*0.1)+0.09*Math.sin(phase*3))*env;
  const fade=Math.min(1,t*20,(seconds-t)*3);
  const value=(lead*0.38+bass*0.25+kick*0.17)*fade;
  pcm.writeInt16LE(Math.round(Math.max(-1,Math.min(1,value))*30000),i*2);
 }
 const h=Buffer.alloc(44);
 h.write('RIFF',0); h.writeUInt32LE(36+pcm.length,4); h.write('WAVEfmt ',8);
 h.writeUInt32LE(16,16);h.writeUInt16LE(1,20);h.writeUInt16LE(1,22);
 h.writeUInt32LE(rate,24);h.writeUInt32LE(rate*2,28);h.writeUInt16LE(2,32);h.writeUInt16LE(16,34);
 h.write('data',36);h.writeUInt32LE(pcm.length,40);
 return Buffer.concat([h,pcm]);
}

