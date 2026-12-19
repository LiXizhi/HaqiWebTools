// A three-beat floor game played on the home's real walkable tiles.
import {findHomePath,isHomePassable,stepHomeWalk} from './home_walk_core.js';
import {createRng,hashSeed} from './rng_core.js';
import {OPEN_RING_COMMANDS,ringCommandLanguage} from './open_ring_dialogue_core.js';

export const LINK_RUNES = [
    {id:'shield',name:'护盾',school:'ice',color:'#75dcff'},
    {id:'heal',name:'治疗',school:'life',color:'#9df79a'},
    {id:'focus',name:'集火',school:'fire',color:'#ffad68'},
];
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const near=(a,b)=>distance(a,b)<.12;
const messages={
    shield:['火球飞过来了，帮我挡一下！','好险！火球被你挡住了。'],
    heal:['我快没血了，帮我一把！','好多了，换我掩护你。'],
    focus:['它露出破绽了，一起上！','正中目标，配合得漂亮！'],
};
const rune=id=>LINK_RUNES.find(r=>r.id===id);
const command=id=>OPEN_RING_COMMANDS.find(c=>c.id===id);

export function homeLinkLayout(origin,objects,catalog,seed) {
    const tiles=[];
    const path=(a,b)=>findHomePath(a,b,objects,catalog,seed);
    for (const [dx,dy] of [[-2.25,-.5],[0,-2.5],[2.75,-.5],[-2,-2],[2,-2],[0,1.5],[-2,1.5],[2,1.5],[0,0]]) {
        const p={x:origin.x+dx,y:origin.y+dy};
        if (!isHomePassable(p.x,p.y,objects,catalog,seed) || tiles.some(t=>distance(t,p)<1.8)) continue;
        if (![origin,...tiles].every(t=>{
            const route=path(t,p);
            return route.length && route.length<15 && near(route.at(-1),p);
        })) continue;
        tiles.push(p);
        if (tiles.length===3) return tiles;
    }
    return null;
}

export function createHomeLink({partner,hero,tiles,objects,catalog,seed,game=0,lang='en',lastMonster='',resume=null}) {
    // A relocation keeps the same requests, but paths belong to the new clearing.
    if (resume) game=resume.game;
    const round=resume?.round??0;
    const rng=createRng(hashSeed([seed,partner.id,game].join(':')));
    const ids=LINK_RUNES.map(r=>r.id);
    const offset=rng.int(0,2);
    lang=ringCommandLanguage(lang);
    const pads=tiles.map((tile,i)=>{
        const rune=LINK_RUNES[(i+offset)%3];
        return {...tile,...rune,command:command(rune.id)[lang]};
    });
    const pad=id=>pads.find(p=>p.id===id);
    const orders=ids.slice();
    const first=orders.splice(rng.int(0,2),1)[0];
    const second=orders[rng.int(0,1)];
    const rounds=[first,second,null];
    const preferred=partner.school==='life'?'heal':partner.school==='ice'?'shield':'focus';
    const start=pads.find(t=>distance(hero,t)>1 && t.id!==complement(rounds[round])) || pads.find(t=>distance(hero,t)>1);
    const state={pads,lang,hero:{...hero,moving:false},guest:{x:start.x,y:start.y,facing:0},round,detour:'',
        phase:'choose',mistakes:resume?.mistakes??0,wrong:'',choice:'',response:'',elapsed:0,plan:null};
    let heroRoute=[], guestRoute=[],delay=0;
    const stalled={hero:0,guest:0};
    const replanned=new Set();
    function checkpoint() {
        if (state.phase!=='blocked' && !state.detour) return null;
        return {game,round:state.round,mistakes:state.mistakes};
    }
    function complement(id) {
        if (id!==preferred) return preferred;
        return id==='shield'?'focus':'shield';
    }
    function route(actor,id) {
        const path=findHomePath(actor,pad(id),objects,catalog,seed);
        if (!path.length || !near(path.at(-1),pad(id))) state.phase='blocked';
        return path;
    }
    function answer(id) {
        state.response=complement(id);
        delay=.28+rng.float()*.42;
        guestRoute=route(state.guest,state.response);
    }
    function begin() {
        replanned.clear();
        Object.assign(state,{phase:'choose',request:rounds[state.round],wrong:'',choice:'',response:'',elapsed:0});
        if (rounds[state.round]) answer(rounds[state.round]);
    }
    function choose(id) {
        if (state.phase!=='choose' || !ids.includes(id)) return;
        const expected=rounds[state.round];
        if (expected && id!==expected) {
            state.wrong=id;
            state.mistakes++;
            return;
        }
        state.wrong='';
        state.choice=id;
        state.phase='moving';
        state.elapsed=0;
        heroRoute=route(state.hero,id);
        if (!expected) answer(id);
    }
    function move(who,path,dt) {
        if (!path.length) return;
        const actor=state[who], target=path[0];
        const next=stepHomeWalk(actor,target,dt,objects,catalog,seed);
        // A detour can lead away from the rune. Check each walker's current leg,
        // ignoring time spent waiting for a command or for the other walker.
        if (near(next,target)) {
            path.shift();
            stalled[who]=0;
        } else if (distance(next,target)<distance(actor,target)) {
            stalled[who]=0;
        } else {
            stalled[who]+=dt;
            // A waypoint can be reached just short of a corner. Replan once per
            // walker and round, from the actual position, without snapping.
            if (stalled[who]>=.3 && !replanned.has(who)) {
                replanned.add(who);
                const id=who==='hero'?state.choice:state.response;
                path.splice(0,path.length,...route(next,id));
            } else if (stalled[who]>=1.5) state.phase='blocked';
        }
        if (!path.length) next.moving=false;
        state[who]=next;
    }
    // Only the frame that lights the last rune hands the plan to the session.
    // The spark animation can be interrupted by leaving or playing again.
    function step(dt) {
        if (['done','blocked'].includes(state.phase)) return;
        state.elapsed+=dt;
        if (state.phase==='spark') {
            if (state.elapsed>=1.45) {
                state.round++;
                if (state.round===rounds.length) state.phase='done';
                else begin();
            }
            return;
        }
        delay-=dt;
        if (delay<=0) move('guest',guestRoute,dt);
        if (state.phase!=='moving') return;
        move('hero',heroRoute,dt);
        if (state.phase==='blocked') return;
        if (state.elapsed>=2) {
            state.detour=guestRoute.length?(heroRoute.length?'both':'guest'):'hero';
        }
        if (delay<=0 && !heroRoute.length && !guestRoute.length
            && near(state.hero,pad(state.choice)) && near(state.guest,pad(state.response))) {
            state.hero={...state.hero,facing:0};
            state.guest={...state.guest,facing:0};
            state.detour='';
            state.phase='spark';
            state.elapsed=0;
            if (state.round===rounds.length-1) {
                state.plan=state.choice;
                return state.plan;
            }
        }
    }
    // Keep hint fragments separate so the view can translate each rune or monster.
    function cue() {
        const expected=rounds[state.round];
        if (state.phase==='blocked') return ['这里走不通','换块空地，接着练这一阵。'];
        if (state.detour) {
            const line=state.detour==='guest'?'我在绕路，等我一下！':state.detour==='hero'?'我守着符文，等你过来！':'一起绕过去，在符文上会合！';
            return [line,'换地也能保留已点亮的符文。'];
        }
        if (state.plan) return [state.phase==='done'?'三次配合完成！':'记住了，就这样配合！',command(state.plan).homeHint];
        if (state.phase==='spark') return [messages[state.choice][1],rune(state.choice).name,' ＋ ',rune(state.response).name];
        if (state.phase==='moving' && !expected) return ['一起站上符文！','等我们都到位，就约好了。'];
        if (state.phase==='moving') return ['收到，我来'+rune(state.response).name+'！','一起点亮法阵'];
        if (!expected) return ['最后一阵，你来指挥！','选一个开场战术，我来配合你。'];
        if (state.wrong) return [state.wrong===state.response?'这里我守着！':'再试一次，我等你。','点「'+rune(expected).name+'」和我配合。'];
        const title=pad(expected).command;
        return lastMonster && !state.round?[title,lastMonster,'！',messages[expected][0]]:[title,messages[expected][0]];
    }
    begin();
    return {state,choose,step,cue,checkpoint};
}

// Keep both walkers and the runes between the prompt and the action bar.
// Follow the original camera until someone would leave that safe area.
export function homeLinkFrame(origin,{hero,guest,pads},{width,height}) {
    const side=44;
    const header=height<=480?94:176;
    const footer=height<=480 && width>400?80:126;
    const nameHeight=2.3; // world units above the feet in drawHomeHeroActor
    let left=Math.min(hero.x,guest.x),right=Math.max(hero.x,guest.x);
    let top=Math.min(hero.y,guest.y),bottom=Math.max(hero.y,guest.y);
    for (const p of pads) {
        left=Math.min(left,p.x);
        right=Math.max(right,p.x);
        top=Math.min(top,p.y);
        bottom=Math.max(bottom,p.y);
    }
    const scale=Math.max(1,Math.min(52,width/7.5,height/8,
        (width-2*side)/(right-left),(height-header-footer)/(bottom-top+nameHeight)));
    const horizontal=(width/2-side)/scale;
    const x=Math.max(right-horizontal,Math.min(origin.x,left+horizontal));
    const y=Math.max(bottom-(height/2-footer)/scale,
        Math.min(origin.y-1,top+(height/2-header)/scale-nameHeight));
    return {camera:{x,y},scale};
}
