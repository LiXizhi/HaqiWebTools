// Each side has a different observation and a possible errand. Either story
// works on its own, wherever the pair happened to meet yesterday.
const echoes={
    kite:['风筝',[
        {
            clue:'昨天放飞的风筝多了一条尾巴。风停了，那条尾巴还在眨眼。',
            detail:['Our kite has a new tail. It blinks!','我们的风筝多了条会眨眼的尾巴！'],
            question:['What do you think is up there?','你觉得上面有什么？'],
            invite:['Let’s help the fireflies find each other.','我们帮萤火虫找到彼此吧。'],
            next:'firefly',
            why:'萤火虫排成了风筝的尾巴。一阵风吹散了队伍，还有两只在找大家。',
            after:['We flew our kite yesterday. Want to look for lights tomorrow?','昨天我们放飞了风筝。明天一起找亮光吗？'],
        },
        {
            clue:'昨天拉过的风筝线上挂着一粒种子，露出了一点绿。',
            detail:['I found a seed on our kite string.','我在我们的风筝线上发现了一粒种子。'],
            question:['How far do you think it flew?','你猜它飞了多远？'],
            invite:['Want to water the little sprout with me?','想和我一起给小芽浇水吗？'],
            next:'sprout',
            why:'种子搭风筝飞了好远。它刚扎下根，第一片叶子就渴得垂了下来。',
            after:['We got that kite flying yesterday. Let’s check the leaves tomorrow!','昨天我们让风筝飞起来了。明天一起去看看叶子吧！'],
        },
    ]],
    boat:['纸船',[
        {
            clue:'昨天漂走的纸船又回来了。船头多了根线，一直伸到树上。',
            detail:['A string runs from our boat to a tree.','有根线从我们的船头一直连到树上。'],
            question:['What’s pulling so hard?','什么东西拉得这么用力？'],
            invite:['Shall we get that kite flying?','我们去让那只风筝飞起来，好吗？'],
            next:'kite',
            why:'纸船一路拉着风筝跑。纸船拐了个弯，风筝却挂在了树上。',
            after:['We pulled the boat free yesterday. Same team tomorrow?','昨天我们一起拉出了纸船。明天还搭档吗？'],
        },
        {
            clue:'天都亮了，昨天那只纸船里还有一颗星星，正趴在船边看日出。',
            detail:['A star stayed in our boat all night!','有颗星星在我们的船里待了一整晚！'],
            question:['Why do you think it stayed?','你觉得它为什么留下来了？'],
            invite:['Can we help the star get home?','我们一起送星星回家好吗？'],
            next:'star',
            why:'星星想坐纸船看一次日出。太阳升起来了，它却找不到回夜空的路了。',
            after:['We sent the boat off yesterday. Want to watch the stars tomorrow?','昨天我们送纸船出发了。明天一起看星星吗？'],
        },
    ]],
    duck:['小鸭',[
        {
            clue:'昨天送回家的小鸭叼来一面湿纸旗。上面画着两个手拉手的小人。',
            detail:['Our duck brought a flag with two people on it.','小鸭带来一面旗，上面画着两个人。'],
            question:['Do you think that’s us?','你说那会是我们俩吗？'],
            invite:['Let’s pull the little boat free.','我们去把搁浅的小船拉出来吧。'],
            next:'boat',
            why:'小鸭把你们画在纸船的旗上。纸船搁浅了，它就叼着旗来找你们。',
            after:['We walked the duck home yesterday. Shall we visit again tomorrow?','昨天我们送小鸭回了家。明天再去看它吗？'],
        },
        {
            clue:'小鸭仰头朝一根红线叫。每叫一声，树上就沙沙响一下。',
            detail:['Our duck keeps calling up into a tree.','我们的小鸭一直对着树上叫。'],
            question:['What’s it trying to tell us?','它想告诉我们什么呢？'],
            invite:['Want to help me free that kite?','和我一起去解开那只风筝吗？'],
            next:'kite',
            why:'风筝在树上扑扇着。小鸭以为又有谁迷了路，也学着你们的样子叫它。',
            after:['We called the duck home yesterday. Meet by the tree tomorrow?','昨天我们把小鸭唤回了家。明天树下见吗？'],
        },
    ]],
    star:['星星',[
        {
            clue:'昨天星星离开的地方冒出两片小叶子。它们整夜朝上，天亮却垂下了头。',
            detail:['The leaves looked up all night. Now they hang down.','叶子朝上望了一夜。现在都垂下来了。'],
            question:['Were they waiting for our star?','它们是在等我们的星星吗？'],
            invite:['Let’s get some water for that sprout.','我们去给那棵小芽捧点水吧。'],
            next:'sprout',
            why:'星星回家时，落下的一点光叫醒了种子。小芽忙着看星星，忘了喝水。',
            after:['We helped our star home yesterday. Let’s visit the sprout tomorrow!','昨天我们送星星回了家。明天一起去看小芽吧！'],
        },
        {
            clue:'昨天送回去的星星一闪，远处就传来一声“嘎”。声音越来越远了。',
            detail:['Every time our star blinks, I hear a quack.','我们的星星一闪，我就听见一声嘎。'],
            question:['What would you say back?','换成你，你会怎么回它？'],
            invite:['Shall we walk the duck home?','我们陪小鸭走回家好吗？'],
            next:'duck',
            why:'小鸭一边追星星，一边跟它聊天。等它低下头，早就看不见家了。',
            after:['We took a star home yesterday. Want to visit the duck tomorrow?','昨天我们送了一颗星星回家。明天一起去看小鸭吗？'],
        },
    ]],
    firefly:['萤火虫',[
        {
            clue:'昨天聚在一起的萤火虫围成了一个圈。正中间有一点光，一动也不动。',
            detail:['One light stays still. The others fly around it.','有一点光不动，别的光都绕着它飞。'],
            question:['Why do you think they’re staying close?','你觉得它们为什么围得这么近？'],
            invite:['Can we show the star the way home?','我们给星星带路，送它回家好吗？'],
            next:'star',
            why:'掉下来的星星怕黑。昨晚那群萤火虫围着它，陪它等你们来。',
            after:['We brought the lights together yesterday. Same time tomorrow?','昨天我们把两束光聚到了一起。明天老时间见？'],
        },
        {
            clue:'昨天那群萤火虫排成了两行。中间传来轻轻的拍水声，却没有谁往前走。',
            detail:['The fireflies made two lines. I hear splashing.','萤火虫排成了两行。我听见了水声。'],
            question:['What do you think they’re waiting for?','你觉得它们在等什么？'],
            invite:['Want to help me pull the boat free?','和我一起把小船拉出来，怎么样？'],
            next:'boat',
            why:'萤火虫点亮了两排小灯，给纸船引路。可船底卡住了，怎么也走不动。',
            after:['We lit up the night yesterday. Want to follow the lights tomorrow?','昨天我们一起点亮了夜空。明天跟着亮光走走吗？'],
        },
    ]],
    sprout:['花',[
        {
            clue:'昨天浇开的花少了一片花瓣。旁边有一串小小的湿脚印。',
            detail:['A petal’s gone. I see tiny wet footprints.','少了一片花瓣。我看见小小的湿脚印。'],
            question:['Who would take just one petal?','谁会只拿走一片花瓣呢？'],
            invite:['Let’s see if the duck needs us.','我们去看看小鸭需不需要帮忙吧。'],
            next:'duck',
            why:'小鸭想把花瓣带回家当小伞。风吹走了花瓣，小鸭追着追着就迷了路。',
            after:['Our flower bloomed yesterday. Want to check on the duck tomorrow?','昨天我们浇的花开了。明天去看看小鸭吗？'],
        },
        {
            clue:'昨天浇开的花，花心闪了一下。远处也闪了一下，像在回话。',
            detail:['Our flower blinked. A light blinked back!','我们的花闪了一下。有一点光也闪了一下！'],
            question:['What do you think they’re saying?','你猜它们在说什么？'],
            invite:['Shall we bring the fireflies together?','我们帮萤火虫聚到一起，好吗？'],
            next:'firefly',
            why:'一只萤火虫把花当成了小灯笼。它在花心里一闪一闪，想让朋友找到它。',
            after:['We watered that flower yesterday. Let’s look for lights tomorrow!','昨天我们给那朵花浇了水。明天一起找亮光吧！'],
        },
    ]],
};

export function echoOf(kind,side){
    if(typeof kind!=='string'||!Object.hasOwn(echoes,kind)||(side!==0&&side!==1))return null;
    const [noun,stories]=echoes[kind];
    const {clue,detail,question,invite,next,why,after}=stories[side];
    return {noun,clue,detail:[...detail],question:[...question],invite:[...invite],next,why,after:[...after]};
}
