import { Worker } from 'node:worker_threads';
import type { Theme } from '../../../shared/game.js';
export function synthesizeAsync(theme:Theme,index:number):Promise<Buffer>{
 return new Promise((resolve,reject)=>{
  const worker=new Worker(new URL('./synthesisWorker.js',import.meta.url),{workerData:{theme,index}});
  worker.once('message',(data:Uint8Array)=>resolve(Buffer.from(data)));
  worker.once('error',reject);
  worker.once('exit',code=>{if(code!==0) reject(new Error('Ошибка синтеза аудио'));});
 });
}
