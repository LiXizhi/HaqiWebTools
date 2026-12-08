import {parseLocaleFile} from '../js/locale_core.js';
import {tr,fill,setTranslator} from '../js/locale_runtime.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createShopMembershipSummary} from '../js/views/adventure/view_adventure_shop_membership.js';
import {magicStarWeek} from '../js/adventure_magic_star_core.js';

const magicStar=JSON.parse(readFileSync(new URL('../data/adventure/magic-star.json',import.meta.url),'utf8'));
const now=Date.parse('2026-11-14T17:00:00Z');
const active={status:'ready',isVip:true,expiresAt:'2026-12-01T00:00:00Z'};
const linkText='查看每周仙豆与法杖领取条件';
const ui={
    el:(tag,className,...children)=>({tag,className,children,dataset:{},append(...nodes){this.children.push(...nodes);}}),
    button:(label,onClick,className)=>({tag:'button',label,onClick,className})
};
function render(overrides={},panel=()=>{}) {
    return createShopMembershipSummary({now,assets:{content:{magicStar}},save:{},membership:active,...overrides},{panel},ui);
}
function assertConditionsOnly(node) {
    assert.equal(node.children.length,1,'uncertain or inactive membership must not promise a reward');
    assert.equal(node.children[0].label,linkText);
}

test('loading membership does not advertise stale VIP rewards',()=>{
    assertConditionsOnly(render({membership:{...active,status:'loading'}}));
});
test('guest sees conditions without the unused level-zero 300 reward',()=>{
    assertConditionsOnly(render({membership:{status:'guest',isVip:false}}));
});
test('level one shows 360 fairy beans and actual claim restrictions',()=>{
    const node=render();
    assert.equal(node.children[0].textContent,'魔法星1级 · 本周可领取360仙豆');
    const conditions=node.children[1].children.join('');
    assert.match(conditions,/每角色每周领取一次/);
    assert.match(conditions,/魔法星和角色等级/);
    assert.match(conditions,/每件只领一次，已拥有不重复发放/);
});
test('level ten shows the configured 1200 rather than a fixed first-tier reward',()=>{
    const node=render({membership:{...active,expiresAt:'2027-11-14T17:00:00Z'}});
    assert.equal(node.children[0].textContent,'魔法星10级 · 本周可领取1200仙豆');
});
test('current or future claim record does not promise another reward',()=>{
    for(const week of [magicStarWeek(now),magicStarWeek(now)+1]){
        const node=render({save:{magicStarClaims:{week}}});
        assert.equal(node.children[0].textContent,'魔法星1级 · 本周360仙豆已领取');
    }
    assert.match(render({save:{magicStarClaims:{week:magicStarWeek(now)-1}}}).children[0].textContent,/可领取360仙豆/);
});
test('expired membership cannot claim even if the cached VIP flag remains true',()=>{
    assertConditionsOnly(render({membership:{...active,expiresAt:'2026-11-14T17:00:00Z'}}));
});
test('missing configuration or malformed claims fall back to the conditions link',()=>{
    assertConditionsOnly(render({assets:{content:{}}}));
    assertConditionsOnly(render({save:{magicStarClaims:{week:'invalid'}}}));
    assertConditionsOnly(render({now:NaN}));
});
test('conditions button navigates only on click and never grants rewards',()=>{
    const panels=[],save={inventory:{17213:17}},before=structuredClone(save);
    const node=render({save},panel=>panels.push(panel));
    assert.deepEqual(panels,[]);
    node.children.at(-1).onClick();
    assert.deepEqual(panels,['membership']);
    assert.deepEqual(save,before);
});

for(const language of ['zh-CN','en','ja','ko'])test('membership summary respects claim state in '+language,()=>{
 const table=language==='zh-CN'?{}:parseLocaleFile(readFileSync(new URL('../data/adventure/locale/'+language+'.txt',import.meta.url),'utf8'));
 const conditions='每角色每周领取一次；法杖需达到魔法星和角色等级，每件只领一次，已拥有不重复发放。';
 const patterns=['魔法星{level}级 · 本周{amount}仙豆已领取','魔法星{level}级 · 本周可领取{amount}仙豆'];
 try{
  if(language!=='zh-CN')for(const key of [...patterns,conditions,linkText])assert.ok(table[key],key);
  setTranslator(text=>table[text]||text);
  const panels=[],translatedUi={el:(tag,className,...children)=>ui.el(tag,className,...children.map(child=>typeof child==='string'?tr(child):child)),button:(label,run,className)=>ui.button(tr(label),run,className)};
  const draw=save=>createShopMembershipSummary({now,assets:{content:{magicStar}},save,membership:active},{panel:panel=>panels.push(panel)},translatedUi);
  for(const claimed of [false,true]){
   const save={inventory:{17213:17},magicStarClaims:claimed?{week:magicStarWeek(now)}:{}},before=structuredClone(save),node=draw(save);
   assert.equal(node.children[0].textContent,fill(patterns[claimed?0:1],{level:1,amount:360}).text);
   assert.equal(node.children[1].children.join(''),tr(conditions));
   assert.equal(node.children[2].label,tr(linkText));node.children[2].onClick();assert.deepEqual(save,before);
   if(language==='en')assert.doesNotMatch(node.children[0].textContent+node.children[1].children.join(''),/[\u4e00-\u9fff]/);
  }
  assert.deepEqual(panels,['membership','membership']);
  assert.equal(draw({magicStarClaims:{week:'bad'}}).children.length,1);
 }finally{setTranslator(null);}
});
