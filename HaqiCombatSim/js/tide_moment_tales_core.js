// Same order as islands in tide_tales_core.js. A sound and a sight can
// accompany any find on either shore. Neither one names the find or place.
const line=(zh,en)=>({zh,en});

export const moments=[
    {   // 鲸尾港
        sounds:[line('扑通声','a splash'),line('口哨声','a whistle'),line('钟声','a bell')],
        signs:[line('彩虹','a rainbow'),line('小雨','a little rain'),line('粉云','a pink cloud')],
        beats:[
            line('小鲸鱼一直在哼歌。','The little whale keeps humming.'),
            line('它追着小浪花游。','It chases the little waves.'),
            line('它游几下就要歇一歇。','It stops to rest a lot.'),
        ],
        visits:[
            line('下回一起唱给鲸鱼听好吗？','Can we sing to the whales next time?'),
            line('想和我一起数泡泡吗？','Want to count bubbles with me?'),
        ],
    },
    {   // 萤灯林
        sounds:[line('虫鸣','crickets'),line('蛙叫声','a frog'),line('树叶声','leaves rustling')],
        signs:[line('弯月','a thin moon'),line('薄雾','a little fog'),line('小蝙蝠','a little bat')],
        beats:[
            line('小猫头鹰抓着我的袖子。','The owl is holding my sleeve.'),
            line('它一次次张开翅膀。','It keeps spreading its wings.'),
            line('它总回头看我们在不在。','It keeps looking back for us.'),
        ],
        visits:[
            line('下次陪小猫头鹰走回家好吗？','Can we walk the owl home next time?'),
            line('咱们去找萤火虫好吗？','Shall we look for fireflies?'),
        ],
    },
    {   // 云朵磨坊
        sounds:[line('嗡嗡声','a buzz'),line('鸟叫声','a bird singing'),line('喷嚏声','a sneeze')],
        signs:[line('蝴蝶','a butterfly'),line('白云','a white cloud'),line('一束光','a ray of sunlight')],
        beats:[
            line('小羊把每片碎纸都留着。','The lamb saved every scrap of paper.'),
            line('它想自己试一次。','It wants to try on its own.'),
            line('它在纸上又画了个太阳。','It drew another sun on the paper.'),
        ],
        visits:[
            line('咱们来场纸飞机比赛好吗？','Want to race paper planes?'),
            line('下回一起去放风筝好吗？','Can we fly a kite together next time?'),
        ],
    },
    {   // 珊瑚湾
        sounds:[line('咔嗒声','a click'),line('噗的一声','a soft pop'),line('笑声','a giggle')],
        signs:[line('蓝光','a blue glow'),line('小螃蟹','a tiny crab'),line('银色沙子','silver sand')],
        beats:[
            line('奶奶还留着第一份生日礼物。','Grandma kept her first birthday gift.'),
            line('奶奶教了小海龟一支舞。','Grandma taught the turtle a dance.'),
            line('小海龟想和奶奶拍张照。','The turtle wants a photo with Grandma.'),
        ],
        visits:[
            line('下次一起和奶奶跳舞吗？','Shall we dance with Grandma next time?'),
            line('想和我一起找粉珍珠吗？','Want to look for pink pearls with me?'),
        ],
    },
    {   // 雪松站
        sounds:[line('脚步声','footsteps'),line('狗叫声','a dog barking'),line('关门声','a door closing')],
        signs:[line('大雪花','big snowflakes'),line('红霞','a red sky'),line('一团白汽','a puff of steam')],
        beats:[
            line('小企鹅不停地搓着翅膀。','The penguin keeps rubbing its wings.'),
            line('这一趟车要坐一整天。','The train ride takes all day.'),
            line('它已经有点想家了。',"It's already a little homesick."),
        ],
        visits:[
            line('下次一起坐火车去看雪吗？','Want to take the train to see snow?'),
            line('咱们给小企鹅堆个雪人好吗？','Can we build the penguin a snowman?'),
        ],
    },
    {   // 星雨塔
        sounds:[line('回声','an echo'),line('笛声','a flute'),line('滴答声','a clock ticking')],
        signs:[line('紫云','a purple cloud'),line('绿光','a green light'),line('一片雾','a patch of mist')],
        beats:[
            line('小狐狸喜欢放树叶顺水漂。','The fox likes to float leaves.'),
            line('它在信上画了一双翅膀。','It drew wings on the letter.'),
            line('它想看着信走完全程。','It wants to watch the whole trip.'),
        ],
        visits:[
            line('下次咱们也给星星写信好吗？','Can we write to the stars next time?'),
            line('想一起数数水里的星星吗？','Want to count stars in the water?'),
        ],
    },
];
