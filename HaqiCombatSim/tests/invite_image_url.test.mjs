import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {setImmediate as settle} from 'node:timers/promises';
import {inviteImageUrl} from '../js/invite_image_url.js';
import {assetMode,assetUrl} from '../js/adventure_media_core.js';
import {loadResources} from '../js/adventure_assets.js';
import {applyUiIcon} from '../js/adventure_ui_art.js';
import {loadJourneyArtwork} from '../js/loading_art.js';
import {createBattleScenery} from '../js/battle_scenery.js';
import {HeroRenderer} from '../js/hero_renderer.js';

const read=file=>JSON.parse(readFileSync(new URL('../data/adventure/'+file+'.json',import.meta.url)));
const tag=content=>({querySelector:selector=>selector==='meta[name="haqi-invite-images"]'?{content}:null});
const localPath=url=>'/__invite/images'+new URL(url).pathname;
function globals(t,values){
    for(const [name,value] of Object.entries(values)){
        const original=Object.getOwnPropertyDescriptor(globalThis,name);
        Object.defineProperty(globalThis,name,{value,writable:true,configurable:true});
        t.after(()=>{if(original)Object.defineProperty(globalThis,name,original);else delete globalThis[name];});
    }
}

test('only the verified invite document routes permanent game WebPs; validation and asset identity stay unchanged',t=>{
    const cdn='https://cdn.keepwork.com/haqi/a.webp';
    globals(t,{document:{},location:{hostname:'localhost',search:'?haqi-invite-images=verified-v1'}});
    assert.equal(inviteImageUrl(cdn),cdn);
    document.head=tag('verified-v2');
    assert.equal(inviteImageUrl(cdn),cdn);
    document.head=tag('verified-v1');
    assert.equal(inviteImageUrl(cdn),'/__invite/images/haqi/a.webp');
    location.search='?assets=local';
    assert.equal(inviteImageUrl(cdn),cdn);
    location.search='';
    const sheet=read('media').entries.sprites;
    assert.equal(assetMode('localhost'),'cdn');
    assert.equal(assetUrl(sheet),sheet.cdn);
    assert.equal(inviteImageUrl(assetUrl(sheet,'local')),sheet.local);
    assert.throws(()=>assetUrl({...sheet,cdn:cdn+'?private'}));
    for(const other of [undefined,null,'blob:'+cdn,'data:image/webp;base64,dGVzdA==',sheet.local,
        cdn+'?token=hidden',cdn+'#v',cdn.replace('haqi','users/id'),cdn.replace('haqi','sdk'),
        cdn.replace('haqi','haqi/..'),cdn.replace('haqi','haqi/%2e%2e'),cdn.replace('https:','http:'),
        cdn.replace('.com','.com.invalid'),cdn.replace('cdn.','user@cdn.'),cdn.replace('.webp','.ogg')]){
        assert.equal(inviteImageUrl(other),other);
    }
});

test('a fresh verified startup uses the real manifests and routes image loads and styles, including lazy and battle assets',async t=>{
    const requests=[],sheets=new Map(),styles=new Map();
    function register(row){
        if(!row||typeof row!=='object')return;
        if(row.cdn&&row.local?.endsWith('.webp'))sheets.set(localPath(row.cdn),row);
        for(const child of Object.values(row))register(child);
    }
    globals(t,{
        location:{hostname:'play.example',search:''},
        document:{
            baseURI:'https://play.example/Haqi.html',
            head:{...tag('verified-v1'),append:style=>styles.set(style.id,style.textContent)},
            documentElement:{classList:{add(){}}},getElementById:()=>null,
            createElement:name=>name==='canvas'?{
                toDataURL:()=>'data:image/png;base64,AA==',
                getContext:()=>({drawImage(){},getImageData:(_x,_y,w,h)=>({data:new Uint8ClampedArray(w*h*4).fill(255)})}),
            }:{},
        },
        fetch:async url=>{
            const file=new URL(url,new URL('../',import.meta.url));
            assert.ok(file.href.startsWith(new URL('../data/',import.meta.url).href));
            const json=JSON.parse(readFileSync(file));
            register(json);
            return {ok:true,json:async()=>json};
        },
        Image:class{
            set src(url){
                requests.push(url);
                const row=sheets.get(url);
                this.naturalWidth=this.width=row?.width||1;
                this.naturalHeight=this.height=row?.height||1;
                queueMicrotask(()=>row?this.onload():this.onerror());
            }
        },
    });
    const assets=await loadResources();
    assert.equal(assets.mode,'cdn');
    assert.equal(assets.media.entries.sprites.cdn,read('media').entries.sprites.cdn);
    assert.equal((await assets.hero.ensure({gender:'male'})).fallback,false);
    assert.equal(await loadJourneyArtwork(),localPath(read('loading-art').cdn));
    await assets.environmentArt.ensure('campTrees');
    await assets.ensureImage('pet:dragon_green');
    const scenery=createBattleScenery();
    scenery.getDisk();
    await settle();
    assert.ok(scenery.getDisk());
    const hero=read('hero-art'),ui=read('ui-art'),button={style:{},children:[]};
    assert.ok(applyUiIcon(button,ui,'map','cdn'));
    assert.ok(button.style.backgroundImage.includes(localPath(ui.cdn)));
    assert.ok(applyUiIcon(button,ui,'map','local'));
    assert.ok(button.style.backgroundImage.includes(ui.local));
    for(const id of ['storybook-atlas','forest-ui-art','map-ui-art']){
        assert.ok(styles.get(id)?.includes('https://play.example/__invite/images/'),id);
        assert.ok(!styles.get(id).includes('cdn.keepwork.com'));
    }
    for(const row of [assets.media.entries.sprites,hero.bodies['male-walk'].walk,hero.heads['elf-girl'],
        ui,read('school-icons'),read('card-frames').entries.fire,read('environment-art').atlases.campTrees,
        assets.content.pets.dragon_green.art,read('battle-scenery').assets['disk-a']]){
        assert.ok(requests.includes(localPath(row.cdn)),row.cdn);
    }
    assert.deepEqual(requests.filter(url=>!sheets.has(url)),[]);
});

test('a custom photo head always verifies the original URL, even if it resembles a static atlas',async t=>{
    const hero=new HeroRenderer({},{}),requests=[];
    globals(t,{document:{head:tag('verified-v1')},fetch:async url=>{requests.push(url);return {ok:false};}});
    const head={id:'private',cdn:'https://cdn.keepwork.com/haqi/my-avatar.webp'};
    hero.customHeads.set(head.id,head);
    await assert.rejects(hero.image('head:private',head),/图片加载失败/);
    assert.deepEqual(requests,[head.cdn]);
});
