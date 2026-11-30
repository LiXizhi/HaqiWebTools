import { fill, setText, tr } from '../../locale_runtime.js';
import {ItemDetails} from './view_adventure_item_details.js';
import {magicStarStatus,magicStarWeek,magicPocketRemaining} from '../../adventure_magic_star_core.js';
import {magicBeanExchangeText} from '../../adventure_magic_bean_exchange_core.js';
import {drawMagicStarIcon} from '../../adventure_star.js';
// Layout reference: Aries/Desktop/CombatCharacterFrame/CombatMagicStarPage.html.
// Keepwork supplies the entitlement; remaining calendar months map to star levels.
export function membershipEmblem(el,assets,level=0) {
    const icon=el('span','membership-emblem');icon.setAttribute('aria-hidden','true');
    const picture=el('canvas','');picture.width=176;picture.height=176;
    if(!level)icon.classList.add('inactive');
    drawMagicStarIcon(picture.getContext('2d'),assets,level,0,0,176);
    icon.append(picture);return icon;
}

// One radio button under the emblem: browsers never clear a checked radio, so the flip is applied by hand.
export function membershipFollowToggle(el,follow,{onChange,disabled=false}={}) {
    const label=el('label','magic-star-follow');
    const input=el('input','magic-star-follow-input');
    input.type='radio';input.name='magic-star-follow';input.checked=follow;input.disabled=disabled;
    const flip=event=>{event.preventDefault();if(input.disabled)return;follow=!follow;input.checked=follow;display();onChange?.(follow);};
    function display() {
        label.classList.toggle('on',follow);
        label.title=tr(input.disabled?'开通魔法星后可设置跟随':'取消后在场景中不再显示魔法星。');
    }
    input.addEventListener('click',flip);
    input.addEventListener('keydown',event=>{if(event.key===' '||event.key==='Enter')flip(event);});
    label.append(input,el('span','magic-star-follow-label','跟随主角'));
    display();return label;
}

export function showExchange(node, source) {
    const done=/^会员天数已兑换至 (\d+)年(\d+)月(\d+)日。之后只兑换更晚的到期日，每天 10 魔豆。$/.exec(source);
    if(done){setText(node,'会员天数已兑换至 {year}年{month}月{day}日。之后只兑换更晚的到期日，每天 10 魔豆。',{year:done[1],month:done[2],day:done[3]});return;}
    const after=/^战斗结束后自动兑换 (\d+) 天，获得 (\d+) 魔豆。$/.exec(source);
    if(after){setText(node,'战斗结束后自动兑换 {days} 天，获得 {beans} 魔豆。',{days:after[1],beans:after[2]});return;}
    const ready=/^可兑换 (\d+) 天，共 (\d+) 魔豆。登录后会自动放入背包。$/.exec(source);
    if(ready){setText(node,'可兑换 {days} 天，共 {beans} 魔豆。登录后会自动放入背包。',{days:ready[1],beans:ready[2]});return;}
    setText(node,source);
}
export function renderMembership(body,model,cb,ui) {
    const {el,button}=ui;
    const inspector=new ItemDetails(body,model,ui);
    const {assets,save}=model,config=assets.content.magicStar,member=model.membership||{status:'unknown'};
    // Web membership is inactive at star zero; preserve the original Lua config.
    const levels=config.levels.map(row=>row.level?row:{...row,HP:0,attack:0,guard:0,cure:0,becured:0,hit:0,exp:100,weekly_money:0});
    const now=model.now??Date.now(),star=magicStarStatus(member,now),record=save.magicStarClaims||{items:[],week:null};
    body.closest('.modal').classList.add('magic-star-modal');
    const labels={unknown:'会员状态待确认',loading:'正在查询会员状态…',guest:'登录后查看会员状态',error:'查询失败，请刷新重试'};
    const starTitle=el('h3','');setText(starTitle,'魔法星 {level} 级',{level:star.level});
    const starState=el('p','');setText(starState,member.status==='ready'?(star.level?'魔法星已激活':'魔法星未激活'):labels[member.status]);
    const expiry=el('p','muted');
    if(star.expiresAt){const date=new Date(star.expiresAt);setText(expiry,'有效期至 {date}',{date:`${date.getFullYear()}/${date.getMonth()+1}/${date.getDate()}`});}
    else setText(expiry,star.level?'有效期以账号为准':'升级会员，点亮魔法星');
    const identity=el('div','magic-star-identity',
        el('div','magic-star-emblem-stack',membershipEmblem(el,assets,star.level),
            membershipFollowToggle(el,save.magicStarFollow!==false,{disabled:star.level===0,onChange:follow=>cb.action({type:'magic-star-follow',follow})})),
        el('div','',starTitle,starState,expiry));
    const energyLabel=el('span','');
    if(star.days===null)setText(energyLabel,'会员有效，剩余天数待确认');
    else setText(energyLabel,'剩余能量：{days} 天',{days:star.days});
    const energyNote=el('p','magic-bean-note');showExchange(energyNote,magicBeanExchangeText(member,model.magicBeanExchange||null,now,{inBattle:!!save.pendingEncounter}));
    const energy=el('div','magic-star-energy',energyLabel,energyNote);
    const left=el('section','magic-star-left',identity,energy,el('h3','','专属左手法杖'));
    const rewards=el('div','magic-star-rewards');
    for(const reward of config.rewards){
        const item=assets.content.items[reward.itemId],owned=record.items.includes(reward.id)||(save.inventory[reward.itemId]||0)>0;
        const eligible=star.level>=reward.starLevel&&save.level>=reward.heroLevel;
        const picture=el('canvas','magic-star-item');picture.width=80;picture.height=80;picture.setAttribute('role','img');picture.setAttribute('aria-label',tr(reward.name));
        if(item?.art)assets.draw(picture.getContext('2d'),item.art,0,0,80,80);
        const claim=button(owned?'已领取':eligible?'领取':'未解锁',()=>cb.action({type:'magic-star-claim',rewardId:reward.id}),'primary');claim.disabled=owned||!eligible;claim.setAttribute('aria-label',`${reward.name}：${claim.textContent}`);
        const inspect=button([picture,el('strong','',reward.name)],()=>inspector.show(item,{trigger:inspect,source:'魔法星专属左手法杖',requirements:fill('魔法星 {star} 级 · 角色 {level} 级',{star:reward.starLevel,level:reward.heroLevel}).text}), 'item-inspect-button');
        inspect.setAttribute('aria-label',fill(`查看{v0}详情`,{v0:String(reward.name)}).text);inspect.setAttribute('aria-haspopup','dialog');
        const requirement=el('small','');
        if(reward.heroLevel>1)setText(requirement,'魔法星 {star} 级 · 角色 {level} 级',{star:reward.starLevel,level:reward.heroLevel});
        else setText(requirement,'魔法星 {level} 级',{level:reward.starLevel});
        rewards.append(el('article','magic-star-reward',inspect,requirement,claim));
    }
    left.append(rewards);
    const tabs=el('nav','gui-tabs magic-star-tabs'),detail=el('div','magic-star-detail');tabs.setAttribute('aria-label','魔法星权益');
    const right=el('section','magic-star-right',tabs,detail);
    function select(key){
        for(const tab of tabs.children)tab.setAttribute('aria-pressed',String(tab.dataset.key===key));
        detail.replaceChildren();
        if(key==='attributes'){
            detail.append(el('h3','','魔法星属性加成'),el('p','muted','生命、攻击、防御、治疗、受治疗和命中在新战斗中生效；经验倍率用于战斗经验结算，100%为基础经验。'));
            const table=el('table','magic-star-table'),head=el('tr','');
            for(const title of ['等级','生命','攻击','防御','治疗','被治疗','命中','经验倍率'])head.append(el('th','',title));
            table.append(el('thead','',head));const rows=el('tbody','');
            for(const row of levels){const tr=el('tr',star.level===row.level?'current':'');if(star.level===row.level)tr.setAttribute('aria-current','true');for(const field of ['level','HP','attack','guard','cure','becured','hit','exp']){const cell=el('td','');if(field==='level')setText(cell,'{level}级',{level:row[field]});else cell.textContent=`${row[field]}%`;tr.append(cell);}rows.append(tr);}
            table.append(rows);detail.append(el('div','magic-star-table-scroll',table));
        }else if(key==='growth'){
            detail.append(el('h3','','魔法星如何成长'),el('p','','魔法星等级按会员剩余有效期计算。未开通或已到期为 0 级；一个月为 1 级，一年达到最高 10 级。'),el('p','','不足一个月按一个月计算，最高 10 级。剩余有效期变短时，魔法星等级也会随之变化。'),el('p','','有效日期暂时无法确认时，已确认的会员按 1 级显示。'),el('p','','剩余有效期按北京时间的日历天数自动兑换为魔豆，每天 10 颗。第一次从今天算到到期日；记下这次兑到的日期后，再次兑换只计算更晚的新增天数。'),el('p','muted','续期后点击“刷新会员状态”，查看最新等级。新增的会员天数会自动兑换。'));
        }else if(key==='features'){
            detail.append(el('h3','','魔法星独有功能'),el('p','','已开放：战斗属性加成、商城会员专属商品、专属左手法杖、每周仙豆和魔法口袋礼物。'),el('p','','法杖需同时达到魔法星和角色等级要求，每个角色每件领取一次。已有同款法杖不重复发放。'),el('p','muted','魔法星环绕表现暂未开放。'),button('前往商城',()=>cb.panel('shop'),'primary'));
        }else{
            const amount=levels[star.level].weekly_money;
            detail.append(el('h3','','魔法储物罐'),el('p','',fill(`当前等级每周可领取 {v0} 仙豆`,{v0:String(amount)}).text),el('p','muted','每个角色每周领取一次，每周一 00:00（北京时间）重置。'));
            const claimed=record.week!==null&&record.week>=magicStarWeek(now);
            const claim=button(claimed?'本周已领取':star.level?'领取仙豆':'会员可领取',()=>cb.action({type:'magic-star-claim',rewardId:'weekly'}),'primary');claim.disabled=claimed||star.level===0;detail.append(claim);
            const remaining=magicPocketRemaining(record.pocket,star.level,now);
            const pocket=button('领取神秘礼物',()=>cb.action({type:'magic-star-claim',rewardId:'pocket'}),'primary');
            pocket.disabled=member.status!=='ready'||remaining===0;
            detail.append(el('h3','','魔法口袋'),el('p','',fill(`本周剩余 {v0} 次`,{v0:String(remaining)}).text),pocket,el('p','muted','每周次数为魔法星等级加一。礼物存入背包，道具使用玩法暂未开放。'));
            const list=el('div','magic-star-weekly-list');for(const row of levels)list.append(el('div',star.level===row.level?'current':'',fill(`{v0} 级`,{v0:String(row.level)}).text,el('strong','',fill(`{v0} 仙豆`,{v0:String(row.weekly_money)}).text)));detail.append(list);
        }
    }
    for(const [key,title] of [['attributes','属性加成'],['growth','成长秘籍'],['features','独有功能'],['gifts','免费领取']]){const tab=button(title,()=>{model.membershipView.tab=key;select(key);});tab.dataset.key=key;tabs.append(tab);}
    model.membershipView??={tab:'attributes'};select(model.membershipView.tab);
    const refresh=button('刷新会员状态',()=>cb.refreshMembership?.(),'secondary');refresh.disabled=member.status==='loading';
    const become=button('会员充值',()=>cb.becomeVip?.(),'primary');
    body.append(el('div','magic-star-layout',left,right),el('footer','magic-star-footer',el('p','muted','续费会员后，新增有效天数会自动兑换为魔豆。'),refresh,become));
}
