import {createKeepsakeArt} from './echo_keepsake_art.js';
import {createPaceArt,relayFrame} from './echo_pace_art.js';
import {createLeafArt,leafFrame} from './echo_leaf_art.js';

// A pair of remembered objects frames a single moving landscape. The cards
// stay on their owners' sides while the little actors meet in the middle.
const ink='#352749', cream='#fff8d9', gold='#ffc83b', rose='#ff657b';
const teal='#174a62', blue='#60ecfe', leaf='#98e464', pine='#205449', wood='#a45633';
const yarn='#de4687', peach='#ffbf7a', water='#53d9fa';
const sides=[-1,1];
const ease=n=>{
    const p=Math.min(1,Math.max(n,0));
    return p*p*(3-2*p);
};
const arch=t=>Math.sin(Math.PI*t);

export function createCrossArt({oval,path,glow,glint,drop,stamp,question,visitors}) {
    function place(c,x,y,size,angle,draw) {
        c.save();
        c.translate(x,y);
        c.scale(size,size);
        c.rotate(angle);
        draw(c);
        c.restore();
    }

    const {trail,outlook,relay,souvenir}=createPaceArt({oval,path,glow,glint,stamp,place});
    const {visit,delivery,guest}=createLeafArt({oval,path,glow,glint,place,question,stamp,rabbit,bird});

    function face(c,done,x=0,y=0) {
        for(const d of sides) {
            const u=x+d*9;
            if(done) path(c,null,ink,[u-3,y],[u,y-6,u+3,y]);
            else {
                oval(c,u,y,2.8,4,ink);
                oval(c,u+1,y-1,1.3,1.3,cream);
            }
            oval(c,x+13*d,y+5,4,2.4,rose);
        }
        path(c,null,ink,[x-4,y+5],[x,y+(done?12:1),x+4,y+5]);
    }

    function boat(c) {
        path(c,cream,ink,[-21,-3],[0,-25],[21,-3]);
        path(c,rose,ink,[-32,-10],[0,-1],[32,-10],[18,11],[-18,11]);
        path(c,null,ink,[-32,-10],[0,5],[32,-10]);
        path(c,null,cream,[-29,14],[-10,22,25,15]);
    }
    const {clues}=createKeepsakeArt({oval,path,glint,drop,ease,arch,boat});

    function rabbit(c,t) {
        for(const d of sides) {
            oval(c,12*d,-19,7,18,cream,ink,d*(.42-.25*t));
            oval(c,12*d,-19,3.6,13,'#ff9aba',null,d*(.42-.25*t));
            oval(c,11*d,20,8,5,cream,ink);
        }
        oval(c,0,0,22,19,cream,ink);
        face(c,t>.6);
    }

    function kitten(c,t) {
        path(c,'#ffa856',ink,[-22,0],[-21,-25],[-7,-15],[7,-15],[21,-25],[22,0],
            [24,24,-24,24,-22,0]);
        path(c,wood,null,[-4,-14],[0,-5],[4,-14]);
        for(const d of sides) {
            oval(c,d*11,19,7,5,cream,ink);
            path(c,rose,null,[d*17,-18],[d*10,-13],[d*16,-8]);
            for(const y of [1,6]) path(c,null,ink,[d*18,y],[d*30,2*y-4]);
        }
        face(c,t>.55);
    }

    function canopy(c) {
        path(c,null,pine,[19,28],[17,2,0,-3]);
        path(c,leaf,pine,[-33,6],[-25,-22,26,-22,33,6],[14,-2,0,7],[-11,-2,-33,6]);
        path(c,null,pine,[-13,2],[-10,-7,0,-13],[10,-6,13,2]);
    }

    function thread(c,t) {
        if(t===1) return;
        c.save();
        c.globalAlpha*=1-t;
        c.lineWidth=4;
        for(const d of sides) oval(c,0,12+20*t,26,7,null,yarn,d*.28);
        path(c,null,yarn,[-22,9],[-38,21,-17,38*t+29]);
        c.restore();
    }

    function lantern(c,t,w) {
        c.translate(7*w*(1-t),3*t-10*(1-t));
        c.rotate(.26*w*(1-t));
        glow(c,0,0,33,'#fff375');
        path(c,null,wood,[0,17],[5*w,32],[-8*t,34]);
        if(t) oval(c,-8*t,34,8*t,5*t,peach,ink);
        oval(c,0,0,19,20,'#ffa741',ink);
        oval(c,0,0,10,20,'#fffc8c',wood);
        oval(c,0,17,11,4,rose,ink);
        place(c,0,-20,.85,0,canopy);
    }

    function duck(c,t,w) {
        c.translate(-11+22*t,9-14*arch(t)+3*w);
        oval(c,0,10,23,14,gold,ink);
        oval(c,-8,9,14,8,'#fff198',wood,-.22+arch(t));
        oval(c,8,-9,16,15,'#ffe55b',ink);
        path(c,'#ff8337',ink,[23,-12],[36,-9],[23,-4]);
        if(t>.5) path(c,null,ink,[11,-10],[14,-16,17,-10]);
        else oval(c,14,-10,3,4,ink);
        oval(c,12,-2,5,3.2,rose);
    }

    function fish(c,t,w) {
        c.translate(12-23*t,3+4*w-14*arch(t));
        c.rotate(.3*w);
        path(c,rose,ink,[15,0],[34,-13],[31,1],[35,14]);
        oval(c,0,0,22,16,'#ffac57',ink);
        path(c,cream,wood,[4,-15],[11,-1,4,15],[-2,15],[5,-2,-2,-15]);
        oval(c,-11,-2,3,4,ink);
        oval(c,-14,5,4,2,rose);
        thread(c,t);
    }

    function squirrel(c,t) {
        path(c,wood,ink,[-7,14],[-51,33,-44,-27,-23,-22],[-6,-18,-19,-1,-24,-10],[-29,0,-16,3,-5,-1]);
        for(const d of sides) oval(c,d*14,-15,7,10,peach,ink,d*.2);
        oval(c,0,0,22,19,peach,ink);
        oval(c,0,6,18,11,cream);
        face(c,t>.65);
        oval(c,0,-4,3.5,2.5,ink);
    }

    function branch(c,t,animal) {
        path(c,wood,ink,[-47,4],[23,-2],[21,5],[-47,11]);
        for(const d of sides) oval(c,-30+d*8,2,11,5,leaf,pine,.5*d);
        place(c,6+11*t,-16+28*t-8*arch(t),.83,0,ctx=>animal(ctx,t));
        if(t) for(const d of sides) oval(c,16+d*10,45-14*t,12*t,6*t,peach,ink,-.28*d);
    }

    function ladder(c,t) {
        for(const y of [-31,0]) {
            c.save();
            c.translate(0,y);
            if(y===0) c.rotate(-.9*(1-t));
            for(const d of sides) oval(c,d*17,16,3.7,18,peach,ink);
            for(const r of [6,23]) path(c,wood,ink,[-19,r],[19,r],[19,r+5],[-19,r+5]);
            c.restore();
        }
        if(t>.65) glint(c,16,1,10);
    }

    function boot(c,t,w) {
        c.rotate(.56*(1-t)+.1*w);
        path(c,gold,ink,[-16,-24],[5,-24],[5,-2],[33,-2,29,16],[-16,16]);
        path(c,rose,ink,[-16,13],[29,13],[29,20],[-16,20]);
        oval(c,-5,-23,15,5,wood,ink);
        place(c,-6,-5,.32,0,ctx=>stamp(ctx,'star'));
        if(!t) drop(c,20,-10,.53);
    }

    function bird(c,t,w) {
        for(const d of sides) {
            const a=d*(-.5+1.15*t+.3*w);
            oval(c,24*d,7-18*t,16,8,blue,teal,-a);
        }
        oval(c,0,1,22,23,'#4daaf8',teal);
        oval(c,0,7,18,15,'#d8ffff');
        path(c,blue,teal,[-6,-20],[-16,-32,-4,-33,0,-24],[11,-34,12,-23,6,-20]);
        face(c,t>.5,0,-4);
        path(c,gold,ink,[-5,2],[0,-2],[6,2],[0,8]);
    }

    function kite(c,t,w) {
        const x=9*t,y=7-27*t+4*w;
        const angle=.87-.5*t+.15*w;
        path(c,null,ink,[x-22*Math.sin(angle),y+22*Math.cos(angle)],
            [-32,33,-20,-19,-11-25*t,-29+43*t]);
        c.translate(x,y);
        c.rotate(angle);
        path(c,gold,ink,[0,-27],[22,-6],[0,22],[-22,-6]);
        path(c,rose,ink,[0,-27],[22,-6],[-22,-6],[0,22],[0,-27]);
        path(c,null,ink,[0,-27],[0,22]);
        path(c,rose,ink,[-10,21],[10,29],[10,21],[-10,29]);
    }

    function wool(c,t,w) {
        path(c,null,yarn,[-46,18],[-31,41,-9,5,5,16]);
        if(t) {
            oval(c,10,19,15*t,8*t,peach,ink,.24);
            for(const d of sides) oval(c,18+d*5,13,5*t,6*t,cream,ink);
        }
        c.translate(-14*t,8-10*t+3*w);
        c.rotate(4*t+.23*w);
        oval(c,0,0,22,22,yarn,ink);
        for(const d of sides) {
            path(c,null,cream,[-18,d*10],[-6,-4,d*12,-11,18,d*11]);
            path(c,null,cream,[d*9,-19],[d*20,-7,d*5,20]);
        }
    }

    function cup(c,t) {
        if(t<1) oval(c,0,23,30*(1-t),7*(1-t),'#d78153',wood);
        c.rotate(1.27*(1-t));
        oval(c,22,2,9,10,null,ink);
        path(c,cream,ink,[-23,-13],[23,-13],[20,29,-19,30,-23,-13]);
        oval(c,0,-13,23,6,peach,ink);
        place(c,0,4,.41,0,ctx=>stamp(ctx,'heart'));
        if(t>.55) for(const d of sides) path(c,null,cream,[6*d,-22],[14*d,-30,4*d,-33]);
    }

    function feather(c,t,w) {
        if(t) place(c,10,1-12*t,.67*t,0,ctx=>bird(ctx,t,w));
        c.translate(-13*t,10-15*t+3*w);
        c.rotate(.78-.67*t+.12*w);
        path(c,blue,teal,[0,14],[-26,0,-4,-25,11,-27],[19,-7],[8,-3],[17,-3],[15,6,0,14]);
        path(c,null,ink,[-9,24],[5,1]);
        if(!t) drop(c,-19,7,.57);
    }

    function ship(c,t,w) {
        c.translate(-13*t,7+3*w);
        c.rotate(.29*(1-t));
        path(c,cream,ink,[-4,0],[-4,-41],[26,-1]);
        if(t<.73) oval(c,6,-15,6,7,teal,ink);
        else path(c,gold,ink,[4,-10],[1,-19],[10,-21],[12,-11]);
        path(c,leaf,pine,[-34,-7],[0,0],[34,-7],[21,26,-22,26,-34,-7]);
        path(c,null,pine,[-23,1],[8,7,27,1]);
    }

    function letter(c,t,w) {
        c.translate(-8*t,8-12*t+3*w);
        c.rotate(.47-.5*t);
        path(c,cream,ink,[-26,-17],[26,-17],[26,17],[-26,17]);
        path(c,'#fbcf81',ink,[-26,-17],[0,3],[26,-17]);
        place(c,0,2,.41,0,ctx=>stamp(ctx,'heart'));
        if(!t) drop(c,-16,1,.57);
        if(t>.48) place(c,17,-15,2*t-.96,t,ctx=>{
            for(let i=0;i<5;i++) {
                ctx.rotate(Math.PI*.4);
                oval(ctx,0,7,5,7,'#ff97a3',ink);
            }
            oval(ctx,0,0,5,5,gold,ink);
        });
    }

    function cabin(c) {
        path(c,peach,ink,[-16,-7],[16,-7],[16,11],[-16,11]);
        path(c,rose,ink,[-22,-6],[0,-20],[22,-6]);
        path(c,wood,ink,[-5,11],[-5,-1,5,-1,5,11]);
        for(const d of sides) oval(c,10*d,0,3,3,cream,ink);
    }

    // A missing branch, a stray paddle or a friend needs attention. Each
    // half has its *own* resolution. Waiting never fixes the second half.
    const actions={
        pathBunny:[lantern,(c,t,w)=>{
            path(c,wood,ink,[-38,27],[0,10,38,27],[38,34],[0,17,-38,34]);
            if(t) glow(c,7,1,46*t,'#ffef64');
            c.translate(14-28*t,2-8*arch(t)+2*w);
            rabbit(c,t);
        }],
        pathBoat:[duck,(c,t,w)=>{
            oval(c,0,20,36,8,null,cream);
            c.rotate((1-t)*(.52+.36*w));
            boat(c);
        }],
        kittenBunny:[(c,t)=>{
            c.translate(0,-12*arch(t));
            rabbit(c,t);
            thread(c,t);
        },(c,t,w)=>{
            if(t<1) for(const d of sides) drop(c,d*24,-29+w*5*d,.55);
            c.translate(0,10);
            kitten(c,t);
            if(t) place(c,14*(1-t),-28,t,.15,canopy);
        }],
        kittenBoat:[fish,(c,t,w)=>{
            c.translate(0,17*(1-t)+3*w);
            c.rotate(-.41*(1-t));
            boat(c);
            if(t<.65) {
                oval(c,-8,5,6,5,teal);
                drop(c,-5,-13+3*w,.51);
            } else path(c,gold,ink,[-14,8],[-13,-2],[-3,-1],[-4,9]);
        }],
        pathPlant:[(c,t)=>branch(c,t,squirrel),ladder],
        pathBird:[(c,t,w)=>{
            if(t) place(c,0,2,.84*t,0,ctx=>boot(ctx,1,w));
            place(c,5*w-14*t,9-15*t,1-.16*t,0,ctx=>boot(ctx,t,w));
        },(c,t)=>{
            path(c,'#9397b9',ink,[-37,28],[-19,12],[20,9],[30,30]);
            place(c,1-13*t,-5-12*arch(t),.52,.3*(1-t),ctx=>visitors.hedgehog(ctx,1));
            if(t>.4) for(const d of sides) oval(c,d*13-12,21,13,6,peach,ink,-d*.26);
            else drop(c,22,-14,.48);
        }],
        kittenPlant:[(c,t)=>branch(c,t,kitten),kite],
        kittenBird:[(c,t,w)=>{
            c.translate(0,7-14*t);
            bird(c,t,w);
            if(t<.6) for(const d of sides) drop(c,29*d,19+d*w*4,.5);
        },wool],
        bunnyPlant:[cup,(c,t,w)=>{
            c.translate(0,8-7*arch(t));
            rabbit(c,t);
            place(c,-34+11*t,-40+48*t+2*w,.86,t*.36,ctx=>{
                oval(ctx,0,0,12,12,'#f54e50',ink);
                oval(ctx,-4,-4,2,4,cream);
                oval(ctx,5,-11,7,4,leaf,pine,-.51);
            });
        }],
        bunnyBird:[feather,(c,t,w)=>{
            path(c,null,wood,[-51,25],[-31,41-29*t,-13,12]);
            c.translate(12-20*t,4+w*4);
            rabbit(c,t);
            path(c,leaf,pine,[-31,11],[1,23,32,11],[26,34,-23,38,-31,11]);
            path(c,null,pine,[-20,20],[-5,28,18,21]);
            if(t) for(const d of sides) oval(c,d*20,11,10*t,6*t,cream,ink,d*.52);
        }],
        boatPlant:[ship,(c,t)=>{
            c.translate(-14*t,13-13*t);
            path(c,cream,ink,[-29,7],[29,9],[26,24,-26,21,-29,7]);
            oval(c,11,-4,18,18,'#f18852',ink);
            path(c,null,wood,[11,-4],[6,2,1,-7,10,-12],[21,-16,24,6,11,8]);
            oval(c,-18,-4,12,12,'#ffe39c',ink);
            for(const d of sides) {
                const x=-18+d*7;
                path(c,null,ink,[x,-13],[x,-21]);
                oval(c,x,-22,3,4,gold,ink);
            }
            path(c,null,ink,[-22,-5],[-18,-10+10*t,-14,-5]);
            if(t>.5) path(c,leaf,pine,[-37,12],[0,25,36,12],[21,37,-20,35,-37,12]);
        }],
        boatBird:[(c,t,w)=>{
            c.translate(8*t,-4+3*w);
            bird(c,t,w);
            if(t<.65) question(c,29,-29,.37);
            else place(c,33,-23,.68,0,cabin);
        },letter]
    };

    function medal(c,root,x,y,size) {
        place(c,x,y,size,0,ctx=>{
            ctx.lineWidth=3;
            oval(ctx,0,0,37,37,gold,ink);
            oval(ctx,0,0,32,32,'#4c75a5',cream);
            ctx.save();
            ctx.clip();
            clues[root](ctx,0);
            ctx.restore();
            glint(ctx,19,-27,8);
        });
    }

    function preview(c,s,roots,time) {
        for(const i of [0,1]) {
            const d=sides[i],x=75*d;
            glow(c,x,0,65,i?'#39e7ff':'#ffd760');
            path(c,i?blue:gold,ink,[x-26,10],[x-23,54],[x,43],[x+23,54],[x+26,10]);
            if(s.seen?.[i]) medal(c,roots[i],x,-5,1.23);
            else question(c,x,-5,1.14);
        }
        if(s.seen?.every(Boolean)) for(const d of sides)
            glint(c,d*14,-7+5*Math.sin(4*time+d),6);
    }

    // A continuous pop-up picture combines both familiar objects. The
    // colour of the horizon maps to the earlier walk, not to an answer.
    function world(c,roots,time,both,running) {
        const night=roots[0]==='path',tree=roots.includes('plant');
        const wet=roots.includes('boat')||roots.includes('bird');
        const background=night?'#535693':wet?'#7bd8f5':'#efbf89';
        c.lineWidth=3;
        path(c,'#f1af55',ink,[-152,28],[-168,-33,-122,-56],[0,-73,122,-56],[168,-33,152,28],
            [143,65,101,61],[0,56,-101,61],[-143,65,-152,28]);
        path(c,background,cream,[-147,28],[-162,-28,-121,-51],[0,-68,121,-51],[162,-28,147,28],
            [141,59,101,56],[0,51,-101,56],[-141,59,-147,28]);
        c.save();
        c.clip();
        if(night) {
            place(c,0,-29,.78,0,ctx=>stamp(ctx,'moon'));
            for(let i=0;i<5;i++) glint(c,97-48*i,i%2?-22:-37,3.2+Math.sin(time*3+i));
        } else {
            oval(c,0,-16,28,28,'#ffe870','#fff4b2');
            for(const d of sides) {
                const x=(63+4*Math.sin(time))*d;
                oval(c,x,-30,37,10,'#fff8e9c5');
                oval(c,x+9,-38,17,10,'#fff8e9c5');
            }
        }
        if(tree) {
            path(c,wood,ink,[-19,23],[-3,9,-10,-34],[8,-43],[4,7,21,23]);
            for(let i=-2;i<=2;i++) oval(c,i*30,-52+3*i*i,24,20,i%2?'#4fbc7e':leaf,pine);
            if(night) place(c,0,-32,.87,0,cabin);
        }
        for(const d of sides) oval(c,d*94,37,109,44,'#4fba92',pine);
        if(night) {
            path(c,wood,ink,[-92,29],[-5,-37,92,29],[87,41],[-3,-17,-90,41]);
            path(c,null,peach,[-87,31],[-6,-28,86,31]);
            for(const d of sides) {
                oval(c,d*17,-1,3,11,wood,ink);
                oval(c,d*17,-12,5,5,cream,gold);
            }
        }
        const ground=wet?water:leaf;
        path(c,ground,teal,[-170,20],[-90,11,-30,27,14,20],[84,12,119,24,170,21],[170,80],[-170,80]);
        for(let i=-3;i<4;i++) {
            const x=i*43+3*Math.sin(i+time*3),y=34+(i%2)*6;
            path(c,null,wet?cream:pine,[x-5,y],[x,y+4,x+9,y-1]);
        }
        if(both) for(let i=-3;i<4;i++) glint(c,40*i,33+7*Math.sin(time*4+i),6);
        c.restore();
        if(!running) for(const i of [0,1]) medal(c,roots[i],123*sides[i],-14,.69);
    }

    // Only an opened gift or a real shared moment can supply the little
    // push at the fold. Even in the still frame its action remains legible.
    function nudge(c,m,t) {
        const kind=m?.type;
        if(!kind) return;
        c.save();
        c.translate(0,22);
        c.lineWidth=2.6;
        const count=kind==='rescue'?(m.key==='two'?2:1):kind==='bloom'?[1,2,3].includes(m.detail)?m.detail:1:3;
        const waterDrop=kind==='friend'?m.detail==='splash':m.key==='lily'||m.key==='waterwheel';
        const burst=ease(t/.82);
        for(let i=0;i<count;i++) {
            const pulse=arch(ease((t-i*.35)/.48));
            const x=(i-(count-1)/2)*(11+5*burst),y=-burst*(i%2?9:1)-7*pulse;
            if(kind==='toy') {
                place(c,x,y,.58,.6*(i-1)+pulse,ctx=>{
                    path(ctx,cream,ink,[-9,-11],[8,-11],[8,10],[-9,10]);
                    path(ctx,null,rose,[-4,-6],[4,-6]);
                    path(ctx,null,wood,[-4,0],[2,0]);
                });
            } else if(waterDrop) drop(c,x,y,.52+.35*pulse);
            else if(kind==='friend'&&m.detail==='tap') {
                oval(c,0,0,5+7*i+4*pulse,3+4*i+2*pulse,null,cream);
            } else if(kind==='friend'&&m.detail==='blow') {
                const u=y+10*(i-1);
                path(c,null,cream,[-23,u],[13,u],[28,u,20,u-14,14,u-7]);
            } else {
                glow(c,x,y,17+10*pulse,'#ffe44e');
                glint(c,x,y,7+7*pulse);
            }
        }
        if(kind==='bloom'&&burst) place(c,0,14,burst,.3*t,ctx=>{
            for(let i=0;i<6;i++) {
                ctx.rotate(Math.PI/3);
                oval(ctx,0,8,4,8,waterDrop?cream:rose,ink);
            }
            oval(ctx,0,0,6,6,gold,ink);
        });
        c.restore();
    }

    function choice(c,seat,mark,x,y,ready) {
        const size=ready ? .57 : .47;
        place(c,x,y,size,0,ctx=>{
            ctx.lineWidth=4;
            if(ready) glow(ctx,0,0,36,'#fffec1');
            stamp(ctx,mark,seat?blue:gold);
        });
    }

    // Each envelope sits on its reader's bank. A seal says only that the
    // reader guessed. It opens when the original speaker tells the story.
    function paperHeart(c,d,sealed,opened) {
        place(c,d*24,43,.93,.08*d,ctx=>{
            ctx.lineWidth=2.3;
            if(opened)glow(ctx,0,-7,33,'#fffd96');
            path(ctx,cream,ink,[-19,-11],[19,-11],[19,11],[-19,11]);
            path(ctx,peach,ink,[-19,-11],[0,opened?-25:2],[19,-11]);
            path(ctx,null,wood,[-18,10],[0,-2],[18,10]);
            if(!sealed)return;
            if(!opened)oval(ctx,0,0,8,8,'#b63556',ink);
            place(ctx,0,opened?-8:0,opened?.61:.24,0,sub=>{
                sub.lineWidth=opened?3:2;
                stamp(sub,'heart',opened?rose:cream);
            });
            if(opened)for(const k of sides)glint(ctx,k*15,-16,5);
        });
    }

    return function drawCross(c,s,time,reduced) {
        const {cross,stage,first}=s;
        if(!cross||!Object.hasOwn(actions,cross.key)||s.hand) return;
        const {key,roots,arrives,pace}=cross;
        if(!Array.isArray(roots)||roots.length!==2||!roots.every(r=>typeof r==='string'&&Object.hasOwn(clues,r))) return;
        if(key!==roots[0]+roots[1][0].toUpperCase()+roots[1].slice(1)) return;
        const peek=stage==='peek',guess=stage==='guess',open=stage==='open',both=stage==='both';
        const done=stage==='won'||stage==='return'||both;
        const running=open&&pace?.length===2;
        const pass=running?relayFrame(cross,time,reduced):null;
        const picnic=leafFrame(cross,pass,time,reduced);
        const spread=picnic?.appear??0;
        const anchors=[];
        const limit=pass?.end??(open?2:1.6);
        const sec=pass?.sec??(reduced?limit:Math.min(limit,Math.max(0,time)));
        c.save();
        c.lineJoin='round';
        c.lineCap='round';
        c.lineWidth=2.6;
        if(peek) preview(c,s,roots,sec);
        else {
            world(c,roots,sec,both,running);
            if(stage==='trail'||stage==='listen'||stage==='care') {
                if(stage==='care')guest.meet(c,cross.care,sec);
                else guest.follow(c,stage==='listen',sec,cross.leaf?.scout);
                c.restore();
                return;
            }
            const reunion=(stage==='return'||both)&&guest.ready(cross.care);
            for(const i of [0,1]) {
                const d=sides[i];
                const visible=running||(guess&&s.hints?.[i]);
                const route=visible&&pace?.[i];
                const pose=route&&trail(c,d,route,open,sec,pass?.ticks[i],spread);
                const x=running&&pose?pose.x+d*11*spread:d*(reunion?65:55);
                anchors.push(x+14*d);
                const early=arrives===i;
                const show=open&&!running?ease((sec-(early?0:.81))/.55):1;
                if(show===0) continue;
                const chosen=done&&i===first;
                const later=done&&!chosen&&!both;
                const progress=ease((sec-.08)/1.42);
                const helped=chosen?(stage==='won'?progress:1):both?progress:0;
                const wave=Math.sin(6*sec+d)*ease(limit-sec);
                const y=(running&&pose?pose.y:guess?-7:-2)+3*wave-10*arch(show);
                if(pass&&pass.count===pass.total&&(picnic?.move>.5?picnic.arrives:pass.to)===i) {
                    glow(c,x,0,54,'#fff7a0');
                } else if(!pass&&early&&open&&(!running||pose?.arrived)) {
                    glow(c,x,1,50,'#fff7a0');
                    place(c,d*85,-39,.65,0,ctx=>stamp(ctx,'star'));
                    glint(c,d*102,-47,5);
                } else if(helped) glow(c,x,y,49,'#fffc97');
                const size=(guess||running ? .74 : .93)+.06*helped+.14*arch(show)-.09*spread;
                c.save();
                c.globalAlpha*=show;
                c.lineWidth=2.5;
                place(c,x*show,y,show*size,d*(1-show)*.42,ctx=>actions[key][i](ctx,helped,wave));
                c.restore();
                if((stage==='help'&&s.scanned?.[i])||(done&&i===1-first))
                    outlook(c,d,cross.outlook?.[i],both?progress:0);
                if(later) choice(c,i,'moon',x+30*d,42,false);
                if(helped>.6) {
                    glint(c,x+33*d,20,7);
                    if(!both||!cross.why?.[i])choice(c,i,'heart',x+21*d,42,true);
                }
                if(guess||stage==='help') {
                    const marks=guess?s.guesses:s.votes;
                    for(const n of [0,1]) if(marks?.[n]===i)
                        choice(c,n,'heart',(guess?d*89:x)+15*sides[n],guess?-44:44,s.readyPair?.[n]);
                }
            }
            if(reunion)guest.revisit(c,cross.care,both,sec);
            if(stage==='return'&&s.readyPair?.some(Boolean)) {
                path(c,ink,cream,[-16,23],[16,23],[36,23,36,53,16,53],
                    [-16,53],[-36,53,-36,23,-16,23]);
                for(const n of [0,1]) {
                    const x=15*sides[n];
                    if(s.readyPair[n]) choice(c,n,'heart',x,38,true);
                    else oval(c,x,38,9,9,null,cream);
                }
            }
            if(stage==='return'&&s.heart)for(const i of [0,1]) {
                if(s.heart.cards[i].length)paperHeart(c,sides[i],s.heart.picks[i]!=null,s.seen[i]);
            }
            if(stage==='leaf'||stage==='exchange')visit(c,stage==='leaf'?sec:limit);
            if(pass) {
                if(cross.thread&&spread<1)place(c,0,-16,.64*(1-spread),0,ctx=>nudge(ctx,cross.thread.moment,sec));
                if(picnic)delivery(c,picnic,cross.care);
                relay(c,pass,anchors,picnic);
            } else if(open) nudge(c,cross.thread?.moment,sec);
            if(both) {
                if(!reunion)place(c,0,-6,.8+.22*arch(ease(sec/1.6)),0,ctx=>stamp(ctx,'heart'));
                for(const i of [0,1])if(cross.why?.[i])souvenir(c,i,cross.why[i],sec);
            }
        }
        c.restore();
    };
}
