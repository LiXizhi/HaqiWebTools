import {el,button} from './primitives.js';
import {songFrame} from '../../whalesong_core.js';
import {wildlife,habitats} from '../../wildlife_core.js';
import {drawMeeting} from '../../adventure/renderer/whalesong_art.js';

const land={gust:'风车',flood:'水车',glow:'萤灯'};
const magic={flood:'水珠倒着飞',gust:'金色羽毛卷成了圈',glow:'蘑菇开满了星星'};
const benefit={flood:'水车让动物多停一会儿',gust:'风车把它引到正中间',glow:'萤灯会照亮正确的脚印'};
const voice={hare:'用长耳接住了鲸歌',fox:'甩起尾灯给鲸打拍子',bird:'用翅膀拍出鲸歌的节奏',turtle:'让鲸歌在龟壳里打转'};
const name=i=>habitats[i].name;
const singer=s=>wildlife[s.kind].name;
const instrument=s=>(s.native?'这里的':'鲸背上的')+land[s.sky];
const remote=s=>['duet','chorus'].includes(s.phase);
const info=t=>el('p','song-message',t);
export function tomorrow(s){
    if(!s)return '';
    if(remote(s))return '上次合影的'+name(s.to)+'传来歌声，第一道金环能带你回去。';
    if(s.phase==='safe')return name(s.from)+'的脚印开花了，'+benefit[s.sky]+'。';
    if(s.phase==='miss')return '没拍上三重唱，'+singer(s)+'还在原地陪着鲸。';
    return '';
}
export function songLine(s){
    return singer(s)+voice[s.kind]+'。'+instrument(s)+'响了，'+magic[s.sky]+'！';
}
export function songCaption(s){
    if(!s||['ready','held','risk'].includes(s.phase))return null;
    if(s.phase==='miss')return [['没等到它们同框，鲸却还在等我。','I missed the shot, but the whale waited for me.'],['要是你，也会再拍一次吗？','Would you have tried one more shot?']];
    if(s.phase==='safe')return [['我让它们在家门口唱起了歌。','I let them sing right here at home.'],['猜猜是谁在给鲸打拍子？','Who’s keeping time for the whale?']];
    return s.phase==='chorus'?
        [['两只小家伙一开口，鲸也加入了！','The whale joined in for a trio!'],['你能看出谁在领唱吗？','Can you tell who’s leading the song?']]:
        [['我在远处拍到了一对小歌手。','I caught two little singers in one photo.'],['换作你，会等鲸也游过来吗？','Would you wait for the whale to join in?']];
}
export function songActions(body,s,cmd,current,atHome){
    if(!s)return;
    if(['safe','duet','chorus','miss'].includes(s.phase)){
        const text=s.phase==='miss'?'鲸群和老朋友都在。明天可以再试。':s.phase==='safe'?
            name(s.from)+'响起了合唱。'+(current?'明天':'今天')+'，'+benefit[s.sky]+'。':
            (s.phase==='chorus'?'三重唱传到两地':'双影留在'+name(s.to))+'。'+(current?'明天':'今天')+'跟金环去'+name(s.to)+'，'+benefit[s.sky]+'。';
        body.append(info(text));return;
    }
    if(!current){
        body.append(info(singer(s)+'还记得那段歌。下次安家时再听听。'));return;
    }
    if(s.phase==='ready'){
        body.append(info(songLine(s)+' '+name(s.to)+'有谁在应和？'));
        body.append(cmd('sing','跟'+singer(s)+'去'+name(s.to)+'合影',null,'primary'));
        if(atHome)body.append(cmd('hush','就地合唱 · 明天'+benefit[s.sky]));
    }else body.append(cmd('sing','回'+name(s.to)+(s.phase==='held'?'收下双影':'拍最后一次'),null,'primary'));
}
export function meetingPage(body,s,send,resume){
    const held=s.phase==='held',risk=s.phase==='risk';
    const same=s.kind===s.guest;
    const subject=same?'远处也有一只'+singer(s)+'，像不像一对双胞胎？':
        name(s.to)+'的'+wildlife[s.guest].name+'跑来应和'+singer(s)+'！';
    const canvas=el('canvas','wild-canvas song-shot');
    canvas.width=640;canvas.height=370;
    const ctx=canvas.getContext('2d');ctx.scale(2,2);
    const state=el('strong','song-cue');
    const quiet=matchMedia('(prefers-reduced-motion: reduce)').matches;
    let frame,last=-1,lastGold=-Infinity;
    const start=performance.now();
    function paint(now){
        if(last<0||now-last>=32){
            const ms=held||quiet?0:now-start;
            last=now;frame=songFrame(s,ms,quiet||held);
            drawMeeting(ctx,s,habitats[s.to].theme,frame,ms);
            const hot=frame.hit;
            if(hot)lastGold=now;
            const tip=held?'拍到了！先收下，还是等鲸入镜？':hot?'就是现在！':frame.center<0?'快靠拢了…':'错开了，等下一次…';
            if(state.textContent!==tip){state.textContent=tip;state.classList.toggle('gold',hot);}
        }
        if(!held&&!quiet&&canvas.isConnected)requestAnimationFrame(paint);
    }
    function act(key,label,cls='secondary'){
        // Freeze the exposure at touch-down. Allow a short reaction window
        // after a flash rather than re-scoring on a later synthesized click.
        let press;
        const inTime=()=>frame.hit||performance.now()-lastGold<160;
        const b=button(label,()=>{
            const caught=press??inTime();press=undefined;
            send(key,caught);
        },cls);
        if(key==='snap'){
            b.onpointerdown=()=>{press=inTime();};
            b.onpointercancel=b.onblur=()=>{press=undefined;};
        }
        b.dataset.wake=key;return b;
    }
    body.append(canvas,state);
    if(held){
        body.append(info('双影会引飞鱼明天来这里。再等鲸一起唱，两地都会开花。失手就丢掉双影和这条鱼路。'),
            act('pair','收下双影 · 明天再来','primary'),act('risk','再拍一次 · 赌一张三重唱'));
    }else{
        body.append(act('snap',risk?'最后一张 · 按下快门':'拍下双影','primary'),
            info(risk?'等鲸和两只动物一起入框，亮金再拍。只有一次机会，可以等下一轮。':
                subject+' 等它们一起入框，亮金时拍。第一张能重试。'));
        if(!risk)body.append(info(({glow:'萤灯照出它们相遇的地方。',gust:'风车掀起侧风，它们会忽然加速。',flood:'水车逆转，合影时间更长。'})[s.sky]));
    }
    body.append(resume());
    paint(start);
}
