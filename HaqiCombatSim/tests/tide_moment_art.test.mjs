import assert from 'node:assert/strict';
import test from 'node:test';
import {moments} from '../js/tide_moment_tales_core.js';
import {momentIcon} from '../js/views/adventure/tide_moment_art.js';

function render(island,kind,k){
    const doc=globalThis.document;
    try{
        globalThis.document={
            createElementNS(ns,tag){
                assert.equal(ns,'http://www.w3.org/2000/svg');
                assert.equal(tag,'svg');
                return {innerHTML:'',setAttribute(name,value){this[name]=value;}};
            },
        };
        const node=momentIcon(island,kind,k);
        assert.equal(node.width,'24');
        assert.equal(node.height,'24');
        assert.equal(node.viewBox,'-12 -12 24 24');
        assert.equal(node.class,'tp-moment-icon');
        assert.equal(node['pointer-events'],'none');
        assert.equal(node.focusable,'false');
        assert.equal(node['aria-hidden'],'true');
        return node.innerHTML;
    }finally{
        if(doc===undefined)delete globalThis.document;
        else globalThis.document=doc;
    }
}

test('all 36 journal choices have distinct, stable, self-contained illustrations',()=>{
    // The renderer is indexed, so a change in story order needs a visual review.
    assert.deepEqual(moments.map(m=>[...m.sounds,...m.signs].map(item=>item.zh).join(' ')),[
        '扑通声 口哨声 钟声 彩虹 小雨 粉云',
        '虫鸣 蛙叫声 树叶声 弯月 薄雾 小蝙蝠',
        '嗡嗡声 鸟叫声 喷嚏声 蝴蝶 白云 一束光',
        '咔嗒声 噗的一声 笑声 蓝光 小螃蟹 银色沙子',
        '脚步声 狗叫声 关门声 大雪花 红霞 一团白汽',
        '回声 笛声 滴答声 紫云 绿光 一片雾',
    ]);
    const arts=new Set();
    for(const [i,m] of moments.entries())for(const kind of ['sounds','signs']){
        assert.equal(m[kind].length,3);
        for(const [k,{zh}] of m[kind].entries()){
            const drawing=render(i,kind,k);
            assert.match(drawing,/<(?:path|ellipse|rect)\b/,zh);
            assert.doesNotMatch(drawing,/<(?!\/?(?:g|path|ellipse|rect)\b)|undefined|NaN|\b(?:id|style|href|on\w+)=|url\(|https?:/i,zh);
            assert.equal(drawing,render(i,kind,k),zh);
            assert.ok(!arts.has(drawing),zh);
            arts.add(drawing);
        }
    }
    assert.equal(arts.size,36);
});

test('invalid indices and unsupported categories leave a blank decorative node',()=>{
    for(const arg of [-1,3.5,6,'0',null,NaN,{},['0'],'"><script>']){
        assert.equal(render(arg,'signs',0),'');
        assert.equal(render(0,'sounds',arg),'');
    }
    assert.equal(render(0,'sounds',3),'');
    for(const kind of ['__proto__','constructor',null,'sound',['signs'],'"><image>']){
        assert.equal(render(0,kind,0),'');
    }
});
