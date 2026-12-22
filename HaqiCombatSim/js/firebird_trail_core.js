// Ordinary roadside clues are local. The optional gourd fork persists a
// quest choice through the controller. Ignoring either never blocks travel.
const stops = [
    ['雏鸟渴了，给它一滴水！', 'water', 'berry', '喝到了！它想带我们飞一段。'],
    ['小家伙肚子叫了，找颗浆果。', 'berry', 'leaf', '吃饱了，它开始拍翅膀啦！'],
    ['捡回火羽，送它回巢。', 'feather', 'water', '回巢啦！再走熟路就有顺风。'],
    ['浅滩有三趾印，沿水滴找找！', 'water', 'feather', '石头后面还有一串湿脚印！'],
    ['先用树叶扫开灰，再找火羽。', 'leaf feather', 'berry', '火羽贴在湿脚印旁边！'],
    ['先用水洗净脚印，再找火羽。', 'water feather', 'leaf', '羽尖还热着，跟小鸟走！'],
    ['天黑了，帮小鸟点灯。', 'lamp', 'claw', '灯亮了，影子跟着动了！'],
    ['先点灯，再找树叶下的小鸟。', 'lamp leaf', 'water', '找到啦！小鸟在跟我们招手。'],
    ['用火羽暖一暖窝，再放一颗浆果。', 'feather berry', 'lamp', '小鸟睡着了。它的顺风会陪你走完这座岛。'],
];
export const trailNames={sugar:'糖渍',water:'水滴',berry:'浆果',leaf:'树叶',feather:'火羽',claw:'钳印',lamp:'提灯'};
const chapters=['护送雏鸟','追踪足迹','点亮归路'];
export const routeKey=d=>d?.id!=null && ['npc','encounter','landmark'].includes(d.kind) ? d.kind+':'+d.id : null;
export function routeLength(start,path) {
    let sum=0;
    for(const p of path){
        sum+=Math.hypot(p.x-start.x,p.y-start.y);
        start=p;
    }
    return sum;
}

export function createFirebirdTrail() {
    const visited=new Set();
    let count=0, leg=null, last='', rest=null;
    function start(key,origin,length,speed=210,escort=false,scout=null,fork=null,lookout=false) {
        const familiar=visited.has(key);
        const long=length>=740;
        // Replanning the same destination must never award another stop.
        // Allow for the approach and the arrival radius. A choice should
        // survive long enough to read even on a mount or a familiar path.
        const seconds=(length-180)/(speed*(familiar?1.48:1));
        const needed=stops[count]?.[1].includes(' ') ? 4.8 : 3.5;
        const eligible=!escort && long && seconds>=needed && key!==last && !rest && count<stops.length;
        const index=count;
        let stop=null;
        if(fork&&seconds>=2.5&&key!==last){
            stop={fork,chapter:'噬灵鼠跑了',steps:[],choices:['sugar','claw'],
                line:'追糖渍抄近路，还是查钳印辨真假？'};
        }else if(scout&&long&&seconds>=3.5&&key!==last){
            const rope=scout.method==='rope';
            stop={chapter:scout.name,steps:[rope?'feather':'leaf'],choices:['leaf','feather'],
                line:rope?'把火羽系在救它的绳上。':'找一片过河时的绿叶。',
                reply:scout.route==='call'?'它听到了回声，快跟上！':'它找到了脚印，快跟上！'};
        }else if(eligible&&!scout&&!fork){
            const [line,order,extra,reply]=stops[index];
            const steps=order.split(' ');
            const choices=[...steps,extra];
            if(index%2===0)choices.reverse();
            if(index%3===1)choices.push(choices.shift());
            stop={chapter:chapters[Math.floor(index/3)],progress:index%3,steps,choices,line,reply};
        }
        // Carry the chapter reward through the next long, quiet return.
        // Never shorten the reading time for a choice, escort or scout.
        const carryWind=rest==='earned'&&long&&!familiar&&!lookout&&!escort&&!fork&&!scout&&!stop;
        leg={key,origin:{...origin},long,familiar,stop,scout,used:0,stepsDone:0,wrong:null,shown:false,carryWind,won:false,
            breezy:carryWind||familiar||count===stops.length||lookout,lookout,length};
        if(long)rest=null;
        return leg;
    }
    function advance(position){
        if(!leg)return;
        const moved=Math.hypot(position.x-leg.origin.x,position.y-leg.origin.y);
        leg.origin={...position};
        // Do not credit a teleport or a map change as walking.
        if(moved>140){leg=null;return;}
        leg.used+=moved;
        if(leg.long && !leg.shown && leg.used>=95){
            leg.shown=true;
            last=leg.key;
            if(leg.stop&&!leg.scout&&!leg.stop.fork)rest='quiet'; // give a player who ignores us a quiet leg
        }
    }
    function pick(current,id){
        if(current!==leg||!leg?.shown||!leg.stop||leg.won||!leg.stop.choices.includes(id))return false;
        if(leg.stop.fork){
            if(!leg.stop.fork(id))return false;
            leg.stop.reply=id==='sugar'?'糖渍通向近路，能抢在它前面！':'钳印旁有个假葫芦，记住这道裂纹！';
            leg.won=true;
            return true;
        }
        const {steps}=leg.stop;
        if(steps[leg.stepsDone]!==id){leg.wrong=id;return false;}
        leg.wrong=null;
        if(++leg.stepsDone===steps.length){
            leg.won=true;
            if(!leg.scout){
                count++;
                rest=count%3===0?'earned':null;
            }
        }
        return true;
    }
    return {
        start,advance,pick,
        get current(){return leg;},
        get count(){return count;},
        // The route and collision tests remain authoritative. Only normal
        // autopilot walking gets a tailwind, never free movement or combat.
        pace(){return leg?.won ? 1.85 : leg?.breezy ? 1.48 : 1;},
        close(arrived=false){
            if(arrived&&leg)visited.add(leg.key);
            leg=null;
        },
    };
}
