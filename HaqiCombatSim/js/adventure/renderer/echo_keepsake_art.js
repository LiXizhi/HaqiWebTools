// Second visits to the same weather. Each picture has to tell its story
// inside a radius of 34, including the still frames at either end.
const ink='#352749', cream='#fff8d9', rose='#ff657b', gold='#ffc83b';
const leaf='#8fdf62', pine='#205449', teal='#174a62', water='#54e6fa';
const wood='#a35832', peach='#ffcb8f', fruit='#f44259';
const sides=[-1,1];

export function createKeepsakeArt({oval,path,glint,drop,ease,arch,kitten,boat}) {
    function eye(c,x,y,smile) {
        if (smile) path(c,null,ink,[x-3,y],[x,y-5,x+3,y]);
        else {
            oval(c,x,y,3.2,4.2,ink);
            oval(c,x+.9,y-1,1,1,cream);
        }
    }

    // The little lights here follow the same trail as the original road.
    function turtle(c,t) {
        const step=ease((t-.18)/.82);
        const lit=t>.45;
        path(c,peach,ink,[-2,-17],[16,-17],[16,-7],[-2,-7]);
        path(c,rose,ink,[-8,-16],[7,-28],[22,-16]);
        path(c,lit?'#fff697':'#73588c',ink,[4,-7],[4,-17,10,-17,10,-7]);
        for (let i=0;i<3;i++) {
            const x=5-5*i,y=16+i*5;
            oval(c,x,y,6+i,2.5,t*4>i?cream:'#7485ae',gold);
        }
        c.translate(-6+10*step,7+5*arch(step)-step);
        for (const d of sides) oval(c,d*9-5,8-2*d*arch(step),5,3,leaf,pine,.4*d);
        path(c,'#42bb81',ink,[-22,5],[-23,-18,9,-18,10,5],[0,10,-22,5]);
        path(c,'#cded61',pine,[-12,0],[-10,-7],[-3,-7],[0,0],[-6,4]);
        oval(c,13,0,11,10,'#c1ee73',ink);
        eye(c,16,-2,step>.7);
        oval(c,11,4,4,2,rose);
    }

    function bridge(c,rise) {
        oval(c,0,22,40,10,water,teal);
        if (!rise) return;
        c.save();
        c.translate(0,19*(1-rise));
        path(c,wood,ink,[-32,15],[0,-3,32,15],[32,23],[0,5,-32,23]);
        path(c,null,peach,[-31,17],[0,0,31,17]);
        for (const d of sides) {
            oval(c,d*24,9,3,11,peach,ink);
            oval(c,d*24,0,4,4,cream,gold);
        }
        c.restore();
    }

    function duck(c,t) {
        const hop=ease(1.35*t-.35), rise=ease(t*2.2);
        bridge(c,rise);
        c.translate(-9+14*hop,3-9*rise-6*arch(hop));
        c.rotate(.18*arch(hop));
        for(const d of sides) oval(c,d*5,13,5,2.7,'#ff8737',ink);
        path(c,gold,ink,[-15,0],[-5,6,0,-2,8,-1],[17,16,-15,20,-15,0]);
        oval(c,-4,6,7,4,'#fff09a',ink,-.3);
        oval(c,4,-5,11,10,'#ffe867',ink);
        path(c,'#ff9238',ink,[13,-6],[23,-3],[14,0,12,-1]);
        eye(c,8,-7,hop>.65);
        oval(c,3,-2,3,1.8,rose);
    }

    // The same orange face found in the fog peeks over both pieces of wool.
    function scarf(c,t) {
        c.translate(0,-5);
        kitten(c,t);
        const tail=ease(t*1.8);
        c.translate(0,13+9*(1-tail));
        c.save();
        c.translate(-14,0);
        c.rotate(-1.25*(1-tail));
        path(c,fruit,ink,[-5,0],[5,0],[3,18],[-7,18]);
        for (const y of [8,14]) path(c,null,cream,[-4,y],[2,y]);
        c.restore();
        c.scale(.66+.34*t,.67+.33*t);
        c.rotate(.14*(t-1));
        path(c,rose,ink,[-20,-4],[0,2,20,-4],[24,1,19,8],[0,15,-19,8],[-24,2,-20,-4]);
        for (const i of [-2,-1,0,1,2]) {
            const x=i*7, y=1-i*i*.75;
            path(c,null,cream,[x,y],[x-1,y+8]);
        }
    }

    function ball(c) {
        oval(c,0,0,15,15,'#d83c83',ink);
        for(const d of sides) {
            path(c,null,'#ffd1d1',[-12,d*7],[-5,-2+d*5,12,d*7]);
            path(c,null,'#ffd1d1',[d*6,-12],[d*14,-3,d*6,12]);
        }
    }

    function yarn(c,t) {
        c.save();
        c.translate(-5,-4);
        c.scale(.88,.88);
        kitten(c,t);
        c.restore();
        const roll=ease(t*1.25), play=arch(ease((t-.45)/.55));
        path(c,null,'#ff9ec3',[-25,9],[-12,22,4,-9,19,4],[30,18,-12,27,-8,14]);
        oval(c,-6,10-7*play,7,5,cream,ink,.24);
        c.translate(-12+26*roll,12-11*play-4*roll);
        c.rotate(3*roll);
        const size=.72+.28*roll;
        c.scale(size,size);
        ball(c);
    }

    function bigLeaf(c,x,y,angle) {
        c.save();
        c.translate(x,y);
        c.rotate(angle);
        path(c,leaf,pine,[-25,3],[-15,-16,14,-14,26,2],[18,11,-13,14,-25,3]);
        path(c,null,pine,[-24,3],[-1,-1,19,2]);
        for (const d of sides) path(c,null,pine,[d*5,1],[d*12,-6]);
        c.restore();
    }

    function letter(c,t) {
        const roof=ease(t*1.4);
        c.save();
        c.translate(0,6-5*arch(t)+4*roof);
        c.rotate(-.28+.28*roof);
        path(c,cream,ink,[-21,-13],[21,-13],[21,14],[-21,14]);
        path(c,'#ffe3aa',ink,[-21,-13],[0,3],[21,-13]);
        path(c,fruit,ink,[0,9],[-17,-1,-6,-10,0,-3],[6,-10,17,-1,0,9]);
        c.restore();
        if (!roof) drop(c,-12,-8,.6);
        if (roof) {
            path(c,null,pine,[-24,17],[-24,-11,-10,-13]);
            bigLeaf(c,28-28*roof,-29+16*roof,-.63+.52*roof);
        }
    }

    function mouse(c,t) {
        const tuck=ease(t*1.7);
        path(c,null,'#ffacbb',[-9,9],[-37,16,-30,-8,-22,-8]);
        oval(c,0,11,18,12,'#a183c9',ink);
        c.translate(0,4*tuck);
        for(const d of sides) {
            oval(c,14*d,-12,10,10,'#d3b4ff',ink);
            oval(c,14*d,-12,6,6,'#ff9ab4');
        }
        oval(c,0,-3,17,14,'#d3b4ff',ink);
        for (const d of sides) eye(c,d*8,-5,t>.57);
        oval(c,0,1,3,2,fruit,ink);
        bigLeaf(c,6-6*tuck,29-17*tuck,-.67+.58*tuck);
        if (tuck) for(const d of sides) oval(c,d*12,4,4.5,3,'#fae6ff',ink);
    }

    function ant(c,t) {
        for (const d of sides) {
            path(c,null,ink,[6*d,-8],[13*d,-21,18*d,-15]);
            oval(c,18*d,-15,3,3,ink);
            path(c,null,ink,[6*d,13],[d*18,10-8*t]);
        }
        oval(c,0,14,8,9,'#a45852',ink);
        oval(c,0,0,15,12,'#6d3547',ink);
        for (const d of sides) {
            oval(c,6*d,-1,4.5,6,cream);
            eye(c,6*d,-1,t>.6);
            oval(c,d*11,4,3,2,rose);
        }
        path(c,null,cream,[-3,6],[0,9,3,6]);
    }

    function berry(c) {
        path(c,fruit,ink,[0,-9],[25,-17,18,9,0,19],[-18,9,-25,-17,0,-9]);
        for(const d of sides) for (const i of [0,1])
            oval(c,d*(9-5*i),i*8-2,1.5,2.7,'#ffe980',null,.25*d);
        path(c,leaf,pine,[0,-12],[-9,-18],[-8,-12],[-18,-10],[-8,-6],[-1,-9],[3,-5],[15,-8],[8,-12],[8,-18]);
    }

    function ferry(passenger) {
        return (c,t)=>{
            const launch=ease(t*2), cross=ease(t*1.5-.5);
            oval(c,0,22,40,10,water,teal);
            if (cross) path(c,null,cream,[-32,20],[-23,23,-16,19],[-11,23,1,21]);
            c.translate(-6+10*cross,3-8*arch(launch)-4*arch(cross));
            c.save();
            c.translate(0,-5);
            c.rotate(-.25+.23*launch);
            passenger(c,t);
            c.restore();
            c.translate(0,8+15*(1-launch));
            path(c,cream,ink,[-25,-7],[0,-2],[25,-7],[13,9],[-13,9]);
            path(c,rose,ink,[-25,-7],[0,3],[25,-7],[13,9],[-13,9]);
        };
    }

    function branch(c) {
        path(c,wood,ink,[-34,-13],[21,-18],[21,-28],[33,-24],[36,26],[23,29],[21,-10],[-34,-7]);
        for (const i of [-2,-1,0,1,2]) oval(c,i*13,-23,13,7,leaf,pine,.38*i);
    }

    function swing(c,t) {
        branch(c);
        c.translate(-3,-10);
        c.rotate(.31*arch(t)*Math.sin(3*Math.PI*t));
        const down=31-14*(1-ease(t*1.7));
        path(c,null,wood,[-13,0],[-13,down]);
        path(c,null,wood,[13,0],[13,31]);
        for(const d of sides) oval(c,d*13,0,3,3,gold,ink);
        path(c,'#f85961',ink,[-18,down-2],[18,29],[18,35],[-18,down+4]);
        if (t>.55) {
            oval(c,13,7,4,4,rose,ink);
            oval(c,7,7,4,4,rose,ink);
            oval(c,10,7,2.5,3,gold,ink);
        }
    }

    function nest(c,t) {
        branch(c);
        c.translate(-3,0);
        const weave=ease(t*1.65), hatch=ease(2.4*t-1.4);
        oval(c,0,12,22,7,wood,ink);
        if (hatch) {
            c.save();
            c.translate(0,13-10*hatch);
            oval(c,0,0,12,12,gold,ink);
            for(const d of sides) eye(c,d*6,-2,true);
            path(c,'#ff8b38',ink,[-4,2],[0,7],[4,2]);
            c.restore();
        } else {
            oval(c,0,4,10,13,cream,ink,.3);
            for(const d of sides) oval(c,d*5,4*d,2,3,peach);
        }
        path(c,peach,ink,[-24,9],[1,15,24,9],[15,23+11*weave,-18,23+11*weave,-24,9]);
        for (const d of sides) path(c,null,wood,[d*14,14],[d*5,14+8*weave]);
        if (weave>.65) path(c,null,wood,[-16,18],[0,24,17,17]);
    }

    function brook(c,t) {
        path(c,'#d4864f',ink,[-26,-4],[-15,-20],[3,-17],[17,-4],[8,10],[-16,8]);
        oval(c,-4,-6,8,6,teal,ink);
        oval(c,0,16,29,12,peach,wood);
        if (t) {
            const p=ease(t*3);
            path(c,water,teal,[-9,-4],[-4,-15,0,-10,3,-5],[6,16*p],[-9,16*p]);
            path(c,null,cream,[-4,-5],[-5,8*p]);
        } else drop(c,-4,5,.68);
        const fill=ease(1.5*t-.35);
        if (!fill) return;
        oval(c,0,16,25*fill,9*fill,water,teal);
        if (fill>.55) {
            oval(c,0,14,11,3,null,cream);
            glint(c,14,17,6);
        }
    }

    function flowers(c,t) {
        const grow=ease(1.4*t-.32);
        oval(c,0,24,26,10,leaf,pine);
        for(const i of [-1,1,0]) {
            c.save();
            c.translate(i*16,20);
            const y=(i?-11:-23)-7*grow;
            c.rotate(i*.15+.44*(1-grow));
            path(c,null,pine,[0,2],[-4,-7,0,y]);
            oval(c,-6,-4,7,3,leaf,pine,.55);
            c.translate(0,y);
            if (!grow) oval(c,0,0,5,8,rose,ink,.6);
            else {
                const r=(i ? .62 : 1)*(.4+.6*grow);
                c.scale(r,r);
                for(let k=0;k<5;k++) {
                    c.rotate(2*Math.PI/5);
                    oval(c,0,-8,6,7,i?cream:rose,ink);
                }
                oval(c,0,0,6,6,gold,ink);
            }
            c.restore();
        }
        if (t<.37) drop(c,-11,-18+70*t,.8);
    }

    function tree(c) {
        oval(c,0,20,23,7,'#8bd144',pine);
        path(c,wood,ink,[-12,22],[-3,16,-6,-14],[5,-14],[3,15,13,22]);
        for(const d of sides) oval(c,12*d,-7,14,14,'#33bc7f',pine);
        oval(c,0,-14,15,15,leaf,pine);
        for(const [x,y] of [[-15,-6],[2,-17],[13,-4]]) oval(c,x,y,3.7,4,rose,ink);
    }

    // The other partner sees what changed, without knowing how either
    // task will turn out. Keep the preview within the ring of the lens.
    const clues={
        path(c) {
            c.translate(0,-5);
            bridge(c,1);
            for (const d of sides) glint(c,d*23,-6,8);
        },
        kitten(c) {
            path(c,null,rose,[-26,4],[-11,27,10,9,23,17]);
            c.translate(0,-3);
            c.rotate(.4);
            c.scale(1.25,1.25);
            ball(c);
        },
        bunny(c) {
            bigLeaf(c,0,1,-.46);
            drop(c,-12,12,.63);
        },
        boat(c,ms) {
            c.scale(-1,1);
            boat(c,1,ms);
        },
        plant:tree,
        bird:c=>brook(c,1)
    };
    const requests={path:[turtle,duck],kitten:[scarf,yarn],bunny:[letter,mouse],
        boat:[ferry(ant),ferry(berry)],plant:[swing,nest],bird:[brook,flowers]};
    return {requests,clues};
}
