export function scoreAnswer(correct:boolean,reactionMs:number,durationMs:number):number {
 if(!correct || durationMs<=0) return 0;
 const speedFactor=Math.max(0,Math.min(1,1-reactionMs/durationMs));
 return Math.round(250+750*speedFactor);
}
export function rankPlayers<T extends {score:number;correctCount:number;avgReactionMs:number|null}>(players:T[]):T[]{
 return [...players].sort((a,b)=>b.score-a.score || b.correctCount-a.correctCount || (a.avgReactionMs??Infinity)-(b.avgReactionMs??Infinity));
}

