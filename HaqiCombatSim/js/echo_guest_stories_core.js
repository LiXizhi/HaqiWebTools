// Each row starts from the same thing the scout saw in leafStories.
// The mouse may need help itself, or be looking out for the rabbit or bird.
const guests=['小黄鼠','小兔','小鸟'];
const apple=0,water=1,pillow=2,umbrella=3;
const readings=[
    [
        [apple,'小黄鼠等你俩吃早饭，肚子先打招呼了。'],
        [water,'小黄鼠正要开饭，小兔跑来喊渴了。'],
        [pillow,'小鸟趴在小黄鼠肚子上，刚睡就被吵醒了。'],
    ],[
        [apple,'最后一粒面包屑也吃完了，小黄鼠还在找。'],
        [pillow,'小兔想躺下来，小黄鼠帮忙吃掉扎背的碎屑。'],
        [umbrella,'小黄鼠吃到了干面包，小鸟那份还在淋雨！'],
    ],[
        [apple,'小黄鼠倒了倒饭盒，只掉出一张菜单。'],
        [umbrella,'小黄鼠把饭盒扣在小兔头上，耳朵还在淋雨。'],
        [water,'饭盒里的汤太咸，小鸟喝完直吐舌头。'],
    ],[
        [water,'小黄鼠举高杯子，只接到一片云的影子。'],
        [umbrella,'小黄鼠用杯子给小兔挡雨，只遮住一只耳朵。'],
        [pillow,'小鸟把头搁在杯沿上，太硬了，睡不着。'],
    ],[
        [water,'小黄鼠喊了你们一路，嗓子都快冒烟了。'],
        [apple,'小黄鼠唱干了嘴，终于把饿哭的小兔哄好了。'],
        [umbrella,'小黄鼠吹干了嘴，也没吹走小鸟头顶的雨云。'],
    ],[
        [water,'只剩一滴，小黄鼠还想分成三份。'],
        [pillow,'水壶漏了，水全让小兔的枕头喝了！'],
        [apple,'小黄鼠快喝完汤了，小鸟还没吃上早饭。'],
    ],[
        [pillow,'小黄鼠试了三块石头，没一块枕着舒服。'],
        [umbrella,'小黄鼠一张嘴，给小兔挡雨的叶子就掉了。'],
        [apple,'小黄鼠起得真早，答应给小鸟送早饭呢。'],
    ],[
        [pillow,'尾巴太短，小黄鼠一低头就醒了。'],
        [apple,'小黄鼠守着果树睡着了，小兔还饿着呢。'],
        [water,'小黄鼠抱着尾巴，小鸟抱着空水壶。'],
    ],[
        [pillow,'小黄鼠走着走着，靠在你脚边睡着了。'],
        [water,'小黄鼠迷迷糊糊端错杯，小兔接到个空杯子。'],
        [umbrella,'小黄鼠困得举不动叶子，小鸟淋湿了。'],
    ],[
        [umbrella,'小黄鼠用爪子捂住耳朵，鼻尖又湿了。'],
        [water,'小黄鼠在用耳朵接雨，小兔渴得等不及了。'],
        [apple,'小黄鼠冒雨采果，小鸟还在等午饭。'],
    ],[
        [umbrella,'小黄鼠堵住一个洞，旁边又漏了两滴。'],
        [pillow,'雨漏到了小兔的枕头上，一躺就湿了耳朵。'],
        [water,'小黄鼠用叶子给小鸟送水，一路漏光了。'],
    ],[
        [umbrella,'小黄鼠躲过一滴，又一头撞上了两滴。'],
        [apple,'小黄鼠一跳，给小兔带的果子滚进河里了。'],
        [pillow,'小黄鼠一跳，小鸟枕着的尾巴就跑了！'],
    ],
];

export function guestReading(story,friend){
    const reading=readings[story]?.[friend];
    if(reading)return {want:reading[0],why:reading[1]};
}

export const guestPlans=[
    ['整颗带走','切成片'],['喝一口','装满水瓶'],['垫脑袋','围成窝'],['一起撑','送它带走'],
];
// Keep the immediate reaction and its later payoff together in plan order.
const replies=[
    ['抱走整颗苹果，悄悄留了籽。','的苹果籽长了两片叶！'],
    ['举起苹果片，像不像月亮？','送你俩两片苹果月亮。'],
    ['喝了一口，打了个水泡嗝。','吹了两个水泡送你俩。'],
    ['背起水瓶，走一步晃三下。','把小水瓶插满了花。'],
    ['枕着星光，做起了梦。','把梦缝成了星星枕。'],
    ['在软窝里转了两圈才睡。','给小窝添了两根羽毛。'],
    ['把伞往你俩那边挪了挪。','一撑伞，彩虹跳出来！'],
    ['拎着伞，专挑水坑走。','把伞倒过来当小船！'],
];
export function guestEnding({friend,want,plan}){
    return guests[friend]+replies[want*2+plan][0];
}
export function guestSurprise({friend,want,plan,sound,spot}){
    return ['叮！','咚！','沙沙！'][sound]+['树下，','桥边，','船上，'][spot]+
        guests[friend]+replies[want*2+plan][1];
}
