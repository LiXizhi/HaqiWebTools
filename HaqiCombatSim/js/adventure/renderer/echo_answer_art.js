import { aidFor } from '../../echo_answer_core.js';

// The two objects in a reply always keep their own silhouettes. They travel
// with the same little light from its predicament to its new home.
const tau = Math.PI * 2;
const ink = '#382a49', indigo = '#25316d', bronze = '#8b3d1d', gold = '#ffca38';
const ivory = '#fffbda', rose = '#f35469', deep = '#144969', aqua = '#65ebed';
const ease = n => {
    const t = Math.min(1, Math.max(0, n));
    return t*t*(3-2*t);
};
const arc = q => Math.sin(Math.PI*q);

export function createAnswerArt({oval, glow, glint, path, firefly, dryLeaf, stories, drawToy, drawMoment}) {
    function cord(c, edge, color, ...points) {
        c.save();
        c.lineWidth = 5.4;
        path(c,null,edge,...points);
        c.lineWidth = 2.5;
        path(c,null,color,...points);
        c.restore();
    }

    function heart(c, x, y, r) {
        glow(c,x,y,r*2.6,'#fff3ab');
        path(c,rose,'#872947',[x,y+r],[x-2*r,y-.5*r,x-.6*r,y-1.6*r,x,y-.57*r],
            [x+.6*r,y-1.6*r,x+2*r,y-.5*r,x,y+r]);
        oval(c,x-.45*r,y-.42*r,.19*r,.16*r,ivory);
    }

    function feather(c) {
        // A split vane and the winding gold shaft read even at small sizes.
        path(c,'#abfaff',deep,[-15,12],[-25,-9,-1,-28,26,-27],[20,-16,11,-12],[18,-13],
            [16,1,3,6],[-2,6],[3,9],[-2,16,-13,15]);
        path(c,'#5ab3ed',null,[-15,13],[-2,-7,23,-25],[16,-16,8,-10],[16,-12],[12,1,1,5],
            [-6,6],[0,9],[-4,13,-15,13]);
        cord(c,deep,'#fff2ad',[-23,25],[-13,5,-6,-4,11,-15]);
        path(c,null,ivory,[-11,-7],[-6,-16,6,-21]);
    }

    function shell(c) {
        path(c,'#fc8e9e','#843456',[0,21],[-22,5],[-33,-4,-22,-12],[-22,-21,-12,-19],
            [-5,-30,5,-30,12,-19],[22,-21,22,-12],[33,-4,22,5]);
        for (const d of [-1,1]) {
            path(c,'#ffe5a7','#b34e55',[0,19],[d*22,-12],[d*16,-19,d*10,-17]);
            path(c,null,ivory,[0,16],[d*3,-10,d*2,-21]);
        }
        oval(c,0,18,12,5,gold,bronze);
        oval(c,0,12,8,8,'#d7fbff',deep);
        oval(c,-2,9,3,2,'#ffffff');
    }

    function keepsake(c, a, isReply, x, y, zoom, tilt=0) {
        c.save();
        c.translate(x,y);
        c.rotate(tilt);
        c.scale(zoom,zoom);
        c.lineWidth = 2.8;
        glow(c,0,0,54,isReply?'#8bfaff':'#fff073');
        if (isReply) (a.token==='shell' ? shell : feather)(c);
        else drawToy(c,a.gift);
        c.restore();
    }

    function opened(c, a, ms) {
        const q = ease(ms/860);
        const linked = ease((ms-580)/800);
        const span = 39+24*q;
        cord(c,'#b4632a','#ffe68a',[-span,0],[0,39-12*q,span,0]);
        for (const side of [-1,1]) {
            const x = side*span, y = -7-8*arc(q);
            glow(c,x,y,73,side<0?'#ffc572c9':'#80fffcd4');
            oval(c,x,y,32,32,side<0?'#ffedbc':'#c1f9fc',side<0?bronze:deep);
            keepsake(c,a,side>0,x,y,side>0?.87:.63,-side*.42*arc(q));
            firefly(c,{x:x+side*24,y:y-28},ms/1000,{blue:side>0,face:-side,size:.9});
        }
        if (a.moment) drawMoment(c,a.moment,0,25,.5);
        if (linked) {
            const symbol = a.sky==='star'?star:a.sky==='moon'?moon:heart;
            symbol(c,0,-22*linked,16*linked);
        }
    }

    function face(c, worried=false) {
        for (const d of [-1,1]) {
            oval(c,d*8,0,3,4,ink);
            oval(c,d*8-1,-1,1,1,'#ffffff');
            oval(c,d*12,5,3,1.8,'#fb7883');
        }
        path(c,null,ink,[-3,5],[0,worried?1:10,3,5]);
    }

    function moon(c, x, y, r) {
        path(c,gold,bronze,[x+.23*r,y-r],[x-1.47*r,y-.69*r,x-.86*r,y+1.58*r,x+.51*r,y+.8*r],
            [x+.81*r,y+.62*r,x+.95*r,y+.21*r],[x+.13*r,y+.7*r,x-.42*r,y-.37*r,x+.23*r,y-r]);
        path(c,null,ivory,[x-.57*r,y-.12*r],[x-.62*r,y+.35*r,x-.22*r,y+.61*r]);
    }

    function star(c,x,y,r,color=gold) {
        const points=[];
        for(let i=0;i<10;i++) {
            const k=i*tau/10, l=r*(i%2?.55:1);
            points.push([x+l*Math.sin(k),y-l*Math.cos(k)]);
        }
        path(c,color,bronze,...points);
    }

    function bubble(c,x,y,r) {
        oval(c,x,y,r,r,'#31a9ea4d','#d8ffff');
        oval(c,x-r*.4,y-r*.55,r*.24,r*.13,'#ffffff',null,-.65);
        oval(c,x+r*.55,y+r*.45,r*.13,r*.09,'#b6faff');
    }

    // Unready partners keep their strand slack.
    // Removing one hand can undo that side without hiding the other.
    function strands(c, a, ms, freed) {
        const aid = aidFor(a);
        for(const d of [-1,1]) {
            const ready = a.ready?.[d>0?1:0] || freed>0;
            const x = d*(ready?92:70), y=ready?-13:22;
            const line = ready ? (d>0?aqua:gold) : '#dac9c9';
            if (freed<1) cord(c,ink,line,[x,y],[d*55,ready?-18:36,d*(25+64*freed),1-14*freed]);
            firefly(c,{x:x+d*9,y:y-34},ms/1000,{blue:d>0,face:-d,size:ready?1.2-.27*freed:.88});
            keepsake(c,a,d>0,x,y,d>0?.69:.51);
            if (ready) glint(c,x-d*20,y-17,6);
        }
        c.save();
        const up = Math.sin(ms/270)*3;
        c.translate(0,up-(aid==='lift'?53:24)*freed);
        glow(c,0,0,63,'#ffe077');
        if (a.sky==='moon') {
            oval(c,0,0,29,29,'#ffdc70',bronze);
            oval(c,-12,-14,6,5,'#eba144');
            oval(c,16,-8,4,4,'#eba144');
            oval(c,9,19,5,3,'#eba144');
        } else star(c,0,0,35);
        face(c,true);
        if (aid==='pop') bubble(c,0,0,39+27*freed);
        if (aid==='untie') {
            for (const side of [-1,1]) {
                const w = 37+36*freed;
                cord(c,'#714564','#fb98bd',[-w,side*6],[-9,side*27,12,side*7,w,side*20]);
            }
        }
        if (aid==='lift') dryLeaf(c,{x:0,y:27},1.09,.04);
        if (aid==='push') {
            oval(c,0,33,46,10,'#ffc969',bronze);
            for (const d of [-1,1]) {
                oval(c,d*28,26,11,9,'#ce8570',bronze);
                oval(c,d*21,32,8,5,'#ffdb9d',bronze);
                oval(c,d*31,21,4,2,ivory);
            }
        }
        c.restore();
    }

    function backdrop(c, sea, ms, night) {
        const q = ms/5000;
        glow(c,0,0,150,sea?'#1478dfdc':'#ff8743d1');
        glow(c,0,-12,117,night?'#4f42bfe3':sea?'#50ebdedb':'#ffedaebf');
        for (let i=0;i<12;i++) {
            const wave = (q*1.3+i*.57)%1;
            const d = i%2 ? 1 : -1;
            const x = d*(67+Math.sin(i+wave*tau)*19+i*2.4);
            const y = 52-107*wave;
            c.save();
            c.globalAlpha *= arc(wave);
            if (sea) bubble(c,x,y,4+i%3*2);
            else glint(c,x,y,3+i%3*2);
            c.restore();
        }
        if (sea) {
            oval(c,0,40,102,12,'#1687b1bd',deep);
            path(c,null,'#afffff',[-84,40],[-59,46,-12,39],[34,34,79,41]);
        } else {
            for (const d of [-1,1]) {
                const x=d*(69+6*Math.cos(tau*q)), y=d>0?-39:22;
                path(c,'#fff6d9e6','#a96155',[x-30,y],[x-40,y-9,x-16,y-11],
                    [x-13,y-29,x+7,y-22,x+9,y-13],[x+22,y-18,x+21,y-6],
                    [x+35,y-4,x+32,y+1],[x-30,y]);
            }
        }
    }

    function starKite(c, q) {
        const sway = arc(q)*Math.sin(q*tau*1.6);
        const x = 14+30*sway, y = -18-13*arc(q);
        cord(c,ink,ivory,[-67,24],[-56,3+30*sway,x,y]);
        c.save();
        c.translate(x,y);
        c.rotate(.25+.3*sway);
        // The two tails trail the sail at different phases of the gust.
        for (const d of [-1,1]) {
            let px=d*15,py=4;
            for (let j=1;j<=3;j++) {
                const xx=px+d*(7+j*3)+7*Math.sin(q*tau*2-j);
                const yy=py+14+2*Math.sin(q*tau-j);
                cord(c,indigo,ivory,[px,py],[px,yy,xx,yy]);
                path(c,j%2?rose:aqua,ink,[xx-7,yy-5],[xx+6,yy+6],[xx+7,yy-6],[xx-7,yy+5]);
                oval(c,xx,yy,2.6,2.6,gold,bronze);
                px=xx;py=yy;
            }
        }
        star(c,0,0,49);
        for (let i=0;i<5;i++) {
            c.rotate(tau/5);
            path(c,i===4?rose:i%2?'#ff7642':'#369ec9',ink,[0,-48],[0,0],[15.5,-21.5]);
        }
        oval(c,0,0,18,18,'#ffec8e',bronze);
        face(c);
        c.restore();
    }

    function moonBalloon(c,q) {
        const sway = .16*arc(q)*Math.sin(q*tau);
        c.save();
        c.translate(3+15*sway,-19*arc(q));
        c.rotate(sway);
        for (const d of [-1,1]) cord(c,ink,gold,[d*27,-4],[d*17,34]);
        const width = 40+3*arc(q);
        path(c,'#dc4875',ink,[-20,14],[-88,-84,87,-84,20,14]);
        oval(c,0,-22,width,35,'#8055be',ink);
        for (const d of [-1,1]) {
            path(c,rose,ink,[0,-57],[d*27,-54,d*33,-22,d*18,12],[0,15]);
            path(c,null,'#ffc185',[0,-56],[d*10,-41,d*14,-10,d*9,13]);
        }
        oval(c,0,-23,24,23,indigo,ivory);
        moon(c,-3,-22,18);
        glint(c,10,-31,6);
        path(c,gold,bronze,[-20,11],[20,11],[16,17],[-16,17]);
        path(c,'#d47e36',ink,[-22,30],[22,30],[16,51],[-16,51]);
        path(c,'#ffcb57',ink,[-23,28],[23,28],[23,34],[-23,34]);
        heart(c,0,40,8);
        c.restore();
    }

    function garden(c,q) {
        // The three fans open from the same bed, then the starfish waves.
        for (const d of [-1,1]) {
            c.save();
            c.translate(d*47,35);
            c.scale(d,.35+.65*ease(q*1.75));
            for (let j=0;j<4;j++) {
                const x=6*j-9, y=-55+5*Math.sin(q*tau+j);
                const dx=x+4*Math.sin(j+q*tau);
                cord(c,'#873b50',j%2?'#fe9395':'#ff7055',[0,0],[x,0,dx,y+j*7]);
                cord(c,'#873b50','#ffac98',[x,-19],[x+8,-24,x+9,-33]);
            }
            c.restore();
        }
        oval(c,0,37,77,12,'#ffce72',bronze);
        for (const x of [-56,-34,20,41,58]) oval(c,x,37+3*Math.sin(x),6,4,ivory,bronze);
        c.save();
        c.translate(0,-3-8*arc(q));
        c.rotate(.3*Math.sin(2*q*tau)*arc(q));
        for (let j=0;j<5;j++) {
            c.rotate(tau/5);
            const bend = 5*Math.sin(q*tau+j);
            path(c,'#ff774c',bronze,[-14,-6],[-9,-21,bend-6,-43,bend,-43],
                [bend+8,-43,13,-17,14,-7]);
            oval(c,bend,-32,3.2,3.2,'#ffdc77');
            oval(c,bend*.6,-23,2.6,2.6,ivory);
        }
        oval(c,0,0,19,19,'#ff9058');
        face(c);
        c.restore();
    }

    function whale(c,q) {
        const breach = arc(q), wave = Math.sin(q*tau*1.7)*breach;
        c.save();
        c.translate(9+12*wave,11-22*breach);
        c.rotate(-.25*wave);
        c.save();
        c.translate(-33,3);
        c.rotate(.24*wave);
        path(c,'#705cc6',ink,[5,12],[-23,11,-25,-14],[-40,-18,-38,-39],
            [-21,-37,-19,-25],[-15,-37,1,-34],[-3,-17,-16,-15],[-15,2,4,-6]);
        c.restore();
        oval(c,0,0,48,30,'#5754c9',ink);
        path(c,'#aaf4ff',ink,[-38,18],[-8,9,24,22,47,5],[41,31,-11,38,-38,18]);
        path(c,'#3b8fe3',ink,[-8,8],[-33,40,-43,11,-22,4]);
        moon(c,-14,-9,13);
        for (const x of [-32,0,6]) glint(c,x,x===0?-20:-6,4);
        oval(c,24,-4,5,6,ink);
        oval(c,23,-6,2,2,ivory);
        oval(c,20,5,6,3,rose);
        path(c,null,ink,[32,2],[37,8,46,3]);
        for (const d of [-1,1]) {
            cord(c,deep,aqua,[5,-30],[5+d*9,-60,5+d*25,-43]);
            bubble(c,5+d*32,-41,5);
        }
        glint(c,5,-50,8);
        c.restore();
    }

    function finale(c,a,ms) {
        const sea = a.token==='shell';
        const q = ease((ms-480)/4520), lift = ease((ms-480)/950);
        const shape = a.sky==='moon' ? sea?whale:moonBalloon : sea?garden:starKite;
        if (lift<1) {
            const flash = arc(lift);
            glow(c,0,0,95*flash,ivory);
            glint(c,0,0,29*flash);
        }
        c.save();
        c.translate(0,(sea?22:34)*(1-lift));
        c.scale(lift,lift);
        shape(c,q);
        c.restore();
        const hop = ease((ms-1630)/1510);
        const guest = Object.hasOwn(stories,a.guest);
        for (const d of [-1,1]) {
            const x = d*(92-11*lift)+7*Math.sin(tau*q)*arc(q);
            const y = -13+(d<0?-5:31)*lift-11*arc(hop);
            keepsake(c,a,d>0,x,y,d>0?.68:.54,d*.25*arc(hop));
            const ang = d*tau*ease((ms-930)/2470);
            const fx = 101*d*Math.cos(ang), fy = -47+20*Math.sin(ang)-6*lift;
            firefly(c,{x:fx,y:fy},ms/1000,{blue:d>0,face:-d,size:.93});
        }
        if (guest && hop) {
            c.save();
            c.translate(-81,20+22*(1-hop)-11*arc(hop));
            c.scale(hop,hop);
            dryLeaf(c,{x:0,y:14},.8,-.09);
            c.scale(.58,.58);
            stories[a.guest](c,a.guest==='fox'?1300:4500);
            c.restore();
        }
        // Each firefly sends a glimmer to the other as the story settles.
        for (const d of [-1,1]) {
            const k = ease((ms-(d<0?2760:3370))/1570);
            if (k>0 && k<1) glint(c,d*83*(1-2*k),-41-23*arc(k),7);
        }
        const end = ease((ms-3820)/1030);
        if (end) heart(c,64,-37-13*end,9*end);
    }

    return function drawAnswer(c,site,beat,a,age,reduced) {
        if (!site || !a || (a.token!=='shell' && a.token!=='feather')) return;
        if (beat!=='answerRead' && a.sky!=='moon' && a.sky!=='star') return;
        const ms = reduced?5000:Math.min(age,5000);
        const height = site.id==='spring'?42:site.id==='bells'?142:107;
        c.save();
        c.translate(site.x,site.y-height);
        if (site.id==='spring') c.scale(.92,.92);
        c.lineWidth=2.15;
        if (beat==='answerRead') opened(c,a,Math.min(1600,ms));
        else {
            const rise=beat==='answerRise';
            backdrop(c,a.token==='shell',ms,a.sky==='moon');
            const freed = rise?ease((ms-480)/460):0;
            if (freed<1) {
                c.save();
                c.globalAlpha *= 1-freed;
                strands(c,a,ms,freed);
                c.restore();
            }
            if (rise && ms>480) {
                c.save();
                c.globalAlpha *= freed;
                finale(c,a,ms);
                c.restore();
            }
        }
        c.restore();
    };
}
