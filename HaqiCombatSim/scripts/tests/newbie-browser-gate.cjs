#!/usr/bin/env node
'use strict';
// Real UI only: no game APIs, storage writes, resource grants, or clock overrides.
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const assert = require('node:assert/strict');
const sha256 = bytes => crypto.createHash('sha256').update(bytes).digest('hex');

// Deliberately identical to uploadRelease.mjs's published-file manifest algorithm.
function collect(directory, prefix = '') {
  return fs.readdirSync(directory, { withFileTypes: true }).sort((a,b) => a.name.localeCompare(b.name, 'en')).flatMap(entry => {
    const relative = `${prefix}${entry.name}`;
    const absolute = path.join(directory, entry.name);
    if (entry.isSymbolicLink() || entry.name.startsWith('.')) throw new Error(`Hidden file or symlink: ${relative}`);
    if (entry.isDirectory()) return collect(absolute, `${relative}/`);
    if (/\.(webp|ogg|wav)$/i.test(entry.name)) return [];
    const localeText = /^data\/adventure\/locale\/[A-Za-z0-9._-]+\.txt$/.test(relative);
    const wordLexicon = /^assets\/word_(?:zh|en|ja|ko)-[A-Za-z0-9_-]+\.txt$/.test(relative);
    if (!localeText && !wordLexicon && !/\.(html|js|css|json)$/.test(entry.name)) throw new Error(`Unsupported release file: ${relative}`);
    const bytes = fs.readFileSync(absolute);
    return [{ path:relative, bytes:bytes.length, sha256:sha256(bytes) }];
  });
}
function fingerprint(directory) { return sha256(JSON.stringify(collect(directory))).slice(0,16); }
module.exports = { collect, fingerprint };

async function main() {
  const args = {};
  for (let i=2;i<process.argv.length;i+=2) {
    const key=process.argv[i];
    if (!['--url','--local-root','--output','--playwright','--edge','--expected-hash'].includes(key) || !process.argv[i+1]) throw new Error(`Invalid argument: ${key}`);
    args[key.slice(2)] = process.argv[i+1];
  }
  const entryUrl = args.url || 'https://keepwork.com/api/raw/official/apps/MagicHaqi/release/Haqi_v1.html';
  const output = path.resolve(args.output || `tmp/newbie-gate-${new Date().toISOString().replace(/[:.]/g,'-')}`);
  fs.mkdirSync(output,{recursive:true});
  const result = {schemaVersion:1,status:'fail',startedAt:new Date().toISOString(),finishedAt:null,entryUrl,
    resourceBase:null,localRoot:args['local-root']?path.resolve(args['local-root']):null,buildFingerprint:null,
    checks:{freshCharacter:false,firstBattleVictory:false,rewardReceived:false,reloadPersisted:false},
    observations:{},evidence:[],steps:[],pageErrors:[],error:null};
  let browser, context, page;
  const stamp = (step, details={}) => { result.steps.push({at:new Date().toISOString(),step,...details}); console.log(JSON.stringify({step,...details})); };
  const save = () => fs.writeFileSync(path.join(output,'result.json'),JSON.stringify(result,null,2)+'\n');
  const shot = async name => {const file=path.join(output,name+'.png');await page.screenshot({path:file});result.evidence.push(file);};
  try {
    const {chromium}=require(args.playwright || process.env.PLAYWRIGHT_PATH || 'playwright');
    const launch={headless:true};
    if(args.edge || process.env.EDGE_PATH) launch.executablePath=args.edge||process.env.EDGE_PATH;
    else launch.channel='msedge';
    browser=await chromium.launch(launch);
    context=await browser.newContext({viewport:{width:1280,height:900},serviceWorkers:'block'});
    page=await context.newPage();page.setDefaultTimeout(5000);
    page.on('pageerror',error=>result.pageErrors.push(error.message.slice(0,500)));
    const runtimeScripts=new Map();
    page.on('response',async response=>{
      if(response.request().resourceType()==='script' && response.ok()) {
        try {runtimeScripts.set(response.url(),sha256(await response.body()));} catch {}
      }
    });
    if(result.localRoot) {
      result.buildFingerprint=fingerprint(result.localRoot);
      if(args['expected-hash']) assert.equal(result.buildFingerprint,args['expected-hash'],'Candidate fingerprint mismatch');
      const prefix=new URL('.',entryUrl).href;
      result.resourceBase=prefix;
      await context.route(prefix+'**',async route=>{
        const url=new URL(route.request().url());
        const relative=url.href.split('?')[0]===entryUrl.split('?')[0]?'Haqi.html':decodeURIComponent(url.pathname.slice(new URL(prefix).pathname.length));
        const file=path.resolve(result.localRoot,relative);
        if(!file.startsWith(result.localRoot+path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) {await route.abort();return;}
        const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.txt':'text/plain'};
        await route.fulfill({path:file,contentType:mime[path.extname(file)]||'application/octet-stream'});
      });
    }
    await page.goto(entryUrl,{waitUntil:'domcontentloaded',timeout:45000});
    const button=name=>page.getByRole('button',{name,exact:true});
    const click=async name=>{await button(name).click({timeout:45000});stamp('click',{name});};
    // These are ordinary player-facing skip controls, never timer acceleration.
    const startDeadline=Date.now()+60000;
    while(true) {
      if(await button('退出序章').isVisible()) await click('退出序章');
      if(await button('本地访客').isVisible()) {
        try {await button('本地访客').click({timeout:750});stamp('click',{name:'本地访客'});break;}
        catch(error) {if(!/Timeout/.test(error.message)) throw error;}
      }
      if(Date.now()>startDeadline) throw new Error('Fresh guest entry not reached');
      await page.waitForTimeout(200);
    }
    const characterName='门检'+Date.now().toString().slice(-6);
    await page.getByLabel('你的名字',{exact:true}).fill(characterName);
    await click('下一步 · 选择抱抱龙');
    await click('下一步 · 选择系别');
    await click('确认选择烈火 · 开始冒险');
    await button('一起出发').waitFor({state:'visible',timeout:60000});
    const wallet=async()=>page.locator('#hud .hero-currency').allTextContents().then(values=>values.map(s=>Number(s.replace(/,/g,''))));
    const hero=async()=>page.locator('#hud .hero-name').innerText();
    assert((await hero()).includes(characterName),'Created character name absent');
    assert.deepEqual(await wallet(),[0,0,0],'Fresh guest has unexpected balances');
    result.checks.freshCharacter=true;result.observations.characterName=characterName;
    await click('一起出发');
    await click('带抱抱龙去看看');
    await click('让它跟我们走');
    await click('We are friends. · 我们是朋友');
    await click('一起上场');
    await click('带它出发');
    await page.getByRole('button',{name:/^寒冰侦察兵，生命/}).waitFor({state:'visible',timeout:60000});
    const enemy=()=>page.getByRole('button',{name:/^寒冰侦察兵，生命/});
    const enemyHP=async()=>Number((await enemy().getAttribute('aria-label')).match(/生命 (\d+)/)[1]);
    const initialHP=await enemyHP();assert(initialHP>0,'Opponent must start alive');
    result.observations.battleGuidance={firstTurn:await page.locator('.opening-turn-guidance').allTextContents(),firstTurnVisible:await page.locator('.opening-turn-guidance').isVisible(),speedControlVisible:await page.locator('.battle-speed-toggle').isVisible()};
    result.observations.beforeBattle={wallet:await wallet(),enemyHP:initialHP};
    const hpSamples=[initialHP];
    for(let turn=0;turn<8;turn++) {
      if(await button('收下奖励').isVisible()) break;
      const attack=button('选择火焰爆').first();
      await attack.waitFor({state:'visible',timeout:45000});
      await attack.click();
      if(turn===0) result.observations.battleGuidance.selectedTarget=await page.locator('.battle-target-instruction').allTextContents();
      await click('对敌方施法');
      const deadline=Date.now()+45000;
      while(true) {
        const hp=await enemyHP();if(hp!==hpSamples.at(-1)) hpSamples.push(hp);
        if(await button('收下奖励').isVisible()) break;
        if(await attack.isVisible() && await attack.isEnabled()) break;
        if(Date.now()>deadline) throw new Error('Battle animation/turn did not finish');
        await page.waitForTimeout(250);
      }
    }
    await button('收下奖励').waitFor({state:'visible',timeout:45000});
    assert.equal(await enemyHP(),0,'Victory requires defeated opponent HP');
    assert(hpSamples.some(hp=>hp<initialHP),'No observed attack damage');
    assert(await page.getByText('对决胜利',{exact:true}).isVisible(),'Victory panel missing');
    result.checks.firstBattleVictory=true;result.observations.enemyHpSamples=hpSamples;
    await shot('01-victory');
    await click('收下奖励');
    await button('先去找青龙').waitFor({state:'visible',timeout:15000});
    const after=await wallet();
    assert.equal(after[0]-result.observations.beforeBattle.wallet[0],25,'First battle reward must grant exactly 25 coins');
    assert.equal(after[1],result.observations.beforeBattle.wallet[1],'Unexpected secondary currency mutation');
    result.checks.rewardReceived=true;result.observations.afterReward={wallet:after,hero:await hero()};
    await page.reload({waitUntil:'domcontentloaded',timeout:45000});
    await button('继续旅程').waitFor({state:'visible',timeout:60000});
    assert((await page.locator('body').innerText()).includes(characterName),'Saved role missing on reload');
    await click('继续旅程');
    await page.locator('#hud .hero-name').waitFor({state:'visible',timeout:45000});
    await button('先去找青龙').waitFor({state:'visible',timeout:60000});
    await click('先去找青龙');
    // A visible HUD can exist behind the loading dialog. Require real pointer
    // actionability after scene loading, not merely pre-rendered DOM balances.
    await page.locator('#hud .hero-name').click({trial:true,timeout:60000});
    assert.equal(await hero(),result.observations.afterReward.hero,'Hero changed after reload');
    assert.deepEqual(await wallet(),after,'Reward did not survive reload');
    result.checks.reloadPersisted=true;result.observations.afterReload={wallet:await wallet(),hero:await hero()};
    await shot('02-reloaded');
    result.observations.runtimeScripts=Array.from(runtimeScripts,([url,sha256])=>({url,sha256}));
    if(result.localRoot) assert.equal(fingerprint(result.localRoot),result.buildFingerprint,'Candidate changed during test');
    else {
      const runtime=result.observations.runtimeScripts.find(item=>/\/release\/[a-f0-9]{16}\//.test(item.url));
      if(runtime) {result.resourceBase=runtime.url.match(/.*\/release\/[a-f0-9]{16}\//)[0];result.buildFingerprint=runtime.url.match(/\/release\/([a-f0-9]{16})\//)[1];}
      if(args['expected-hash']) assert.equal(result.buildFingerprint,args['expected-hash'],'Remote build mismatch');
    }
    assert(Object.values(result.checks).every(Boolean));
    assert.equal(result.pageErrors.length,0,'Runtime page errors occurred');
    result.status='pass';stamp('gate-pass');
  } catch(error) {
    result.error=error.stack;process.exitCode=1;
    if(page) {try {await shot('failure');result.observations.failureVisibleText=(await page.locator('body').innerText()).slice(-2400);}catch{}}
    console.error(error.message);
  } finally {
    result.finishedAt=new Date().toISOString();save();
    if(context) await context.close();if(browser) await browser.close();
    console.log(JSON.stringify({status:result.status,buildFingerprint:result.buildFingerprint,checks:result.checks,result:path.join(output,'result.json')}));
  }
}
if(require.main===module) main().catch(error=>{console.error(error.stack);process.exitCode=1;});
