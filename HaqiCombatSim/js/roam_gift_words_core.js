// The recipient tells the sender what happened while writing back. Neither
// the gift nor the way they travel determines who is waiting at the other end.
const stories={
    shell:{
        light:{
            clue:'我写回信时，你藏在信里的贝壳亮了。壳里有两半月亮，一边一半。',
            detail:['Your shell lit up. There’s half a moon on each side!','你的贝壳亮了。两边各有半个月亮！'],
            question:['What if we put the two halves together?','把这两半合起来会怎样？'],
            invite:['Let’s bring our lights to the middle.','我们把各自的光带到中间吧。'],
            why:'两半月亮拼成了满月。贝壳里涨起小小的潮水，刚好淹过月亮的脚尖。',
            after:['We made a moon! Want to see it again tomorrow?','我们拼出了一轮月亮！明天一起再去看吗？'],
        },
        sail:{
            clue:'我刚写完回信，信里的贝壳就吹出一个泡泡，把最后的句号带走了。',
            detail:['A bubble from your shell stole the last dot on my page!','你的贝壳吹了个泡泡，偷走了纸上最后一个小点！'],
            question:['Where do you think that dot will land?','你猜那个小点会落在哪儿？'],
            invite:['Want to chase the bubble with me?','跟我一起追泡泡吗？'],
            why:'我们顺着风追上了泡泡。啪的一声，句号变成一颗小珍珠，落回了信尾。',
            after:['We found a pearl! Want to trade letters tomorrow?','我们找到了一颗珍珠！明天再互相写信吗？'],
        },
        listen:{
            clue:'我把回信念给你的贝壳听。念到你的名字，远处却有人叫了我一声。',
            detail:['I said your name into the shell. I heard mine!','我对着贝壳念你的名字，听见的却是我的名字！'],
            question:['What did you hear on your side?','你那边听到了什么？'],
            invite:['Let’s listen at both ends and follow the echo.','我们各听一头，跟着回声走吧。'],
            why:'我们在回声响起的那头碰了面。贝壳把两个名字挨在一起，轻轻念了一遍。',
            after:['The shell knows our names. Shall we say hi again tomorrow?','贝壳认得我们的名字了。明天再来打个招呼吗？'],
        },
    },
    feather:{
        light:{
            clue:'我用信里的羽毛给你回信。笔尖刚离开纸，两边就各亮起一只翅膀。',
            detail:['I wrote back with your feather. Two wings lit up!','我用你的羽毛回了信。两只翅膀亮起来了！'],
            question:['What could fly with those wings?','谁能借这双翅膀飞起来呢？'],
            invite:['Shall we bring the two wings together?','我们去把两只翅膀合到一起吗？'],
            why:'两只发光的翅膀在中间碰头，长在了信纸上。这封回信第一次自己飞起来了。',
            after:['Our letter flew! Want to send another one tomorrow?','我们的信飞起来了！明天再寄一封吗？'],
        },
        sail:{
            clue:'我用你信里的羽毛轻轻扇了一下。回信上的字全飞走了，最小的那个还打了个转。',
            detail:['One wave of your feather blew the words off my page!','我拿你的羽毛一扇，纸上的字全飞走了！'],
            question:['Which word would you catch first?','换成你，最想先接住哪个字？'],
            invite:['Let’s run after those words together.','我们一起去追那些字吧。'],
            why:'我们顺风跑到最后一个字旁边。吹乱的字在空中排好队，拼出了“见到你真好”。',
            after:['We caught the words! What shall we write together tomorrow?','我们接住那些字了！明天一起写点什么呢？'],
        },
        listen:{
            clue:'我写回信时，你的羽毛挠了我一下。我笑了一声，远处也笑了一声。',
            detail:['Your feather tickled me. Someone laughed back!','你的羽毛挠得我发痒。有人跟着我笑了！'],
            question:['Did that laugh sound like mine?','你听那笑声像我的吗？'],
            invite:['Come listen with me. Let’s find that laugh!','和我一起听听吧。我们去找那声笑！'],
            why:'我们循着笑声碰头时，笑声从羽毛尖一路滚到根上，连羽毛都笑弯了。',
            after:['That feather made us both laugh. Same time tomorrow?','那根羽毛把我们俩都逗笑了。明天老时间见？'],
        },
    },
    seed:{
        light:{
            clue:'写完回信，你送的种子亮得能透过信纸看见。里面睡着两片小叶子。',
            detail:['Your seed lit up. I can see two leaves inside.','你的种子亮了。我能看见里面有两片叶子。'],
            question:['What do you think they’re dreaming about?','你猜它们在做什么梦？'],
            invite:['Let’s bring them a little sunshine.','我们一起去给它们送点阳光吧。'],
            why:'两点光在中间合成了种子里的第一场日出。两片小叶子伸了个懒腰。',
            after:['We made a sunrise! Shall we check the leaves tomorrow?','我们造了一场日出！明天再去看看叶子吗？'],
        },
        sail:{
            clue:'我把你送的种子放在回信上。风一吹，它撑开一把比指甲还小的伞。',
            detail:['Your seed opened a tiny umbrella on my letter!','你的种子在我的信上撑开了一把小伞！'],
            question:['Where would you fly if you were that small?','要是你也那么小，你想飞去哪儿？'],
            invite:['Shall we follow that little umbrella?','我们跟着那把小伞去看看吗？'],
            why:'我们追到风停的地方，小伞也合上了。它轻轻盖住种子，变成了一床小被子。',
            after:['The seed landed! Want to visit it tomorrow?','种子落地了！明天一起去看它吗？'],
        },
        listen:{
            clue:'你信里的种子在我的回信上滚了半圈。停下来时，里面响了两下敲门声。',
            detail:['I heard two knocks inside the seed you sent.','你送的种子里，有人敲了两下门。'],
            question:['How should we answer?','你觉得我们该怎么回应？'],
            invite:['Let’s listen for the next knock together.','我们去一起听听下一声吧。'],
            why:'我们在敲门声传来的那头相遇。种子壳开了一条小缝，像有人悄悄推开了门。',
            after:['Our little door opened. Want to knock again tomorrow?','我们的小门开了。明天再来敲敲门吗？'],
        },
    },
    star:{
        light:{
            clue:'我把你送的星星放到回信上。纸上一点点亮了起来，只有中间还黑着。',
            detail:['Your star lit up my reply. One spot is still dark.','你的星星照亮了我的回信。还有一处是暗的。'],
            question:['What would you draw in that spot?','你想在那儿画点什么？'],
            invite:['Let’s meet in the middle and light it up.','我们去中间碰头，一起点亮那里吧。'],
            why:'两束光照亮了信纸中间。那里早就有一幅画，画的是我们两个肩并肩的影子。',
            after:['We’re in the picture! Meet under the stars tomorrow?','我们俩都在画里！明天星光下见吗？'],
        },
        sail:{
            clue:'我写回信时，你送的星星长出了一条亮尾巴。风一转，尾巴也跟着转。',
            detail:['Your star grew a tail. It turns with the wind!','你的星星长出了一条尾巴。它会跟着风转！'],
            question:['Where do you think it’s pointing?','你觉得它在指哪儿？'],
            invite:['Let’s go where the wind takes us.','我们一起跟着风走吧。'],
            why:'走到顺风那头，我们一回头才看见，星星的尾巴把两个人走过的路都描亮了。',
            after:['We left a trail of stars. Want to follow it tomorrow?','我们留下了一条星光小路。明天顺着它走走吗？'],
        },
        listen:{
            clue:'我写回信时，你的星星每闪一下就“叮”一声。最后一声却从远处传来。',
            detail:['Your star rings like a bell. The last note came from far away.','你的星星像铃铛一样响。最后一个音是从远处传来的。'],
            question:['Did it sound like a song to you?','你听着像一首歌吗？'],
            invite:['Can we find that last note together?','我们一起去找最后那个音好吗？'],
            why:'我们在回声那头碰了面。最后一声“叮”落回信纸上，刚好给这首小曲收了尾。',
            after:['That last note was ours. Shall we listen again tomorrow?','最后那个音是我们的。明天再一起听吗？'],
        },
    },
};

// A separate reveal so the first glimpse of the guest is always on site.
const guests={
    kite:['The kite is stuck, but its tail is waving at us! What should we try first?','风筝挂住了，尾巴还在向我们招手！先试试什么办法？'],
    boat:['The paper boat is stuck. Its tiny captain is waving! How can we help?','纸船搁浅了。船上的小船长在挥手！我们能怎么帮忙？'],
    duck:['The duck is holding a map upside down! How can we guide it home?','小鸭把地图拿反了！我们怎么给它带路回家呢？'],
    star:['The star drew a ladder in the dust. How else could it get home?','星星在地上画了架梯子。还有什么办法能让它回家？'],
    firefly:['One firefly blinks twice. Its friend blinks once. How can we help them meet?','一只萤火虫闪两下，另一只闪一下。我们怎么帮它们碰头？'],
    sprout:['The sprout is using a leaf as a cup. How can we fill it?','小芽把一片叶子卷成了杯子。我们怎么帮它装满水呢？'],
};

export function giftWords(gift,way){
    if(typeof gift!=='string'||typeof way!=='string'||!Object.hasOwn(stories,gift)||!Object.hasOwn(stories[gift],way))return null;
    const {clue,detail,question,invite,why,after}=stories[gift][way];
    return {clue,detail:[...detail],question:[...question],invite:[...invite],why,after:[...after]};
}

export function guestWords(kind){
    return typeof kind==='string'&&Object.hasOwn(guests,kind)?[...guests[kind]]:null;
}
