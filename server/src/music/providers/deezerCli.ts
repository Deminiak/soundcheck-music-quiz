import { themes,type Theme } from '../../../../shared/game.js';
import { discoverDeezer } from './deezerCatalog.js';
import { buildQuestion } from '../questionBuilder.js';
const theme=(process.argv[2]||'russian_hits') as Theme;
if(!themes.includes(theme)) throw new Error('Темы: '+themes.join(', '));
const tracks=await discoverDeezer(theme);
const questions=tracks.slice(0,30).flatMap(t=>{
 const q=buildQuestion(t,tracks,'GUESS_ARTIST');
 return q?[q]:[];
});
console.log(JSON.stringify({theme,source:'Deezer',audioIncluded:false,questions},null,2));
