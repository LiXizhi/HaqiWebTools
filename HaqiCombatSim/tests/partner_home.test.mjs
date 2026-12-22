import test from 'node:test';
import assert from 'node:assert/strict';
import {gardenTask,gardenGrowth,gardenSlots,oldPictures} from '../js/partner_home_core.js';
import {createPartnerGarden} from '../js/social/partner_garden.js';

const base={seat:1,day:20806,days:0,done:0,art:[0,0,0],decor:[-1,-1,-1,-1],revision:0};
const fixture=home=>({home,model:{status:'ready',messages:[]}});

test('每周七个主题，双人材料互补且下周轮换，三份都可以找到',()=>{
    const themes=new Set();
    for (let day=20800;day<20807;day++) {
        const a=gardenTask(day,1),b=gardenTask(day,2);
        themes.add(a.name);
        assert.equal(a.name,b.name);
        assert.notEqual(a.mine,b.mine);
        assert.equal(a.peer,b.mine);
        assert.equal(b.peer,a.mine);
        assert.equal(gardenTask(day+7,2).mine,a.mine);
        for (const task of [a,b]) {
            assert.equal(task.items.filter(x=>x===task.mine).length,3);
            assert.equal(task.items.filter(x=>x===task.peer).length,3);
        }
    }
    assert.equal(themes.size,7);
});

test('建设里程碑与装饰解锁，满月后每 30 天再留一颗纪念星',()=>{
    assert.deepEqual(gardenSlots.map(s=>s.unlock),[0,0,1,3]);
    for (const [i,day] of [0,1,3,7,14,30].entries()) {
        const growth=gardenGrowth(day);
        assert.equal(growth.level,i+1);
        assert.equal(growth.fraction,0);
        assert.ok(growth.next>day);
    }
    assert.equal(gardenGrowth(89).stars,2);
    assert.equal(gardenGrowth(90).stars,3);
    assert.equal(gardenGrowth(90).next,120);
});

test('回填只接受来自两个席位的匹配星图，不提交信件文本，不重复收录',()=>{
    const a={id:'source',mine:true,kind:'relay',seq:1,pattern:1,text:'A'};
    const b={id:'finish',mine:false,kind:'finish',seq:2,pattern:1,replyTo:a.id,text:'B'};
    const rows=[a,b,{...b,id:'duplicate',seq:3}];
    assert.deepEqual(oldPictures(rows,base.art),[{kind:'collect',source:a.id,finish:b.id,pattern:1}]);
    assert.deepEqual(oldPictures(rows,[0,1,0]),[]);
    for (const patch of [{mine:true},{pattern:0},{seq:0},{replyTo:'missing'}])
        assert.deepEqual(oldPictures([a,{...b,...patch}],base.art),[]);
});

test('自动回填旧信后，家园关闭时低频查收，打开后及时同步，不代读',async()=>{
    const requests=[];
    const collected={...base,art:[0,base.day,0],revision:1};
    const mail=fixture(async op=>{requests.push(op);return requests.length===1?base:collected;});
    mail.model.messages=[
        {id:'a',kind:'relay',mine:false,pattern:1,seq:1},
        {id:'b',replyTo:'a',kind:'finish',mine:true,pattern:1,seq:2},
    ];
    const garden=createPartnerGarden();
    await garden.tick(mail,0);
    assert.equal(garden.data.art[1],base.day);
    assert.equal(requests.length,2);
    await garden.tick(mail,42000);
    assert.equal(requests.length,2);
    garden.setVisible(true);
    await garden.tick(mail,43000);
    await garden.tick(mail,46000);
    assert.equal(requests.length,4);
    assert.equal(requests[1].kind,'collect');
    assert.equal(mail.model.messages[0].read,undefined);
});

test('轮询晚到不能抹掉新装饰，角色切换不能带回旧家园',async()=>{
    const garden=createPartnerGarden();
    let resume,reads=0;
    const changed={...base,revision:2,decor:[-1,2,-1,-1]};
    const mail=fixture(async op=>{
        if (op) return changed;
        if (!reads++) return base;
        return new Promise(resolve=>{resume=resolve;});
    });
    await garden.tick(mail,0);
    const old=garden.refresh();
    assert.equal(await garden.change({kind:'place',slot:1,value:2,previous:-1}),'saved');
    resume(base);
    await old;
    assert.equal(garden.data,changed);
    const late=garden.refresh();
    await garden.tick(fixture(async()=>base),1);
    resume(changed);
    await late;
    assert.equal(garden.data,base);
    garden.tick(null,2);
    assert.equal(garden.data,null);
});

test('两人装扮冲突先刷新，撤销信箱后不再显示家园',async()=>{
    const garden=createPartnerGarden();
    const other={...base,revision:1,decor:[-1,1,-1,-1]};
    let data=base;
    const mail=fixture(async op=>{
        if (op) throw Object.assign(Error(),{status:409});
        return data;
    });
    await garden.tick(mail,0);
    assert.equal(await garden.change({kind:'place',slot:1,value:2,previous:-1}),'conflict');
    data=other;
    await garden.tick(mail,30);
    assert.equal(garden.data,other);
    mail.model.status='revoked';
    garden.tick(mail,40);
    assert.equal(garden.status,'revoked');
    assert.equal(garden.data,null);
});

test('解绑后迟到的成功轮询不能恢复已经关闭的家园',async()=>{
    let resume,reads=0;
    const garden=createPartnerGarden();
    const mail=fixture(async op=>{
        if (op) throw Object.assign(Error(),{status:410});
        if (!reads++) return base;
        return new Promise(resolve=>{resume=resolve;});
    });
    await garden.tick(mail,0);
    const late=garden.refresh();
    await garden.change({kind:'help',day:base.day});
    resume(base);
    await late;
    assert.equal(garden.status,'revoked');
    assert.equal(garden.data,null);
});

test('提交前断线后刷新可重试，重复贡献不再加天',async()=>{
    const garden=createPartnerGarden();
    let saves=0;
    const mail=fixture(async op=>{
        if (!op) return base;
        if (!saves++) throw Error('network');
        return {...base,done:3,days:1,revision:2};
    });
    await garden.tick(mail,0);
    const help={kind:'help',day:base.day};
    assert.equal(await garden.change(help),'error');
    await garden.refresh();
    assert.equal(await garden.change(help),'saved');
    assert.equal(await garden.change(help),'saved');
    assert.equal(garden.data.days,1);
});
