import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeArtistKey as artist,normalizeTrackKey as track } from '../src/music/normalizer.js';
import { buildQuestion } from '../src/music/questionBuilder.js';
import { catalog } from '../src/music/catalog.js';
import { themes } from '../../shared/game.js';
import { parseDeezerCatalog,trackMatchKey } from '../src/music/providers/deezerCatalog.js';
test('Deezer catalog retains identifiers and links without audio URLs',()=>{
 const [t]=parseDeezerCatalog({data:[{id:123,title:'Всё',artist:{name:'Ёлка'},preview:'ignored',rank:42}]});
 assert.equal(t.id,'deezer_123');
 assert.equal(t.storeUrl,'https://www.deezer.com/track/123');
 assert.equal(trackMatchKey(t),trackMatchKey({title:'Все',artist:'Елка'}));
 assert.equal('preview' in t,false);
 assert.throws(()=>parseDeezerCatalog({error:{message:'unavailable'}}));
});
test('artist and track normalization handles Cyrillic, versions and collaborations',()=>{
 for(const [a,b] of [['Баста & Гуф','баста'],['БАСТА feat. Смоки Мо','баста'],['Алёна Швец (Acoustic)','алена швец'],['The Weeknd feat. Daft Punk','the weeknd'],['Ёлка (feat. Друг)','елка']]) assert.equal(artist(a),b);
 assert.equal(track('Всё — Remastered 2020'),'все');
 assert.equal(track('Песня (Acoustic)'),'песня');
});
test('builder rejects insufficient unique candidates',()=>{
 const t={id:'a',title:'Песня',artist:'Ёлка'};
 assert.equal(buildQuestion(t,[t,{id:'b',title:'Другая',artist:'Елка & Друг'}],'GUESS_SONG'),null);
});
test('at least 50 questions per theme and mode have distinct artists and titles',()=>{
 for(const theme of themes){
  const pool=catalog(theme);
  assert.ok(pool.length>=50);
  for(const mode of ['GUESS_ARTIST','GUESS_SONG'] as const) for(const target of pool.slice(0,55)){
   const q=buildQuestion(target,pool,mode);assert.ok(q);
   assert.equal(q.options.length,4);
   const normalize=mode==='GUESS_ARTIST'?artist:track;
   assert.equal(new Set(q.options.map(o=>normalize(o.label))).size,4);
   assert.ok(q.options.some(o=>o.id===q.correctId));
   if(mode==='GUESS_SONG'){
    const byTitle=new Map(pool.map(t=>[track(t.title),t]));
    assert.equal(new Set(q.options.map(o=>artist(byTitle.get(track(o.label))!.artist))).size,4);
   }
  }
 }
});

