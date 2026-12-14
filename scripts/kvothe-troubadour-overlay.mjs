/** Preserve the approved young Kvothe art through shared engine syncs. */
export function kvotheTroubadourOverlay(content){
 const replace=(from,to)=>{if(!content.includes(from))throw Error('Kvothe overlay needs updating: '+from);content=content.replace(from,to)};
 replace("import RefinedFace from './RefinedFace';", "import RefinedFace from './RefinedFace';\nimport {KvotheFace,KvotheCostume,KvotheCloak} from '../../KvotheTroubadour';");
 replace(' const weedOptionA=', " const troubadour=actorId==='Kvothe';\n const weedOptionA=");
 replace("import RefinedFace from './RefinedFace';", "import RefinedFace from './RefinedFace';\nimport {kvothePerformance} from '../../chinese-performance';");
 replace('const profile=weedOptionA', "const profile=troubadour&&actingStyle!=='classic'?kvothePerformance:weedOptionA");
 replace('data-performance-profile={weedOptionA?', 'data-performance-profile={troubadour?"kvothe":weedOptionA?');
 replace('const palette=weedOptionA?',"const palette=troubadour?{...character.rig.palette,skin:'#f1bc95',hair:'#e87536',shirt:'#397e5e',trim:'#efdbad'}:weedOptionA?");
 replace('data-weed-design=', 'data-kvothe-design={troubadour?"troubadour":undefined} data-weed-design=');
 replace('const refined=weedOptionA||', 'const refined=troubadour||weedOptionA||');
 replace('<path d="M 106 161', '{troubadour&&<KvotheCloak/>}<path d="M 106 161');
 replace('{weedOptionA?<WeedOptionAShirt/>', '{troubadour?<KvotheCostume/>:weedOptionA?<WeedOptionAShirt/>');
 replace('{identity?<AngleFace', '{troubadour?<KvotheFace facePose={facePose} blink={blink} mouth={mouth} startled={startled} laughing={laughing} firm={firm} worried={worried} gazeX={gazeX} gazeY={gazeY}/>:identity?<AngleFace');
 replace("longSleeves=suit||cardigan","longSleeves=troubadour||suit||cardigan");
 replace("const trouserBase=weedOptionA?","const trouserBase=troubadour?'#444a51':weedOptionA?");
 replace("const shoes=historical?","const shoes=troubadour?'#694336':historical?");
 replace(" const occupied=", " angleDesigns=angleDesigns||(actorId==='Kvothe'?kvotheAnglesV2:undefined);\n const occupied=");
 replace("import RefinedFace from './RefinedFace';", "import RefinedFace from './RefinedFace';\nimport {kvotheAnglesV2} from '../../chinese-angle-designs-v2';");
 return content;
}
