import {createCrossArt} from './echo_cross_art.js';
import { createTeamArt } from './echo_team_art.js';

// A pressed token on the unopened note. Only the two players together can
// draw the little visitor out of hiding. All motion uses the map clock.
const tau = Math.PI*2;
const duration = 4600, helpDuration = 3400, entrance = 740;
const ink = '#352749', cream = '#fff8d9', gold = '#ffc83b', rose = '#ff657b';
const teal = '#174a62', blue = '#60ecfe', leaf = '#8cd44d', green = '#205449';
const ease = n => {
    const p = Math.min(1,Math.max(0,n));
    return p*p*(3-2*p);
};
const arch = p => Math.sin(p*Math.PI);

export function createDetailArt({ oval, path, glow, glint, reed, drop, firefly, drawAnswer }) {
    function eyes(c, x, y, gap, smile=true) {
        for (const d of [-1,1]) {
            const a = x+d*gap;
            oval(c,a,y,4,5,ink);
            oval(c,a-1,y-2,1.6,1.6,'#fff');
            oval(c,a+d*5,y+7,4.5,2.4,rose);
        }
        if (smile) path(c,null,ink,[x-4,y+5],[x,y+11,x+4,y+5]);
    }

    function question(c,x,y,r) {
        c.save();
        c.translate(x,y);
        c.scale(r,r);
        glow(c,0,0,59,'#ffdf69');
        oval(c,0,0,25,25,gold,ink);
        oval(c,0,0,21,21,'#ad315b','#701f4c');
        c.lineWidth = 5;
        path(c,null,cream,[-8,-7],[-8,-18,8,-17,8,-8],[8,-1,0,-3,0,4]);
        oval(c,0,12,2.7,2.7,cream);
        c.restore();
    }

    function closed(c, token, ms) {
        const lift = 4*Math.sin(ms/330);
        c.translate(0,lift);
        glow(c,0,0,108,'#ffd769');
        path(c,'#ffd790',ink,[-56,-29],[51,-29],[51,30],[-56,30]);
        path(c,cream,ink,[-56,-29],[51,-29],[6,9],[-6,9]);
        path(c,cream,ink,[-56,30],[-6,-3],[6,-3],[51,30]);
        question(c,-9,3,.84);
        c.translate(43,-2);
        oval(c,0,0,27,27,'#b3fcff',teal);
        if (token==='shell') {
            path(c,'#ff93a8',ink,[0,17],[-19,-4],[-21,-12,-13,-11],
                [-7,-21,7,-21,13,-11],[21,-12,19,-4]);
            for (const d of [-1,1]) path(c,null,cream,[0,11],[d*6,-12]);
            oval(c,0,10,6,6,cream,ink);
        } else {
            path(c,'#64b4ff',teal,[-11,10],[-18,-8,1,-18,17,-18],[14,-10,8,-7],
                [13,-8],[9,9,-11,10]);
            c.lineWidth = 3;
            path(c,null,cream,[-16,16],[-6,2,8,-10]);
        }
        glint(c,16,-19,6);
    }

    function snail(c,p) {
        const crawl = Math.sin(4*tau*p);
        c.translate(-34+36*p,5);
        path(c,'#ffdf87',ink,[-59,26],[-37,20,19+5*crawl,14],[21,-6],[48,-6],
            [50,33,26,32],[-34,35,-59,26]);
        oval(c,-13,0,31,31,'#fa8358',ink);
        path(c,null,'#903253',[-13,0],[-10,-13,6,0,-5,9],[-20,24,-42,-1,-24,-16],
            [-4,-35,23,-9,10,14]);
        path(c,null,'#ffda79',[-37,-10],[-33,-22,-18,-24]);
        for(const d of [-1,1]) {
            const x = 35+d*13+3*crawl;
            path(c,null,ink,[35+d*9,-15],[x,-32]);
            oval(c,x,-32,4,4,gold,ink);
        }
        oval(c,35,-2,22,19,'#ffe39c',ink);
        eyes(c,36,-5,9);
        c.translate(-13,-41);
        lantern(c,crawl);
    }

    function lantern(c,crawl) {
        c.rotate(.13*crawl);
        glow(c,0,0,57+9*crawl,'#fff579');
        oval(c,0,-14,5,6,null,ink);
        oval(c,0,0,14,14,gold,ink);
        path(c,cream,'#e58b26',[0,-10],[6,-2,11,8,0,9],[-12,9,-4,1,0,-10]);
        for (const d of [-1,1]) oval(c,0,d*12,9,3,'#c95d39',ink);
        glint(c,-7,-4,6);
    }

    function wing(c) {
        path(c,'#b990ff',ink,[3,-6],[16,-35,56,-41,68,-36],[69,0,46,11,4,6]);
        path(c,'#6047ac',null,[12,0],[35,-23,47,-23,63,-30],[56,5,39,7,12,0]);
        path(c,gold,null,[41,-24],[27,-11,41,0,51,-13],[45,6,17,0,28,-18],[32,-24,41,-24]);
        glint(c,55,-19,4);
    }

    function moth(c,p) {
        c.translate(10*Math.sin(tau*p)*arch(p),-9-15*arch(p));
        for (const d of [-1,1]) {
            c.save();
            c.scale(d*(.68+.32*Math.cos(6*tau*p)),1);
            path(c,'#7963be',ink,[4,0],[54,-13,49,31,29,28],[24,38,34,53],
                [10,49,16,24,4,11]);
            wing(c);
            oval(c,29,17,6,5,blue,ink);
            c.restore();
            path(c,null,ink,[d*5,-20],[d*16,-40,d*23,-34]);
            oval(c,d*23,-34,3,3,gold,ink);
        }
        oval(c,0,10,9,18,'#9966c5',ink);
        oval(c,0,6,13,10,'#ffcc91',ink);
        oval(c,0,-8,18,15,cream,ink);
        eyes(c,0,-10,8);
    }

    function drum(c) {
        path(c,'#f88050',ink,[-27,20],[26,20],[21,38],[0,45,-21,38]);
        path(c,null,cream,[-20,25],[-10,38],[0,28],[10,38],[20,25]);
        oval(c,0,20,28,8,'#bef166',green);
    }

    function frog(c,p) {
        const beat = Math.sin(4*tau*p);
        oval(c,0,30,63,14,'#50b170',green);
        for(const d of [-1,1]) oval(c,d*31,20,16,12,leaf,green,-d*.45);
        oval(c,0,9,29,25,leaf,green);
        oval(c,0,13,19,18,cream);
        c.save();
        c.translate(0,-19-5*Math.abs(beat));
        oval(c,0,0,34,21,leaf,green);
        for (const d of [-1,1]) {
            oval(c,d*17,-13,14,15,leaf,green);
            oval(c,d*17,-13,10,11,cream);
        }
        eyes(c,0,-12,17,false);
        path(c,'#ef697b',ink,[-10,1],[0,3,10,1],[5,15,-6,15,-10,1]);
        c.restore();
        drum(c);
        for (const d of [-1,1]) {
            const y = -1+17*d*beat;
            path(c,null,ink,[d*34,11],[d*16,y]);
            oval(c,d*35,11,8,7,leaf,green);
            oval(c,d*16,y,5,5,gold,ink);
            if (d*beat>.65) glint(c,d*20,y-5,6);
        }
    }

    function seal(c,p) {
        const arc = (p*2)%1;
        const bounce = 4*arc*(1-arc);
        const tip = 9*Math.sin(tau*p);
        oval(c,0,34,64,11,'#58ddee',teal);
        for (const d of [-1,1]) oval(c,-44,23+d*7,16,8,'#b4ecfc',teal,d*.6);
        oval(c,-9,21,36,20,'#d9f6ff',teal,-.16);
        oval(c,-7,31,19,7,'#83cdeb',teal,.27);
        c.translate(12+tip,6);
        oval(c,0,0,28,22,'#f0fcff',teal);
        eyes(c,0,-4,14,false);
        for(const d of [-1,1]) {
            oval(c,d*5,2,6,6,cream,teal);
            for(const y of [5,10]) path(c,null,teal,[d*18,y],[d*32,y+2]);
        }
        oval(c,0,-4,6,4,ink);
        c.translate(0,-39-24*bounce);
        c.rotate(tau*p);
        ball(c);
    }

    function ball(c) {
        oval(c,0,0,17,17,rose,ink);
        for(let j=0;j<3;j++) {
            c.rotate(tau/3);
            path(c,j===0?blue:gold,null,[0,0],[-16,-7,-10,-12],[-4,-17,2,-15],[0,-12,0,0]);
        }
        oval(c,0,0,5,5,cream);
    }

    function bird(c,p) {
        const fly = arch(p);
        c.translate(28*(1-p)*Math.cos(tau*p),-1-22*fly);
        oval(c,0,0,28,30,'#499cef',teal);
        oval(c,0,9,22,21,'#c8faff');
        for(const d of [-1,1]) {
            c.save();
            c.translate(d*22,0);
            c.scale(d,1);
            c.rotate(.45-.9*fly*Math.cos(5*tau*p));
            path(c,'#64e7ff',teal,[-2,2],[21,0,42,-22],[45,-9,39,-4],
                [45,1,34,6],[39,12,23,15],[10,20,-2,2]);
            path(c,null,'#3797ef',[14,7],[28,3,34,-4]);
            c.restore();
        }
        path(c,blue,teal,[-6,-26],[-24,-49,1,-41,3,-29],[22,-47,20,-29,9,-25]);
        eyes(c,0,-10,11,false);
        letter(c);
        path(c,gold,ink,[-7,0],[0,-6],[7,0],[0,8]);
    }

    function letter(c) {
        path(c,cream,ink,[-21,4],[21,4],[21,32],[-21,32]);
        path(c,'#ffd992',ink,[-21,4],[21,4],[0,21]);
        oval(c,0,19,5,5,rose,ink);
    }

    function hedgehog(c,p) {
        const uncurl = ease((p-.26)/.37);
        c.translate(30*(uncurl-1),0);
        c.rotate((uncurl-1)*tau);
        const spikes = [];
        for(let i=0;i<32;i++) {
            const r = i%2?39:51;
            spikes.push([r*Math.cos(i*tau/32),.88*r*Math.sin(i*tau/32)]);
        }
        path(c,'#995443',ink,...spikes);
        path(c,null,'#cf835e',[-21,18],[-43,-11,-9,-37,12,-18],[32,0,6,21,-4,9]);
        for (const d of [-1,1]) path(c,null,cream,[d*24,-7],[d*21,-1],[d*16,-6]);
        if (!uncurl) return;
        c.scale(uncurl,uncurl);
        oval(c,0,9,33,28,'#ffd798',ink);
        oval(c,0,9,27,23,cream);
        eyes(c,0,2,12,false);
        oval(c,0,10,6,4,ink);
        for(const d of [-1,1]) oval(c,d*16,28,8,7,'#f4a569',ink);
        const bloom = ease((p-.63)/.37);
        c.translate(21,-23);
        c.scale(.25+.75*bloom,.25+.75*bloom);
        c.rotate(bloom);
        flower(c);
    }

    function flower(c) {
        for(let i=0;i<5;i++) {
            c.rotate(tau/5);
            oval(c,0,-10,7,10,'#ff7f9f',ink);
        }
        oval(c,0,0,8,8,gold,ink);
        glint(c,-4,-3,4);
    }

    const visitors = { snail, moth, frog, seal, bird, hedgehog };

    function stamp(c,mark,heartColor=rose) {
        if (mark==='star') {
            path(c,gold,ink,[0,-24],[7,-8],[23,-7],[11,5],[14,21],[0,13],
                [-14,21],[-11,5],[-23,-7],[-7,-8]);
        } else if (mark==='moon') {
            path(c,gold,ink,[4,-22],[-26,-21,-29,17,-3,21],[10,24,20,13,21,5],
                [1,12,-9,-9,4,-22]);
        } else if (mark==='heart') {
            path(c,heartColor,ink,[0,21],[-42,-10,-11,-30,0,-13],[11,-30,42,-10,0,21]);
        }
    }

    function bow(c) {
        for (const d of [-1,1]) {
            path(c,'#dc3568',ink,[0,0],[16*d,16],[9*d,16],[6*d,21],[-3*d,1]);
            path(c,rose,ink,[0,0],[29*d,-31,29*d,20,0,0]);
            path(c,null,cream,[9*d,-3],[15*d,-6]);
        }
        oval(c,0,0,6,6,gold,ink);
    }

    function tool(c,kind,open=0,tuck=false) {
        if (kind==='ribbon') bow(c);
        if (kind==='tape') {
            path(c,'#ff9c32',ink,[-7,7],[22,1],[22,19],[-6,19]);
            oval(c,-5,1,17,18,gold,ink);
            oval(c,-5,1,9,10,cream,ink);
            path(c,null,cream,[-17,-5],[-14,-11,-8,-12]);
        }
        if (kind==='parcel') {
            path(c,'#dc844f',ink,[-19,-9],[19,-9],[19,17],[-19,17]);
            path(c,cream,ink,[-4,-9],[4,-9],[4,17],[-4,17]);
            if (open) oval(c,0,-9,19,5,'#8b454b',ink);
            c.save();
            if (tuck) c.scale(1-.6*open,1-.6*open);
            c.translate(23*open,-13*open);
            c.rotate(1.28*open);
            path(c,'#ffbf6d',ink,[-22,-15],[22,-15],[22,-6],[-22,-6]);
            path(c,cream,ink,[-4,-15],[4,-15],[4,-6],[-4,-6]);
            c.restore();
        }
    }

    function toy(c,item) {
        if (item==='boat') {
            path(c,null,green,[-4,-22],[-4,12]);
            path(c,cream,ink,[-4,-22],[17,0],[-4,0]);
            path(c,leaf,green,[-26,0],[0,11,26,0],[18,26,-19,26,-26,0]);
            path(c,null,cream,[-17,8],[-5,15,7,11]);
        } else if (item==='kite') {
            path(c,null,ink,[0,16],[1,35,20,8,22,22]);
            path(c,rose,ink,[0,-23],[21,-6],[0,19],[-21,-6]);
            path(c,gold,ink,[0,-23],[21,-6],[0,-6]);
            path(c,gold,ink,[-21,-6],[0,-6],[0,19]);
        } else if (item==='bell') {
            oval(c,0,-16,4,6,null,ink);
            path(c,gold,ink,[-20,6],[-12,1,-21,-15,0,-15],[21,-15,12,1,20,6]);
            oval(c,0,6,20,4,'#c78233',ink);
            oval(c,0,8,5,5,cream,ink);
            path(c,blue,teal,[0,11],[10,18],[0,24],[-2,17]);
            path(c,null,cream,[-11,-2],[-10,-8,-6,-9]);
        }
    }

    // A closed window never reads either player's clue. A revealed window
    // reads only its own field. Keep the permanent visitor props off stage.
    function paperWindow(c,s,seat,finder,ms) {
        const d = seat ? 1 : -1;
        const open = s.beat!=='answerNest' && s.inspected?.[seat] && s.puzzle;
        c.save();
        c.translate(d*34,-22+2*Math.sin(ms/375+d));
        c.rotate(open ? 0 : d*.08);
        glow(c,0,0,60,seat?blue:gold);
        path(c,seat?blue:gold,ink,[-32,-31],[32,-31],[32,31],[-32,31]);
        path(c,cream,ink,[-28,-27],[28,-27],[28,27],[-28,27]);
        if (!open) {
            path(c,'#ffde9e',ink,[-28,-27],[28,-27],[0,5]);
            question(c,0,3,.66);
        } else if (s.beat==='answerWho') {
            if (seat===finder) stamp(c,s.puzzle.mark);
            else {
                const n = s.puzzle.beats;
                for(let i=0;i<n;i++) {
                    const y = (i-(n-1)*.5)*15;
                    oval(c,0,y,20+2*Math.sin(ms/250+i),5,blue,teal);
                    oval(c,0,y,11,2,cream);
                }
            }
        } else if (seat===finder) tool(c,s.puzzle.tool);
        else toy(c,s.puzzle.object);
        c.restore();
    }

    function gesture(c,s,ms) {
        if(!s.lit&&!s.knocked&&!s.aided&&!s.miss)return;
        c.save();
        c.translate(0,23);
        c.scale(.82,.82);
        const y = 2*Math.cos(ms/195);
        glow(c,0,y,32,'#fffada');
        if (s.secret.move==='water') drop(c,0,y,1.16);
        else if (s.secret.move==='fan') {
            for (const d of [-1,1]) {
                const breeze = [[-21,y+d*4],[13,y+d*4],[25,y+d*5,20,y+d*16,10,y+d*12]];
                c.lineWidth = 6;
                path(c,null,teal,...breeze);
                c.lineWidth = 2.6;
                path(c,null,cream,...breeze);
            }
        } else {
            // Two beats. Leave the first spark lit while waiting for the next tap.
            for (const d of [-1,1]) {
                const x = d*12, hit = s.aided || (s.knocked && d<0);
                oval(c,x,y,10,10,hit?gold:teal,cream);
                if (hit) glint(c,x,y,8);
            }
        }
        c.restore();
    }

    // Reuse the window drawings so the two clues can physically come
    // together. The last frame is also the starting pose for helping.
    function request(c,puzzle,ms,helped) {
        const arrive = helped ? 1 : ease((ms-970)/1150);
        if (!arrive) return;
        const join = helped ? ease((ms-230)/1230) : 0;
        c.save();
        c.translate(49+16*(1-arrive),5-8*arch(arrive));
        c.scale(arrive,arrive);
        glow(c,0,-10,66,'#fff496');
        drawRequest(c,puzzle,join);
        if (helped) {
            const burst = ease((ms-1150)/1800);
            if (burst) {
                for(let i=0;i<7;i++) {
                    const a = i*tau/7, r = 14+30*burst;
                    glint(c,r*Math.sin(a),-11+r*Math.cos(a),4+5*arch(burst));
                }
                c.translate(-48,-39-7*burst);
                c.scale(.45+.25*arch(burst),.45+.25*arch(burst));
                stamp(c,'heart');
            }
        }
        c.restore();
    }

    function drawRequest(c,{tool:kind,object:item},join,tuck=false) {
        const jump = arch(join);
        if (kind==='parcel') {
            c.save();
            c.translate((tuck?19:31)*jump,-46+61*join);
            c.scale(1-.16*join,1-.16*join);
            tool(c,kind,ease((join-.5)*2),tuck);
            c.restore();
        }
        c.save();
        const unpack = kind==='parcel' ? join : 0;
        c.translate(0,-28*unpack-10*jump);
        c.rotate(-.19*jump);
        toy(c,item);
        if (kind==='tape' && join<.86) {
            c.lineWidth=3.2;
            path(c,null,ink,[7,-9],[-2,3],[7,3],[0,14]);
        }
        if (kind==='ribbon') {
            c.translate(-13*join,-45+34*join);
            c.scale(1-.39*join,1-.39*join);
            bow(c);
        } else if (kind==='tape') {
            c.translate(0,-45+49*join);
            c.rotate(-.55*join);
            if (join>.66) {
                path(c,gold,ink,[-15,-6],[15,-6],[15,6],[-15,6]);
                path(c,cream,null,[-5,-5],[5,-5],[5,5],[-5,5]);
            }
            if (join<1) {
                const peel = ease((join-.66)/.34);
                c.translate(28*peel,-10*peel);
                c.scale(1-peel,1-peel);
                tool(c,kind);
            }
        }
        c.restore();
    }

    const drawCross=createCrossArt({oval,path,glow,glint,reed,drop,firefly,stamp,eyes,question,drawRequest,visitors});
    const drawTeam = createTeamArt({oval,path,glow,glint,reed,drop,firefly,stamp,eyes,question,drawRequest,visitors});

    function hideout(c, s, ms, team) {
        const helped = s.beat==='answerHelped';
        const found = helped || s.beat==='answerFind';
        const lift = helped ? 1 : found ? ease((ms-230)/820) : 0;
        glow(c,0,-5,129,'#30227bee');
        glow(c,0,12,93,'#76ffffc2');
        oval(c,0,37,79,11,'#225064bd');
        if (team) return drawTeam(c,s,ms);
        const finder = s.finder ?? (s.secret.index ?? 0)%2;
        for(const d of [-1,1]) {
            const seat = d>0 ? 1 : 0;
            const ready = found || (s.beat==='answerNest' ? (seat===finder ? s.aided : s.lit) : s.inspected?.[seat]);
            const x = d*(ready?94:84);
            const y = (ready?-45:10)+5*Math.sin(ms/327+d);
            firefly(c,{x,y},ms/1000,{face:-d,blue:d>0,size:ready?1.16:.89});
            if(ready) {
                for(let i=0;i<3;i++) {
                    const u = (ms/1400+i/3)%1;
                    glint(c,x-d*(12+8*Math.sin(tau*u)),27-51*u,3+3*arch(u));
                }
            }
        }
        if (lift) {
            const step = helped ? 1 : ease((ms-760)/940);
            c.save();
            c.scale(lift,lift);
            if (s.puzzle) {
                c.translate(-35*step,helped ? -10*arch(ease((ms-1150)/820)) : 0);
                c.scale(1-.18*step,1-.18*step);
            }
            visitors[s.secret.key](c,helped ? 1 : Math.max(0,ms-entrance)/(duration-entrance));
            c.restore();
            if (s.puzzle) request(c,s.puzzle,ms,helped);
            // A folded note only says there is a memory here. Do not read
            // its contents or expose which child came back until invited.
            if (!helped && s.previous && ms>2110) {
                const size = .7*ease((ms-2110)/650);
                c.save();
                c.translate(-7,-71);
                c.rotate(.2);
                c.scale(size,size);
                letter(c);
                c.translate(0,19);
                c.scale(.49,.49);
                stamp(c,'heart');
                c.restore();
            }
        } else if (!found) {
            paperWindow(c,s,0,finder,ms);
            paperWindow(c,s,1,finder,ms);
        }
        for(const d of [-1,1]) {
            c.save();
            c.translate(d*(15+44*lift),36);
            c.scale(-d*(1.06-.17*lift),1.06-.17*lift);
            reed(c,0,0,.55-.22*lift);
            reed(c,4,1,-.08-.22*lift);
            c.restore();
        }
        if (s.beat==='answerNest') gesture(c,s,ms);
        if (lift>0 && lift<1) glow(c,0,0,94*arch(lift),cream);
    }

    return function drawDetail(c,site,s,age,reduced) {
        if (!site || s.hand) return;
        if (s.beat==='answerCross') {
            c.save();
            c.translate(site.x,site.y-46);
            c.scale(.82,.82);
            c.lineWidth=2.25;
            drawCross(c,s,age/1000,reduced);
            c.restore();
            return;
        }
        const reading = s.beat==='answerGuess' || s.beat==='answerRecall';
        if (reading && !['shell','feather'].includes(s.answer?.token)) return;
        const reunion = s.beat==='answerReunion' || s.beat==='answerThanks';
        const team = reunion || s.beat==='answerBuild' || (s.beat==='answerHelped' && s.project);
        if ((team || s.beat==='answerFind' || s.beat==='answerHelped') &&
            !Object.hasOwn(visitors,reunion ? s.previous?.key : s.secret?.key)) return;
        if (team && !reunion && (!s.project || !s.puzzle)) return;
        const limit = s.beat==='answerReunion' ? 1500 : s.beat==='answerThanks' ? 5600 :
            s.beat==='answerHelped' ? (!team ? helpDuration : s.project.power && s.project.target ? 6600 : duration) : duration;
        const ms = reduced ? limit : Math.min(limit,age);
        if (s.beat==='answerRecall') {
            const a = s.answer;
            drawAnswer(c,site,'answerRead',{gift:a.gift,token:a.token},ms,reduced);
            return;
        }
        c.save();
        c.translate(site.x,site.y-(site.id==='spring'?42:site.id==='bells'?142:107));
        if (site.id==='spring') c.scale(.92,.92);
        c.lineWidth=2.25;
        if (s.beat==='answerGuess') closed(c,s.answer.token,ms);
        else if (s.beat==='answerSearch') {
            for(let i=0;i<6;i++) {
                const k = i/6*tau+ms/530;
                glint(c,51*Math.cos(k),19*Math.sin(k)+12,5+i%2*3);
            }
            question(c,0,-5+5*Math.sin(ms/270),.86);
        } else hideout(c,s,ms,team);
        c.restore();
    };
}
