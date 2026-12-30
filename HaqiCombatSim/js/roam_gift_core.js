// Only an explicitly confirmed object, response, and (optional) short name
// become story material. Free-form letters are never used as random seeds.
import {createRng,hashSeed} from './rng_core.js';

export const gifts={
    shell:['贝壳','shell','I tucked a shell away for you. What do you hear?'],
    feather:['羽毛','feather','Whose feather do you think this is?'],
    seed:['种子','seed','What do you think will grow from this seed?'],
    star:['星星','star','Remember our star? What did you wish for?'],
};
export const ways={
    light:['点灯','light','Let’s light a lamp and meet in the middle.'],
    sail:['借风','sail','Let’s follow the wind together!'],
    listen:['听回声','echo','Let’s listen for an echo. Can you hear it too?'],
};
const names=Object.keys(gifts),moves=Object.keys(ways);
export const guests={duck:'小鸭',boat:'纸船',kite:'风筝',star:'星星',sprout:'小芽',firefly:'萤火虫'};
const kinds=Object.keys(guests);
const cues={
    shell:/\b(?:sea)?shells?\b|贝壳|海螺/i, feather:/\bfeathers?\b|羽毛/i,
    seed:/\bseeds?\b|种子/i,star:/\bstars?\b|星星|星光/i,
    light:/\b(?:lights?|glow|lamp|lantern)\b|点灯|灯光|照亮/i,
    sail:/\b(?:sail|sails|wind|breeze)\b|扬帆|借风|顺风/i,
    listen:/\b(?:listen|echo|echoes)\b|回声|倾听/i,
};
export function inWords(text,response=false){
    return (response?moves:names).find(k=>cues[k].test(text))||'';
}
export const giftName=text=>typeof text==='string'?text.match(/["“「]([^"”“「」\n]{1,18})["”」]/u)?.[1].trim()||'':'';
export function giftThread(r,from){
    const l=r.seals[1-from],way=r.ways?.[from];
    if(!r.opened[from]||!l?.gift||!way)return null;
    return {gift:l.gift,way};
}

// A clue never identifies one visitor by itself. Draw two overlapping pairs
// that only share the actual visitor. The owner of each half can vary.
const traces=[
    ['duck','boat','Something left ripples on the water.','水面漾开了波纹。'],
    ['boat','kite','I see a fold in a scrap of paper.','纸片上有一道折痕。'],
    ['kite','star','A long tail swept across the sky.','有条长尾巴扫过天空。'],
    ['star','firefly','I saw a tiny flash in the dark.','黑暗里一闪一闪的。'],
    ['firefly','sprout','Something in the grass woke up after the rain.','雨后草丛里有东西醒来了。'],
    ['sprout','duck','The soft earth is covered in little marks.','松软的土上有小小的印子。'],
    ['duck','kite','Something fluttered in the breeze.','有东西在风里扑扇。'],
    ['boat','star','I saw a little shape drifting in the dark.','有个小小的身影在夜里漂流。'],
    ['sprout','kite','A scrap of green caught on a twig.','枝头挂着一点绿。'],
    ['duck','firefly','A pair of wings skimmed the water.','一对翅膀掠过水面。'],
    ['star','sprout','I found five little points in a circle.','五个尖尖围成了一圈。'],
    ['firefly','boat','Something drifted slowly along the bank.','有东西慢慢沿着岸边漂去。'],
];
// A typed copy of a sentence, a note or a letter is not a shared clue.
// Match the pair emitted by the room only for the requested participant.
export function sharedTrace(messages,seat){
    for(let i=messages.length-1;i>=0;i--){
        const m=messages[i];
        if(m.from===seat&&m.zh&&traces.some(([, ,en,zh])=>m.en===en&&m.zh===zh))return m;
    }
    return null;
}
export function privateSign(route,seat){
    const pair=traces[route.signs[seat]];
    return {en:pair[2],zh:pair[3],options:pair.slice(0,2)};
}
export function startGiftTrail(r,q){
    const other=giftThread(r,1-q.from);
    const origin=r.seals[1-q.from];
    // Rotate a seeded deck. For the same stay and place, changing either
    // confirmed object or either response changes the guest. Don't reroll
    // on reconnect or reveal the seed in a player's view.
    const rng=createRng(hashSeed([r.seed,r.day,r.kind,origin.kind,origin.id,q.id,r.kept?.kind,r.kept?.way].join('/')));
    const pool=rng.shuffle(kinds.filter(k=>k!==r.kept?.kind));
    const offset=names.indexOf(q.gift)+2*moves.indexOf(q.way)+(other?names.indexOf(other.gift)+2*moves.indexOf(other.way)+1:0);
    const kind=pool[offset%pool.length];
    // Last time's guest is visible in the diary. Never present it as a false
    // lead: that would make this side's answer obvious without the friend.
    const signs=rng.shuffle(traces.flatMap(([a,b],i)=>
        (kind===a||kind===b)&&a!==r.kept?.kind&&b!==r.kept?.kind?[i]:[])).slice(0,2);
    const nickname=giftName(r.answers[q.from])||giftName(origin.text);
    const namedBy=giftName(r.answers[q.from])?q.from:1-q.from;
    return {...q,kind,signs,...(nickname?{nickname,namedBy}:{}),...(other?{cross:other.gift,crossWay:other.way}:{})};
}
export function giftView(r,seat){
    const route=r.route;
    const own=giftThread(r,seat);
    const base={...(own?{thread:own}:{}),...(r.kept?{kept:r.kept}:{})};
    if(!route?.gift)return base;
    const {kind,signs,...shared}=route;
    const seen=r.found?.[seat]||r.finish;
    return {...base,route:shared,sign:privateSign(route,seat),
        guesses:[0,1].map(i=>i===seat||seen?r.guesses?.[i]||null:null),
        ...(seen?{visitor:kind}:{})};
}
export function giftMovement(way){
    return way==='sail'?'b':way==='listen'?'a':way==='light'?'center':null;
}
export const threadLabel=t=>gifts[t.gift][0]+' · '+ways[t.way][0];
export function askFriend(route,seat){
    if(route.nickname&&seat!==route.namedBy)return ['Why did you call it “'+route.nickname+'”?','为什么想到叫它「'+route.nickname+'」？'];
    if(seat===route.from)return ['Why did you pick the '+gifts[route.gift][1]+'?','你为什么挑了'+gifts[route.gift][0]+'？'];
    return {
        light:['What made you think of a lamp?','是什么让你想到了点灯？'],
        sail:['Why did you want to follow the wind?','为什么想顺着风走？'],
        listen:['Whose voice did you hope to hear?','你想听到谁的声音？'],
    }[route.way];
}

