export function primaryArtistName(raw:string):string {
 return raw.replace(/\((?:feat\.?|ft\.?|with|remix|prod\.?|edit|version|live|acoustic)[^)]*\)/gi,'')
 .split(/\s+(?:feat\.?|ft\.?|featuring|with|x|vs\.?|and|и)\s+|,\s*|\s*&\s*|\s*\+\s*/i)[0].trim();
}
export function normalizeArtistKey(raw: string): string {
 return primaryArtistName(raw).toLowerCase().replace(/ё/g,'е')
 .replace(/[^\p{L}\p{N}\s]+/gu,' ').replace(/\s+/g,' ').trim();
}
export function normalizeTrackKey(raw: string): string {
 return raw.toLowerCase().replace(/ё/g,'е')
 .replace(/(?:\s*[-–—]\s*|\s*[\[(])(?:remaster(?:ed)?(?:\s*\d{4})?|radio edit|extended mix|live|acoustic|sped up|slowed|instrumental)(?:[)\]])?/gi,'')
 .replace(/[^\p{L}\p{N}\s]+/gu,' ').replace(/\s+/g,' ').trim();
}

