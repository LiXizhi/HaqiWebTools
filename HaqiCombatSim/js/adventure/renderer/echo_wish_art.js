import {createKeepsakeArt} from './echo_keepsake_art.js';
import {keepsakeIndex} from '../../echo_keepsake_core.js';

// The two glass baubles show two requests, even when the players have
// raised the same child before. A crescent saves one request for the reunion.
const ink='#352749', cream='#fff8d9', gold='#ffc83b', rose='#ff657b';
const teal='#174a62', blue='#60ecfe', green='#205449';
const sides=[-1,1];

export function createWishArt({oval,path,glow,glint,drop,stamp,ease,arch,question}) {
    function happy(c,x,y,gap,smile) {
        for (const d of sides) {
            const xx=x+gap*d;
            if (smile) path(c,null,ink,[xx-3,y+1],[xx,y-6,xx+3,y+1]);
            else oval(c,xx,y,2.6,3.7,ink);
            oval(c,xx+3*d,y+5,3.5,2,rose);
        }
        const a = smile ? 4 : -3;
        path(c,null,ink,[x-3,y+5],[x,y+5+a,x+3,y+5]);
    }

    function road(c,t) {
        const windows=t>.64?'#ffef79':'#4a5185';
        path(c,'#ffcc8e',ink,[-14,-13],[14,-13],[14,5],[-14,5]);
        path(c,rose,ink,[-20,-11],[0,-27],[20,-11]);
        path(c,windows,ink,[-4,5],[-4,-5,4,-5,4,5]);
        for (const d of sides) oval(c,d*9,-4,3,3,windows,ink);
        for (let i=0;i<4;i++) {
            const x=[-8,3,8,0][i], y=28-6*i;
            const lit=ease(t*4.5-i);
            if (lit) glow(c,x,y,16*lit,'#ffff91');
            oval(c,x,y,7-i,3,lit?'#fff694':'#5881a9',lit?gold:teal);
        }
    }

    function kitten(c,t) {
        c.translate(0,3-6*arch(t));
        path(c,'#ffa856',ink,[-20,-4],[-19,-23],[-6,-13],[6,-13],[19,-23],[20,-4],
            [29,22,-29,22,-20,-4]);
        for (const d of sides) {
            path(c,rose,null,[d*16,-16],[d*10,-11],[d*16,-7]);
            for (const y of [1,7]) path(c,null,ink,[d*17,y],[d*27,1.5*y-2]);
            oval(c,d*8,16,6,4,cream,ink);
        }
        path(c,'#c36436',null,[-4,-12],[4,-12],[0,-4]);
        happy(c,0,-1,9,t>.55);
    }

    function mist(c,t,ms) {
        if (t===1) return;
        c.globalAlpha *= .76*(1-t);
        for (const d of sides) {
            const x=d*(7+16*t)+4*Math.sin(ms/470+d);
            oval(c,x,18+d*6,22,5,'#defaff',teal);
            oval(c,x-4,16+d*6,13,4,cream);
        }
    }

    function umbrella(c,t) {
        for (const d of sides) {
            const a=d*(.42-.34*t);
            oval(c,d*11,-5,6,16,cream,ink,a);
            oval(c,d*11,-6,2.8,11,'#ff94b0',null,a);
        }
        oval(c,0,10,18,15,cream,ink);
        happy(c,0,8,8,t>.5);
        if (!t) {
            drop(c,-18,-6,.48);
            return;
        }
        c.save();
        c.translate(17,18);
        c.scale(t,t);
        path(c,null,green,[0,0],[-4,-37,-19,-44]);
        c.translate(-18,-39);
        path(c,'#83e878',green,[-27,4],[-14,-24,18,-17,29,4],[16,-4,10,4],[0,-1,-10,4],[-18,-1,-27,4]);
        path(c,null,green,[-10,4],[-9,-6,0,-10],[10,-6,10,4]);
        c.restore();
    }

    function boat(c,t,ms) {
        const tide=ease(t*1.6), sail=ease((t-.3)/.7);
        oval(c,0,21-8*tide,23+12*tide,5+5*tide,t?'#49d6ff':'#c48863',teal);
        c.translate(-7+15*sail,7-9*tide+2*tide*Math.sin(ms/330));
        c.rotate(-.31*(1-tide)+.13*tide*Math.sin(ms/305));
        path(c,cream,ink,[-16,0],[0,-19],[16,0]);
        path(c,rose,ink,[-25,-5],[0,0],[25,-5],[14,12],[-14,12]);
        path(c,null,ink,[-25,-5],[0,6],[25,-5]);
        if (sail) path(c,null,cream,[-27,11],[-14,18,5,13]);
    }

    function plant(c,t) {
        const rise=ease(t*1.6-.6);
        oval(c,0,21,22,8,'#b86b45',ink);
        path(c,null,green,[0,19],[5,0,-8+8*rise,-5-11*rise]);
        for (const d of sides) {
            c.save();
            c.translate(0,8);
            c.scale(d,1);
            c.rotate(.52-1.15*rise);
            path(c,rise?'#89e969':'#d3aa40',green,[0,0],[3,-15,22,-8,26,-3],[17,8,4,10,0,0]);
            path(c,null,green,[0,0],[15,-2]);
            c.restore();
        }
        if (t<.55) drop(c,-7,-19+t*67,.88);
        if (!rise) return;
        c.scale(rise,rise);
        c.translate(0,-15);
        for (let k=0;k<5;k++) {
            c.rotate(2*Math.PI/5);
            oval(c,0,-8,6,7,rose,ink);
        }
        oval(c,0,0,6,6,gold,ink);
    }

    function drink(c,t) {
        const sip=arch(ease((t-.25)/.68));
        c.save();
        c.translate(-9,-2+5*sip);
        c.rotate(.77*sip-.12);
        oval(c,0,0,15,16,'#ffb441',ink);
        path(c,'#fb853f',ink,[0,0],[-4,7,-19,11,-23,-5],[-14,0,-9,-8,0,0]);
        const beak=5*(1-ease(t*2));
        path(c,'#ff7141',ink,[13,-4],[25,-beak],[17,1],[24,2+beak],[13,4]);
        if (t>.7) path(c,null,ink,[2,-4],[5,-10,9,-4]);
        else oval(c,6,-6,3,4,ink);
        oval(c,6,1,4,2,rose);
        c.restore();
        path(c,'#ffa075',ink,[-3,13],[26,13],[24,29,0,29,-3,13]);
        oval(c,11,13,15,4,t>.26?blue:'#98443d',ink);
        if (t<.29) drop(c,18,-13+86*t,.74);
        else if (sip>.36) drop(c,10,9,.43);
    }

    const wishes={fog:[road,kitten],rain:[umbrella,boat],heat:[plant,drink]};
    const {requests,clues}=createKeepsakeArt({oval,path,glint,drop,ease,arch,kitten,boat});
    const sky={fog:'#39508d',rain:'#4a82b2',heat:'#ffdb88'};

    // The old picture is complete, even while both new requests are still
    // waiting. Preserve its familiar silhouette from the first visit.
    function memory(c,scene,origin,ms,x,y,size) {
        c.save();
        c.translate(x,y);
        c.scale(size,size);
        c.lineWidth=2.4;
        path(c,'#e7a041',ink,[-18,13],[-16,33],[0,26],[16,33],[18,13]);
        oval(c,0,0,26,26,'#ecad45',ink);
        oval(c,0,0,22,22,sky[scene],cream);
        glint(c,0,-24,5);
        const fit=scene==='rain' ? .55 : .66;
        c.scale(fit,fit);
        c.lineWidth=3.1;
        wishes[scene][origin](c,1,ms);
        c.restore();
    }

    // Each half belongs to one seat. The first touch reveals just one clue;
    // the lights travel from the old picture to the new one after both taps.
    function preview(c,s,ms) {
        const origin=keepsakeIndex(s.weather,s.echo);
        if (origin<0) return;
        const dir=s.finder?-1:1;
        for (const d of sides) {
            c.save();
            c.translate(d*62,84);
            const past=d!==dir;
            if (!(past?s.seenThen:s.seenNow)) question(c,0,0,1.1);
            else if (past) memory(c,s.weather,origin,ms,0,0,1.25);
            else {
                c.lineWidth=2.4;
                oval(c,0,0,34,34,blue,ink);
                oval(c,0,0,30,30,sky[s.weather],cream);
                c.save();
                c.clip();
                clues[s.echo](c,ms);
                c.restore();
                glint(c,d*18,-27,8);
            }
            c.restore();
        }
        if (s.seenThen && s.seenNow) for (let k=0;k<3;k++) {
            glint(c,dir*(k-1)*15,80-5*Math.cos(k-1),5+2*Math.sin(ms/260-k));
        }
    }

    function bauble(c,scene,pictures,index,ms,t,selected,later,votes) {
        const rim=selected ? gold : later ? '#8d90d0' : cream;
        c.lineWidth=2.8;
        if (selected) glow(c,0,0,57+17*arch(t),'#fffb91');
        oval(c,0,0,39,39,rim,ink);
        oval(c,0,0,34,34,sky[scene],ink);
        c.save();
        c.clip();
        if (scene==='rain') {
            for(let i=0;i<7;i++) {
                const y=(ms/14+23*i)%64-36;
                path(c,null,'#c0fbff',[10*i-28,y],[10*i-30,y+6]);
            }
        } else if (scene==='heat') {
            oval(c,-19,-24,17,17,'#ff8a2b');
            oval(c,-19,-24,12,12,'#fffc89');
        }
        c.lineWidth=2.3;
        // In a new fog story the children have already lit the way. Keep
        // the mist behind their work so both pieces of wool are legible.
        const clear=scene==='fog' && pictures!==wishes.fog;
        if (clear) {
            c.save();
            mist(c,t,ms);
            c.restore();
        }
        c.save();
        pictures[index](c,t,ms);
        c.restore();
        if (scene==='fog' && !clear) mist(c,t,ms);
        c.restore();
        if (later || (selected && !votes)) {
            c.save();
            c.translate(index?27:-27,-26);
            c.scale(.62,.62);
            c.lineWidth=4;
            stamp(c,later?'moon':'heart');
            c.restore();
        }
        // Two players may prefer opposite endings or both vote for the
        // same one. Match the colours and sides of their fireflies above.
        if (votes) for (const seat of [0,1]) {
            if (votes[seat]!==index) continue;
            c.save();
            c.translate(seat?23:-23,29);
            c.scale(.67,.67);
            c.lineWidth=4;
            stamp(c,'heart',seat?blue:gold);
            c.restore();
        }
        if (t>.62) for (const d of sides) glint(c,33*d,18,7+3*arch(t));
    }

    // Echo the child's own colour and shape in its first independent action.
    function send(c,plan,flight,x,y) {
        const light=plan.power==='glow';
        for(let i=0;i<6;i++) {
            const f=flight-i*.064;
            if (f<=0 || f>=1) continue;
            c.save();
            c.translate(52+(x-52)*f+32*arch(f),y*f);
            const size=arch(f)*(.65-i*.09);
            c.scale(size,size);
            glow(c,0,0,52,light?'#ffe35c':'#7ffbff');
            if (plan.target==='egg') oval(c,0,0,12,12,light?gold:blue,ink);
            else if (light) stamp(c,'star');
            else for (const d of sides) oval(c,7*d,0,9,15,cream,teal,d*.51);
            c.restore();
        }
    }

    return function drawWishes(c,plan,ms,working,grown,thanks,build) {
        const votes=build?.votes;
        if (build?.echo && !votes && !plan.scene) return preview(c,build,ms);
        if (!plan.power || !plan.target || !Object.hasOwn(wishes,plan.scene)) return;
        const proposed=plan.first===0 || plan.first===1;
        if ((grown || working) && !proposed) return;
        const together=proposed && (!votes || votes[0]===votes[1]);
        const start=thanks?3130:4180;
        const elapsed=thanks||working ? ms-start : 0;
        const rise=ease(elapsed/850);
        const t=ease((elapsed-760)/1480);
        const origin=keepsakeIndex(plan.scene,plan.echo);
        const pictures=origin<0?wishes[plan.scene]:requests[plan.echo];
        const active=grown?1-plan.first:plan.first;
        // Slide the pendant into the gap as the chosen window grows.
        if (origin>=0) memory(c,plan.scene,origin,ms,(active?-20:20)*rise,84-15*rise,1-.26*rise);
        for (const index of [0,1]) {
            const selected=proposed && index===active;
            if (grown && !selected) continue;
            const d=index?1:-1;
            const lift=selected?rise:0;
            const x=d*(75-26*lift), y=89+15*lift;
            const size=(selected?1.08:together?.84:1)+.27*lift;
            const later=grown ? !rise : together && !selected;
            c.save();
            c.translate(x,y);
            c.scale(size,size);
            bauble(c,plan.scene,pictures,index,ms,selected?t:0,selected,later,votes);
            c.restore();
            if (selected && elapsed>0 && elapsed<1300) send(c,plan,elapsed/950,x,y);
        }
    };
}
