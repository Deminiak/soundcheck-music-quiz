import type { Phase } from '../../../shared/game.js';
const allowed:Record<Phase,Phase[]> = {
 LOBBY:['LOADING'],LOADING:['ROUND_ACTIVE','LOBBY'],ROUND_ACTIVE:['ROUND_RESULT'],
 ROUND_RESULT:['ROUND_ACTIVE','GAME_OVER'],GAME_OVER:['LOBBY']
};
export function transition(from:Phase,to:Phase):Phase {
 if(!allowed[from].includes(to)) throw new Error('Недопустимый переход '+from+' → '+to);
 return to;
}

