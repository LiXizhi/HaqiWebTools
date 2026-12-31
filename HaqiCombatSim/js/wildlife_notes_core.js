import {wildlife} from './wildlife_core.js';

// The camera writes only the postcard the player chose to save. These
// observations belong to actual places; they don't write to a chat channel.
const observations=[
    ['昨晚，有人蹑手蹑脚绕过帐篷。','Someone tiptoed past my tent last night.'],
    ['它居然敢挠青龙的脚趾！','It tickled a dragon’s toes!'],
    ['星星还没出来，它先到了。','It got here before the stars came out.'],
    ['我转过弯，和它撞个正着。','I turned a corner and there it was.'],
    ['石头是热的，谁刚在这里晒太阳？','Who warmed this rock in the sun?'],
    ['石板路上，多了一排迟到的小脚印。','A tiny student was late for class.'],
    ['它打了个喷嚏，飞起一片花粉。','It sneezed a little cloud of pollen.'],
    ['等鱼上钩的时候，我看见了它。','Look who came to watch me fish!'],
    ['我向左走，它也向左。','I turned left. So did my shadow.'],
    ['它在门口等谁呢？','Who is it waiting for by the gate?'],
    ['潮水差点把这串脚印带走。','The tide almost washed these tracks away.'],
    ['大脚印旁边，还有一串小小的。','See the tiny tracks next to the big ones?'],
    ['广场这么热闹，它却找到了我。','It found me in the crowd.'],
    ['沙滩上有两串脚印，一串是我的。','Only one set of tracks is mine.'],
    ['我们听同一朵浪花讲了个秘密。','A wave told us a secret.'],
    ['山谷把它的声音还了回来。','The valley answered its call.'],
    ['风一吹，雪地里只剩了我。','One gust and I was alone in the snow.'],
    ['我以为是树叶，直到它眨了眼。','I thought it was a leaf. Then it blinked.'],
    ['林子忽然安静，是它来了。','The woods went quiet when it arrived.'],
    ['树影动了一下，却没有风。','The shadows moved. There was no wind.'],
    ['草浪里有一朵逆风跑的小浪花。','One ripple ran against the wind.'],
    ['翻过这座坡，海就出现了。','Just over the hill, we found the sea.'],
];

export function postcardNotes(visit){
    const {kind,company,id}=visit;
    const place=observations[id];
    const question=['下次来，你能先找到它吗？','Can you spot it before I do next time?'];
    if(visit.light){
        const note=visit.light.depth===1?['它追着我的贝壳跑过来了。','It followed the light from my shell!']:
            ['深水里的光一直跟到了这里。','The glow followed me all the way here.'];
        return [note,['你猜我在哪儿找到的？','Guess where I found it!'],place,
            ['下回一起去潜水吧。','Want to dive with me next time?']];
    }
    if(visit.river){
        const note={water:['我沿着倒流的水找到了你。','I followed the stream uphill and found you!'],
            seed:['花儿一路开到了这里。','The flowers led me all the way here.'],
            harbor:['小舟又在岸边等我。','The little boat waited for me.']}[visit.river.gift];
        return [note,['你猜小舟从哪里来？','Where did this little boat come from?'],place,
            ['下次带你走水路，好吗？','Want to take the river next time?']];
    }
    if(visit.song){
        const melody=visit.song.phase==='chorus'?
            ['昨天的三重唱，把小鲸也引来了。','Our trio brought a little whale here!']:
            ['昨天的歌声，今天还在这里。','I can still hear yesterday’s song.'];
        return [melody,['猜猜谁在给它伴唱？','Who’s singing along?'],place,
            ['要来听听它们合唱吗？','Want to hear them sing together?']];
    }
    const memory=company&&(company.kind===kind?
        ['上次搭的窝里，多了一个小家伙。','There’s a little one in the nest I made!']:
        ['我只留了一盘果子，却来了两个。','I left one plate of fruit. Two friends came!']);
    return [memory,place,wildlife[kind].note,question].filter(Boolean);
}
