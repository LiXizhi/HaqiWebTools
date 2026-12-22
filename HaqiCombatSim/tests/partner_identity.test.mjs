import test from 'node:test';
import assert from 'node:assert/strict';
import {partnerBadge} from '../js/partner_badge_core.js';
import {
    createPartnerIdentity,partnerProof,verifyPartnerProof,validPartnerOffer,validPartnerProof,
    sealPartnerSlot,openPartnerSlot,validPartnerBox,
} from '../js/social/partner_identity.js';

const playerId='haqi_'+'a'.repeat(40);
const otherId='haqi_'+'b'.repeat(40);
const context='0123456789abcdef:'+playerId+':'+otherId;
const changeFirst=s=>(s[0]==='A'?'B':'A')+s.slice(1);

async function pair() {
    const [a,b]=await Promise.all([createPartnerIdentity(),createPartnerIdentity()]);
    return Promise.all([a.agree(b.offer),b.agree(a.offer)]);
}

test('搭档只需交换临时公钥就能各自得到相同的本地种子，重新结伴使用新种子',async()=>{
    const [a,b,c]=await Promise.all([createPartnerIdentity(),createPartnerIdentity(),createPartnerIdentity()]);
    assert.equal(validPartnerOffer(a.offer),true);
    assert.equal(a.offer.length,87);
    assert.notEqual(a.offer,b.offer);
    assert.deepEqual(JSON.parse(JSON.stringify(a)),{offer:a.offer});
    const seed=await a.agree(b.offer);
    assert.ok(/^[0-9a-f]{64}$/.test(seed));
    assert.ok(seed===await b.agree(a.offer));
    assert.ok(seed!==await c.agree(a.offer));
    assert.ok(seed!==(await pair())[0]);
});

test('拒绝自己的公钥、非规范编码和无法导入的公钥',async()=>{
    const a=await createPartnerIdentity();
    await assert.rejects(a.agree(a.offer));
    for (const invalid of [null,{},'',a.offer+'=',a.offer.slice(1),a.offer.slice(0,-1)+'B','A'.repeat(87)]) {
        assert.equal(validPartnerOffer(invalid),false);
        await assert.rejects(a.agree(invalid));
    }
    await assert.rejects(a.agree('B'+'A'.repeat(86)));
});

test('仅当重认凭证属于同一搭档且对应当前连接时才通过',async()=>{
    const [a,b]=await pair(), [other]=await pair();
    const proof=await partnerProof(a,playerId);
    assert.equal(validPartnerProof(proof),true);
    assert.equal(proof.length,43);
    assert.equal(await verifyPartnerProof(b,playerId,proof),true);
    assert.equal(await verifyPartnerProof(other,playerId,proof),false);
    assert.equal(await verifyPartnerProof(b,playerId,changeFirst(proof)),false);
    assert.equal(await verifyPartnerProof(b,otherId,proof),false);
    const fresh=await partnerProof(a,otherId);
    assert.notEqual(fresh,proof);
    assert.equal(await verifyPartnerProof(b,otherId,fresh),true);
    for (const invalid of [null,'',{},proof+'=',proof.slice(0,-1)+'B']) {
        assert.equal(validPartnerProof(invalid),false);
        assert.equal(await verifyPartnerProof(b,playerId,invalid),false);
    }
    for (const [seed,id] of [['invalid',playerId],[a,''],[a,'a'.repeat(97)],[a,{}]]) {
        await assert.rejects(partnerProof(seed,id));
        assert.equal(await verifyPartnerProof(seed,id,proof),false);
    }
});

test('三种约玩时段的密文等长，同一时段再次发送时使用新的随机数',async()=>{
    const [a,b]=await pair();
    for (const slot of ['noon','evening','any']) {
        const box=await sealPartnerSlot(a,context,slot);
        assert.equal(validPartnerBox(box),true);
        assert.equal(box.length,39);
        assert.notEqual(box,await sealPartnerSlot(a,context,slot));
        assert.equal(await openPartnerSlot(b,context,box),slot);
    }
});

test('约玩时段绑定搭档和邀请，拒绝篡改、错误上下文和自定义内容',async()=>{
    const [a,b]=await pair(), [other]=await pair();
    const box=await sealPartnerSlot(a,context,'evening');
    assert.equal(await openPartnerSlot(other,context,box),null);
    assert.equal(await openPartnerSlot(b,context+'2',box),null);
    assert.equal(await openPartnerSlot(b,context,changeFirst(box)),null);
    assert.equal(await openPartnerSlot(b,context,box.slice(0,16)+changeFirst(box.slice(16))),null);
    for (const invalid of [null,{},'',box+'=',box.slice(0,-1)+'B',await partnerProof(a,playerId)]) {
        assert.equal(validPartnerBox(invalid),false);
        assert.equal(await openPartnerSlot(b,context,invalid),null);
    }
    for (const slot of [null,{},'','morning','noon ','12:30']) await assert.rejects(sealPartnerSlot(a,context,slot));
    for (const [seed,ctx] of [['invalid',context],[a,''],[a,'a'.repeat(257)],[a,{}]]) {
        await assert.rejects(sealPartnerSlot(seed,ctx,'any'));
        assert.equal(await openPartnerSlot(seed,ctx,box),null);
    }
});

test('搭档公开消息只保留协议字段，种子和明文约玩时段不会进入房间',async()=>{
    const [a,b]=await Promise.all([createPartnerIdentity(),createPartnerIdentity()]);
    const seed=await a.agree(b.offer), slot='evening';
    const proof=await partnerProof(seed,playerId);
    const box=await sealPartnerSlot(seed,context,slot);
    const fields={v:1,proof,key:'0123456789abcdef',game:1,to:otherId,offer:a.offer};
    const privateData={seed,slot,account:'local',partner:{seed,slot},schedule:['noon','evening']};
    assert.equal(partnerBadge({v:1,...privateData}),null);
    assert.deepEqual(partnerBadge({v:1,proof,...privateData}),{v:1,proof});
    for (const mode of ['open','pass','ask','yes','done']) {
        const badge=partnerBadge({...fields,mode,box,...privateData});
        const wire=JSON.stringify(badge);
        assert.ok(!wire.includes(seed));
        assert.ok(!wire.includes(JSON.stringify(slot)));
        const expected={...fields,mode};
        if (mode!=='open' && mode!=='pass') expected.box=box;
        assert.deepEqual(JSON.parse(wire),expected);
    }
});

test('搭档公开协议拒绝未知状态或不完整邀请，独立有效的重认凭证仍可用',async()=>{
    const {offer}=await createPartnerIdentity(), [seed]=await pair();
    const proof=await partnerProof(seed,playerId),box=await sealPartnerSlot(seed,context,'any');
    const ask={v:1,key:'0123456789abcdef',game:2,to:otherId,offer,mode:'ask',box};
    assert.equal(partnerBadge({...ask,v:2,proof}),null);
    assert.equal(partnerBadge(Object.assign([],ask)),null);
    assert.deepEqual(partnerBadge({...ask,proof:'invalid'}),ask);
    for (const invalid of [{game:0},{game:1.5},{key:'bad'},{to:''},{mode:'custom'},{offer:proof},
        {box:'noon'},{mode:'yes',box:null},{mode:'done',box:undefined}]) {
        assert.equal(partnerBadge({...ask,...invalid}),null);
        assert.deepEqual(partnerBadge({...ask,...invalid,proof}),{v:1,proof});
    }
});
