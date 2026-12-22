// The calendar day comes from the partner gateway. A different job belongs to
// each seat. A week later the themes repeat, but the two jobs swap.
const projects=[
    ['月光航线','贝壳','羽毛'],
    ['果园茶会','苹果','蜂蜜'],
    ['星岛花园','花种','露珠'],
    ['点亮灯塔','星星','月亮'],
    ['海风铃','羽毛','贝壳'],
    ['林间野餐','蘑菇','苹果'],
    ['萤火花田','萤火虫','嫩叶'],
];

export function gardenTask(day,seat) {
    const [name,a,b]=projects[day%projects.length];
    const left=(Math.floor(day/projects.length)%2===0)===(seat===1);
    const [mine,peer]=left?[a,b]:[b,a];
    // Six fixed, non-overlapping targets on the island. Only the three
    // matching the current player's material count towards their part.
    const start=(day+seat*2)%6;
    const items=Array.from({length:6},(_,i)=>[0,2,5].includes((i+start)%6)?mine:peer);
    return {name,mine,peer,items};
}

export const gardenSlots=[
    {title:'星图',unlock:0,choices:['纸飞机','鲸鱼','帆船']},
    {title:'花园',unlock:0,choices:['雏菊','郁金香','向日葵']},
    {title:'灯饰',unlock:1,choices:['星灯','南瓜灯','彩旗灯']},
    {title:'屋顶',unlock:3,choices:['风车','烟囱','猫耳']},
];

const levels=[
    [0,'海边小屋'],[1,'灯火小屋'],[3,'风之阁楼'],[7,'繁花庭院'],
    [14,'流星花园'],[30,'月光庄园'],
];

export function gardenGrowth(days) {
    const level=levels.findLastIndex(([at])=>at<=days);
    const [start,title]=levels[level];
    const [next,reward]=levels[level+1]||[(Math.floor(days/30)+1)*30,'纪念星'];
    return {level:level+1,title,next,reward,stars:Math.floor(days/30),
        fraction:days>=30?(days%30)/30:(days-start)/(next-start)};
}

// Before the garden existed, only the two encrypted letters carried the
// picture. Recover pairs still in the seven-day mailbox, once per pattern.
export function oldPictures(messages,art) {
    const ops=[];
    for (const m of messages) {
        if (m.kind!=='finish'||art[m.pattern]||ops.some(op=>op.pattern===m.pattern)) continue;
        if (!messages.some(p=>p.kind==='relay'&&p.id===m.replyTo&&p.mine!==m.mine
            && p.pattern===m.pattern && p.seq<m.seq)) continue;
        ops.push({kind:'collect',source:m.replyTo,finish:m.id,pattern:m.pattern});
    }
    return ops;
}
