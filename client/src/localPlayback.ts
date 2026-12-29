import type { PlaybackController, PlaybackStatus } from './playback.types.js';
export function createLocalPlayback(onStatus:(status:PlaybackStatus)=>void):PlaybackController {
  const audio=new Audio();
  audio.preload='none';
  audio.onplaying=()=>onStatus('playing');
  audio.onpause=()=>onStatus('idle');
  audio.onerror=()=>onStatus('error');
  return {
    async unlock(){
      audio.src='/silence.wav';
      await audio.play();
      audio.pause();
    },
    async play(request){
      audio.src='/api/audio/'+encodeURIComponent(request.trackId);
      await audio.play();
    },
    pause(){audio.pause();onStatus('idle');},
    dispose(){
      audio.pause();
      audio.removeAttribute('src');
      audio.load();
      audio.onplaying=null;audio.onpause=null;audio.onerror=null;
    }
  };
}
