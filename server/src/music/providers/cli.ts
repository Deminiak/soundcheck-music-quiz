import { searchMetadata } from './metadata.js';
import { existsSync } from 'node:fs';
if(existsSync('.env')) process.loadEnvFile('.env');
const term=process.argv[2]||'русские хиты';
const country=process.argv[3]||'RU';
console.log(JSON.stringify(await searchMetadata(term,country,process.env.LASTFM_API_KEY),null,2));

