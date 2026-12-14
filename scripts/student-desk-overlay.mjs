/** Preserve the released Episode 17 desk staging during shared-runtime sync. */
const replacements={
  "components/CartoonActor.tsx": [
    [
      "type Props={angleDesigns?",
      "type Props={atDesk?:boolean;angleDesigns?"
    ],
    [
      "function CartoonActor({character,",
      "function CartoonActor({atDesk=false,character,"
    ],
    [
      " const resting",
      " const deskPose: Record<string, number> = atDesk ? {leftForearm: gazeY > 0 ? -65 : -48, rightForearm: gazeY > 0 ? 65 : 48} : {};\n const resting"
    ],
    [
      "...grip},action={...resting",
      "...deskPose,...grip},action={...resting"
    ],
    [
      " </g></>}</>}</g></g>{view.amount>0?arm(nearSide):<>{arm('left')}{arm('right')}</>}{meal&&<g data-meal=\"rice\" stroke={ink} strokeWidth=\"2\" strokeLinejoin=\"round\">\n",
      " </g></>}</>}</g></g>{atDesk&&<g data-furniture=\"student-desk\" stroke=\"#423b40\" strokeWidth=\"2.5\" strokeLinejoin=\"round\">\n   <path d=\"M14 319h12l-3 164H13z M213 319h12l3 164h-10z\" fill=\"#656874\"/>\n   <path d=\"M3 309l13-19h207l15 19v11H3z\" fill=\"#af805e\"/>\n   <path d=\"M3 309h235v11H3z\" fill=\"#795540\"/>\n   <path d=\"M85 304l8-10h45l-6 10z\" fill=\"#f1e5c9\"/>\n </g>}{view.amount>0?arm(nearSide):<>{arm('left')}{arm('right')}</>}{meal&&<g data-meal=\"rice\" stroke={ink} strokeWidth=\"2\" strokeLinejoin=\"round\">\n"
    ]
  ],
  "components/PuppetActor.tsx": [
    [
      "function LegacyPuppetActor({character,emotion='neutral',talking=false,gesture,rest,response,reduced=false,idlePaused=false,actorId='actor'}:{character:any;emotion?:string;talking?:boolean;gesture?:string;rest?:string;prop?:string;response?:string;reduced?:boolean;actorId?:string;performanceKey?:number;gazeX?:number;gazeY?:number;activity?:StoryActivity;activityPaused?:boolean;orientation?:'auto'|'front'|'three-quarter'|'profile';actingStyle?:'classic'|'polished';turn?:number;listening?:boolean;idlePaused?:boolean}){\n",
      "function LegacyPuppetActor({character,emotion='neutral',talking=false,gesture,rest,response,reduced=false,idlePaused=false,actorId='actor'}:{atDesk?:boolean;character:any;emotion?:string;talking?:boolean;gesture?:string;rest?:string;prop?:string;response?:string;reduced?:boolean;actorId?:string;performanceKey?:number;gazeX?:number;gazeY?:number;activity?:StoryActivity;activityPaused?:boolean;orientation?:'auto'|'front'|'three-quarter'|'profile';actingStyle?:'classic'|'polished';turn?:number;listening?:boolean;idlePaused?:boolean}){\n"
    ]
  ],
  "components/StoryStage.tsx": [
    [
      "<PuppetActor actingStyle=",
      "<PuppetActor atDesk={a.rest==='seated' && pack.assets.backgrounds[state.stage.background||'']?.foreground==='student-desks'} actingStyle="
    ]
  ]
}
export function studentDeskOverlay(content,destination){
 for(const [before,after] of replacements[destination]??[]){
  if(!content.includes(before))throw Error(`Student desk overlay needs review: ${destination}`)
  content=content.replace(before,after)
 }
 return content
}
