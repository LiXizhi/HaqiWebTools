import {button,el} from './primitives.js';
import {drawRay} from '../../adventure/renderer/star_ray_art.js';
import {flyRay} from '../../ray_core.js';

const names={hush:'月白鳐',call:'霞音鳐',foam:'泡泡鳐'};
export const rayName=v=>names[v.sail];
export function rayWhisper(v){
    return {hush:'月白鳐怕响。听潮或补气，它都会溜走。',call:'远处传来一声回应。再听一声，霞音鳐才找得到你。',foam:'泡泡鳐在吐泡泡。先补气把它引来，别惊动它。'}[v.sail];
}
export function inviteRay(panel,v,p,action){
    if(v.mood==='gone'){
        panel.append(el('small','ray-notice',names[v.sail]+'游远了。还可以找'+p.deep+'。'));
        return;
    }
    if(!v.options.some(o=>o.action==='ride')){
        panel.append(el('div','ray-notice',v.mood==='ready'?'霞音鳐来了！暗流太远，先去补气。':rayWhisper(v)));
        return;
    }
    const invite=el('div','ray-notice');
    const toggle=(k,label,f)=>{
        const b=button(label,f,'secondary');
        b.dataset.ray=k;return b;
    };
    function back(){
        panel.classList.remove('ray-confirm');
        const caption=v.sail==='hush'?'它怕响，听潮或补气都会吓跑它。':
            v.sail==='call'?'它听见你了！它想借暗流回家。':'它跟来了！再听潮会吓跑它。';
        invite.replaceChildren(el('span','',caption),toggle('preview','陪'+rayName(v)+'找家人',peek));
    }
    function peek(){
        panel.classList.add('ray-confirm');
        invite.replaceChildren(el('span','','跟它进暗流，换路去'+p.beaches.join('或')+'。走错就空手。'),
            el('div','wild-actions',toggle('back','再想想',back),action('ride','放下宝藏，出发','primary')));
    }
    back();panel.append(invite);
}
export function escort(panel,v,p,action,marks){
    panel.append(el('p','ld-voice',rayName(v)+'张开翅膀，能挡住暗流。暗流洞比宝洞'+(v.ripple==='far'?'更远。':'更近。')));
    const choices=el('div','ld-options');
    for(const [i,{mark,cost}] of v.caves.entries()){
        const b=action('r'+i,[el('b','',marks[mark]),el('span','',cost+' 气'),el('em','',i===v.bubble?'泡泡':cost>=v.air?'会耗尽':'')],'ld-cave');
        if(i===v.bubble){b.disabled=true;delete b.dataset.dive;}
        choices.append(b);
    }
    panel.append(choices,el('small','','选暗流洞。越远越耗气，进错洞这趟就空手。'));
}
const rows=['上','中','下'];
const tiles={flat:'平',rock:'礁',swirl:'涡',foam:'泡',shallow:'浅',deep:'深'};
export function rayBoard(wrap,scene,panel,v,p,action,quiet){
    const {columns,trail,lane}=v.glide,n=trail.length-1;
    const stage=el('div','ray-grid'),marker=el('canvas','ray-marker');
    stage.setAttribute('aria-label','从左向右游，目前在'+rows[lane]+'层');
    marker.width=138;marker.height=96;
    marker.style.gridColumn=String(n+1);
    marker.style.gridRow=String(lane+1);
    const c=marker.getContext('2d');
    function tick(t){
        if(t&&!wrap.isConnected)return;
        c.clearRect(0,0,138,96);
        drawRay(c,69,48,130,t,v.sail,quiet);
        if(!quiet)requestAnimationFrame(tick);
    }
    tick(0);
    const next=el('div','ld-options');
    for(const [i,col] of columns.entries()){
        for(const [j,tile] of col.entries()){
            const cell=el('span','ray-cell ray-'+tile+(i<n?' crossed':'')+(i===n?' coming':'')+
                (trail[i+1]===j?' traveled':''),tiles[tile]);
            cell.dataset.col=i;
            cell.dataset.lane=j;
            cell.style.gridColumn=String(i+2);cell.style.gridRow=String(j+1);
            stage.append(cell);
        }
    }
    stage.append(marker);
    for(let j=0;j<3;j++){
        const result=flyRay(v.glide,j);
        const status=!result?'过不去':result.air?'余 '+result.air+' 气':'会耗尽';
        const b=action('f'+j,[el('b','',rows[j]+'层 · '+tiles[columns[n][j]]),el('span','',status)],
            'ld-cave'+(result&&!result.air?' ld-danger':''));
        if(!result){delete b.dataset.dive;b.disabled=true;}
        next.append(b);
    }
    scene.append(stage);
    const shores=el('div','ray-beaches',p.beaches.map((name,i)=>el('span','',el('b','',i?'下 · '+p.deep:'上 · '+p.shallow),name)));
    panel.append(shores,next,el('small','','向右游，换一层先花 1 气。泡补 2，涡扣 2。气尽或前方被礁堵住就空手。'));
}
