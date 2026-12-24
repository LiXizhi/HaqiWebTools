// The two couriers bring the gift back to the actual place where the pair
// made this memory. Geometry is local to that toy; the camera can keep
// framing the spring, hollow and bells as it does for ordinary discoveries.
const ink = '#412d41', walnut = '#773a2b', cream = '#fff7d2';
const gold = '#ffc63a', jade = '#168489', lagoon = '#104765', coral = '#f26053';
const tau = 2*Math.PI;
const arch = q => Math.sin(Math.PI*q);
const ease = n => {
    const q = Math.min(1, Math.max(0, n));
    return q*q*(3-2*q);
};

export function createMemoryArt({ oval, glow, glint, firefly, dryLeaf, reed, reflection, drop, path, stories, drawToy, drawBloom }) {
    // Share the drawings with the originals, including the animal's trick.
    // Both the envelope vignette and the trip use the frozen, sealed key.
    function drawMoment(c, moment, x, y, size) {
        c.save();
        c.translate(x, y);
        c.scale(size, size);
        c.lineWidth = 2.6;
        glow(c, 0, -3, 63, '#fff494eb');
        const { type, key } = moment;
        if (type === 'friend' && Object.hasOwn(stories, key)) {
            // Point the fox's paper airplane away from the folded gift.
            if (key === 'fox' && x<0) c.scale(-1,1);
            stories[key](c, 4500);
        } else if (type === 'toy') drawToy(c, key);
        else if (type === 'bloom') drawBloom(c, key);
        else if (type === 'rescue') {
            dryLeaf(c, {x:0, y:13}, 1.18);
            for (const d of [-1,1]) {
                firefly(c, {x:d*21, y:-3}, 0, {blue:d>0, face:-d, size:1.24});
            }
            for (const dx of key === 'two' ? [-12,12] : [0]) glint(c, dx, -31, 9);
        }
        c.restore();
    }

    function star(c, x, y, radius, fill = gold) {
        c.save();
        c.translate(x, y);
        const points = [];
        for (let i = 0; i < 10; i++) {
            const a = i*tau/10, r = i%2 ? .5*radius : radius;
            points.push([r*Math.sin(a), -r*Math.cos(a)]);
        }
        path(c, fill, walnut, ...points);
        c.lineWidth = 1.3;
        path(c, null, cream, [-.47*radius,-.2*radius], [-.17*radius,-.25*radius], [0,-.66*radius]);
        c.restore();
    }

    function ribbon(c, edge, fill, ...points) {
        c.save();
        c.lineWidth = 6;
        path(c, null, edge, ...points);
        c.lineWidth = 3;
        path(c, null, fill, ...points);
        c.restore();
    }

    function gesture(c, action) {
        if (action === 'splash') {
            drop(c,-8,4,.78);
            drop(c,8,-6,.6);
            drop(c,11,9,.36);
        } else if (action === 'blow') {
            path(c,null,lagoon,[-16,-5],[1,-5],[16,-6,8,-21,1,-12]);
            path(c,null,lagoon,[-12,1],[10,1],[19,1,19,-6,15,-6]);
            path(c,null,lagoon,[-14,7],[4,7],[13,7,9,18,3,14]);
        } else {
            oval(c,-4,-8,9,9,'#ffd971',walnut);
            path(c,'#ffcf93',ink,[-7,1],[-7,-9],[-4,-15,-1,-9],[-1,-1],[13,-2,11,6],
                [8,14],[-4,14],[-13,4],[-14,-1,-7,3]);
        }
    }

    // Only on the optional conversation turn. With a changed guess the
    // side bubbles show what each player thought, not the final two votes.
    function drawTalk(c, pocket) {
        const m = pocket.moment;
        for (const i of [0,1]) {
            const edge = i ? lagoon : walnut;
            c.save();
            c.translate(i?86:-86,57);
            c.lineWidth = 2.2;
            oval(c, i?10:-10,-33,3,3,cream,edge);
            oval(c, i?6:-6,-26,5,5,cream,edge);
            oval(c,0,0,26,25,i?'#c5ffff':'#ffedb0',edge);
            if (m.type === 'toy') {
                c.scale(.49,.49);
                drawToy(c,m.detail?.[i]);
            } else if (m.type === 'rescue' && i===pocket.owner) {
                dryLeaf(c,{x:0,y:6},.52);
                firefly(c,{x:0,y:-4},0,{blue:true,size:.82});
            } else if (i===pocket.owner) {
                c.scale(.59,.59);
                reflection(c,{x:0,y:17},m.place,0,true);
            } else if (m.type === 'friend') {
                gesture(c,m.detail);
            } else {
                const count = m.type==='rescue' ? m.key==='two'?2:1 : m.detail;
                for (let j=0; j<count && j<3; j++) {
                    const x = (j-(count-1)/2)*13;
                    if (m.key==='waterwheel' || m.key==='lily') drop(c,x,0,.49);
                    else glint(c,x,0,6);
                }
            }
            c.restore();
        }
    }

    // The falls come in from above; a gust carries leaves across the upper
    // arc. Both cues survive in the still, independently of the motion.
    function sky(c, rain, ms, arrival) {
        glow(c, 0, -5, 149, rain ? '#288be9ba' : '#ffe671ce');
        glow(c, 0, -9, 109, '#fbffd981');
        c.save();
        c.globalAlpha *= arrival;
        if (rain) {
            for (let i=0; i<13; i++) {
                const q = (ms/1050 + i*.56)%1;
                const x = (i%2 ? -1 : 1)*(78+i*3) + 10*(.5-q);
                const y = -67 + 112*q;
                path(c, null, '#e7ffff', [x,y], [x+1,y-12]);
                drop(c, x, y, i%3 === 0 ? .51 : .34);
            }
            for (const x of [-78,78]) oval(c, x, 42, 23, 5, '#178dafa1', '#c6ffff');
        } else {
            for (const d of [-1,1]) {
                const y = -36 + 6*Math.sin(ms/440+d);
                c.save();
                c.translate(d*94, y);
                c.scale(.73,.73);
                ribbon(c, '#469889', '#eaffee', [-32,-1], [-1,-2], [18,-5,6,-24,-1,-15]);
                ribbon(c, '#469889', '#eaffee', [-39,10], [21,6], [44,5,32,25,22,19]);
                c.restore();
            }
            for (let i=0; i<7; i++) {
                const q = (ms/2250 + i*.37)%1;
                const x = 226*q - 113;
                const y = (i%2 ? -53 : 41) + 9*Math.sin(q*tau+i);
                c.save();
                c.translate(x,y);
                c.scale(.55,.55);
                reed(c, 0, 0, i + q*tau);
                c.restore();
            }
        }
        c.restore();
    }

    // Start from the recipient's side. The ribbon first lifts the toy out
    // of the old envelope, then seats it in this particular scene.
    function passenger(c, m, time, x, y, size) {
        if (!m.gift) return;
        const owner = m.recipient ?? m.owner;
        const dir = owner === 1 ? 1 : -1;
        const q = ease((time-190)/1830);
        const rise = ease(time/510);
        const cx = x + (dir*94-x)*(1-q);
        const cy = y + (24-y)*(1-q) - 67*arch(q);
        c.save();
        c.translate(cx,cy);
        c.rotate(-dir*.26*arch(q));
        const zoom = rise*(size + .17*arch(q));
        c.scale(zoom,zoom);
        glow(c, 0, 0, 68, owner ? '#95fcff' : '#fff489');
        drawToy(c,m.gift);
        c.restore();
    }

    function courier(c, d, x, y, ms, size=1) {
        const q = ease((ms - (d<0 ? 0 : 390))/1600);
        const px = x + (d*106-x)*(1-q);
        const py = y + (21-y)*(1-q) - 40*arch(q);
        firefly(c, { x:px, y:py }, ms/1000, { face:-d, blue:d>0, size });
    }

    // The latest visitor rides alongside the memory, on its own little
    // leaf or in a trailing carriage. Its tow line follows the real motion
    // of the swing, boat, parasol or train. A hop sends a heart up the line.
    function companion(c, m, ms, hitchX, hitchY) {
        if (!Object.hasOwn(stories, m.visitor)) return;
        const board = ease((ms-1660)/980);
        if (!board) return;
        const wheel = m.moment.type === 'toy';
        const x = .6*hitchX - 84 - 13*(1-board);
        const y = wheel ? 11 : 29 + .24*hitchY - 7*arch(board);
        const hop = ease((ms-2640)/990), up = arch(hop);
        c.save();
        c.globalAlpha *= board;
        ribbon(c, walnut, '#ffee9e', [x,y], [(hitchX+x)/2, y+15, hitchX,hitchY]);
        c.translate(x,y);
        c.scale(board,board);
        if (wheel) {
            ribbon(c, '#503e47', '#dfbf93', [-28,28], [45,28]);
            for (const dx of [-13,13]) {
                oval(c,dx,18,10,10,ink);
                oval(c,dx,18,7,7,gold);
                oval(c,dx,18,3,3,coral,walnut);
            }
            path(c, '#784597', ink, [-25,-2], [25,-2], [22,12], [-22,12]);
            path(c, gold, walnut, [-27,-4], [27,-4], [27,1], [-27,1]);
        } else dryLeaf(c,{x:0,y:1},.83,-.12);
        c.save();
        c.translate(6*up,-15-13*up);
        c.rotate(-.11*up);
        c.scale(.59,.59);
        glow(c,0,-4,61,'#fbf599');
        // The fox keeps its plane in its paw, clear of the other toys.
        stories[m.visitor](c, m.visitor === 'fox' ? 1300 : 4500);
        c.restore();
        if (hop) {
            const boat = m.moment.type === 'friend';
            c.translate(boat ? -29+10*hop : 25+4*hop,-19-44*hop-9*up);
            c.scale(hop+.4*up,hop+.4*up);
            glow(c,0,0,20,'#ffe0ab');
            path(c,'#f96078','#7b273e',[0,9],[-20,-4,-6,-14,0,-6],[6,-14,20,-4,0,9]);
            oval(c,-5,-4,2,2,cream);
        }
        c.restore();
    }

    // The leaf the friends used as a boat becomes the seat of their swing.
    // Both cords pivot by the same angle, so the seat stays level.
    function swing(c, m, ms, rain) {
        const q = ease((ms-1200)/3300);
        const angle = Math.sin(q*tau*1.67) * (rain ? .36 : .58) * arch(q);
        const x = 75*Math.sin(angle), y = 75*Math.cos(angle)-48;
        companion(c,m,ms,x-50,y+4);
        ribbon(c, '#305139', '#9bcf5d', [-83,-54], [-34,-43,33,-51,83,-54]);
        for (const d of [-1,1]) {
            const a = d*49;
            reed(c, d*59,-52,d < 0 ? .45 : 2.2);
            ribbon(c, walnut, '#ffda76', [a,-51], [a+x,y]);
            star(c, a,-49,10);
        }
        // The number of stars remembers how many flashes they sent.
        for (const dx of m.moment.key === 'two'?[-13,13]:[0]) {
            glow(c, dx,-48,23,'#ffed63');
            glint(c, dx,-48,9);
        }
        dryLeaf(c, {x,y:y+4}, 1.45,.13);
        passenger(c,m,ms,x,y-25,.57);
        for (const d of [-1,1]) courier(c,d,x+d*(m.gift?35:22),y-10,ms,1.13);
    }

    function starBoat(c, m, ms, rain) {
        const q = ease((ms-1160)/3340);
        const trip = Math.sin(q*tau*1.5)*arch(q);
        const x = (rain?14:29)*trip, y = -10*arch(q);
        oval(c, 0, 34, 95, 10+trip*3, '#27acccac', lagoon);
        path(c, null, '#afffff', [-83,34], [-33,41,0,34], [43,27,83,34]);
        companion(c,m,ms,x-59,y+19);
        c.save();
        c.translate(x,y);
        c.rotate(.09*trip);
        const mast = 22;
        ribbon(c, walnut, gold, [mast,15], [mast,-51]);
        if (!m.gift) {
            path(c, cream, ink, [mast+3,-50], [62,-40-8*trip,58,-10], [mast+3,-10]);
            star(c, 39,-26,9);
        }
        drawMoment(c,m.moment,-21,-6,.74);
        passenger(c,m,ms,41,-31,.64);
        path(c, '#235587', ink, [-79,2], [-12,14,73,2], [58,45,-54,48,-79,2]);
        path(c, gold, walnut, [-79,2], [-15,12,74,0], [66,13], [-9,23,-69,14]);
        for (const dx of [-36,-17,2,21,40]) {
            oval(c, dx, 23 - dx*dx/400, 5, 5, cream, walnut);
            oval(c, dx, 23 - dx*dx/400, 3, 3, '#58dfe8');
        }
        star(c, 71, -1, 22);
        star(c, -72, 2, 15);
        c.restore();
        for (const d of [-1,1]) courier(c,d,x+d*84,y-(m.moment.key==='fox'&&d===-1?51:24)+trip*d*6,ms);
    }

    // The old flower (or wheel) is the finial of a new canopy. The
    // couriers tuck themselves in either side of yesterday's present.
    function parasol(c, m, ms, rain) {
        const q = ease((ms-750)/1670);
        const sway = arch(q)*.14 + (rain ? .09 : .24)*Math.sin(q*tau);
        const span = .22+.78*q;
        companion(c,m,ms,-78*span*Math.cos(sway)+33*Math.sin(sway),24-78*span*Math.sin(sway)-33*Math.cos(sway));
        c.save();
        c.translate(0,24);
        c.rotate(sway);
        c.translate(0,-24);
        ribbon(c, walnut, gold, [0,-43], [0,34], [0,51,-20,47,-18,34]);
        c.save();
        c.scale(span,1);
        for (let j=0; j<6; j++) {
            const x = (j-3)*26;
            const shade = j%2 ? (rain?'#ae87eb':'#ff8296') : cream;
            path(c, shade, '#792e61', [0,-47], [x*.84,-44,x,-9], [x+10,-19,x+26,-9], [(x+26)*.84,-44,0,-47]);
            oval(c, x, -9, 3, 3, gold, walnut);
        }
        oval(c, 78,-9,3,3,gold,walnut);
        c.restore();
        drawMoment(c,m.moment,0,-46,.63);
        c.restore();
        if (m.gift) passenger(c,m,ms,0,12,.55);
        else star(c,0,13,13);
        for (const d of [-1,1]) courier(c,d,d*(55-11*q),17+3*arch(q),ms,1.22);
    }

    function train(c, m, ms, rain) {
        const q = ease((ms-910)/3590);
        const drift = (rain ? 16 : 30)*Math.sin(q*tau)*arch(q);
        const bounce = Math.sin(q*tau*4)*arch(q);
        ribbon(c, '#503e47', '#dfbf93', [-108,39], [108,39]);
        companion(c,m,ms,drift-83,16);
        c.save();
        c.translate(drift,0);
        ribbon(c, walnut, gold, [-72,16],[75,16]);
        for (const i of [-1,0,1]) {
            const x = 59*i;
            const y = 7 + 2*bounce*i;
            c.save();
            c.translate(x,y);
            if (i===1) {
                path(c, jade, ink, [-23,6], [-23,-36], [9,-36],[9,-19],[26,-19],[30,6]);
                path(c, coral, ink, [-28,-34], [-25,-43,13,-43,15,-34]);
                path(c, gold, ink, [13,-20], [10,-33], [26,-33], [23,-20]);
                oval(c,-7,-18,13,13,'#cff4eb',ink);
                glint(c,-7,-18,8);
                oval(c,30,-9,5,8,gold,ink);
            }
            path(c, i===-1?coral:jade, ink, [-26,0],[27,0],[22,16],[-22,16]);
            path(c, gold, walnut, [-27,-1],[28,-1],[28,4],[-27,4]);
            for (const dx of [-15,15]) {
                oval(c,dx,21,10,10,ink);
                oval(c,dx,21,7,7,gold);
                const a = tau*q*3;
                oval(c,dx+3*Math.cos(a),21+3*Math.sin(a),2.8,2.8,coral,ink);
            }
            c.restore();
        }
        drawMoment(c,m.moment,-59,-18-2*bounce,.59);
        passenger(c,m,ms,0,-18,.57);
        if (!m.gift) star(c,0,-13,18);
        for (const d of [-1,1]) courier(c,d,d*28,-55-4*d*bounce,ms,1.02);
        for (let i=0; i<4; i++) {
            const u = (q*2+.26*i)%1;
            glint(c, 77-19*u,-33-33*u, 4+2*arch(u));
        }
        c.restore();
    }

    const scenes = { rescue:swing, friend:starBoat, bloom:parasol, toy:train };
    function drawMemory(c, site, memory, age, reduced) {
        if (!site || !Object.hasOwn(scenes, memory?.moment?.type)) return;
        const rain = memory.weather === 'rain';
        const ms = reduced ? 4500 : Math.min(4500,age);
        const height = site.id === 'spring' ? 42 : site.id === 'bells' ? 142 : 107;
        const arrive = ease(ms/730), appear = ease((ms-160)/1040);
        c.save();
        c.translate(site.x,site.y-height);
        if (site.id === 'spring') c.scale(.92,.92);
        c.lineWidth=2.1;
        sky(c,rain,ms,arrive);
        if (appear) {
            c.save();
            // Leave room for the guest at the narrowest map framing.
            if (Object.hasOwn(stories, memory.visitor)) {
                c.translate(22,0);
                if (memory.moment.type === 'toy') c.scale(.92,.92);
            }
            c.translate(0,37*(1-appear));
            c.scale(appear,appear);
            scenes[memory.moment.type](c,memory,ms,rain);
            c.restore();
        }
        // A reply, first on one side and then on the other, after arrival.
        for (let i=0;i<10;i++) {
            const q = ease((ms-2180-i*120)/1160);
            if (q<=0 || q>=1) continue;
            const dir = i%2 ? 1 : -1;
            glint(c, dir*(28+56*q), 24-73*arch(q)+(i%4)*7, 6*arch(q));
        }
        c.restore();
    }
    return {drawMemory,drawMoment,drawTalk};
}
