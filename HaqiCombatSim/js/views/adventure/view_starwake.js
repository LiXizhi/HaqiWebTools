import {el,button} from './primitives.js';
import {habitats,wildlife} from '../../wildlife_core.js';
import {starwakeScene} from '../../roam_core.js';
import {drawWisp} from '../../adventure/renderer/starwake_art.js';

const at=id=>habitats[id].name;
export const sourceName=v=>v.sky==='rain'?'星沙雨':'弯月舟';
export const signName=v=>v.sky==='rain'?'花丛里跑出一对鹿角':'莲花正载着小岛漂来';
function point(i){
    const a=i*Math.PI/4;
    return [160+123*Math.sin(a),119-85*Math.cos(a)];
}
function currents(canvas,v){
    const c=canvas.getContext('2d'),{here,open}=v.board;
    c.scale(2,2);
    const quiet=matchMedia('(prefers-reduced-motion: reduce)').matches;
    const sea=v.sky==='moon',bg=c.createLinearGradient(0,0,0,238);
    bg.addColorStop(0,sea?'#20235f':'#103754');bg.addColorStop(1,sea?'#477597':'#317a7a');
    let last=-100;
    function tick(ms){
        if(ms&&!canvas.isConnected)return;
        if(ms-last>=55){
            last=ms;
            c.fillStyle=bg;c.fillRect(0,0,320,238);
            for(let i=0;i<42;i++){
                c.fillStyle='rgba(223,255,239,'+(.38+.27*Math.sin(i+ms*.003))+')';
                c.beginPath();c.arc((i*47+14)%320,(i*79+61)%238,i%3*.45+.6,0,Math.PI*2);c.fill();
            }
            c.strokeStyle='#b1dfdf85';c.lineWidth=1.6;
            c.beginPath();c.ellipse(160,119,123,85,0,0,Math.PI*2);c.stroke();
            const draw=(a,b,style,dash)=>{
                const [x,y]=point(a),[i,j]=point(b);
                c.setLineDash(dash?[3,5]:[]);c.lineDashOffset=-ms*.024;
                c.strokeStyle=style;c.lineWidth=3;c.beginPath();c.moveTo(x,y);c.lineTo(i,j);c.stroke();
                c.setLineDash([]);
            };
            v.moves.forEach((n,i)=>draw(i?v.moves[i-1]:0,n,'#93ced689',false));
            for(const i of open)draw(here,i,Math.abs(here-i)===4?'#ffe08a':'#a1ffee',true);
            c.fillStyle='#102747ee';c.beginPath();c.ellipse(160,119,57,31,0,0,Math.PI*2);c.fill();
            c.textAlign='center';c.fillStyle='#fff3b4';c.font='bold 18px sans-serif';
            c.fillText('还剩 '+(4-v.moves.length)+' 步',160,116);
            c.fillStyle='white';c.font='13px sans-serif';c.fillText(v.board.gems.length?'已接一盏':'先接一盏',160,135);
        }
        if(!quiet)requestAnimationFrame(tick);
    }
    tick(0);
}
function stone(v,i,send){
    const b=v.board,here=i===b.here,gone=!here&&(i===0||v.moves.includes(i));
    const prize=i===b.gold?'gold':i===b.blue?'blue':'';
    const enabled=b.open.includes(i),bridge=enabled&&Math.abs(i-b.here)===4;
    const face=i===b.reef?'礁':gone?'·':prize==='gold'?'金':prize==='blue'?'蓝':bridge?'光桥':String(i+1);
    const node=button(here?'':face,()=>send('hop',i),'sw-step');
    Object.assign(node.dataset,{stone:i,lamp:'hop'+i,here:+here,gone:+gone,prize,beam:+bridge});
    const [x,y]=point(i);
    node.style.left=x/3.2+'%';node.style.top=y/2.38+'%';
    node.disabled=!enabled;
    node.setAttribute('aria-label','第'+(i+1)+'块 · '+(here?'在这里':gone?'已沉':(bridge?'走光桥 · ':'')+(prize?face+'灯':face))+(enabled?'，可到':''));
    if(here){
        const token=el('canvas');token.width=token.height=128;
        drawWisp(token.getContext('2d'),64,68,120,0,v,true);
        node.append(token);
    }
    return node;
}
export function paintPool(body,v,send,resume){
    const b=v.board,found=b.status==='safe';
    const ring=el('div','sw-ring');
    Object.assign(ring.dataset,{jumps:b.jumps.join(','),beam:+b.beam,turn:v.moves.length,reef:b.reef});
    const canvas=el('canvas','sw-water');canvas.width=640;canvas.height=476;
    ring.append(canvas,...Array.from({length:8},(_,i)=>stone(v,i,send)));
    const shape=v.sky==='rain'?'追着鹿角跳':'跟着莲灯划';
    const who=wildlife[v.kind].name;
    const signs=b.gems.length?'先接到'+(b.gems[0]===b.gold?'金':'蓝')+'灯！'+(found?'明天去'+at(b.lead)+'找它。':'再接一盏才能上岸。'):
        at(v.origin)+'的'+(v.echo?'小动物捎来星光':sourceName(v)+'惊动了'+who)+'。';
    const rules=b.jumps.map(j=>(j>0?'顺':'逆')+Math.abs(j)+'格').join('或');
    const lure=v.pair?'两道星光要碰头了':v.sky==='rain'?'远处还有一群小鹿':'雾里露出更多小岛';
    const why=found?(b.open.length?lure+'！再走就得两盏都接到，否则空手。':'没有下一个落点，先收下这盏灯吧。'):
        b.gems.length?'还剩 '+(4-v.moves.length)+' 步，接不到'+(b.gems[0]===b.gold?'蓝':'金')+'灯就会空手。':
            '四步内接一盏就能收下。走过的石头会沉。';
    const name=starwakeScene({...v,pair:false,rare:false}).name;
    const stay=button('去'+at(b.site)+'看'+name,()=>send('settle'),'primary');stay.dataset.lamp='settle';
    body.classList.add('sw-page');
    body.append(el('b','road-head',signs),ring,
        el('b','sw-hint',shape+' · '+rules+(b.beam?'，可借光跨到正对面一次':'')),
        ...(!b.gems.length?[el('div','sw-where',el('span','','金灯去'+at(b.goldSite)),el('span','','蓝灯去'+at(b.blueSite)))]:[]),
        el('small','sw-risk',why),...(found?[stay,el('small','sw-risk','只收一盏，明天'+(b.gems[0]===b.gold?'月蝶会从蓝灯':'灯蛾会从金灯')+'里飞出来。')]:[]),
        el('div','lamp-return',el('small','','点亮边的石头。手帐能接着走。'),resume));
    currents(canvas,v);
}

