import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {parseLocaleFile} from '../js/locale_core.js';
import {tr,fill,setText,setTranslator} from '../js/locale_runtime.js';
import {shopOffer,shopUse} from '../js/adventure_shop_catalog_core.js';
import {foodInfo,productPrice,petParams} from '../js/adventure_pets_core.js';
import {createShopPurchase} from '../js/adventure_shop_purchase_core.js';

const source=fs.readFileSync(new URL('../js/views/adventure/view_adventure_shop.js',import.meta.url),'utf8');
const formatter=source.slice(source.indexOf('function shopText('),source.indexOf('// Layout:'));
const checkout=source.slice(source.indexOf('    function openPurchase('),source.indexOf('    function buyButton('));
function node(tag,className='',...children){
 const result={tag,className,children:[],dataset:{},attributes:{},listeners:{},isConnected:true,
  append(...nodes){this.children.push(...nodes);},insertBefore(child,before){this.children.splice(this.children.indexOf(before),0,child);},
  setAttribute(key,value){this.attributes[key]=value;},addEventListener(type,run){this.listeners[type]=run;},
  showModal(){this.open=true;},close(){this.open=false;this.listeners.close?.();},remove(){this.isConnected=false;},focus(){},closest(){return null;},querySelectorAll(){return [];},
  reportValidity(){const value=Number(this.value);return Number.isInteger(value)&&value>=1&&value<=999;},
  get textContent(){return this.text??this.children.map(child=>typeof child==='string'?child:child.textContent).join('');},
  set textContent(value){this.text=String(value);this.children=[];}
 };
 result.append(...children.map(child=>typeof child==='string'?tr(child):child));return result;
}
function descendants(root){return [root,...root.children.flatMap(child=>typeof child==='object'?descendants(child):[])];}
function setup(item,{balance=1000,purchase=async()=>true}={}){
 const root=node('main'),save={level:3,inventory:{100:balance,984:balance},pets:{}},c={items:{},balanceParams:{version:'kids'}},calls=[],panels=[];
 const context={tr,fill,setText,foodInfo,productPrice,petParams,createShopPurchase,shopUse,shopOffer,save,c,model:{},
  document:{body:root},modal:node('section'),shopRoot:root,state:{},el:node,
  button:(label,run,className)=>Object.assign(node('button',className,label),{run}),
  createCloseButton:run=>Object.assign(node('button','close-button'),{run}),
  cb:{action:action=>{calls.push(action);return purchase(action);},panel:(...args)=>panels.push(args)},
  picture:()=>node('canvas'),priceLabel:()=>node('span'),offer:product=>shopOffer(save,product,c),restoreShopPurchaseFocus(){}
 };
 vm.runInNewContext(formatter+checkout+'\nthis.openCheckout=openPurchase;',context);context.openCheckout(item);
 const dialog=root.children[0],nodes=descendants(dialog);
 return {dialog,nodes,calls,panels,quantity:nodes.find(n=>n.tag==='input'),confirm:nodes.find(n=>n.className==='primary'),total:nodes.find(n=>n.dataset.zh?.startsWith('合计 ')),error:nodes.find(n=>n.attributes.role==='status')};
}
const food={id:'food',kind:'supply',itemId:990001,level:1,name:'口粮'};
const flush=()=>new Promise(resolve=>setImmediate(resolve));
for(const language of ['zh-CN','en','ja','ko'])test(`shop checkout quantity, shortfall and retry use ${language} without changing the purchase`,async()=>{
 const table=language==='zh-CN'?{}:parseLocaleFile(fs.readFileSync(new URL(`../data/adventure/locale/${language}.txt`,import.meta.url),'utf8'));
 setTranslator(text=>table[text]||text);
 try{
  let attempts=0;const ui=setup(food,{purchase:async()=>{if(++attempts===1)throw Error('disk');return true;}});
  assert.equal(ui.quantity.attributes['aria-label'],tr('购买数量'));
  assert.equal(ui.confirm.attributes['aria-label'],fill('{v0}：确认',{v0:tr('口粮')}).text);
  assert.equal(ui.quantity.value,'1');assert.equal(ui.confirm.disabled,false);
  ui.quantity.value='3';ui.quantity.listeners.input();
  const cost=productPrice(food,{balanceParams:{version:'kids'}})*3;
  assert.equal(ui.total.textContent,fill('合计 {cost} 奇豆 · 买后剩余 {remaining}{reason}',{cost,remaining:1000-cost,reason:''}).text);
  ui.quantity.value='999';ui.quantity.listeners.input();assert.equal(ui.confirm.disabled,true);
  assert.ok(ui.total.textContent.includes(fill('还差 {count} {currency}',{count:productPrice(food,{balanceParams:{version:'kids'}})*999-1000,currency:tr('奇豆')}).text));
  ui.quantity.value='invalid';ui.quantity.listeners.input();assert.equal(ui.total.textContent,tr('请输入有效数量'));assert.equal(ui.confirm.disabled,true);
  ui.quantity.value='3';ui.quantity.listeners.input();ui.confirm.run();await flush();
  assert.equal(ui.error.textContent,tr('购买未完成，请稍后重试。'));assert.equal(ui.dialog.open,true);assert.equal(ui.confirm.disabled,false);assert.equal(ui.panels.length,0);
  ui.confirm.run();await flush();assert.equal(ui.dialog.open,false);assert.equal(ui.panels[0][0],'pet');
  assert.equal(JSON.stringify(ui.calls),JSON.stringify([{type:'buy',productId:'food',count:3},{type:'buy',productId:'food',count:3}]));
  const mount=setup({id:'mount',kind:'mount',itemId:22,currency:984,price:1500,level:1,name:'坐骑'});
  assert.equal(mount.confirm.disabled,true);
  assert.ok(mount.dialog.textContent.includes(fill('还差 {count} {currency}',{count:500,currency:tr('魔豆')}).text));
  assert.ok(mount.dialog.textContent.includes(fill('余额 {balance} {currency} · 买后剩余 {remaining}',{balance:1000,currency:tr('魔豆'),remaining:0}).text));
  const locked=setup({...food,level:4});assert.equal(locked.confirm.disabled,true);assert.ok(locked.dialog.textContent.includes(fill('{level}级解锁',{level:4}).text));
  for(const key of ['购买数量','购买未完成，请稍后重试。','请输入有效数量','每份恢复 {restore} 饱食（上限 100），补入食槽后会自动喂食','地图移动速度 +{speed}%（所有坐骑相同），价格更高不会更快','还差 {count} {currency}','合计 {cost} 奇豆 · 买后剩余 {remaining}{reason}'])if(language!=='zh-CN')assert.ok(table[key],key);
  for(const text of [ui.total.textContent,ui.error.textContent,...mount.nodes.filter(n=>n.className==='shop-item-meta'||n.className==='shop-item-warning').map(n=>n.textContent)]){
   assert.doesNotMatch(text,/\{(?:cost|count|currency|remaining|speed|restore)\}/);
   if(language==='en')assert.doesNotMatch(text,/[\u4e00-\u9fff]/);
  }
 }finally{setTranslator(null);}
});
