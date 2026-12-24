import fs from 'node:fs';
import path from 'node:path';
import {
  buildAuditDiff,
  emptyMetadataCache,
  getCachedPageMetadata,
  isUsablePageMetadata,
  loadMetadataCache,
  pruneMetadataCache,
  renderDiffMarkdown,
  setCachedPageMetadata,
} from './lib/source-pages-audit.mjs';

const ROOT = process.cwd();
const argValue=(name,fallback)=>{const i=process.argv.indexOf(name);return i>=0&&process.argv[i+1]?process.argv[i+1]:fallback;};
const hasFlag=(name)=>process.argv.includes(name);
const MAP_FILE = path.join(ROOT, 'src/lib/anime-stream/verified-sources.ts');
const META_FILE = path.join(ROOT, 'reports/anilist-top-5000.json');
const OUT = path.resolve(ROOT, argValue('--out', 'reports/audit-source-pages.json'));
const BASELINE = path.resolve(ROOT, argValue('--baseline', 'reports/audit-source-pages.json'));
const DIFF_OUT = path.resolve(ROOT, argValue('--diff-out', 'reports/audit-source-pages-new-diff.json'));
const DIFF_MD = path.resolve(ROOT, argValue('--diff-md', DIFF_OUT.replace(/\.json$/i, '') + '.md'));
const CACHE_FILE = path.resolve(ROOT, argValue('--cache', 'reports/source-pages-metadata-cache.json'));
const CACHE_TTL_HOURS = Number(argValue('--cache-ttl-hours', '24'));
const NO_CACHE = hasFlag('--no-cache');
const FAIL_ON_NEW = hasFlag('--fail-on-new');
const CONC = Number(argValue('--concurrency', '6'));
const LIMIT = argValue('--limit') !== undefined ? Number(argValue('--limit')) : Infinity;
const CODES = argValue('--codes') ? new Set(argValue('--codes').split(',')) : new Set(['O','S','N']);
const OFFSET = Number(argValue('--offset', '0'));
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36';

function sleep(ms){return new Promise(r=>setTimeout(r,ms));}
function norm(v){return String(v||'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();}
const ROMAN={ii:2,iii:3,iv:4,v:5,vi:6,vii:7,viii:8,ix:9,x:10};
function seasonSig(n){
  const s=n.match(/\bseason (\d+)\b/); if(s)return `season:${s[1]}`;
  const nth=n.match(/\b(\d+)(?:st|nd|rd|th) season\b/); if(nth)return `season:${nth[1]}`;
  const p=n.match(/\b(?:part|cour) (\d+)\b/); if(p)return `part:${p[1]}`;
  if(/\bfinal season\b/.test(n)) return 'final';
  const r=n.match(/\b(ii|iii|iv|v|vi|vii|viii|ix|x)$/); if(r)return `season:${ROMAN[r[1]]}`;
  const t=n.match(/\b(\d{1,2})$/); if(t)return `num:${t[1]}`;
  return '';
}
function bigrams(v){const m=new Map();for(let i=0;i<v.length-1;i++){const k=v.slice(i,i+2);m.set(k,(m.get(k)||0)+1);}return m;}
function sim(a,b){
  const na=norm(a), nb=norm(b); if(!na||!nb)return 0; if(na===nb)return 1;
  const STOP=new Set(['no','the','of','to','and','a','an','in','on','for','is','wa','ga','ni','wo']);
  const wa=na.split(/\s+/).filter(w=>w.length>1&&!STOP.has(w));
  const wb=nb.split(/\s+/).filter(w=>w.length>1&&!STOP.has(w));
  if(wa.length&&wb.length){const sb=new Set(wb);if(!wa.some(w=>sb.has(w)))return 0;}
  const ba=bigrams(na), bb=bigrams(nb); let overlap=0,ta=0,tb=0;
  for(const c of ba.values())ta+=c; for(const [k,c] of bb){tb+=c;overlap+=Math.min(ba.get(k)||0,c);}
  let score=Math.min(1,((2*overlap)/(ta+tb))*0.9+(na.includes(nb)||nb.includes(na)?0.1:0));
  const sa=seasonSig(na), sb=seasonSig(nb); if(sa!==sb)score*=sa===''||sb===''?0.8:0.3;
  return score;
}
function decodeEntities(s){return s.replace(/&#8211;|&ndash;/g,'-').replace(/&#8212;|&mdash;/g,'-').replace(/&#038;|&amp;/g,'&').replace(/&#8217;|&rsquo;/g,"'").replace(/&#8216;|&lsquo;/g,"'").replace(/&quot;/g,'"').replace(/&#39;|&apos;/g,"'").replace(/&#x([0-9a-f]+);/gi,(_,h)=>String.fromCodePoint(parseInt(h,16))).replace(/&#(\d+);/g,(_,d)=>String.fromCodePoint(Number(d)));}
function stripTags(s){return decodeEntities(s.replace(/<[^>]+>/g,' ')).replace(/\s+/g,' ').trim();}

const STOP=new Set(['no','the','of','to','and','a','an','in','on','for','is','wa','ga','ni','wo']);
function cleanPageTitle(v){
  return stripTags(v).replace(/\s*\|\s*(?:Otakudesu|Nimegami|Samehadaku)\s*$/i,'').replace(/\s*Sub Indo\s*$/i,'').replace(/\s*Subtitle Indonesia\b.*$/i,'').trim();
}
function stripFormatTag(v){return cleanPageTitle(v).replace(/\s*\((?:TV|ONA|OVA|Movie|BD|TV Short)\)\s*$/i,'').trim();}
function stripSeasonPart(v){
  let t=norm(v);
  t=t.replace(/\bfinal season\b/g,' ');
  t=t.replace(/\bseason\s+\d+\b/g,' ');
  t=t.replace(/\b\d+(?:st|nd|rd|th)\s+season\b/g,' ');
  t=t.replace(/\bs\d{1,2}\b/g,' ');
  t=t.replace(/\b(?:part|cour)\s+\d+\b/g,' ');
  return norm(t);
}
function baseVariants(v){
  const n=norm(stripFormatTag(v));
  const bases=new Set([n,stripSeasonPart(v)]);
  for(const b of [...bases]){const m=b.match(/^(.*\S)\s+\d{1,2}$/);if(m)bases.add(m[1]);}
  return [...bases].filter(Boolean);
}
function titleTokens(s){return s.split(/\s+/).filter(w=>w.length>1&&!STOP.has(w));}
function subsetTokens(a,b){const ta=titleTokens(a), tb=new Set(titleTokens(b));return ta.length>0&&ta.every(w=>tb.has(w));}
function markersOf(v){
  const n=norm(stripFormatTag(v)); const seasons=[],parts=[];
  if(/\bfinal season\b/.test(n))seasons.push('final');
  for(const m of n.matchAll(/\bseason\s+(\d+)\b/g))seasons.push(Number(m[1]));
  for(const m of n.matchAll(/\b(\d+)(?:st|nd|rd|th)\s+season\b/g))seasons.push(Number(m[1]));
  for(const m of n.matchAll(/\bs(\d{1,2})\b/g))seasons.push(Number(m[1]));
  for(const m of n.matchAll(/\b(?:part|cour)\s+(\d+)\b/g))parts.push(Number(m[1]));
  if(seasons.length===0&&parts.length===0&&!/\d\/\d/.test(n)){const m=n.match(/\s(\d{1,2})$/);if(m)seasons.push(Number(m[1]));}
  const clean=arr=>[...new Set(arr.filter(x=>x!==1))].sort();
  return {seasons:clean(seasons),parts:clean(parts)};
}
function markersCompatible(a,b){
  const ma=markersOf(a), mb=markersOf(b);
  if(ma.seasons.length&&mb.seasons.length&&JSON.stringify(ma.seasons)!==JSON.stringify(mb.seasons))return false;
  if(ma.parts.length&&mb.parts.length&&JSON.stringify(ma.parts)!==JSON.stringify(mb.parts))return false;
  return true;
}
function matchTitle(actual,candidates){
  const a=cleanPageTitle(actual); if(!a)return {ok:false,score:0,matchedTitle:'',mode:'none'};
  const ab=baseVariants(a);
  for(const cand of candidates){
    const c=cleanPageTitle(cand); if(!c)continue;
    if(norm(a)===norm(c))return {ok:true,score:1,matchedTitle:cand,mode:'exact'};
    if(!markersCompatible(a,c))continue;
    const cb=baseVariants(c);
    if(ab.some(x=>cb.includes(x)))return {ok:true,score:0.99,matchedTitle:cand,mode:'base'};
    if(ab.some(x=>cb.some(y=>subsetTokens(x,y))))return {ok:true,score:0.97,matchedTitle:cand,mode:'subset'};
  }
  let best={score:0,matchedTitle:''};
  for(const cand of candidates){const s=sim(cand,a);if(s>best.score)best={score:s,matchedTitle:cand};}
  if(best.score>=0.9)return {ok:true,score:Number(best.score.toFixed(3)),matchedTitle:best.matchedTitle,mode:'similar'};
  return {ok:false,score:Number(best.score.toFixed(3)),matchedTitle:best.matchedTitle,mode:'none'};
}

function parseMap(text){
  const entries=[]; const regex=/^\s*(\d+)\s*:\s*"([^"]+)"\s*,?\s*$/gm; let m;
  while((m=regex.exec(text))!==null) entries.push({id:Number(m[1]),value:m[2]});
  return entries;
}

async function fetchText(url,{timeout=20000,retries=2}={}){
  let lastErr;
  for(let attempt=0;attempt<=retries;attempt++){
    const ctrl=new AbortController(); const timer=setTimeout(()=>ctrl.abort(),timeout);
    try{
      const res=await fetch(url,{headers:{'User-Agent':UA,Accept:'text/html,application/xhtml+xml,application/json;q=0.9,*/*;q=0.8'},redirect:'follow',signal:ctrl.signal});
      if(res.status===429||res.status>=500){const e=new Error(`HTTP ${res.status}`); lastErr=e; if(attempt<retries){await sleep(1200*(attempt+1));continue;} throw e;}
      if(!res.ok) throw new Error(`HTTP ${res.status}`);
      return await res.text();
    }catch(e){lastErr=e; if(attempt<retries)await sleep(900*(attempt+1));}
    finally{clearTimeout(timer);}
  }
  throw lastErr;
}

function parseOtakudesuPage(html){
  const titleTag=html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1]||'';
  let title=stripTags(titleTag).replace(/^Nonton\s+/i,'').replace(/\s*\(Episode[^)]*\)\s*/i,' ').replace(/\s*Subtitle Indonesia\b.*$/i,'').replace(/\s*\|\s*Otakudesu\s*$/i,'').trim();
  let episodes=0;
  const em=html.match(/\\?"episodes\\?"\s*:\s*(\d+)/); if(em)episodes=Number(em[1]);
  if(!episodes){const nums=[...html.matchAll(/\/anime\/[a-z0-9-]+\/ep-(\d+)/gi)].map(m=>Number(m[1]));if(nums.length)episodes=Math.max(...nums);}
  return {title,titleRaw:stripTags(titleTag),episodes};
}
function parseSamehadakuPage(html){
  const titleTag=html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1]||'';
  const og=html.match(/property=["']og:title["'][^>]*content=["']([^"']+)/i)?.[1]||html.match(/content=["']([^"']+)["'][^>]*property=["']og:title["']/i)?.[1]||'';
  let title=stripTags(og||titleTag).replace(/\s*[–-]\s*Samehadaku\s*$/i,'').replace(/\s+Sub Indo\s*$/i,'').trim();
  const nums=new Set();
  for(const m of html.matchAll(/href="https?:\/\/[^"\/]+\/(?!batch\/)[^"]*-episode-(\d+)[^"]*\/?"/gi)){const n=Number(m[1]);if(Number.isInteger(n)&&n>0)nums.add(n);}
  const episodes=nums.size?Math.max(...nums):0;
  return {title,titleRaw:stripTags(titleTag),episodes};
}
function parseNimegamiPage(html,pageUrl){
  let ldTitle=''; let ldType='';
  const ldBlocks=[...html.matchAll(/<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)].map(m=>m[1]);
  for(const b of ldBlocks){
    try{
      const j=JSON.parse(b); const nodes=Array.isArray(j)?j:(j['@graph']?j['@graph']:[j]);
      for(const n of nodes){ if(n&&typeof n==='object'&&typeof n.name==='string'&&/^(TVSeries|Movie|OVA|ONA|Special|TVShort|Music)$/i.test(String(n['@type']||''))){ if(!ldTitle||n.name.length<ldTitle.length){ldTitle=n.name;ldType=String(n['@type']);} } }
    }catch{}
  }
  const titleTag=html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1]||'';
  const tagTitle=cleanPageTitle(stripTags(titleTag).replace(/^Nonton\s+/i,'').replace(/\s*Episode\s+\d+(?:\s*[-–]\s*\d+)?\s*(?:\(End\))?\s*/i,' '));
  const title=tagTitle||ldTitle;
  const best=new Map();
  const rank={'1080p':3,'720p':4,'480p':2,'360p':1};
  const rx=/streaming\/(movie_\d+|\d+)\/(\d+p)\/([a-z0-9]+)\//gi; let m;
  while((m=rx.exec(html))!==null){const raw=m[1].toLowerCase();const ep=raw.startsWith('movie')?1:Number(raw);if(!Number.isInteger(ep)||ep<=0)continue;const r=rank[m[2].toLowerCase()]||0;const cur=best.get(ep);if(!cur||r>cur.rank)best.set(ep,{rank:r,url:m[0]});}
  const playRx=/\\"playUrl\\":\\"((?:[^"\\]|\\.)+?)\\"[^{}]*?\\"kind\\":\\"episode\\"[^{}]*?\\"episode\\":(\d+)/g;
  while((m=playRx.exec(html))!==null){const ep=Number(m[2]);if(!Number.isInteger(ep)||ep<=0)continue;const cur=best.get(ep);if(!cur||5>cur.rank)best.set(ep,{rank:5,url:'nimegami://play'});}
  return {title,titleRaw:stripTags(titleTag),episodes:best.size?Math.max(...best.keys()):0,ldType};
}

async function fetchAniListTitles(ids){
  const out=new Map();
  for(let i=0;i<ids.length;i+=40){
    const batch=ids.slice(i,i+40); if(!batch.length)continue;
    try{
      const res=await fetch('https://graphql.anilist.co',{method:'POST',headers:{'Content-Type':'application/json',Accept:'application/json'},body:JSON.stringify({query:`query ($ids: [Int]) { Page(perPage: ${batch.length}) { media(id_in: $ids) { id title { romaji english native } synonyms episodes format } } }`,variables:{ids:batch}}),signal:AbortSignal.timeout(15000)});
      if(res.ok){const j=await res.json();for(const x of j?.data?.Page?.media||[]){const titles=[x.title?.romaji,x.title?.english,x.title?.native,...(x.synonyms||[])].filter(Boolean);out.set(x.id,{titles:[...new Set(titles)],episodes:x.episodes??null,format:x.format});}}
    }catch(e){console.error('anilist batch err',e.message);}
    await sleep(400);
  }
  return out;
}

function originOf(url){try{return new URL(url).origin;}catch{return '';}}
function titleFromUrl(url){try{const u=new URL(url);const slug=decodeURIComponent(u.pathname.split('/').filter(Boolean).pop()||'');return slug.replace(/-sub-indo.*$/i,'').replace(/-bd$/i,'').replace(/-/g,' ').trim();}catch{return '';}}

async function main(){
  const text=fs.readFileSync(MAP_FILE,'utf8');
  const allMapEntries=parseMap(text);
  const FULL_AUDIT = !Number.isFinite(LIMIT) && OFFSET===0 && CODES.size===3 && ['O','S','N'].every(c=>CODES.has(c));
  let entries=allMapEntries.filter(e=>CODES.has(e.value.split('|')[0]));
  if(OFFSET)entries=entries.slice(OFFSET);
  if(Number.isFinite(LIMIT))entries=entries.slice(0,LIMIT);
  const pageEntries=entries.map(e=>{const [code,url,...rest]=e.value.split('|');return {id:e.id,code,url,title:rest.join('|').trim()};});
  let baseline=null;
  try{ if(fs.existsSync(BASELINE)) baseline=JSON.parse(fs.readFileSync(BASELINE,'utf8')); }
  catch(e){ console.error('baseline read error:',e.message); }
  const cache=NO_CACHE?emptyMetadataCache():loadMetadataCache(CACHE_FILE);
  let cacheHits=0, cacheMisses=0, cacheWrites=0;
  const top=new Map(fs.readFileSync(META_FILE,'utf8')?JSON.parse(fs.readFileSync(META_FILE,'utf8')).map(a=>[a.id,{titles:[...new Set(a.titles||[])],episodes:a.episodes??null,format:a.format}]):[]);
  const missingIds=[...new Set(entries.map(e=>e.id).filter(id=>!top.has(id)))];
  if(missingIds.length){const extra=await fetchAniListTitles(missingIds);for(const [id,v] of extra)top.set(id,v);}
  const results=[]; let index=0; const start=Date.now();
  async function worker(){
    while(index<entries.length){
      const i=index++; const entry=entries[i]; const parts=entry.value.split('|');
      const code=parts[0], url=parts[1], storedTitle=parts[2]?.trim()||'';
      const meta=top.get(entry.id)||{titles:[],episodes:null,format:null};
      let actualTitle='', sourceEpisodes=0, titleRaw='', ldType='', error=null;
      const nowMs=Date.now();
      const cached=NO_CACHE?null:getCachedPageMetadata(cache,code,url,{nowMs,ttlHours:CACHE_TTL_HOURS});
      if(cached){
        cacheHits++;
        actualTitle=cached.actualTitle; sourceEpisodes=cached.sourceEpisodes; titleRaw=cached.titleRaw||''; ldType=cached.ldType||'';
      }else{
        cacheMisses++;
        try{
          if(code==='O'){const h=await fetchText(url,{timeout:20000});const p=parseOtakudesuPage(h);actualTitle=p.title;sourceEpisodes=p.episodes;titleRaw=p.titleRaw;}
          else if(code==='S'){const h=await fetchText(url,{timeout:20000});const p=parseSamehadakuPage(h);actualTitle=p.title;sourceEpisodes=p.episodes;titleRaw=p.titleRaw;}
          else if(code==='N'){const h=await fetchText(url,{timeout:25000});const p=parseNimegamiPage(h,url);actualTitle=p.title;sourceEpisodes=p.episodes;titleRaw=p.titleRaw;ldType=p.ldType||'';}
        }catch(e){error=e?.message||String(e);}
        if(!error&&!NO_CACHE&&isUsablePageMetadata({actualTitle,sourceEpisodes})){
          setCachedPageMetadata(cache,{id:entry.id,code,url,actualTitle,sourceEpisodes,titleRaw,ldType,fetchedAt:new Date().toISOString()});
          cacheWrites++;
        }
      }
      const best=matchTitle(actualTitle,meta.titles);
      const storedScore=sim(storedTitle,actualTitle);
      const anilistEpisodes=meta.episodes??null;
      const titleOk=Boolean(actualTitle)&&best.ok;
      const episodeOk=sourceEpisodes>0&&anilistEpisodes!==null&&sourceEpisodes===anilistEpisodes;
      const flags=[];
      if(error)flags.push('fetch_error');
      if(!actualTitle)flags.push('no_title');
      if(!sourceEpisodes)flags.push('no_episodes');
      if(actualTitle&&!titleOk)flags.push('title_mismatch');
      if(sourceEpisodes>0&&anilistEpisodes===null)flags.push('anilist_episodes_unknown');
      if(sourceEpisodes>0&&anilistEpisodes!==null&&!episodeOk)flags.push('episode_mismatch');
      if((meta.format||'').toUpperCase()==='MOVIE'&&sourceEpisodes>1)flags.push('movie_multi_episode');
      results.push({id:entry.id,code,url,storedTitle,actualTitle,titleRaw,ldType,anilistTitles:meta.titles,anilistEpisodes,format:meta.format,sourceEpisodes,titleScore:best.score,titleMatchMode:best.mode,matchedAnilistTitle:best.matchedTitle,storedTitleScore:Number(storedScore.toFixed(3)),titleOk,episodeOk,flags,error});
      if(results.length%50===0)console.log(`[${results.length}/${entries.length}] ${((Date.now()-start)/1000).toFixed(0)}s last=${entry.id}/${code}`);
    }
  }
  await Promise.all(Array.from({length:CONC},()=>worker()));
  results.sort((a,b)=>a.id-b.id);
  const summary={total:results.length,byCode:{},titleMismatch:0,titleOk:0,titleByMode:{},episodeMismatch:0,episodeOk:0,episodeMore:0,episodeFewer:0,anilistEpisodesUnknown:0,movieMultiEpisode:0,fetchError:0,noEpisodes:0,byFlag:{}};
  for(const r of results){
    summary.byCode[r.code]=(summary.byCode[r.code]||0)+1;
    if(!r.titleOk)summary.titleMismatch++;
    if(!r.episodeOk)summary.episodeMismatch++;
    if(r.flags.includes('movie_multi_episode'))summary.movieMultiEpisode++;
    if(r.flags.includes('fetch_error'))summary.fetchError++;
    if(r.flags.includes('no_episodes'))summary.noEpisodes++;
    if(r.titleOk){summary.titleOk++;summary.titleByMode[r.titleMatchMode]=(summary.titleByMode[r.titleMatchMode]||0)+1;}
    if(r.episodeOk)summary.episodeOk++;
    if(r.anilistEpisodes===null)summary.anilistEpisodesUnknown++;
    else if(r.sourceEpisodes>r.anilistEpisodes)summary.episodeMore++;
    else if(r.sourceEpisodes<r.anilistEpisodes)summary.episodeFewer++;
    for(const f of r.flags)summary.byFlag[f]=(summary.byFlag[f]||0)+1;
  }
  if(!NO_CACHE){
    if(FULL_AUDIT)pruneMetadataCache(cache,pageEntries);
    cache.updatedAt=new Date().toISOString();
    fs.mkdirSync(path.dirname(CACHE_FILE),{recursive:true});
    fs.writeFileSync(CACHE_FILE,JSON.stringify(cache,null,2));
  }
  const report={summary,results,generatedForMapEntries:allMapEntries.length,mappingByCode:{O:summary.byCode.O||0,S:summary.byCode.S||0,N:summary.byCode.N||0}};
  const sameOutput=path.resolve(OUT)===path.resolve(BASELINE);
  if(sameOutput&&baseline){
    report.comparedTo=baseline.comparedTo||'AniList metadata (judul romaji/english/native/sinonim + jumlah episode + format) dan halaman sumber asli';
    for(const key of ['corrections','titleReview','episodeReview','remainingAudit']) if(baseline[key]!==undefined) report[key]=baseline[key];
  }
  fs.mkdirSync(path.dirname(OUT),{recursive:true});
  fs.writeFileSync(OUT,JSON.stringify(report,null,2));
  let diff=null;
  if(FULL_AUDIT){
    diff=buildAuditDiff({currentResults:results,pageEntries,baseline,baselinePath:path.relative(ROOT,BASELINE)||BASELINE});
    fs.mkdirSync(path.dirname(DIFF_OUT),{recursive:true});
    fs.writeFileSync(DIFF_OUT,JSON.stringify(diff,null,2));
    fs.writeFileSync(DIFF_MD,renderDiffMarkdown(diff));
    console.log('DIFF_SUMMARY',JSON.stringify(diff.summary));
    console.log('DIFF_REPORT',DIFF_OUT);
    console.log('DIFF_MARKDOWN',DIFF_MD);
  }else{
    console.log('DIFF_SKIPPED','audit parsial; jalankan tanpa --limit/--offset dan dengan --codes O,S,N');
  }
  console.log('CACHE',JSON.stringify({hits:cacheHits,misses:cacheMisses,writes:cacheWrites,entries:Object.keys(cache.pages||{}).length,file:path.relative(ROOT,CACHE_FILE)||CACHE_FILE,ttlHours:CACHE_TTL_HOURS,disabled:NO_CACHE}));
  console.log('SUMMARY',JSON.stringify(summary));
  console.log('DONE',OUT);
  if(FAIL_ON_NEW&&diff&&diff.summary.newTotal>0)process.exitCode=2;
}
main().catch(e=>{console.error(e);process.exit(1);});
