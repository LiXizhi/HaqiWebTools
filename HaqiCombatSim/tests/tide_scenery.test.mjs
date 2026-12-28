import assert from 'node:assert/strict';
import test from 'node:test';
import {tideScenery} from '../js/views/adventure/tide_scenery.js';
import {tideFinding} from '../js/views/adventure/tide_finding_art.js';
import {islands} from '../js/tide_tales_core.js';

const draw=opts=>{
    const old=globalThis.document;
    try{
        globalThis.document={
            createElementNS:(ns,name)=>{
                assert.equal(ns,'http://www.w3.org/2000/svg');
                assert.equal(name,'svg');
                return {setAttribute(k,v){this[k]=v;}};
            },
        };
        const node=tideScenery(opts);
        assert.equal(node.viewBox,'0 0 360 194');
        assert.equal(node['pointer-events'],'none');
        assert.equal(node['aria-hidden'],'true');
        assert.equal(node.focusable,'false');
        const markup=node.innerHTML;
        assert.doesNotMatch(markup,/undefined|NaN|null|~|<script|onerror|href|<image|<text|https?:|<foreignObject/i);
        assert.match(markup,/@media \(prefers-reduced-motion: no-preference\)/);
        const ids=[...markup.matchAll(/id="([^"]+)"/g)].map(m=>m[1]);
        for(const [,id] of markup.matchAll(/url\(#([^)]+)\)/g))assert.ok(ids.includes(id),id);
        return {ids,content:markup.replaceAll(/tide-\d+-/g,'@')};
    }finally{
        if(old===undefined)delete globalThis.document;
        else globalThis.document=old;
    }
};

test('the six maps have different shores, no shared paint servers and no external resources',()=>{
    const ids=new Set(),drawings=new Set();
    for(const island of islands.keys())for(const side of [0,1]){
        const a=draw({island,side}),b=draw({island,side});
        assert.equal(a.content,b.content);
        drawings.add(a.content);
        for(const id of [...a.ids,...b.ids]){
            assert.ok(!ids.has(id));
            ids.add(id);
        }
    }
    assert.equal(drawings.size,12);
});

test('a marker paints only the find made on this shore, without revealing the target or other shore',()=>{
    const pictures=new Set();
    // The art catalogue is indexed in the same order as the story. A content
    // reorder must also move the illustrations.
    const titles=[
        '大泡泡 蓝丝带 水柱 低歌声 大尾巴 白海鸥',
        '小脚印 皱信封 小呼声 红信箱 热面包 圆窗',
        '黄纸角 长尾巴 断线 斜草丛 飘羽毛 响风铃',
        '粉珍珠 心形石 花海草 咚咚声 拍手鱼 大螺号',
        '小车票 绿箱子 汽笛声 结冰窗 湿手套 小雪球',
        '金墨水 星邮票 两个名字 月光路 倒飞星 信鸽',
    ];
    for(const [island,story] of islands.entries()){
        assert.equal(story.clues.flat().map(c=>c.title).join(' '),titles[island]);
        for(const side of [0,1])for(const clue of [0,1,2]){
            const shape=tideFinding(island,side,clue);
            pictures.add(shape);
            const place=(island+clue)%3;
            const visible={island,side,found:[{place,clue}],position:place,other:place};
            const a=draw(visible).content;
            assert.ok(a.includes(shape));
            assert.equal(a,draw({...visible,goal:(clue+1)%3,peer:{found:[2]},stamp:2,choice:1}).content);
            assert.notEqual(a,draw({...visible,other:(place+1)%3}).content);
            assert.notEqual(a,draw({...visible,found:[]}).content);
        }
    }
    assert.equal(pictures.size,36);
});

test('both boats celebrate each of twelve endings and three stamps without the old map clues',()=>{
    const endings=new Set();
    for(const island of islands.keys())for(const choice of [0,1])for(const stamp of [0,1,2]){
        const opts={ending:true,island,choice,stamp};
        const shot=draw(opts).content;
        assert.equal(shot,draw({...opts,found:[{place:0,clue:2}],other:1,position:0}).content);
        endings.add(shot);
    }
    assert.equal(endings.size,36);
});

test('saved indices cannot inject markup, URLs or styles into a map',()=>{
    const poison='"><image href="//invalid" onerror="throw 1"/>';
    const fields=Object.fromEntries(['island','side','position','other','choice','stamp'].map(k=>[k,poison]));
    assert.equal(draw({...fields,found:[{place:poison,clue:poison}]}).content,draw().content);
    assert.equal(draw({...fields,ending:true}).content,draw({ending:true}).content);
});
