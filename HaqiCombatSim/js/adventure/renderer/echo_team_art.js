import { createWishArt } from './echo_wish_art.js';

// The two players bring different things to the nest. The visitor, its
// implements and the players' fireflies all keep their original map art.
const ink = '#352749', gold = '#ffc83b', blue = '#60ecfe', cream = '#fff8d9';
const green = '#205449', teal = '#174a62', rose = '#ff657b';
const tau = Math.PI*2;
const arch = p => Math.sin(p*Math.PI);
const ease = n => {
    const p = Math.min(1, Math.max(0, n));
    return p*p*(3-2*p);
};

export function createTeamArt({oval, path, glow, glint, reed, drop, firefly, stamp, eyes, question, drawRequest, visitors}) {
    const drawWishes=createWishArt({oval,path,glow,glint,drop,stamp,ease,arch,question});
    function source(c,power,x,y,size) {
        if (size<=0) return;
        if (!power) return question(c,x,y,.76);
        c.save();
        c.translate(x,y);
        c.scale(size,size);
        if (power==='glow') {
            glow(c,0,0,51,'#ffec53');
            for (let i=0;i<8;i++) {
                c.rotate(tau/8);
                path(c,gold,ink,[-4,-14],[0,-23],[4,-14]);
            }
            oval(c,0,0,13,13,gold,ink);
            glint(c,-2,-1,10);
        } else {
            glow(c,0,0,47,blue);
            const lines = [
                [[-19,-3],[3,-3],[18,-3,12,-22,2,-13]],
                [[-23,5],[16,5],[30,5,23,-13,18,-5]],
                [[-10,13],[0,13],[14,13,6,27,0,20]]
            ];
            for (const outline of [true,false]) {
                c.lineWidth = outline?7:3;
                for (const line of lines) path(c,null,outline?teal:'#acffff',...line);
            }
        }
        c.restore();
    }

    function nest(c,target,split,wobble) {
        oval(c,0,23,29,11,'#c58649',ink);
        if (target==='egg') {
            c.save();
            c.rotate(wobble);
            const seam = [[-21,3],[-13,-3],[-6,4],[1,-3],[9,5],[17,-1],[21,3]];
            if (!split) {
                path(c,cream,ink,[-21,3],[-21,-11,-12,-30,0,-30],[12,-30,21,-11,21,3],
                    [21,32,-21,32,-21,3]);
            } else {
                c.save();
                c.translate(0,12*split);
                path(c,cream,ink,...seam,[21,32,-21,32,-21,3]);
                c.restore();
            }
            if (split<1) {
                c.save();
                c.translate(19*split,-27*split);
                c.rotate(.8*split);
                c.scale(1-split,1-split);
                if (split) path(c,cream,ink,...seam,[21,-11,12,-30,0,-30],[-12,-30,-21,-11,-21,3]);
                oval(c,-6,-17,6,5,'#69c8bf');
                oval(c,9,-10,4,4,'#69c8bf');
                c.restore();
            }
            c.translate(0,12*split);
            oval(c,3,13,6,5,'#69c8bf');
            c.restore();
        } else if (target==='bud') {
            if (split<1) {
                c.save();
                c.rotate(wobble);
                c.translate(0,20*split);
                c.scale(1-split,1-split);
                path(c,'#ff89a9',ink,[0,16],[-41,11,-11,-23,0,-31],[11,-23,41,11,0,16]);
                path(c,'#ef517c',ink,[0,16],[-16,13,-6,-8,15,-15],[25,5,11,16,0,16]);
                path(c,null,cream,[-12,-6],[-11,-12,-5,-17]);
                c.restore();
            }
            for (const d of [-1,1]) {
                c.save();
                c.translate(0,17);
                c.scale(d,1);
                reed(c,0,0,.53-.75*split);
                c.restore();
            }
        } else question(c,0,-4,.87);
        path(c,'#edb454',ink,[-30,14],[0,28,30,14],[25,33,-23,37,-30,14]);
        path(c,null,cream,[-16,24],[0,30,14,24]);
    }

    function feather(c) {
        path(c,'#5df1fc',teal,[1,0],[10,-26,31,-35,48,-35],[46,-22,32,-15],
            [38,-15],[29,0,1,0]);
        path(c,null,cream,[-6,6],[16,-13,36,-25]);
    }

    function chick(c,flap,gift) {
        for (const d of [-1,1]) oval(c,d*9,20,8,4,gold,ink);
        path(c,'#4396fa',teal,[12,10],[34,-5],[29,11],[35,11],[20,23,12,17]);
        oval(c,0,3,22,19,'#539fff',teal);
        oval(c,-5,6,15,15,'#cefbff');
        path(c,'#43beff',teal,[-10,-16],[-23,-36,-5,-31,-2,-22],[10,-39,15,-23,5,-16]);
        oval(c,-4,-4,20,18,'#59b6fc',teal);
        path(c,'#7cf1ff',teal,[6,5],[12,-6,26,-5,33,-7-11*flap],[39,8-8*flap,14,24,6,5]);
        path(c,null,cream,[17,6],[25,4-4*flap]);
        oval(c,-11,-7,5,6,ink);
        oval(c,-12,-10,2,2,'white');
        oval(c,-5,2,5,3,rose);
        path(c,gold,ink,[-19,-4],[-34,1],[-20,7]);
        if (gift>0) {
            c.save();
            c.translate(-29,1);
            c.rotate(.22*flap);
            c.scale(-gift,gift);
            feather(c);
            c.restore();
        }
    }

    function lightBug(c,flap) {
        glow(c,15,7,52,'#fff779');
        for (const d of [-1,1]) {
            oval(c,11+10*d,-12,10,19,'#a7efff',teal,.45+d*(.46+.34*flap));
            oval(c,11+11*d,-19,4,5,cream);
        }
        oval(c,12,6,20,15,'#624269',ink);
        oval(c,20,7,14,14,gold,ink);
        glint(c,21,7,10);
        for (const d of [-1,1]) {
            path(c,null,ink,[-11,-8],[-11+15*d,-25]);
            oval(c,-11+15*d,-25,3,3,gold,ink);
        }
        oval(c,-11,1,17,15,ink,teal);
        for (const d of [-1,1]) {
            oval(c,-13+d*7,-1,3,5,cream);
            oval(c,-13+d*9,7,3.5,2.5,rose);
        }
    }

    function blossom(c,sunny,turn) {
        c.save();
        c.rotate(turn);
        if (sunny) {
            for (let i=0;i<5;i++) {
                c.rotate(tau/5);
                oval(c,0,-18,12,13,'#ff925e',ink);
            }
            c.scale(1.5,1.5);
            stamp(c,'star');
        } else {
            oval(c,0,0,27,27,'#99cfe0',teal);
            c.lineWidth=1.8;
            for (let i=0;i<14;i++) {
                c.rotate(tau/14);
                const y=i%2?-26:-31;
                path(c,null,'white',[0,-11],[0,y]);
                for (const d of [-1,1]) oval(c,3*d,y,3.7,6,'white',teal,.95*d);
            }
        }
        c.restore();
        oval(c,0,0,15,14,sunny?cream:gold,ink);
        eyes(c,0,-4,7);
    }

    function young(c,plan,x,y,size,ms,grown,featherSize,helper=false) {
        if (!size) return;
        const sunny = plan.power==='glow';
        const flap = Math.sin(ms/97);
        if (!helper && plan.target==='bud') {
            c.save();
            for (const outline of [true,false]) {
                c.lineWidth = outline?9:5;
                path(c,null,outline?green:'#8cd44d',[61,25],[71,12,x,y]);
            }
            c.lineWidth=2.2;
            reed(c,62,20,.28);
            reed(c,62,20,2.54);
            c.restore();
        }
        c.save();
        c.translate(x,y);
        c.scale(size,size);
        c.lineWidth=2.55;
        if (plan.target==='bud') blossom(c,sunny,.26*Math.cos(ms/317));
        else if (sunny) lightBug(c,flap);
        else chick(c,flap,featherSize);
        // Keep the same face and give the grown companion a heart brooch.
        if (grown) {
            c.translate(12,plan.target==='bud'?23:15);
            c.scale(.43,.43);
            c.lineWidth=4;
            stamp(c,'heart');
        }
        c.restore();
    }

    function thankYou(c,plan,ms,x,y,helper=false) {
        if (plan.target==='egg' && plan.power==='wind') return; // carried in the beak
        const count = helper && plan.target==='bud' ? 3 : 6;
        for (let i=0;i<count;i++) {
            const p = ease((ms-240-i*254)/2240);
            if (!p) continue;
            c.save();
            if (plan.target==='egg') {
                // Light the path from the child back towards its first friend.
                const dx=97-39*i, dy=34+18*Math.sin(i*Math.PI/5);
                c.translate(dx,dy-10*arch(p));
                glow(c,0,0,32*p,'#fff080');
                c.scale(p,p);
                oval(c,0,-5,9,11,gold,ink);
                oval(c,0,-5,5,7,'#ffffbb');
                path(c,'#b95644',ink,[-12,3],[12,3],[7,9],[-7,9]);
            } else if (plan.power==='glow') {
                c.translate(x-(32+21*i)*p,y-(23+19*(i%2))*p-43*arch(p));
                path(c,null,'#ffe295',[0,0],[5*p,-14*p]);
                c.rotate(tau*p+i);
                c.scale(p*.45,p*.45);
                c.lineWidth=4;
                stamp(c,'star');
                glint(c,-3,-4,7);
            } else {
                c.translate(x-(26+20*i)*p,y-(35+15*(i%2))*p-13*arch(p));
                c.rotate(-.67+.63*Math.sin(ms/340+i));
                c.scale(p,p);
                path(c,null,teal,[0,-8],[0,9]);
                oval(c,0,10,3,5,'#edb454',ink);
                for (const d of [-1,0,1]) oval(c,d*5,-7,4,7,cream,teal,.83*d);
            }
            c.restore();
        }
    }

    // A returning friend brings a small version of its gift to the next
    // outing. Both the player choices and the new arrival stay visible.
    function helpAgain(c,previous,ms,join,finder) {
        c.save();
        if (finder) c.scale(-1,1);
        young(c,previous,47,-59+2*Math.cos(ms/218),.56,ms,true,.9,true);
        c.translate(0,previous.target==='egg'?23:-42);
        c.scale(.62,.62);
        thankYou(c,previous,2150+1650*join,53,0,true);
        c.restore();
    }

    function drawTeam(c,s,ms) {
        const reunion = s.beat==='answerReunion', thanks = s.beat==='answerThanks';
        const grown = reunion || thanks;
        const plan = grown ? s.previous : s.project;
        const puzzle = grown ? s.previous : s.puzzle;
        const working = s.beat==='answerHelped' && plan.power && plan.target;
        const join = grown ? 1 : working ? ease((ms-180)/1120) : 0;
        const split = grown ? 1 : working ? ease((ms-1650)/740) : 0;
        const arrive = reunion ? ease((ms-180)/1200) : 1;
        const nudge = reunion ? arch(arrive) : arch(join);
        const rise = reunion ? ease((ms-40)/540) : thanks ? 1 : working ? ease((ms-1870)/840) : 0;
        const drift = grown ? arrive : working ? ease((ms-2660)/1820) : 0;
        const hop = arch(drift);
        const sunny = plan.power==='glow';
        const flying = plan.target==='egg';
        const finder = s.finder ?? 0;
        const helper = !grown && s.brought && (s.helper || s.previous);
        if (helper) helpAgain(c,helper,ms,join,finder);
        for (const d of [-1,1]) {
            const seat = d>0 ? 1 : 0;
            const called = reunion ? s.calls?.[seat] : s.beat==='answerBuild' && s.readyPair?.[seat];
            const x=d*102, y=-56+4*Math.sin(ms/280+d);
            const chosen = seat===finder ? plan.power : plan.target;
            firefly(c,{x,y},ms/1000,{face:-d,blue:seat===1,size:(called||!grown&&chosen) ? 1.18 : .94});
            if (called) {
                c.save();
                c.translate(x-d*18,y-17);
                const size=.5+.06*Math.sin(ms/165);
                c.scale(size,size);
                stamp(c,'heart',seat?blue:gold);
                c.restore();
            }
        }
        c.save();
        c.translate(-66+4*nudge,4-11*nudge-6*hop);
        c.rotate(.13*(hop+nudge));
        c.scale(.72,.72);
        visitors[grown?plan.key:s.secret.key](c,1-.12*hop-.07*nudge);
        c.restore();
        c.save();
        const kite = puzzle.object==='kite';
        c.translate(kite?10*hop:-4*hop,13-(kite?14:5)*hop);
        c.rotate((puzzle.object==='bell' ? .66 : .2)*Math.sin(tau*drift)*hop);
        c.scale(.94,.94);
        glow(c,0,-8,57,'#fff496');
        drawRequest(c,puzzle,join,true);
        c.restore();
        if (!grown) {
            c.save();
            c.translate(61,3);
            const shake = working ? arch(ease((ms-1250)/960)) : 0;
            nest(c,plan.target,split,shake*.17*Math.sin(ms/53));
            c.restore();
            const fly = working ? ease((ms-620)/1100) : 0;
            const from = finder ? 45 : -45;
            source(c,plan.power,from*(1-fly)+61*fly,-59+56*fly-13*arch(fly),.93*(1-fly));
            if (shake>0) {
                glow(c,61,0,76*shake,sunny?'#ffea68':'#c1ffff');
                for (let i=0;i<6;i++) {
                    const a=i*tau/6+split;
                    glint(c,61+31*Math.cos(a),31*Math.sin(a),7*shake);
                }
            }
        }
        drawWishes(c,plan,ms,working,grown,thanks,s.beat==='answerBuild'?s:null);
        if (!rise) return;
        const swing = Math.sin(tau*drift);
        const x = 61-10*rise-(flying?48:sunny?25:10)*hop+(sunny?0:11)*swing;
        const lift = flying ? (sunny?30:28+8*swing)*hop : (sunny?8:16)*hop;
        const y = 5-27*rise-lift+3*Math.sin(ms/241);
        young(c,plan,x,y,(grown?1.16:.87)*rise,ms,grown,thanks ? ease((ms-200)/940) : 0);
        if (thanks) thankYou(c,plan,ms,x,y);
        else if (!helper && drift>.8) {
            c.save();
            c.translate(-9,-49-8*hop);
            const size=.58*ease((drift-.8)/.2);
            c.scale(size,size);
            stamp(c,'heart');
            c.restore();
        }
    }

    return drawTeam;
}
