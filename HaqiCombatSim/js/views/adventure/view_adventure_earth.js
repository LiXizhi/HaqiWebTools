import {inviteImageUrl} from '../../invite_image_url.js';
import {heroPortrait} from '../../hero_renderer.js';
import {npcCharacter} from '../../adventure_city_people_core.js';
import {createCloseButton,createMapHeader} from '../../ui/controls.js';
import {earthRules,wrapLongitude} from '../../adventure_earth_core.js';
import {layoutEarthAtlasMarkers,layoutEarthAtlasNames,pickEarthAtlasMarker} from '../../earth_atlas_layout_core.js';
import {tr,setText,fill} from '../../locale_runtime.js';
import {loadHaqiAtlas} from '../../haqi_atlas_data.js';
import {assetUrl} from '../../adventure_media_core.js';
import {atlasPortalSize} from '../../haqi_atlas_core.js';
const el=(tag,text,className)=>{const e=document.createElement(tag);if(text)setText(e,text);if(className)e.className=className;return e;};
function shell(root,title,close,switchWorld){root.replaceChildren();root.className='overlay visible';const modal=el('section',null,'modal earth-modal atlas-map-modal'),header=createMapHeader(title,'earth',switchWorld,close),body=el('div',null,'modal-body');modal.setAttribute('role','dialog');modal.setAttribute('aria-modal','true');modal.setAttribute('aria-label',tr(title));modal.append(header,body);root.append(modal);return body;}
function loadingProgress(parent){
    const box=el('div',null,'earth-loading-progress'),label=el('span'),bar=el('progress');
    bar.max=6;bar.setAttribute('aria-label',tr('地图加载进度'));box.append(label,bar);parent.append(box);box.hidden=true;
    return {hide(){box.hidden=true;},update({message,done,total=6}){box.hidden=false;setText(label,message);bar.max=total;if(Number.isFinite(done))bar.value=done;else bar.removeAttribute('value');}};
}
function button(text,fn,className='secondary'){const b=el('button',text,className);b.type='button';b.onclick=fn;return b;}
export function renderEarthAtlas(root,model,cb){
    const body=shell(root,'现实世界地图',cb.close,cb.switchWorld),map=el('div',null,'earth-map-stage'),bar=el('div',null,'earth-map-zoom'),status=el('p',null,'earth-map-status'),canvas=el('canvas',null,'earth-atlas');canvas.width=900;canvas.height=470;canvas.tabIndex=0;canvas.setAttribute('aria-label',tr('地球地图，点击地点查看并传送，使用方向键移动，加减号缩放'));canvas.title=model.geography?.attribution||'';
    const progress=loadingProgress(body);
    const popup=el('div',null,'earth-map-place'),detail=el('strong',''),enter=button('传送过去',()=>travelTo(selected));enter.className='primary';enter.disabled=true;popup.hidden=true;popup.append(detail,enter);status.hidden=true;status.setAttribute('role','status');
    if(cb.localMap)root.querySelector('.map-heading').prepend(button(cb.localMapLabel||'返回当前城市地图',cb.localMap,'secondary map-view-toggle'));
    let center=model.focus?.portalFocus?{lon:0,lat:12.5}:model.focus||model.current||{lon:114.0579,lat:22.5431},span=model.focus?.portalFocus?360:model.focus?1:360,selected=model.focus?.portalFocus?null:model.focus||null,layers=[],cities=[],disposed=false,drag=null,revision=0;
    let places=model.places||{recent:null,favorites:[]},adding=false,saving=false,travelBusy=false;
    const savedTravelButtons=[];
    function travelTo(place){if(place&&!disposed&&!travelBusy&&!adding&&!saving)cb.travel(place);}
    function setTravelBusy(value){travelBusy=value;enter.disabled=value||!selected;add.disabled=value||saving;for(const node of [...savedTravelButtons,...bar.children])node.disabled=value;canvas.setAttribute('aria-disabled',String(value));updateDirectoryLock();}
    const savedLayer=el('div',null,'earth-saved-places'),tools=el('div',null,'earth-map-tools'),savedList=el('div',null,'earth-saved-list'),hint=el('span',''),savedMarkers=[];
    hint.setAttribute('role','status');
    const add=button('收藏地点',()=>{if(travelBusy||saving||disposed)return;adding=!adding;selected=null;popup.hidden=true;enter.disabled=true;updateMode();directorySelection();draw();});
    function updateMode(){setText(add,adding?'取消收藏':'收藏地点');add.setAttribute('aria-pressed',String(adding));setText(hint,adding?'点击地图标记收藏地点，拖动可移动地图。':'');canvas.style.cursor=adding?'crosshair':'grab';updateDirectoryLock();}
    async function changePlace(action){if(saving||travelBusy||disposed)return;saving=true;add.disabled=true;updateDirectoryLock();try{places=await action();if(disposed)return;adding=false;updateMode();rebuildPlaces();draw();}catch(e){if(!disposed)setText(hint,'本机地图收藏保存失败，请重试');}finally{saving=false;add.disabled=travelBusy||disposed;updateDirectoryLock();}}
    function rebuildPlaces(){savedLayer.replaceChildren();savedList.replaceChildren();savedMarkers.length=0;savedTravelButtons.length=0;
        for(const [place,recent] of [...(places.recent?[[places.recent,true]]:[]),...(places.favorites||[]).map(p=>[p,false])]){
            const label=recent?fill('最近访问：{name}',{name:place.name}).text:fill('收藏：{name}',{name:place.name}).text;
            const node=button('',()=>travelTo(place));node.disabled=travelBusy;savedTravelButtons.push(node);node.className='earth-saved-marker'+(recent?' recent':'');node.title=label;node.setAttribute('aria-label',label);
            const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('aria-hidden','true');const star=document.createElementNS('http://www.w3.org/2000/svg','path');star.setAttribute('d','M12 2 15 8.5 22 9.5 17 14.5 18.2 22 12 18.5 5.8 22 7 14.5 2 9.5 9 8.5Z');svg.append(star);node.append(svg);savedLayer.append(node);savedMarkers.push({place,node});
            const row=el('div',null,'earth-saved-row'),travel=button(label,()=>travelTo(place));travel.disabled=travelBusy;savedTravelButtons.push(travel);row.append(travel);
            if(!recent&&cb.removeFavorite){const remove=button('取消收藏',()=>void changePlace(()=>cb.removeFavorite(place.id)));remove.setAttribute('aria-label',fill('取消收藏：{name}',{name:place.name}).text);row.append(remove);}savedList.append(row);
        }
    }
    if(cb.addFavorite){tools.append(add,hint);body.append(tools);}rebuildPlaces();
    const vortexLayer=el('div',null,'earth-atlas-vortices'),vortices=[];
    const c=canvas.getContext('2d'),height=()=>Math.min(180,span*canvas.height/canvas.width);
    c.imageSmoothingEnabled=false;
    const rules={...earthRules(),...model.rules},pickRadius=rules.mapCityPickRadius;
    let markers=[];
    const directory=el('details',null,'earth-place-directory'),directoryTitle=el('summary'),searchLabel=el('label','查找当前视野的地点'),search=el('input',null,'earth-place-search'),results=el('div',null,'earth-place-results'),resultCount=el('p',null,'muted'),pages=el('div',null,'earth-place-pages');
    search.type='search';search.maxLength=80;search.setAttribute('aria-label',tr('查找当前视野的地点'));searchLabel.append(search);resultCount.setAttribute('role','status');
    const previousPage=button('上一页',()=>changePage(-1)),nextPage=button('下一页',()=>changePage(1));pages.append(previousPage,nextPage);
    directory.append(directoryTitle,el('p','输入地点名称查找，选中后再确认传送。','muted'),searchLabel,resultCount,results,pages);
    let directoryPage=0,directoryRows=[],directoryButtons=[],directoryMatches=[];
    function updateDirectoryLock(){const locked=travelBusy||adding||saving||disposed;search.disabled=locked;for(const {node} of directoryButtons)node.disabled=locked;previousPage.disabled=locked||directoryPage===0;nextPage.disabled=locked||(directoryPage+1)*24>=directoryMatches.length;}
    function placeKey(p){return `${p.lon}:${p.lat}:${p.name}`;}
    function directorySelection(){for(const {node,place} of directoryButtons)node.setAttribute('aria-pressed',String(!!selected&&placeKey(place)===placeKey(selected)));}
    function changePage(delta){if(travelBusy||adding||saving||disposed)return;directoryPage=Math.max(0,Math.min(Math.ceil(directoryMatches.length/24)-1,directoryPage+delta));renderDirectory({focusFirst:true});}
    function renderDirectory({focusFirst=false}={}){
        const focused=directoryButtons.find(({node})=>node===results.ownerDocument?.activeElement)?.place;
        const query=String(search.value||'').trim().toLocaleLowerCase();directoryMatches=directoryRows.filter(p=>`${p.name} ${tr(p.name)}`.toLocaleLowerCase().includes(query));directoryPage=Math.min(directoryPage,Math.max(0,Math.ceil(directoryMatches.length/24)-1));
        setText(directoryTitle,fill('当前视野的地点（{count}）',{count:directoryRows.length}).text);results.replaceChildren();directoryButtons=[];
        const first=directoryPage*24,last=Math.min(first+24,directoryMatches.length);
        setText(resultCount,directoryMatches.length?fill('找到 {count} 个地点，显示 {first}—{last}',{count:directoryMatches.length,first:first+1,last}).text:'没有找到这个地点。试试其他名称，或移动地图。');
        for(const place of directoryMatches.slice(first,last)){const node=button(place.name,()=>{if(travelBusy||adding||saving||disposed)return;choose(place);showStatus(fill('已选中：{name}。确认后传送。',{name:tr(place.name)}).text);enter.focus?.();});node.className='secondary earth-place-choice';node.title=fill('经度 {lon}，纬度 {lat}',{lon:place.lon.toFixed(3),lat:place.lat.toFixed(3)}).text;directoryButtons.push({node,place});results.append(node);}
        pages.hidden=directoryMatches.length<=24;directorySelection();updateDirectoryLock();
        if(!search.disabled&&(focusFirst||focused)){
            const target=focusFirst?directoryButtons[0]?.node:directoryButtons.find(({place})=>placeKey(place)===placeKey(focused))?.node;
            (target||search).focus?.({preventScroll:!focusFirst});
        }
    }
    function rebuildDirectory(){const seen=new Set();directoryRows=[...(model.index?.hotspots||[]),...cities].filter(p=>{if(!Number.isFinite(p.lon)||!Number.isFinite(p.lat)||Math.abs(p.lat)>90||Math.abs(p.lat-center.lat)>height()/2||Math.abs(wrapLongitude(p.lon-center.lon))>span/2)return false;const key=placeKey(p);if(seen.has(key))return false;seen.add(key);return true;});renderDirectory();}
    search.oninput=()=>{if(travelBusy||adding||saving||disposed)return;directoryPage=0;renderDirectory();};
    function constrainLatitude(lat){const bounds=model.geography?.overview.bounds||{south:-60,north:85},half=height()/2;return height()>=bounds.north-bounds.south?(bounds.north+bounds.south)/2:Math.max(bounds.south+half,Math.min(bounds.north-half,lat));}
    center={...center,lat:constrainLatitude(center.lat)};
    const point=(lon,lat)=>({x:(wrapLongitude(lon-center.lon)/span+.5)*canvas.width,y:(.5-(lat-center.lat)/height())*canvas.height});
    function draw(){if(disposed)return;c.fillStyle=model.geography?.overview.ocean||'#798780';c.fillRect(0,0,canvas.width,canvas.height);
        const overview=model.overview,b=model.geography?.overview.bounds;
        if(overview?.image?.width&&b)for(const turn of [-360,0,360]){const west=(b.west-center.lon+turn)/span*canvas.width+canvas.width/2,top=(.5-(b.north-center.lat)/height())*canvas.height;c.drawImage(overview.image,west,top,(b.east-b.west)/span*canvas.width,(b.north-b.south)/height()*canvas.height);}
        // Keep country colors/borders visible at every zoom; terrain tiles remain for city maps and travel safety.
        if(model.geography?.overview.style!=='political')for(const tile of layers){const west=point(tile.west,tile.north);if(tile.image?.width)c.drawImage(tile.image,west.x,west.y,2/span*canvas.width,2/height()*canvas.height);}
        c.strokeStyle='#ffffff22';c.lineWidth=1;for(let i=1;i<6;i++){c.beginPath();c.moveTo(i*150,0);c.lineTo(i*150,470);c.stroke();}
        const rect=canvas.getBoundingClientRect(),width=rect.width||900,screenHeight=rect.height||470,sx=900/width,sy=470/screenHeight;
        c.font=`${13*sy}px sans-serif`;
        markers=layoutEarthAtlasNames(layoutEarthAtlasMarkers([...(model.index?.hotspots||[]),...cities],{width,height:screenHeight,center,span,latSpan:height()},rules,model.index?.regions,selected),width,screenHeight,name=>(c.measureText(tr(name))?.width||tr(name).length*13*sx)/sx,[{x:width-120,y:0,w:120,h:60}]);
        for(const p of markers){c.fillStyle=p.story?'#efbd4b':'#fff3d6';c.beginPath();c.ellipse(p.x*sx,p.y*sy,p.radius*sx,p.radius*sy,0,0,Math.PI*2);c.fill();c.strokeStyle='#5c4524';c.lineWidth=1.5*Math.min(sx,sy);c.stroke();
            if(p.label){const name=tr(p.city.name),x=(p.label.x+4)*sx,y=(p.label.y+15)*sy;c.strokeStyle='#fff3d6';c.lineWidth=3*sy;c.strokeText(name,x,y);c.fillStyle='#152c28';c.fillText(name,x,y);}}
        const size=atlasPortalSize(360/span,1),placed=[];for(const {portal,node} of vortices){if(node.dataset.size!==String(size)){node.dataset.size=String(size);node.style.setProperty('--vortex-size',`${size}px`);node.style.setProperty('--vortex-target-size',`${size+10}px`);}const p=point(portal.earth.lon,portal.earth.lat),at={x:p.x/sx,y:p.y/sy};node.hidden=p.x<0||p.y<0||p.x>900||p.y>470||placed.some(q=>Math.hypot(at.x-q.x,at.y-q.y)<size+10);if(!node.hidden)placed.push(at);node.style.left=`${p.x/900*100}%`;node.style.top=`${p.y/470*100}%`;}
        for(const {place,node} of savedMarkers){const p=point(place.lon,place.lat);node.hidden=p.x<0||p.y<0||p.x>900||p.y>470;node.style.left=`${p.x/900*100}%`;node.style.top=`${p.y/470*100}%`;node.style.pointerEvents=adding?'none':'auto';}
        if(selected){const p=point(selected.lon,selected.lat);c.beginPath();c.ellipse(p.x,p.y,12*sx,12*sy,0,0,Math.PI*2);c.strokeStyle='#5c4524';c.lineWidth=5*Math.min(sx,sy);c.stroke();c.strokeStyle='#fff';c.lineWidth=3*Math.min(sx,sy);c.stroke();popup.hidden=p.x<0||p.y<0||p.x>900||p.y>470;popup.style.left=`${Math.max(22,Math.min(78,p.x/900*100))}%`;popup.style.top=`${Math.max(5,Math.min(95,p.y/470*100))}%`;popup.style.transform=p.y<235?'translate(-50%,18px)':'translate(-50%,calc(-100% - 18px))';}
    }
    function showStatus(text){setText(status,text);status.hidden=!text;}
    async function refresh(){if(travelBusy||disposed)return;const ticket=++revision;draw();rebuildDirectory();showStatus('正在读取当前视野…');try{const result=await cb.viewport({center:{...center},span,height:height(),atlasOnly:true});if(disposed||ticket!==revision)return;layers=result.tiles||[];cities=result.cities||[];if(!travelBusy)showStatus(result.error||'');draw();rebuildDirectory();}catch(e){if(!disposed&&!travelBusy&&ticket===revision)showStatus(e.message);}}
    function zoom(f){if(travelBusy||disposed)return;span=Math.max(.1,Math.min(360,span*f));center={...center,lat:constrainLatitude(center.lat)};void refresh();}
    function choose(p,name=p.name||'目标地点'){if(travelBusy||disposed)return;selected=p;setText(detail,name);enter.disabled=false;draw();directorySelection();}
    for(const [text,label,factor] of [['+','放大',.5],['−','缩小',2]]){const control=el('button',text,'earth-map-zoom-button');control.type='button';control.title=tr(label);control.setAttribute('aria-label',tr(label));control.onclick=()=>zoom(factor);bar.append(control);}
    status.onclick=()=>void refresh();status.title=tr('点击重试');status.tabIndex=0;status.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();void refresh();}};
    canvas.onpointerdown=e=>{if(travelBusy||disposed)return;canvas.setPointerCapture(e.pointerId);drag={x:e.clientX,y:e.clientY,center:{...center},moved:false};};
    canvas.onpointermove=e=>{const r=canvas.getBoundingClientRect();if(!drag){if(adding){canvas.style.cursor='crosshair';return;}canvas.style.cursor=pickEarthAtlasMarker(markers,e.clientX-r.left,e.clientY-r.top,pickRadius)?'pointer':'grab';return;}const dx=e.clientX-drag.x,dy=e.clientY-drag.y;if(!drag.moved&&Math.hypot(dx,dy)<rules.mapDragThreshold)return;drag.moved=true;canvas.style.cursor='grabbing';center={lon:wrapLongitude(drag.center.lon-dx/r.width*span),lat:constrainLatitude(drag.center.lat+dy/r.height*height())};draw();};
    canvas.onpointerup=e=>{if(!drag||travelBusy||disposed)return;const moved=drag.moved;drag=null;canvas.style.cursor='grab';if(moved){void refresh();return;}const r=canvas.getBoundingClientRect();
        const nearest=pickEarthAtlasMarker(markers,e.clientX-r.left,e.clientY-r.top,pickRadius);
        if(adding&&cb.addFavorite){const lon=nearest?.lon??wrapLongitude(center.lon+((e.clientX-r.left)/r.width-.5)*span),lat=nearest?.lat??(center.lat+(.5-(e.clientY-r.top)/r.height)*height());if(lat < -90||lat > 90)return;
            const name=nearest?.name||fill('收藏地点 {lon}, {lat}',{lon:lon.toFixed(3),lat:lat.toFixed(3)}).text;
            void changePlace(()=>cb.addFavorite({lon,lat,name}));return;}
        if(nearest){showStatus('');choose(nearest);}else{selected=null;popup.hidden=true;enter.disabled=true;directorySelection();showStatus('附近没有可选择的城市，请点击城市附近。');draw();}
    };
    canvas.onpointercancel=()=>{drag=null;};canvas.onwheel=e=>{e.preventDefault();zoom(e.deltaY<0?.7:1.4);};
    canvas.onkeydown=e=>{if(travelBusy||disposed)return;if(e.key==='Escape'&&adding){e.preventDefault();e.stopPropagation?.();adding=false;updateMode();draw();return;}if(['+','=','-'].includes(e.key)){e.preventDefault();zoom(e.key==='-'?2:.5);}else if(e.key.startsWith('Arrow')){e.preventDefault();center={lon:wrapLongitude(center.lon+(e.key==='ArrowRight'?1:e.key==='ArrowLeft'?-1:0)*span/8),lat:constrainLatitude(center.lat+(e.key==='ArrowUp'?1:e.key==='ArrowDown'?-1:0)*height()/8)};void refresh();}};
    map.append(canvas,vortexLayer,savedLayer,bar,popup,status);body.append(map,directory,savedList);if(model.focus&&!model.focus.portalFocus)choose(model.focus,model.focus.name);draw();void refresh();
    if(cb.portal)void loadHaqiAtlas().then(art=>{
        if(disposed)return;
        for(const portal of art.portals||[]){const node=button('',()=>cb.portal(portal,'haqi'));node.className='map-vortex';node.setAttribute('aria-label',tr('神秘漩涡，查看哈奇世界地图'));node.title=tr('神秘漩涡，查看哈奇世界地图');vortexLayer.append(node);vortices.push({portal,node});}
        draw();const resource=art.resources?.vortex;if(resource){const image=new Image();image.crossOrigin='anonymous';image.onload=()=>{if(disposed)return;for(const {node}of vortices){node.style.setProperty('--vortex-image',`url("${image.src}")`);node.classList.add('has-vortex-art');}};image.src=inviteImageUrl(assetUrl(resource,model.assetMode));}
    }).catch(()=>{});
    const resize=typeof ResizeObserver==='function'?new ResizeObserver(draw):null;resize?.observe(canvas);
    return {selectCity(id){if(travelBusy||disposed)return false;const marker=markers.find(p=>p.city.id===id||p.city.name===id);if(!marker)return false;choose(marker.city);return true;},focus(geo,nextSpan){if(travelBusy||disposed)return;center={lon:geo.lon,lat:geo.lat};span=Math.max(.1,Math.min(360,nextSpan));return refresh();},getState(){return {center:{...center},span,markers:markers.map(p=>({x:p.x,y:p.y,city:{...p.city}}))};},dispose(){setTravelBusy(true);disposed=true;revision++;resize?.disconnect();},progress:progress.update,busy(text){revision++;setTravelBusy(true);drag=null;showStatus(text);progress.update({message:text});},error(text){if(disposed)return;setTravelBusy(false);progress.hide();showStatus(text);}};
}
export function renderEarthLoading(root,{close,retry,switchWorld,localMap,message='正在加载当前地图…'}){const body=shell(root,'现实世界',close,switchWorld);if(localMap)root.querySelector('.map-heading').prepend(button('返回当前城市地图',localMap,'secondary map-view-toggle'));body.append(el('p',message));const progress=loadingProgress(body);if(retry)body.append(button('重试',retry));else progress.update({message});return {progress:progress.update};}
export function renderEarthStory(root,{assets,city,npc,story,quests,progress,learning,questOffers=[]},{close,choose,advance,practice,go,quest,service,chat}){
    root.replaceChildren();root.className='overlay dialogue-layer rpg-dialogue-layer visible';
    const box=el('section',null,'dialogue-box rpg-dialogue');box.setAttribute('role','dialog');box.setAttribute('aria-modal','true');box.setAttribute('aria-label',fill('与{name}交谈',{name:npc.name}).text);
    const character=npcCharacter(npc,assets?.hero?.manifest);
    const portrait=assets&&character?heroPortrait(assets,character,150,190):el('canvas',null,'art');portrait.classList.add('dialogue-portrait');
    if(!character){portrait.width=150;portrait.height=190;if(assets&&npc.portrait)assets.draw(portrait.getContext('2d'),npc.portrait,0,0,150,190);}
    const body=el('div',null,'dialogue-content');body.append(el('p',city?.name||'现实世界','eyebrow'),el('h2',npc.name),el('p',npc.role,'muted'),el('p',story.text,'dialogue-text'));
    const languageNames={'zh-CN':'普通话',en:'英语',yue:'粤语',hak:'客家话'};
    if(npc.languages)body.append(el('p',fill('常用语言：{languages}',{languages:npc.languages.map(code=>tr(languageNames[code]||code)).join(' / ')}).text,'muted'));
    const step=quests.steps[progress?.step||0];body.append(el('p',step?fill('当前目标：{name}',{name:step.name}).text:'本章完成。继续与伙伴探索世界吧。','muted'));
    const choices=el('div',null,'dialogue-choices');
    for(const offer of questOffers){const label=offer.kind==='accept'?fill('接取任务 · {title}',{title:offer.quest.title}).text:offer.kind==='complete'?fill('完成任务 · {title}',{title:offer.quest.title}).text:offer.objective.label;const b=button(label,()=>quest?.(offer));b.className='primary';choices.append(b);}
    if(story.event===step?.event)for(const choice of story.choices||[])choices.append(button(choice.text,()=>choose(choice)));
    if(!story.choices&&story.event===step?.event){const b=button('继续这段经历',advance);b.className='primary';choices.append(b);}
    for(const kind of npc.services||[])if(service)choices.append(button({map:'查看城市地图',inventory:'查看我的背包',pet:'照顾我的宠物'}[kind],()=>service(kind)));
    if(chat)choices.append(button('自由交谈',chat));
    if(go)choices.append(button('在地图上查看下一站',go));
    if(practice&&learning.prompts.length)choices.append(button('一起练习表达',practice));
    choices.append(button('下次再聊',close));body.append(choices);box.append(portrait,body,createCloseButton(close));root.append(box);
}
