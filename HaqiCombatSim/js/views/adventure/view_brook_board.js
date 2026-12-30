import {el,button} from './primitives.js';
import {brookBoard,brookResult} from '../../brook_board_core.js';
import {roamPlaces} from '../../roam_places_core.js';
import {drawWildlife} from '../../adventure/renderer/wildlife_art.js';

const point=i=>[66+i%5*52,26+Math.floor(i/5)*52];
const spot=i=>'第'+(1+Math.floor(i/5))+'行第'+(1+i%5)+'列';
const direction=d=>d===null?'石头':['右上','向右','右下'][d+1];
const quiet=()=>globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
const prize={a:'水滴',b:'种子',c:'水滴和种子'};
const bank=(trip,key)=>roamPlaces[trip[key]].name;
const ellipse=(c,x,y,w,h,color,angle=0)=>{
    c.fillStyle=color;c.beginPath();c.ellipse(x,y,w,h,angle,0,Math.PI*2);c.fill();
};
function stroke(c,width,color){c.lineWidth=width;c.strokeStyle=color;c.stroke();}
function pip(c,x,y){
    ellipse(c,x,y,8,8,'#f08524');stroke(c,1.6,'#fff9cd');
    ellipse(c,x-1,y,3.1,4.7,'#fff492',-.55);
    ellipse(c,x+4,y-6,4,2,'#a3f692',-.5);stroke(c,.9,'#1b754d');
}
function drop(c,x,y){
    c.beginPath();c.moveTo(x,y-10);c.bezierCurveTo(x-23,y+15,x+23,y+15,x,y-10);
    c.fillStyle='#1fb8ff';c.fill();stroke(c,1.8,'#efffff');ellipse(c,x-2,y+2,1.5,2.8,'#eef9ff',.3);
}
function dock(c,x,y,k){
    ellipse(c,x,y+2,17,17,'#093b49aa');
    ellipse(c,x,y,16,16,k==='a'?'#07539c':k==='b'?'#ad491a':'#533692');
    stroke(c,2.5,'#fff8ba');
    if(k!=='b')drop(c,x-(k==='c'?4:0),y-(k==='c'?3:0));
    if(k!=='a')pip(c,x+(k==='c'?5:0),y+(k==='c'?4:0));
}
function leaf(c,x,y,d,lit,seed){
    if(d===null){
        ellipse(c,x,y+7,21,11,'#0a485f88');
        ellipse(c,x,y+2,16,13,'#3b4a63');stroke(c,1.4,'#203842');
        ellipse(c,x-1,y-2,14,10,'#718796');ellipse(c,x-4,y-6,10,6,'#9cb6be',-.2);
        ellipse(c,x-7,y-8,7,4,'#799d62',-.25);ellipse(c,x+11,y+6,8,6,'#acb1af');
        ellipse(c,x+9,y+3,5,3,'#e4d6be');return;
    }
    ellipse(c,x,y+4,19,17,'#09395485');
    c.save();c.translate(x,y);c.rotate(d*Math.PI/4);
    c.beginPath();c.arc(0,0,18,-2.97,2.97);c.lineTo(-10,0);c.closePath();
    c.fillStyle=lit?'#d9ed64':'#23885f';c.fill();stroke(c,1.8,lit?'#fffca5':'#8ee8bd');
    c.beginPath();c.arc(0,0,14,-2.45,-.93);stroke(c,2,lit?'#fffacc':'#53b789');
    c.beginPath();c.moveTo(-8.6,0);c.lineTo(9,0);c.moveTo(2,-7);c.lineTo(9,0);c.lineTo(2,7);
    stroke(c,4.2,lit?'#1d6334':'#fbffed');
    c.restore();
    if(seed)pip(c,x+13,y-12);
}
function ferry(c,x,y,trip,t){
    ellipse(c,x,y+11,18,6,'#06294170');
    drawWildlife(c,{kind:trip.kind,variant:trip.variant,x,y:y-6,size:36,now:t,face:1,shadow:false});
    c.beginPath();c.moveTo(x-17,y);c.quadraticCurveTo(x,y+10,x+17,y-2);
    c.quadraticCurveTo(x+14,y+14,x,y+14);c.quadraticCurveTo(x-14,y+14,x-17,y);
    c.fillStyle='#e69339';c.fill();stroke(c,1.7,'#702e21');
    c.beginPath();c.moveTo(x-16,y);c.quadraticCurveTo(x,y+10,x+17,y-2);stroke(c,3,'#ffed91');
}
function current(c,board,ms){
    const g=c.createLinearGradient(0,0,330,230);
    g.addColorStop(0,'#286579');g.addColorStop(.5,'#078f9a');
    g.addColorStop(1,board.deep?'#524880':'#235e80');
    c.fillStyle=g;c.fillRect(0,0,340,208);
    c.lineJoin='round';c.lineCap='round';
    for(let i=0;i<60;i++){
        const x=(i*157+ms*.022)%358-10,y=i*71%203;
        c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+3,y+2,x+10,y);stroke(c,1.7,'#aff8f147');
    }
    for(const x of [0,340]){
        for(let i=0;i<7;i++){
            ellipse(c,x,i*35,8+i%4*3,23,'#43695e');
            ellipse(c,x,i*35-3,6+i%4*3,21,'#75b16a');
        }
    }
    if(board.deep){
        const mist=c.createLinearGradient(134,0,302,0);
        mist.addColorStop(0,'#97d9ef00');mist.addColorStop(.8,'#c5dcf999');mist.addColorStop(1,'#c5dcf900');
        c.fillStyle=mist;c.fillRect(134,0,168,208);
        for(let k=0;k<4;k++)ellipse(c,210+Math.cos(.0013*ms+k)*27,50*k+31,64,18,'#ffffff26');
    }
}
function paint(c,board,trip,r,ms,progress){
    const run=progress!=null;
    current(c,board,ms);
    const line=r.path.map(point);
    if(r.reason!=='rock')line.push([320,26+r.row*52]);
    line.unshift([20,26+board.start*52]);
    const count=run?Math.max(0,Math.min(1,progress))*(line.length-1):board.deep?Math.min(2,line.length-1):line.length-1;
    const step=Math.floor(count),at=line[step],next=line[step+1]||at;
    const x=at[0]+(next[0]-at[0])*(count-step),y=at[1]+(next[1]-at[1])*(count-step);
    c.beginPath();c.moveTo(...line[0]);
    for(let k=1;k<=step;k++)c.lineTo(...line[k]);
    c.lineTo(x,y);
    stroke(c,11,'#17624d88');stroke(c,7,'#edbd52');
    c.setLineDash([5,9]);c.lineDashOffset=-ms/55;stroke(c,4,'#ffffc4');c.setLineDash([]);
    for(let i=0;i<20;i++){
        const n=r.path.indexOf(i);
        leaf(c,...point(i),r.tiles[i],n>=0&&n<step,board.seeds.includes(i)&&(!run||n<0||n>=step));
    }
    for(const [k,row] of Object.entries(board.shores))dock(c,320,26+row*52,k);
    if(r.exit==='miss'&&(run?progress>=1:!board.deep)){
        const p=r.reason==='seeds'?point(board.seeds.find(i=>!r.path.includes(i))):line.at(-1);
        ellipse(c,...p,12,12,'#b82d25');stroke(c,1.7,'#fff6cb');
        c.fillStyle='#fff';c.font='bold 19px sans-serif';c.textAlign='center';c.fillText('!',p[0],p[1]+7);
    }
    const [sx,sy]=run?[x,y]:line[0];
    ferry(c,sx-(run&&progress>=1&&r.reason!=='seeds'?27:0),sy+1.4*Math.sin(ms/320),trip,ms);
}
function statusText(board,trip,r){
    if(r.exit!=='miss')return '通往'+bank(trip,r.exit)+' · '+prize[r.exit];
    if(r.reason==='rock'){
        const n=r.path.length;
        return spot(r.path[n-1])+'有石头，转动第'+(n-1)+'列的叶子。';
    }
    if(r.reason==='seeds'){
        const seed=board.seeds.find(i=>!r.path.includes(i));
        return '漏掉了'+spot(seed)+'的亮种。';
    }
    if(r.reason==='shore')return '第'+(r.row+1)+'行没有渡口，换个方向。';
    return '水路变了，请重来看一看。';
}
function panel(body,page){
    const trip=page.brook,board=brookBoard(trip.seed,!!page.deep,trip.sky);
    const wrapper=el('div','brook-board'),map=el('div','bk-map'),shore=el('div','bk-banks');
    const canvas=el('canvas','');
    canvas.width=680;canvas.height=416;canvas.setAttribute('aria-hidden','true');
    const c=canvas.getContext('2d');c.scale(2,2);
    const status=el('strong','bk-status');
    status.setAttribute('role','status');
    function landmark(row,text){
        const marker=el('span','bk-landmark');
        marker.style.top=(row*25)+'%';
        marker.setAttribute('role','img');marker.setAttribute('aria-label',text);
        return marker;
    }
    const start=landmark(board.start,'小舟从第'+(board.start+1)+'行出发');
    start.dataset.brookStart=String(board.start);
    map.append(canvas,start);
    for(const [k,row] of Object.entries(board.shores)){
        const label=bank(trip,k)+' · '+prize[k];
        const destination=landmark(row,'第'+(row+1)+'行，'+label);
        destination.dataset.brookShore=k;
        map.append(destination);
        const icon=el('canvas','');icon.width=80;icon.height=80;icon.setAttribute('aria-hidden','true');
        const badge=icon.getContext('2d');badge.scale(2,2);dock(badge,20,20,k);
        shore.append(el('b','bk-'+k,icon,el('span','',bank(trip,k),el('span','',prize[k]))));
    }
    wrapper.append(shore,map,status);
    body.append(wrapper);
    return {trip,board,c,wrapper,map,status};
}

export function brookBoardPage(body,page,cmd,resume){
    const {board,trip,wrapper,map,status,c}=panel(body,page);
    const reduced=quiet(),moves=[];
    const cells=board.tiles.map((d,i)=>{
        const leafButton=button(null,()=>edit(i),'bk-leaf');
        leafButton.dataset.brookCell=String(i);
        leafButton.disabled=d===null;
        return leafButton;
    });
    const grid=el('div','bk-grid',cells);
    grid.setAttribute('role','group');
    grid.setAttribute('aria-label','四行五列，点叶子可调整下一步的方向');
    map.append(grid);
    const undo=button('退一步',()=>edit('undo'),'secondary');
    undo.dataset.brookUndo='';
    const sail=cmd('sail',board.deep?'放船 · 只有一次':'放船',moves,'primary');
    const cancel=board.deep?resume():cmd('unwind','回去看鲸');
    const hint=board.deep?'点叶转向。经过两颗亮种，再从右边的渡口靠岸。':'点叶子转向，沿箭头把船引到右边的渡口。';
    const risk=board.deep?'失手会丢掉本次收获，云鲸还在。':'放船就走水路，今天不再穿云。';
    wrapper.append(el('p','bk-tip',hint),el('div','bk-actions',undo,sail),
        el('div','bk-return',el('small','',risk),cancel));
    let state,last=-100;
    function edit(action){
        if(action==='undo')moves.pop();
        else if(action!=null)moves.push(action);
        state=brookResult(board,moves);
        const blocked=state.exit==='miss';
        const report=action==='undo'?'刚才的叶子已转回去。':action==null?'雾遮住了后半程 · 看箭头推算水路':
            spot(action)+' · '+direction(state.tiles[action]);
        status.textContent=board.deep?report:statusText(board,trip,state);
        status.classList.toggle('bk-open',!board.deep&&!blocked);
        undo.disabled=!moves.length;
        sail.disabled=!board.deep&&blocked;
        if(!board.deep)sail.textContent=blocked?'放船':'放船去'+bank(trip,state.exit);
        for(const [i,cell] of cells.entries()){
            const seed=board.seeds.includes(i)?'，亮种':'';
            cell.setAttribute('aria-label',spot(i)+'，'+direction(state.tiles[i])+seed);
        }
        paint(c,board,trip,state,reduced?0:performance.now());
    }
    function tick(ms){
        if(!wrapper.isConnected)return;
        if(ms-last>70){paint(c,board,trip,state,ms);last=ms;}
        requestAnimationFrame(tick);
    }
    edit();
    if(!reduced)requestAnimationFrame(tick);
}

export function brookRun(body,page,moves,done){
    const {trip,board,c,wrapper,status}=panel(body,page);
    const state=brookResult(board,moves);
    const lost=state.exit==='miss',reduced=quiet(),start=performance.now();
    const duration=reduced?0:lost?1050:950;
    const end=lost?2500:1400;
    status.textContent='小舟出发了…';
    let last=-50,finished=false;
    function tick(ms){
        if(!wrapper.isConnected)return;
        const t=ms-start;
        if((!reduced&&t-last>=32)||(t>=duration&&!finished)){
            paint(c,board,trip,state,reduced?0:ms,duration?t/duration:1);
            last=t;
        }
        if(t>=duration&&!finished){
            finished=true;
            status.textContent=state.reason==='rock'?spot(state.path.at(-1))+'的石头挡住了船。':
                state.reason==='shore'?'从第'+(state.row+1)+'行漂过，没到第'+(board.shores.c+1)+'行的渡口。':
                statusText(board,trip,state);
            status.classList.add(lost?'bk-miss':'bk-open');
        }
        if(t>=end)done();
        else requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
}
