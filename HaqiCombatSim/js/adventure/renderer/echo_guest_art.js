// Keep the two private observations off the shared map. Once both players
// have guessed, the recipient can appear. The unopened parcel on the return
// trip never depends on which way they chose to help.
const ink='#352749',pine='#205449',leaf='#98e464',gold='#ffcb45',cream='#fff8d9';
const pink='#ff7492',wood='#92452a',blue='#54ddff',teal='#174a62';
const sides=[-1,1];
const ease=t=>{
    const p=Math.min(1,Math.max(0,t));
    return p*p*(3-2*p);
};
const hop=t=>Math.sin(Math.PI*t);
const known=care=>[0,1,2].includes(care?.friend)&&[0,1,2,3].includes(care.want);
const ready=care=>known(care)&&[0,1].includes(care.plan);

export function createGuestArt({oval,path,glow,glint,place,stamp,mouse,rabbit,bird,visit,items}) {
    function actor(c,id,t) {
        c.lineWidth=2.8;
        if(id===2)bird(c,t,hop(t));
        else if(id===1)rabbit(c,t);
        else mouse(c,{take:t});
        // A flower pin distinguishes this visitor from a second bird or
        // rabbit in the remembered pair beside them.
        place(c,id===2?15:13,id===2?-16:-21,.85,0,flower);
    }

    function follow(c,listening,sec,scout) {
        const t=ease(sec/.9),w=hop(t);
        visit(c,sec);
        for(const d of sides) {
            const x=d*(64-(listening?12:0)),y=3-8*w;
            if(listening)glint(c,d*(36-12*t),-24-12*w,6);
            place(c,x,y,1+w*.11,d*(.16+.12*w),ctx=>{
                oval(ctx,0,0,25,25,ink,cream);
                if(d===(scout?1:-1)) {
                    oval(ctx,0,6,11,8,gold);
                    for(let i=-1;i<=1;i++)oval(ctx,10*i,-10+4*i*i,4,5,gold,null,i*.6);
                } else {
                    path(ctx,blue,cream,[-8,6],[-25,-15,-3,-22,3,-11],[9,-1,0,0,-1,10],
                        [-3,17,-13,16,-8,6]);
                    path(ctx,null,ink,[-11,-5],[-7,-13,1,-4,-6,0]);
                    path(ctx,null,cream,[9,-6],[14,0,9,6]);
                    path(ctx,null,cream,[14,-10],[22,0,14,10]);
                }
            });
        }
    }

    function perch(c,spot) {
        if(spot===0) {
            path(c,'#d38945',wood,[-40,-6],[-1,1,34,-2],[47,-8],[38,4],[8,8,-40,2]);
            for(const d of sides)oval(c,d*34,0,12,6,leaf,pine,-d*.51);
        } else if(spot===1) {
            path(c,'#fac47a',wood,[-43,2],[0,-14,43,2],[43,10],[0,-6,-43,10]);
            for(const d of sides) {
                oval(c,d*39,-2,4,10,wood,ink);
                oval(c,d*39,-13,5,5,gold,ink);
            }
        } else if(spot===2) {
            path(c,cream,ink,[-43,-10],[0,1],[43,-10],[28,10],[-28,10]);
            path(c,pink,ink,[-43,-10],[9,10],[-28,10]);
            path(c,pink,ink,[43,-10],[-9,10],[28,10]);
            path(c,null,teal,[-34,11],[-19,17,0,11],[16,17,34,11]);
        }
    }

    function echo(c,sound) {
        if(sound===0) {
            oval(c,0,8,4,5,gold,ink);
            path(c,gold,ink,[-13,7],[-9,3,-9,-3],[-9,-14,9,-14,9,-3],[9,3,13,7]);
            path(c,null,ink,[-10,3],[10,3]);
            path(c,null,cream,[-5,-2],[-5,-6,-2,-6]);
        } else if(sound===1) {
            path(c,gold,ink,[-14,5],[-8,-3],[-5,0],[-2,-13],[4,-3],[11,-9],[9,4],[15,6],[0,14]);
            path(c,null,wood,[-3,5],[0,1,4,5]);
        } else if(sound===2) {
            for(const d of sides)oval(c,6*d,d*3,6,12,leaf,pine,d*.6);
            path(c,null,pine,[-10,-10],[0,7],[9,-4]);
        } else return;
        for(const d of sides)path(c,null,cream,[15*d,-8],[21*d,-2,17*d,3]);
    }

    function meet(c,care,sec) {
        if(!known(care))return;
        const t=ease(sec/.76),w=hop(t),x=care.friend?0:-32;
        if(care.friend)place(c,-65*t,11-14*w,1,.23*w,ctx=>mouse(ctx));
        if(!t)return;
        glow(c,x,1,59*t,'#fff99c');
        oval(c,x,37,26*t,5*t,'#34264368');
        const size=care.friend===2?1.10:1.34;
        place(c,x,2-12*w,size*t,.16*w,ctx=>actor(ctx,care.friend,0));
        place(c,x,37,t,0,ctx=>perch(ctx,care.spot));
        const p=ease((sec-.42)/.55),u=care.friend?67:37;
        if(!p)return;
        place(c,care.friend?-68:-76,-38,p,.55*hop(p),ctx=>echo(ctx,care.sound));
        place(c,u,-9-11*hop(p),p,-.42*(1-p),ctx=>{
            oval(ctx,-26,21,5,5,cream,ink);
            oval(ctx,0,0,27,27,cream,ink);
            place(ctx,0,0,1.27,0,items[care.want]);
            glint(ctx,19,-19,8);
        });
    }

    function slices(c) {
        for(const d of sides)place(c,d*10,0,1,d*.66,ctx=>{
            path(ctx,cream,'#da303e',[-11,-4],[11,-4],[8,10,-8,10,-11,-4]);
            oval(ctx,1,-1,1.6,2.3,wood,null,.7);
        });
    }
    function bottle(c) {
        path(c,cream,ink,[-6,-15],[6,-15],[6,-8],[13,-3,11,12],
            [10,16,-10,16,-11,12],[-13,-3,-6,-8]);
        path(c,blue,teal,[-9,-2],[0,2,9,-2],[9,11],[1,15,-9,11]);
        path(c,null,cream,[-5,3],[-5,8]);
        oval(c,0,-15,8,3,cream,ink);
    }
    function nest(c) {
        oval(c,0,-2,22,10,'#a18bd5',ink);
        path(c,'#d2bfff',ink,[-22,-3],[0,8,22,-3],[18,18,-18,18,-22,-3]);
        path(c,null,cream,[-12,5],[0,10,11,5]);
    }
    function parasol(c,shared=false) {
        if(shared)path(c,null,ink,[13,-6],[13,22],[13,28,18,27,18,22]);
        else path(c,null,ink,[0,-12],[0,15],[0,24,11,21,9,14]);
        path(c,pink,ink,[-24,4],[-23,-18,21,-18,24,4],[16,0,8,4],[0,0,-8,4],[-16,0,-24,4]);
        path(c,gold,ink,[-8,4],[-6,-17,7,-17,8,4],[0,0,-8,4]);
    }

    // The basket item stays whole during the flight. In the recipient's
    // paws it turns into the version that the two players agreed on.
    function arrival(c,care,t) {
        const size=care.friend===2 ? .68 : .88;
        place(c,0,-5-8*t,size,0,ctx=>actor(ctx,care.friend,t));
    }
    function present(c,care,x,y,w,settle) {
        const {want,plan}=care;
        const gift=plan?[slices,bottle,nest,items[3]][want]:want===3?ctx=>parasol(ctx,true):items[want];
        const lift=want===3,angle=lift?(plan?-.33:-.07):.12;
        const size=lift ? (plan?1.24:1.65) : (want===1&&plan ? .86 : .92);
        const shift=lift&&plan?16:0;
        glow(c,x,y,25,'#fff89d');
        const scale=.84+.17*w;
        if(settle<1)place(c,x,y,scale*(1-settle),.26*w,items[want]);
        if(settle) {
            place(c,x+shift*settle,y-(lift?9:2)*settle,size*settle,angle*settle,gift);
            for(const d of sides)glint(c,x+shift*settle+d*21,y-7,5*settle);
        }
    }

    function sprout(c) {
        oval(c,0,13,14,6,wood,ink);
        path(c,null,pine,[0,13],[0,-3]);
        for(const d of sides)path(c,leaf,pine,[0,2],[1*d,-16,d*21,-16],
            [d*19,3,0,2]);
    }
    function bubbles(c) {
        for(const d of sides) {
            const x=d*10,y=-d*5;
            oval(c,x,y,10,10,blue,ink);
            oval(c,x-3,y-4,3,3,cream);
        }
    }
    function flower(c) {
        c.lineWidth=2;
        for(let i=0;i<5;i++) {
            c.rotate(Math.PI*.4);
            oval(c,0,5,4,5,pink,wood);
        }
        oval(c,0,0,4,4,gold,wood);
    }
    function vase(c) {
        place(c,0,6,.83,0,bottle);
        path(c,null,pine,[0,-6],[6,-16]);
        oval(c,-4,-11,7,3,leaf,pine,.57);
        place(c,7,-15,1,0,flower);
    }
    function starPillow(c) {
        place(c,0,0,1.17,0,items[2]);
        place(c,0,0,.55,0,ctx=>{ctx.lineWidth=4;stamp(ctx,'star');});
    }
    function featherBed(c) {
        nest(c);
        for(const d of sides)place(c,6*d,-1,1,d*.68,ctx=>{
            oval(ctx,0,-9,6,11,blue,ink);
            path(ctx,null,cream,[0,2],[0,-13]);
        });
    }
    function rainbow(c) {
        c.lineWidth=4;
        for(const [i,color] of [pink,gold,blue].entries()) {
            const r=22-i*4;
            path(c,null,color,[-r,-2],[-r,-r*1.3,r,-r*1.3,r,-2]);
        }
        c.lineWidth=2.6;
        place(c,0,4,.8,0,parasol);
    }
    function umbrellaBoat(c) {
        place(c,0,2,1,Math.PI,parasol);
        path(c,cream,ink,[0,-5],[0,-20],[17,-5]);
        path(c,null,blue,[-23,13],[-10,20,0,13],[12,20,23,13]);
    }
    const gifts=[sprout,slices,bubbles,vase,starPillow,featherBed,rainbow,umbrellaBoat];
    function revisit(c,care,both,sec) {
        const t=both?ease((sec-.33)/1.09):0,w=hop(t);
        const y=-22-4*w;
        place(c,0,y,care.friend===2 ? .74 : .9,w*.12,ctx=>actor(ctx,care.friend,t));
        if(t<1)place(c,0,7,1-t,w*.34,ctx=>{
            path(ctx,pink,ink,[-16,-11],[16,-11],[16,11],[-16,11]);
            path(ctx,gold,ink,[-18,-11],[18,-11],[18,-4],[-18,-4]);
            for(const d of sides)oval(ctx,6*d,-14,7,4,gold,ink,-.49*d);
            path(ctx,gold,ink,[-3,-11],[3,-11],[3,11],[-3,11]);
        });
        if(!t)return;
        const x=0,v=22-13*w;
        glow(c,x,v,38*t,'#fffb87');
        place(c,x,v,1.2*t+.09*w,-.4*(1-t),gifts[care.want*2+care.plan]);
        for(const d of sides)glint(c,d*29,v-13,6*t);
    }
    return {follow,meet,ready,arrival,present,revisit};
}
