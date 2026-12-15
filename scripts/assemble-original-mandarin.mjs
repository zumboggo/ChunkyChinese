// Materialize an original (non-series) rehearsal with the destination's real rigs,
// reviewed text chunks and cached Mandarin voices. Source and private learner
// vocabulary are independent; importing the portable JSON requires neither.
import {readFileSync,writeFileSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {compileStory} from '../src/game/animation/shared/engine/story-engine.js';
import {episodeRoutes} from './lib/episode-plan.mjs';
import {addEpisodeAudio} from './lib/episode-audio.mjs';
import {validateChinese} from '../src/game/animation/package.ts';

const [source,output,cache]=process.argv.slice(2);
if(!source||!output)throw Error('Use assemble-original-mandarin.mjs SOURCE_DIRECTORY OUTPUT.json [PRIVATE_AUDIO_CACHE]');
const root=resolve(import.meta.dirname,'..'),directory=resolve(source);
const read=path=>JSON.parse(readFileSync(path,'utf8'));
const settings=read(join(directory,'production.json'));
const library=resolve(root,'public/stories/animated');
const characters={};
for(const [actor,rig] of Object.entries(settings.rigs))characters[actor]=read(join(library,'rigs',rig+'-cartoon.json'));
const backgrounds={};
for(const [id,set] of Object.entries(settings.sets)){
 const bg=read(join(library,'sets',set,'set.json'));
 for(const image of [bg,...(bg.stage?.layers||[])])image.src='data:image/webp;base64,'+readFileSync(join(root,'public',image.src)).toString('base64');
 backgrounds[id]=bg;
}
const lines=Object.fromEntries(read(join(directory,'lines.json')).map(({english,parts})=>[
 parts.map(([text])=>text).join(''),{english,pinyin:parts.map(([,phonetic])=>phonetic).join(' '),
 interlinear:parts.map(([chinese,pinyin,gloss])=>({chinese,pinyin,gloss}))}
]));
const pack={format:2,profile:'chinese',assessmentMode:'none',title:settings.title,description:settings.description,notice:settings.notice,quiz:[],sources:[],audioLanguage:'mandarin-only',presentation:{mode:'reading',layout:'intertitles',animationLabels:settings.reveals},assets:{characters,backgrounds},chinese:{lines},script:readFileSync(join(directory,settings.script),'utf8')};
const c=compileStory(pack.script,pack.assets);
if(c.errors.length||!c.story)throw Error(JSON.stringify(c.errors));
const texts=new Set(c.story.nodes.flatMap(n=>n.type==='say'?[n.text]:n.type==='choice'?n.options.map(o=>o.text):[]));
if(texts.size!==Object.keys(lines).length||[...texts].some(t=>!lines[t]))throw Error('Review an exact annotation for each spoken line and choice.');
if(Object.values(lines).some(l=>l.interlinear.length>3))throw Error('Split longer lines across authored pages and supply exact page recordings.');
const routes=episodeRoutes(pack);
const audio=addEpisodeAudio(pack,{cache:cache&&resolve(cache),voices:settings.voices});
const result=validateChinese(pack);
if(result.errors.length)throw Error(JSON.stringify(result.errors));
writeFileSync(output,JSON.stringify(pack)+'\n');
console.log(pack.title,routes.length+' checked routes, '+texts.size+' unique Mandarin entries, '+audio.generated+' new / '+audio.reused+' cached, '+Buffer.byteLength(JSON.stringify(pack))+' bytes');
