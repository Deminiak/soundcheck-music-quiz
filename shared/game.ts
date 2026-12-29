import { z } from 'zod';
export const themes = ['russian_hits','russian_pop_rap','russian_rock','world_pop','hip_hop_rnb','rock_indie','electronic_dance','eighties_nineties'] as const;
export type Theme = typeof themes[number];
export const themeLabels: Record<Theme,string> = {
 russian_hits:'Русские хиты', russian_pop_rap:'Русский поп и рэп', russian_rock:'Русский рок',
 world_pop:'Мировой поп', hip_hop_rnb:'Хип-хоп и R&B', rock_indie:'Рок и инди',
 electronic_dance:'Электроника', eighties_nineties:'80-е и 90-е'
};
export const settingsSchema = z.object({
 mode:z.enum(['GUESS_ARTIST','GUESS_SONG']), theme:z.enum(themes),
 roundDurationSec:z.union([z.literal(5),z.literal(10),z.literal(15),z.literal(20)]),
 roundsCount:z.union([z.literal(10),z.literal(15),z.literal(30)])
});
export type Settings = z.infer<typeof settingsSchema>;
export const defaultSettings: Settings = {mode:'GUESS_ARTIST',theme:'russian_hits',roundDurationSec:15,roundsCount:10};
export type Phase = 'LOBBY'|'LOADING'|'ROUND_ACTIVE'|'ROUND_RESULT'|'GAME_OVER';
export interface Player { id:string; nickname:string; isHost:boolean; connected:boolean; score:number; correctCount:number; avgReactionMs:number|null; lastRoundPoints:number }
export interface Option { id:string; label:string }
export interface Round { index:number; total:number; mode:Settings['mode']; audioUrl:string; options:Option[]; startedAtMs:number; endsAtMs:number; durationMs:number }
export interface Pick {playerId:string; nickname:string; optionId:string}
export interface Result {correctOptionId:string; title:string; artist:string; points:Record<string,number>; storeUrl?:string}
export interface State {roomCode:string; phase:Phase; settings:Settings; players:Player[]; round:Round|null; picks:Pick[]; result:Result|null; progress:{loaded:number;total:number;message:string}|null; serverNowMs:number; joinBase:string; library:'original'|'local'}
export type Ack = {ok:true; playerId?:string; selfId?:string; roomCode?:string; state:State}|{ok:false; error:string};
export const joinSchema = z.object({roomCode:z.string().length(6),nickname:z.string().trim().min(1).max(20),playerId:z.string().uuid().optional()});
export const roomSchema = z.object({roomCode:z.string().length(6)});
export const answerSchema = roomSchema.extend({roundIndex:z.number().int().nonnegative(),optionId:z.string()});
export const updateSchema = roomSchema.extend({settings:settingsSchema.partial()});
