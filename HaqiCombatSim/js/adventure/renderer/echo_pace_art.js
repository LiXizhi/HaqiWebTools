import {beats,starBeatMs,starCount} from '../../echo_pace_core.js';

// A clue always describes just one path. No winner, ranks or times are
// painted on it. Only an opened book starts the two paths in sequence.
const ink='#352749', cream='#fff8d9', gold='#ffc83b', pine='#205449';
const step=23, finish=40, beatMs=340;
const clamp=n=>Math.min(1,Math.max(n,0));

export function relayFrame({pace,starter},sec,reduced) {
    if(starter!==0&&starter!==1||pace?.length!==2)return;
    const total=starCount(pace),left=beats(pace[0]);
    // Land a little before each beat ends, then hold it so the children can
    // count along. A rest also takes one pass, a tailwind only one pass.
    const time=reduced?total+.8:Math.min(total+.8,Math.max(0,(sec*1000-100)/starBeatMs));
    const n=Math.min(Math.floor(time),total-1),jump=clamp((time-n)/.72);
    const tick=n+jump;
    const to=starter^(n%2);
    return {to,n,jump,total,count:Math.floor(tick),ticks:[Math.min(left,tick),Math.max(0,tick-left)],
        sec:(100+time*starBeatMs)/1000,end:(100+(total+.8)*starBeatMs)/1000};
}

export function createPaceArt({oval,path,glow,glint,stamp,place}) {
    function paw(c,used) {
        oval(c,0,1,10.7,10.7,used?gold:cream,ink);
        oval(c,0,4,4.2,3.4,ink);
        for(let n=-1;n<=1;n++) oval(c,n*5,-4+2*n*n,2,2.5,ink,null,.32*n);
    }

    function pause(c) {
        oval(c,0,1,10.7,10.7,ink,cream);
        for(const d of [-1,1]) path(c,cream,null,[3*d-2,-4],[3*d+2,-4],[3*d+2,6],[3*d-2,6]);
    }

    function gust(c) {
        c.lineWidth=2.8;
        path(c,null,cream,[-12,0],[8,0],[20,0,13,-15,7,-8]);
        path(c,null,cream,[-5,5],[5,5],[14,5,8,15,4,10]);
        path(c,null,cream,[-6,-5],[0,-5]);
    }

    // Start outside the first stone, landing on the inner one at the spring.
    // Return the pose of the moving actor, so the stones and feet stay in sync.
    function trail(c,d,route,open,sec,ticks=open?Math.max(0,(sec*1000-60)/beatMs):0,fade=0) {
        const {distance,delay,boost}=route;
        if(![1,2,3].includes(distance)||![0,1,2].includes(delay)||![0,1].includes(boost))return;
        if(fade===1)return {x:d*finish,y:-7,arrived:true};
        const moving=Math.max(0,ticks-delay);
        const done=Math.floor(moving);
        const passed=Math.min(distance,done+(done?boost:0));
        const jump=Math.min(distance-passed,done?1:1+boost);
        const part=moving-done;
        const lift=Math.sin(Math.PI*part)*jump;
        const x=finish+step*(distance-passed-jump*part);
        c.save();
        c.globalAlpha*=1-fade;
        c.lineWidth=2;
        const end=finish+step*(distance+delay-1)+29*boost;
        const l=d*(d<0?end:finish),r=d*(d<0?finish:end);
        path(c,ink,cream,[l,26],[r,26],[r+19,26,r+19,54,r,54],
            [l,54],[l-19,54,l-19,26,l,26]);
        for(let n=0;n<distance;n++) {
            const at=d*(finish+step*n);
            place(c,at,39,1,0,ctx=>paw(ctx,n>=distance-passed));
        }
        if(boost) place(c,d*end,40,1,0,ctx=>{
            ctx.scale(-d*.94,1);
            gust(ctx);
        });
        for(let n=0;n<delay;n++) {
            const waiting=ticks>=n&&ticks<n+1;
            const pulse=waiting?Math.sin(Math.PI*(ticks-n)):0;
            c.save();
            if(ticks>=n+1)c.globalAlpha*=.3;
            place(c,d*(end-step*n),39-3*pulse,1+.1*pulse,0,pause);
            c.restore();
        }
        c.restore();
        return {x:d*x,y:-7-7*lift,arrived:passed===distance};
    }

    function relay(c,{n,to,jump,total,count},anchors,picnic) {
        // A second pass is a favour for the little mouse, not another
        // footstep. Preserve the original count and leave its path visible.
        if(picnic?.again) {
            to=picnic.arrives;
            jump=picnic.move;
        }
        const from=n?anchors[1-to]:0;
        const x=from+(anchors[to]-from)*jump;
        const arc=t=>-52-12*Math.sin(Math.PI*t);
        const y=arc(jump);
        const final=count===total;
        c.save();
        c.lineWidth=2.5;
        oval(c,0,39,16,16,final?gold:ink,cream);
        c.font='bold 21px sans-serif';
        c.textAlign='center';
        c.textBaseline='middle';
        c.fillStyle=final?ink:cream;
        c.fillText(String(count),0,40);
        if(picnic?.again&&jump) {
            c.save();
            c.globalAlpha*=jump;
            c.scale(to?1:-1,1);
            // Place this below the actors so it can't blend into the gold
            // frame of the landscape, even when the animation is skipped.
            path(c,gold,ink,[21,35],[47,35],[46,28],[68,39],[46,50],
                [47,43],[21,43],[28,39]);
            path(c,null,cream,[34,38],[49,38]);
            c.restore();
        }
        for(let k=1;k<=3;k++) {
            const t=jump-.09*k;
            if(t<=0||jump===1)continue;
            glint(c,from+(anchors[to]-from)*t,arc(t),7-k);
        }
        glow(c,x,y,final?43:30,'#fff7a0');
        place(c,x,y,final ? .84 : .72,.28*Math.sin(2*Math.PI*jump),ctx=>{
            ctx.lineWidth=3.8;
            stamp(ctx,'star');
            glint(ctx,-6,-6,4);
        });
        if(final) {
            glint(c,x-25,y-4,7);
            glint(c,x+23,y+5,5);
        }
        c.restore();
    }

    // A gift comes from the creature the speaker had in mind, even when
    // the two players later agreed to help the other creature first.
    function souvenir(c,i,why,sec) {
        const {kind,pick}=why;
        const d=i?1:-1,from=pick?55:-55;
        const t=clamp((sec-.19*i-.12)/1.1);
        if(!t)return;
        const x=from+(d*76-from)*t,y=40*t-14*Math.sin(Math.PI*t);
        const size=clamp(t*3)+.18*Math.sin(Math.PI*t);
        glow(c,x,y,37*size,'#fff6a9');
        place(c,x,y,size,d*.45*(1-t),ctx=>{
            ctx.lineWidth=2.3;
            oval(ctx,0,0,20,20,ink,cream);
            oval(ctx,0,0,17,17,cream,i?'#60ecfe':gold);
            if(kind==='A') {
                for(let k=0;k<6;k++) {
                    ctx.rotate(Math.PI/3);
                    oval(ctx,0,9,5,6,'#ff759b',ink);
                }
                oval(ctx,0,0,6,6,gold,ink);
            } else if(kind==='B') {
                place(ctx,0,1,.61,0,sub=>{sub.lineWidth=4;stamp(sub,'heart');});
            } else if(kind==='chance') {
                path(ctx,'#98e464',pine,[-10,10],[-17,-7,2,-9,10,-12],[13,6,2,14,-10,10]);
                path(ctx,null,pine,[-12,12],[5,-5]);
                path(ctx,null,pine,[-4,4],[4,4]);
            } else if(kind==='risk') {
                path(ctx,'#7075bf',ink,[0,-14],[12,-9],[12,9,0,14],[-12,9,-12,-9]);
                path(ctx,null,cream,[-6,0],[-2,5],[6,-5]);
            }
        });
        if(t>.7)glint(c,x+16*d,y-14,6);
    }

    function storm(c,t) {
        if(t>0) {
            place(c,0,-4*t,t,-.6*(1-t),ctx=>{
                for(let n=0;n<8;n++) {
                    ctx.rotate(Math.PI/4);
                    oval(ctx,0,16,2,4,gold,ink);
                }
                oval(ctx,0,0,11,11,gold,ink);
                path(ctx,null,ink,[-5,1],[-1,5],[6,-4]);
            });
        }
        if(t===1)return;
        place(c,-13*t,5*t,1-t,0,ctx=>{
            path(ctx,'#525585',ink,[-11,7],[-25,6,-19,-10,-12,-8],
                [-9,-21,9,-21,13,-8],[23,-7,23,7,11,7]);
            path(ctx,cream,null,[-2.5,-12],[2.5,-12],[1.5,-3],[-1.5,-3]);
            oval(ctx,0,1.5,2,2,cream);
            for(const d of [-1,1]) oval(ctx,d*9,13,2,3.5,'#60ecfe',ink,.25);
        });
    }

    function bud(c,t) {
        path(c,null,pine,[0,15],[0,0]);
        for(const d of [-1,1])
            path(c,'#98e464',pine,[0,13],[d*13,14,d*16,1],[d*3,-1,0,13]);
        place(c,0,-4-2*t,.56+.44*t,t*.6,ctx=>{
            if(t>0) for(let i=0;i<6;i++) {
                ctx.rotate(Math.PI/3);
                oval(ctx,0,9*t,6*t,8*t,'#ff657b',ink);
            }
            place(ctx,0,0,.54-.24*t,0,small=>{
                small.lineWidth=5;
                stamp(small,'star');
            });
        });
    }

    function outlook(c,d,sign,progress) {
        if(sign!==0&&sign!==1)return;
        const x=d*86;
        const t=clamp(progress);
        glow(c,x,-37,27,'#fff8ca');
        place(c,x,-37,.88+.12*t,0,ctx=>{
            ctx.lineWidth=2.2;
            if(sign)bud(ctx,t);
            else storm(ctx,t);
        });
        if(t>0)glint(c,x+21*d,-48,6*t);
    }
    return {trail,outlook,relay,souvenir};
}
