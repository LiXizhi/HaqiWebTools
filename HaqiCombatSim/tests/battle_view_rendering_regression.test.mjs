import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { installExpansion } from '../js/adventure_expansion_core.js';
import { installCatalogQuests } from '../js/adventure_catalog_quests_core.js';
import { installNpcCatalog } from '../js/adventure_npc_core.js';
import { installFishing } from '../js/adventure_fishing_core.js';
import * as A from '../js/adventure_core.js';
import { renderHanziForge } from '../js/hanzi/view_hanzi_forge.js';
import {renderMembership} from '../js/views/adventure/view_adventure_membership.js';
import {el} from '../js/ui/dom.js';
import { renderHanziSteleScroll } from '../js/hanzi/view_hanzi_stele_scroll.js';
import { renderArchipelagoChronicle } from '../js/views/adventure/view_archipelago_chronicle.js';
import { renderCampfireCooking } from '../js/views/adventure/view_campfire_cooking.js';
import { buildHudTrackerViewModel } from '../js/adventure/presenters/hud_view_model.js';
import { syncSpectatorBar } from '../js/views/adventure/view_open_ring.js';

const read = file => JSON.parse(fs.readFileSync(new URL('../' + file, import.meta.url), 'utf8'));

function setupContent() {
    const cards = read('data/kids/cards.json');
    const charms = read('data/kids/charms.json');
    const names = read('data/kids/card_names.json');
    const { content } = installExpansion(
        read('data/adventure/chapter.json'),
        read('data/adventure/combat.json'),
        read('data/adventure/pets.json'),
        read('data/adventure/shop-candidates.json'),
        cards,
        charms,
        names,
    );
    installCatalogQuests(content, read('data/adventure/quest-runtime.json'));
    installNpcCatalog(content, read('data/adventure/npc-catalog.json'));
    installFishing(content, read('data/adventure/fishing.json'));
    return content;
}

const content = setupContent();

function createFakeDom() {
    class FakeNode {
        constructor(tag, text = '') {
            this.tagName = tag ? tag.toUpperCase() : '#TEXT';
            this.nodeType = tag ? 1 : 3;
            this.className = '';
            this.children = [];
            this.childNodes = this.children;
            this.attrs = {};
            this.dataset = {};
            this.style = {};
            this._text = text;
            this.classList = {
                add: (...names) => {
                    const set = new Set((this.className || '').split(/\s+/).filter(Boolean));
                    for (const n of names) set.add(n);
                    this.className = [...set].join(' ');
                },
                contains: name => (this.className || '').split(/\s+/).includes(name),
                toggle: (name, force) => {
                    const set = new Set((this.className || '').split(/\s+/).filter(Boolean));
                    const on = force === undefined ? !set.has(name) : !!force;
                    if (on) set.add(name);
                    else set.delete(name);
                    this.className = [...set].join(' ');
                },
            };
        }
        get textContent() {
            if (this.nodeType === 3) return this._text;
            if (!this.children.length) return this._text;
            return this.children.map(c => (typeof c === 'string' ? c : c.textContent)).join('');
        }
        set textContent(value) {
            this.children = [];
            this.childNodes = this.children;
            this._text = value === null || value === undefined ? '' : String(value);
        }
        addEventListener() {}
        getContext() { return {}; }
        closest(sel) { return sel === '.modal' ? this : null; }
        setAttribute(k, v) { this.attrs[k] = String(v); }
        getAttribute(k) { return this.attrs[k] ?? null; }
        append(...items) {
            for (const item of items) {
                if (item === null || item === undefined) continue;
                this.children.push(typeof item === 'string' ? new FakeNode(null, item) : item);
            }
        }
        replaceChildren(...items) {
            this.children = [];
            this.childNodes = this.children;
            this._text = '';
            this.append(...items);
        }
        querySelector(sel) {
            return this.querySelectorAll(sel)[0] || null;
        }
        querySelectorAll(sel) {
            const out = [];
            const match = node => {
                if (node.nodeType !== 1) return false;
                if (sel.startsWith('.')) return node.classList.contains(sel.slice(1));
                return node.tagName.toLowerCase() === sel.toLowerCase();
            };
            const walk = node => {
                for (const c of node.children) {
                    if (match(c)) out.push(c);
                    walk(c);
                }
            };
            walk(this);
            return out;
        }
    }
    const head = new FakeNode('head');
    const doc = {
        head,
        createElement: tag => new FakeNode(tag),
        createTextNode: text => new FakeNode(null, text),
        createElementNS: (_ns, tag) => new FakeNode(tag),
        getElementById: () => null,
        documentElement: { lang: 'zh-CN' },
    };
    return { doc, FakeNode, root: new FakeNode('div') };
}

function withFakeDom(fn) {
    const prevDoc = globalThis.document;
    const prevNode = globalThis.Node;
    const { doc, FakeNode, root } = createFakeDom();
    globalThis.document = doc;
    globalThis.Node = FakeNode;
    try {
        return fn({ doc, root });
    } finally {
        globalThis.document = prevDoc;
        globalThis.Node = prevNode;
    }
}

function assertCleanModal(root, name) {
    const header = root.querySelector('.modal-header');
    assert.ok(header, `${name} should render .modal-header`);
    const h2 = header.querySelector('h2');
    assert.ok(h2 && h2.textContent.trim().length > 0, `${name} should render a real <h2> title`);
    const closeBtn = header.querySelector('.close-button');
    assert.ok(closeBtn, `${name} should render a real .close-button inside .modal-header`);
    const allText = root.textContent;
    assert.equal(allText.includes('[object '), false, `${name} must not contain serialized [object ...] text, got: ${allText.slice(0, 240)}`);
}

test('New modal views render real headings, close buttons, and zero [object ...] serialization bugs across all tabs', () => {
    const save = A.createAdventure(content, { name: '渲染测试', school: 'fire', seed: 77 });
    save.zone = 'tide';
    save.islandPuzzles = { solved: { 'forge-ming': true } };
    save.hanziSeal = 'ming';
    save.campfireBuff = { id: 'herbal-tea', remainingBattles: 3 };
    const assets = { content };

    withFakeDom(({ root }) => {
        // 1. Hanzi Forge: bench tab + codex tab
        renderHanziForge(root, { save, assets }, { close: () => {}, getSave: () => save });
        assertCleanModal(root, 'view_hanzi_forge (bench)');
        const forgeTabs = root.querySelectorAll('.hanzi-forge-tabs')[0]?.querySelectorAll('button') || [];
        assert.ok(forgeTabs.length >= 2);
        forgeTabs[1].onclick();
        assertCleanModal(root, 'view_hanzi_forge (codex)');
        assert.ok(root.textContent.includes('明·光华战印'), 'Hanzi Forge codex should render equipped seal name');

        // 2. Hanzi Stele Scroll
        renderHanziSteleScroll(root, { save, assets }, { close: () => {} });
        assertCleanModal(root, 'view_hanzi_stele_scroll');

        // 3. Archipelago Chronicle: all 4 tabs
        for (const tab of ['daily', 'trilogy', 'earth', 'honors']) {
            renderArchipelagoChronicle(root, { save, assets, initialTab: tab, initialIslandId: 'tide' }, { close: () => {}, getSave: () => save });
            assertCleanModal(root, `view_archipelago_chronicle (${tab})`);
        }

        // 4. Campfire Cooking: cook tab + fishing album tab
        for (const tab of ['cook', 'album']) {
            renderCampfireCooking(root, { save, assets, initialTab: tab }, { close: () => {}, getSave: () => save });
            assertCleanModal(root, `view_campfire_cooking (${tab})`);
        }
        assert.ok(root.textContent.includes('胖乎乎水母'), 'Fishing album tab should render fish species names');
    });
});

test('HUD surfaces Campfire Cooking and Archipelago Chronicle on non-camp islands even if camp openingJourney is unfinished', () => {
    const save = A.createAdventure(content, { name: '跨岛旅人', school: 'fire', seed: 88 });
    save.openingJourney = { version: 1, phase: 'offer' };
    save.zone = 'camp';
    const campVm = buildHudTrackerViewModel({ save, assets: { content } });
    assert.equal(campVm.campfireSummary, null);
    assert.equal(campVm.chronicleSummary, null);

    save.zone = 'tide';
    const tideVm = buildHudTrackerViewModel({ save, assets: { content } });
    assert.ok(tideVm.campfireSummary, 'campfireSummary should appear on Tide Island');
    assert.ok(tideVm.chronicleSummary, 'chronicleSummary should appear on Tide Island');
    assert.equal(tideVm.chronicleSummary.isTrilogy, true);
});

test('membership renders actual experience multipliers and inactive zero-star rewards from original config',()=>{
 const config=read('data/adventure/magic-star.json'),before=structuredClone(config);
 const c={...content,magicStar:config};
 const now=Date.parse('2026-11-30T00:00:00Z');
 const button=(label,click,cls='')=>{const node=el('button',cls,...(Array.isArray(label)?label:[label]));node.onclick=click;return node;};
 for(const [membership,level] of [[{status:'ready',isVip:false},0],[{status:'ready',isVip:true},1],[{status:'ready',isVip:true,expiresAt:'2027-12-01T00:00:00Z'},10]])withFakeDom(({root})=>{
  const model={assets:{content:c,draw:()=>{}},save:A.createAdventure(c),membership,now};
  renderMembership(root,model,{action:()=>{}},{el,button});
  const rows=root.querySelector('tbody').children;
  assert.deepEqual(rows[0].children.map(node=>node.textContent),['0级','0%','0%','0%','0%','0%','0%','100%']);
  assert.equal(rows[1].children.at(-1).textContent,'155%');assert.equal(rows[10].children.at(-1).textContent,'200%');
  assert.equal(rows[level].getAttribute('aria-current'),'true');
  assert.ok(root.querySelectorAll('th').some(node=>node.textContent==='经验倍率'));
  assert.ok(!root.textContent.includes('经验加成暂未开放'));
  root.querySelector('.magic-star-tabs').children[3].onclick();
  const weekly=root.querySelector('.magic-star-weekly-list');assert.equal(weekly.children[0].textContent,'0 级0 仙豆');
  assert.ok(root.textContent.includes('当前等级每周可领取 '+(level?config.levels[level].weekly_money:0)+' 仙豆'));
 });
 assert.deepEqual(config,before,'presentation does not mutate original config');
});

test('AI 观战按钮保留回车和空格的原生操作，Tab 和移动键仍可传递', () => {
    withFakeDom(({ root }) => {
        syncSpectatorBar(root, {ringId:'camp', turn:1, joinable:true}, {});
        const bar = root.querySelector('.ai-ring-watch');
        const target = bar.querySelector('button');
        assert.equal(target.textContent, '喝彩');
        for (const handler of [bar.onkeydown, bar.onkeyup]) {
            for (const key of ['Enter', ' ', 'Tab', 'ArrowRight']) {
                let stopped = false;
                handler?.({target, key, stopPropagation:() => { stopped = true; }});
                assert.equal(stopped, key === 'Enter' || key === ' ', key);
            }
        }
    });
});

test('AI 新回合保留观战按钮焦点，帮忙使用当前回合', () => {
    withFakeDom(({ root }) => {
        const asked = [];
        const cb = {help:(model,action) => asked.push([model.turn,action])};
        const model = {ringId:'camp', turn:2, joinable:true};
        syncSpectatorBar(root, model, cb);
        const bar = root.querySelector('.ai-ring-watch');
        bar.replaceWith = next => root.replaceChildren(next);
        const [cheer, help] = bar.querySelectorAll('button');
        syncSpectatorBar(root, {...model, turn:3}, cb);
        const buttons = root.querySelector('.ai-ring-watch').querySelectorAll('button');
        assert.equal(buttons[0], cheer);
        assert.equal(buttons[1], help);
        help.onclick();
        assert.deepEqual(asked, [[3, 'ask']]);
    });
});

test('横屏 AI 手牌保留第六个目标和关闭操作，在线手牌沿用原布局', () => {
    for (const helping of [true, false]) withFakeDom(({root}) => {
        const options = ['火', '冰', '盾', '光', '雨', '治疗'];
        const model = {ringId:helping ? 'camp' : undefined, helping, turn:2, title:'切磋', options};
        const events = [];
        const cb = {
            help:(_, action) => events.push(['ai', action]),
            act:(_, action) => events.push(['live', action]),
        };
        syncSpectatorBar(root, model, cb);
        const bar = root.querySelector('.live-ring-watch');
        assert.equal(bar.classList.contains('is-ai-help'), helping);
        assert.equal(bar.classList.contains('is-ai-hand'), helping);
        const cards = bar.querySelector('.live-ring-options').querySelectorAll('button');
        assert.deepEqual(cards.map(b => b.textContent), options);
        cards.at(-1).onclick();
        bar.querySelector('.close-button').onclick();
        assert.deepEqual(events, helping ? [['ai', 6], ['ai', 'leave']] : [['live', 6], ['live', 'close']]);
    });
});

test('AI 选牌确认保留任务栏布局，收起选项后仍可结束帮忙', () => {
    withFakeDom(({root}) => {
        const events = [];
        const model = {ringId:'camp', helping:true, turn:3, title:'切磋', options:[], hint:'生灵光弧 → 烈火侦察兵（已选）'};
        syncSpectatorBar(root, model, {help:(_,action) => events.push(action)});
        const bar = root.querySelector('.is-ai-help');
        assert.ok(bar);
        assert.ok(!bar.classList.contains('is-ai-hand'));
        assert.equal(bar.querySelectorAll('button').length, 1);
        bar.querySelector('.close-button').onclick();
        assert.deepEqual(events,['leave']);
    });
});

test('求助指向同名盾牌的正确目标，未替玩家按下，仍能改选',()=>{
    withFakeDom(({root})=>{
        const events=[];
        const model={ringId:'camp',helping:true,turn:2,title:'晴川 · AI 切磋',lang:'en',
            options:['结界守护 → 晴川','结界守护 → 小葵'],
            shieldRequest:{name:'小葵',text:'Shield me!',hint:'用盾保护我！',index:2}};
        syncSpectatorBar(root,model,{help:(_,action)=>events.push(action)});
        const request=root.querySelector('.ai-shield-request');
        assert.match(request.textContent,/小葵.*Shield me!.*用盾保护我！/);
        assert.equal(request.querySelector('b').lang,'en');
        const cards=root.querySelector('.live-ring-options').querySelectorAll('button');
        assert.deepEqual(cards.map(b=>b.classList.contains('primary')),[false,true]);
        assert.equal(cards[1].getAttribute('aria-describedby'),request.id);
        assert.equal(cards[1].getAttribute('aria-pressed'),'false');
        assert.deepEqual(events,[]);
        cards[0].onclick();
        assert.deepEqual(events,[1]);
    });
});
