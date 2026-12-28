import {leafBaskets,leafItems,leafStories} from '../../echo_leaf_stories_core.js';
import {leafItem,leafPass} from '../../echo_leaf_core.js';
import {createGuestArt} from './echo_guest_art.js';

const ink='#352749',cream='#fff8d9',pine='#205449',blue='#54ddff';
const gold='#ffcb45',pink='#ff7492',fur='#ffc66e',wood='#92452a';
const ease=t=>{
    const p=Math.max(0,Math.min(1,t));
    return p*p*(3-2*p);
};
const bounce=t=>Math.sin(t*Math.PI);
const sides=[-1,1];

// Do not even read either pocket while guessing or counting. The basket
// belongs to the last ordinary catcher, regardless of which seat saw it.
export function leafFrame(cross,pass,time,reduced) {
    if(!pass||pass.count!==pass.total)return;
    const p=reduced?1:Math.min(1,(time-pass.end)/1.6);
    if(p<=0)return;
    const {leaf,arrives}=cross;
    if(!leaf||!Number.isInteger(leaf.story)||!leafStories[leaf.story]||
        !Number.isInteger(leaf.bag)||!leafBaskets[leaf.bag]||(arrives!==0&&arrives!==1))return;
    if(![0,1,2,3].includes(leafItem(leaf))||(arrives!==pass.to)!==leafPass(leaf))return;
    const basket=leafBaskets[leaf.bag];
    const across=leafItems.map((_,i)=>i).filter(i=>!basket.includes(i));
    const move=ease((p-.25)/.36),take=ease((p-.61)/.32);
    return {arrives,need:leafItem(leaf),story:leaf.story,
        items:pass.to?[across,basket]:[basket,across],appear:ease(p/.22),
        again:arrives!==pass.to,move,take,settle:ease((p-.85)/.15)};
}

export function createLeafArt({oval,path,glow,glint,place,question,stamp,rabbit,bird}) {
    function apple(c) {
        path(c,'#ff4d54',ink,[0,-9],[-13,-16,-19,3,-8,12],[-3,15,0,12],
            [4,15,8,12],[19,3,13,-16,0,-9]);
        path(c,null,wood,[0,-8],[-1,-14,-4,-15]);
        oval(c,6,-13,6,3.4,'#91e34b',pine,-.45);
        oval(c,-7,-3,2.5,4,cream,null,.32);
    }

    function water(c) {
        path(c,blue,ink,[0,-17],[-5,-9,-13,-2,-12,5],[-11,19,11,19,12,5],[13,-2,5,-9,0,-17]);
        path(c,null,cream,[-5,0],[-8,5,-4,8]);
    }

    function pillow(c) {
        path(c,'#d2bfff',ink,[-14,-3],[-22,-17,-8,-11],[0,-13,8,-11],[22,-17,14,-3],
            [16,1,14,4],[22,17,8,11],[0,13,-8,11],[-22,17,-14,4],[-16,1,-14,-3]);
        path(c,null,cream,[-9,-4],[0,-7,9,-4]);
        path(c,null,'#8961c6',[-10,5],[0,9,10,5]);
    }

    function umbrella(c,held=false) {
        if(!held)path(c,null,ink,[0,-15],[0,10],[0,20,8,15,7,10]);
        else path(c,null,ink,[0,-15],[0,-10]);
        path(c,pink,ink,[-17,2],[-15,-18,15,-18,17,2],[11,-2,6,2],[0,-2,-6,2],[-11,-2,-17,2]);
        path(c,gold,ink,[-6,2],[-6,-15,6,-15,6,2],[0,-2,-6,2]);
    }
    const items=[apple,water,pillow,umbrella];

    function basket(c,contents,f) {
        const pick=contents.indexOf(f.need),lit=pick>=0?f.move:0;
        c.lineWidth=2.6;
        if(lit)glow(c,0,0,54*lit,'#fffa8d');
        path(c,null,wood,[-30,11],[-30,-49,30,-49,30,11]);
        path(c,null,gold,[-27,11],[-27,-43,27,-43,27,11]);
        oval(c,0,14,35,9,wood,ink);
        for(const [i,item] of contents.entries()) {
            const x=sides[i]*16,selected=pick===i?lit:0;
            const y=1-10*selected;
            oval(c,x,y,15.8+selected,16.8+selected,selected?gold:cream,selected?ink:wood);
            place(c,x,y,.78+.1*selected,0,items[item]);
        }
        path(c,'#e89346',ink,[-33,13],[33,13],[26,35],[21,44,-21,44,-26,35]);
        for(const x of [-16,0,16])path(c,null,wood,[x,19],[x*.83,38]);
        path(c,null,'#ffe18c',[-26,27],[0,33,26,27]);
        path(c,lit?gold:'#ffcc8f',ink,[-34,11],[0,16,34,11],[34,17],[0,22,-34,17]);
        if(lit) {
            glint(c,sides[pick]*16+14,-24,7*lit);
            glint(c,sides[pick]*16-16,-15,4*lit);
        }
    }

    function mouse(c,f={}) {
        const sleepy=f.need===2,blink=sleepy||f.take>.72;
        c.lineWidth=2.2;
        path(c,null,wood,[-5,15],[-25,28,-21,7,-14,6]);
        if(f.need===3&&f.settle>.5)path(c,null,ink,[17,-32],[17,8],[17,17,10,13,12,8]);
        oval(c,0,7,14,15,fur,ink);
        for(const d of sides) {
            oval(c,13*d,-22,8,8,fur,ink);
            oval(c,13*d,-22,4.7,4.7,pink);
        }
        oval(c,0,-10,18,15,fur,ink);
        oval(c,0,-4,11,7,cream);
        for(const d of sides) {
            const x=d*7;
            if(blink)path(c,null,ink,[x-3,-10],[x,-10+(sleepy?5:-6),x+3,-10]);
            else oval(c,x,-11,2.4,3.3,ink);
            oval(c,13*d,-6,3.8,2.2,pink);
            path(c,null,ink,[12*d,-4],[21*d,-2]);
        }
        oval(c,0,-7,3,2.3,ink);
        path(c,null,ink,[-3,-3],[0,1,3,-3]);
        if(f.story===4&&f.settle)for(const d of sides)
            place(c,d*18,2,.25*f.settle,0,water);
        if(f.story===6&&f.settle)oval(c,18,-23,8*f.settle,8*f.settle,'#a2eaffc7',cream);
    }

    function surprise(c,story,t) {
        if(story===1) {
            // The two apple slices drift towards the two hands.
            for(const d of sides)place(c,d*(12+15*t),13-6*bounce(t),t,d*.55,ctx=>
                path(ctx,cream,'#d53947',[-8,-2],[8,-2],[7,9,-7,9,-8,-2]));
        } else if(story===2) {
            for(const d of sides)place(c,16*d,16,.9*t,0,ctx=>{
                oval(ctx,d*3,-6,2,5,cream,wood,d*.7);
                oval(ctx,0,0,7,5,cream,wood);
                oval(ctx,-3*d,-1,1.3,1.3,ink);
            });
        } else if(story===5) {
            place(c,-19,11,t,0,ctx=>{
                for(let n=0;n<5;n++) {
                    ctx.rotate(Math.PI*.4);
                    oval(ctx,0,5,3.7,4,pink,wood);
                }
                oval(ctx,0,0,4,4,gold,wood);
            });
        } else if(story===7) {
            place(c,15,15,t,0,ctx=>{
                ctx.lineWidth=3;
                path(ctx,null,wood,[0,3],[12,3,13,-12,7,-8]);
            });
        } else if(story===10) {
            place(c,0,13,t,0,ctx=>{
                path(ctx,'#91e34b',pine,[-22,-5],[-7,2,22,-5],[13,10,-11,10,-22,-5]);
                path(ctx,null,pine,[-18,-4],[9,4]);
            });
        }
    }

    // Keep both contents readable, including on a still frame. Light the
    // matching item, then send a copy along the water into the small paws.
    function deliver(c,f,care) {
        const {take,settle,story,need}=f;
        const slot=f.items[f.arrives].indexOf(need);
        const x=(sides[f.arrives]*111+sides[slot]*16)*(1-take);
        const rain=need===3;
        const y=-9+20*take+34*bounce(take)-(rain?42*settle:0);
        c.lineWidth=2;
        if(care) {
            if(take)guest.present(c,care,x,y,bounce(take),settle);
            return;
        }
        for(const d of sides) oval(c,d*(11-2*take),12,4,4.5,fur,ink);
        if(take>0) {
            glow(c,x,y,26,'#fffc98');
            const size=rain?(story===11?1.12:.69):story===8?.29:.1;
            const scale=.83+.21*bounce(take)+size*settle;
            place(c,x,y,scale,bounce(take)*.32,rain&&settle?ctx=>umbrella(ctx,true):items[need]);
            if(rain&&settle)for(const d of sides)
                place(c,d*23,-51,.33*settle,-.2,water);
            if(settle)surprise(c,story,settle);
        }
    }

    // No state or pocket values are passed in here. Even the eye direction
    // and expression stay neutral until the pair actually opens the story.
    function visit(c,time) {
        const t=ease(time/.54);
        if(!t)return;
        const hop=bounce(t);
        oval(c,0,37,21*t,4*t,'#3426436d');
        place(c,0,11-16*hop,.96*t,.18*hop,ctx=>{
            mouse(ctx);
            for(const d of sides)oval(ctx,d*10,11,4,4.5,fur,ink);
        });
        if(t>.6)question(c,0,-39,.56*ease((t-.6)/.4));
    }

    const guest=createGuestArt({oval,path,glow,glint,place,stamp,mouse,rabbit,bird,visit,items});
    function delivery(c,f,care) {
        if(!f.appear)return;
        const target=guest.ready(care)&&care.want===f.need?care:null;
        c.save();
        c.globalAlpha*=f.appear;
        for(const i of [0,1]) {
            place(c,111*sides[i],10*(1-f.appear),f.appear,0,ctx=>basket(ctx,f.items[i],f));
        }
        place(c,0,18*(1-f.appear)-5*bounce(f.move),f.appear,.08*sides[f.arrives]*f.move,
            ctx=>target?guest.arrival(ctx,target,f.take):mouse(ctx,f));
        deliver(c,f,target);
        c.restore();
    }
    return {visit,delivery,guest};
}
