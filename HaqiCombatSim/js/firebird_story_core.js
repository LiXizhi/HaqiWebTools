import {birdForQuest,birdPlans,clearedOctopusGate,hasGourdPrint} from './firebird_allies_core.js';

// Only a tracked reply promising the next action can combine a hand-in and
// acceptance. The catalogue still checks the NPC, prerequisites and level.
const links=new Set([62101,62102,62103,62106,62107,62108,62110,62111,62112,62113,62114,62118,62119,62120,62121,62122,62123,62124,62125,62126]);
export function nextFirebirdQuest(save,content,q){
    if(save.zone!=='fire'||save.openingJourney?.version!==1||!links.has(q.id))return null;
    if(q.id===62120&&!birdPlans(save).length||[62121,62122].includes(q.id)&&!birdForQuest(save,62122))return null;
    const next=content.catalogQuests?.byId[q.id+1];
    if(!next||next.region!=='fire'||next.startNpc!==q.endNpc||save.quests[next.id]?.accepted)return null;
    if(save.trackedQuestIds?.some(id=>id!==q.id&&!save.quests[id]?.claimed&&content.catalogQuests.byId[id]?.region==='fire'))return null;
    return next;
}

// Only the other rescued bird is free to carry a reply. The player still
// speaks to each NPC and must explicitly confirm each hand-in. The last
// visit to Phoenix stays in person, as do the two physical item deliveries.
export function birdCourier(save,id,npcId){
    if(save.zone!=='fire'||save.coopRun||!save.quests?.[62120]?.claimed||
        save.quests[62120].progress?.courier!==1)return null;
    const signal=birdForQuest(save,62122);
    if(!signal)return null;
    const stops={62121:[30510,30513],62122:[30513],62126:[30511],62127:[30510]};
    if(!stops[id]?.includes(npcId))return null;
    return birdPlans(save).find(p=>p.route!==signal.route)||null;
}

// Web journey presentation only. Keep the author XML and quest journal intact.
export function firebirdLines(save,q,finish=false){
    const original=finish?q.endDialog:q.startDialog;
    if(q.id===63014&&save.openingJourney?.version===1&&original?.length){
        if(!finish&&save.zone==='camp')return [{npcId:q.startNpc,text:'你和咕噜噜通过考核了！火鸟岛的湖水烫得不能喝，快搭法斯特的船去帮伍迪。',buttons:[{label:'出发，去找船长'}]}];
        if(finish&&save.zone==='fire')return [{npcId:q.endNpc,text:'船长说你们会来。快看，湖面都冒热气了！',buttons:[{label:'伍迪，出什么事了？'}]}];
    }
    if(!original?.length||save.zone!=='fire'||save.openingJourney?.version!==1)return original||[];
    const short=(text,label)=>[{npcId:finish?q.endNpc:q.startNpc,text,buttons:[{label}]}];
    const cleared=clearedOctopusGate(save);
    const first=birdForQuest(save,62110),lead=birdForQuest(save,62113),lookout=birdForQuest(save,62115);
    switch(q.id){
    case 62101:
        if(finish)return short('想借葫芦？铁壳怪把它抢走啦！','去追铁壳怪');
        break;
    case 62102:
        return finish?short('找回来了！咳，再拿一串冰糖葫芦来，我就借你。','找噬灵鼠拿糖葫芦'):
            short('铁壳怪抢走了玄冰葫芦。拿回来，我就借给伍迪。','追上铁壳怪');
    case 62103:
        if(finish&&save.quests?.[62103]?.progress?.gourdPrint)return short('咔嚓！喏，葫芦给你。别盯着那道裂纹啦！','先去找伍迪核对');
        return finish?short('咔嚓！真甜。喏，葫芦给你。','送给伍迪'):
            short('再给我一串冰糖葫芦，好不好？就噬灵鼠手里的那串！','这次说定了');
    case 62104:
        if(finish)return short('我是火百灵。魔牛一夸我，我就偷吃了凤凰的火焰果……','那其他火鸟呢？');
        break;
    case 62105:
        return finish?short('火焰果找齐了！我这就送去给凤凰。','快去吧！'):
            short('烈火蟹往湖里投了毒。同伴喝了水，都被控制了！帮我夺回果子吧。','我去救它们！');
    case 62106:
        return finish?short('别看我，我只看门！往湖里投毒是烈火蟹首领的主意！','顺着钳印追首领'):
            short('是烈火蟹在给魔王帮忙。快追，看看谁在指挥它们！','去追烈火蟹');
    case 62107:
        if(finish&&hasGourdPrint(save))return short('拿冰糕来换真葫芦！咦，你怎么知道那个是假的？','给你看糖渍旁的钳印');
        return finish?short('嘿嘿，趁你打架，我把真葫芦拿回来了。拿深蓝噬巫鼠的冰糕来换！','夺回冰糕，换真葫芦'):
            short('是烈火蟹首领给魔王出的主意。你瞧，地上还有钳印！','去追首领');
    case 62108:
        if(hasGourdPrint(save))return finish?short('裂纹和钳印对上了。我不该骗你，快把真葫芦带走吧！','拿真葫芦去找伍迪'):
            short('那道裂纹真的和钳印一样？','对照钳印');
        return finish?short('嘶，好冰！这回真的给你。快送去给伍迪吧。','带真葫芦去找伍迪'):
            short('我想吃白糖冰糕！拿深蓝噬巫鼠的那块来换真葫芦吧。','拿冰糕来换');
    case 62109:
        if(finish&&save.languageLearning?.enabled&&save.languageLearning.target==='en')
            return short('这次是真的！湖水凉下来了。咦，火百灵怎么又飞回来了？','把葫芦交给伍迪');
        break;
    case 62110:
        if(finish)return short('路通了！安格斯在乱草沼泽，他好像看见了什么。','去找安格斯');
        return first?short('噬巫鼠首领堵住了路。你先救的'+first.name+'飞回来了，这回它要帮你！','和'+first.name+'一起开路'):
            short('焚香丛林又有动静。噬巫鼠首领堵住了路，能请你们去一趟吗？','和伙伴去开路');
    case 62111:
        if(!finish)return short('安格斯来乱草沼泽做什么？去问问他。','去找安格斯');
        return cleared?short('我来找蚁穴，却撞见章鱼首领在抓火鸟！你们怎么过的守卫那一关？','救小啾时就打退它了'):
            short('我来找蚁穴，却撞见章鱼首领在抓火鸟。守卫挡住了路！','打退章鱼守卫');
    case 62112:
        if(finish&&lead)return [{npcId:q.endNpc,scouts:birdPlans(save)}];
        if(finish)return short('守卫退了，章鱼首领就在前面！','去挑战首领');
        return cleared?short('救小啾时你们已经打退守卫了。快，趁这条路还通着！','查看前路'):
            short('想去阻止首领，得先打退章鱼守卫。','去打守卫');
    case 62113:
        if(finish)return short(lookout?lookout.name+'飞回来了！它学的是……斯诺曼的叫声？':'听，斯诺曼怎么叫得这么响？','快去找斯诺曼');
        return short(lead?lead.name+'在前面带路。快去拦住章鱼首领！':'章鱼首领就在前面，别让它再抓火鸟了！','迎战章鱼首领');
    case 62114:
        if(!finish)return short('斯诺曼一直在喊，快去看看！','去找斯诺曼');
        return short('我没闹着玩！安格斯的朋友突然冲过来咬我。快救救炫冰穿天兽！',lookout?'跟'+lookout.name+'去救它':'去救穿天兽');
    case 62115:
        return finish?short(lookout?'它认出我了！'+lookout.name+'还在学我喊它的声音。咦，魔牛在找什么？':'它又认得我了！谢谢你救了我的朋友。','收下谢礼'):
            short('我没有乱叫！炫冰穿天兽像被控制了，快帮它醒过来。','去救穿天兽');
    case 62118:
        return finish?short('戒指找回来了！小心，那个邪恶雪人又来找麻烦了。','一起赶走雪人'):
            short('她送我的金指环被偷了！看，那只风暴飞蝇身上有东西在闪！','追那道金光');
    case 62119:
        if(!finish)return short('那只邪恶雪人还在找麻烦。能帮我赶走它吗？','去找邪恶雪人');
        return lead?short('其实我只想活下去……咦，斯诺曼喊有食蚁兽。小栗怎么直摇头？','去看看树后'):
            short('我替魔王看门，只是想活下去。斯诺曼被绿色食蚁兽缠住了！','去帮斯诺曼');
    case 62120:
        if(lead)return finish?[{npcId:q.endNpc,scouts:birdPlans(save),investigate:true}]:
            short('斯诺曼说绿色食蚁兽又来了。树丛里有动静，你想先查脚印还是听声音？','去查一查');
        return finish?short('终于能喘口气了。这个宝贝送你！','收下礼物'):
            short('斯诺曼被绿色食蚁兽缠住了，去帮帮他！','去帮斯诺曼');
    case 62121:{
        const signal=birdForQuest(save,62122);
        if(!signal)break;
        return finish?short('我是菲尼克斯。'+signal.name+'找到的铁翅飞虫是傀儡首领1号！快拦住它！','和'+signal.name+'一起拦截'):
            short('我把宝贝送你。快把飞虫的消息告诉伍迪！','去找伍迪');
    }
    case 62122:{
        const signal=birdForQuest(save,62122);
        if(!signal)break;
        return finish?short('拦住了！但它翅膀上刻着个「一」……快问伍迪，还有第二只吗？','去问伍迪'):
            short('魔王派来的傀儡首领1号还在捣乱。'+signal.name+'跟上它了！','一起追上去');
    }
    case 62123:
        return finish?short('安格斯来求救了。魔王抓走了它们的族长，把它变成了傀儡首领2号！','去拦住二号'):
            short('我担心还有一只傀儡。快去问问伍迪！','找伍迪');
    case 62124:
        return finish?short('安格斯平安了。可火百灵刚才飞来，急得连话都说不出来。','去听火百灵怎么说'):
            short('快去拦住傀儡首领2号，别让它伤到安格斯！','去救安格斯');
    case 62125:
        return finish?short('还记得火鸟战士身后的控心火种吗？今天我在首领背后，也看见了那团火……','我去熄灭控心火种'):
            short('火百灵一直在等你，快去看看！','去找火百灵');
    case 62126:
        if(!finish)return short('首领也被控制了。你认得那团火，能不能救救它？','去找首领背后的火种');
        return save.quests?.[62126]?.progress?.chiefFreed===1?
            short('它认得我了！还张开翅膀，让小鸟躲到翼下。快把好消息告诉伍迪吧！','告诉伍迪，首领醒了'):
            short('首领倒下了，魔王也失去了最后的傀儡。去向伍迪和菲尼克斯报信吧。','去报信');
    case 62127:
        if(!finish)return short('去告诉伍迪和菲尼克斯，火鸟岛平安了！','去报平安');
        return save.quests?.[62126]?.progress?.chiefFreed===1?
            short('刚刚首领带着小鸟飞过了沸腾湖。你救下了它，鸟群又有领路的了！','向鸟群挥手'):
            short('你和伙伴守住了火鸟岛。谢谢你们！','向大家道别');
    case 62129:
        if(!finish&&!save.coopRun)return short('我的影子会先盯住一个同伴。看清它的下一招，替同伴挡住，就能借它的力量反击。','去挑战凤凰之影');
        break;
    case 61076:
        return finish?short('这下能安静一会儿了。谢谢你！','收下谢礼'):
            short('还有章鱼守卫在捣乱。愿意再帮忙巡逻一次吗？','去巡逻，打退一只');
    }
    return original;
}
