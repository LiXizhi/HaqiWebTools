import {inviteImageUrl} from './invite_image_url.js';
import {battleSceneFor,battleArtMode,battleDiskRect} from './battle_scenery_core.js';
import {assetUrl} from './adventure_media_core.js';
import {GROUND_ASPECT,projectBattlePoint} from './battle_camera_core.js';

const DISK_NX=16,DISK_NY=10;
const DISK_COLS=DISK_NX+1,DISK_VERTS=DISK_COLS*(DISK_NY+1);
const gridX=new Float64Array(DISK_VERTS);
const gridY=new Float64Array(DISK_VERTS);
const gridVis=new Uint8Array(DISK_VERTS);
const BASE_PITCH=Math.asin(GROUND_ASPECT);

export function createBattleScenery({hostname=globalThis.location?.hostname||'',search=globalThis.location?.search||''}={}){
 const mode=battleArtMode(hostname,search),loaded=new Map(),battles=new WeakMap();let manifest;
 const read=()=>manifest||=(async()=>{
  const res=await fetch(new URL('../data/adventure/battle-scenery.json',import.meta.url));
  if(!res.ok)throw Error('战斗美术清单加载失败');
  const data=await res.json();if(data.version!==1)throw Error('战斗美术版本无效');return data;
 })();
 function imageFor(id){
  if(loaded.has(id))return loaded.get(id).image;
  const entry={image:null};loaded.set(id,entry);
  void read().then(data=>{
   const row=data.assets[id];if(!row||mode==='cdn'&&!row.cdn)return;
   const image=new Image();image.crossOrigin='anonymous';
   image.onload=()=>{entry.image=image;};image.onerror=()=>console.warn('战斗美术暂不可用：'+id);
   // Local paths are relative to the game entry. Vite resolves the module's
   // bare parent directory to the Electron package entry in development.
   image.src=inviteImageUrl(assetUrl(row,mode));
  }).catch(error=>{console.warn(error.message);});
  return null;
 }
 return {get(battle,save,content){
  if(typeof Image==='undefined')return null;
  if(!battles.has(battle))battles.set(battle,battleSceneFor(save,content));
  const scene=battles.get(battle),background=imageFor(scene.id),disk=imageFor(scene.disk);
  return background&&disk?{...scene,background,disk}:null;
 },getDisk(id='disk-a'){
  if(typeof Image==='undefined')return null;
  return imageFor(id);
 }};
}

// 2.5D background cover with smooth camera parallax and atmospheric depth vignette during cinematic casts.
export function drawBattleBackground(c,image,w,h,camera=null){
 const baseK=Math.max(w/image.width,h/image.height);
 if(!camera?.active){
  const dw=image.width*baseK,dh=image.height*baseK;
  c.drawImage(image,(w-dw)/2,(h-dh)/2,dw,dh);
  return;
 }
 const blend=Math.max(0,Math.min(1,camera.blend||0));
 const overscan=1+(.13+Math.min(.14,Math.max(0,(camera.zoom-1)*.065)))*blend;
 const dw=image.width*baseK*overscan,dh=image.height*baseK*overscan;
 const maxShiftX=Math.max(0,(dw-w)/2),maxShiftY=Math.max(0,(dh-h)/2);
 const rawShiftX=-(camera.yaw||0)*w*.18*blend;
 const rawShiftY=((camera.pitch??BASE_PITCH)-BASE_PITCH)*h*.30*blend;
 const shiftX=Math.max(-maxShiftX,Math.min(maxShiftX,rawShiftX));
 const shiftY=Math.max(-maxShiftY,Math.min(maxShiftY,rawShiftY));
 c.drawImage(image,(w-dw)/2+shiftX,(h-dh)/2+shiftY,dw,dh);
 // Subtle cinematic depth vignette helps luminous 2.5D spell particles pop against the horizon.
 const vig=c.createRadialGradient?.(w/2,h*.48,Math.min(w,h)*.24,w/2,h*.5,Math.max(w,h)*.78);
 if(vig?.addColorStop){
  c.save();
  vig.addColorStop(0,'rgba(8,14,26,0)');
  vig.addColorStop(1,`rgba(8,14,26,${(.28*blend).toFixed(3)})`);
  c.fillStyle=vig;c.fillRect(0,0,w,h);
  c.restore();
 }
}

// High-performance 2D pseudo-3D stone disk renderer:
// 1) Pre-projects the (17x11) vertex grid once into reusable typed arrays (3.4x fewer projections, zero GC churn).
// 2) When rendering real images inside a known viewport, culls transparent outer corners and offscreen triangles (2x-4x fewer clipped draws).
export function drawBattleDisk(c,image,camera,{cx,cy,r}){
 const rect=battleDiskRect(cx,cy,r);
 if(!camera.active){c.drawImage(image,rect.x,rect.y,rect.w,rect.h);return;}
 const pt={x:0,y:0};
 for(let y=0;y<=DISK_NY;y++){
  pt.y=rect.y+(y/DISK_NY)*rect.h;
  const rowOff=y*DISK_COLS;
  for(let x=0;x<=DISK_NX;x++){
   pt.x=rect.x+(x/DISK_NX)*rect.w;
   const proj=projectBattlePoint(camera,pt);
   const idx=rowOff+x;
   if(proj.visible===false||!Number.isFinite(proj.x)||!Number.isFinite(proj.y)){
    gridVis[idx]=0;
   }else{
    gridVis[idx]=1;gridX[idx]=proj.x;gridY[idx]=proj.y;
   }
  }
 }
 const cullGeometry=Number.isFinite(image?.width)&&image.width>0&&Number.isFinite(camera.width)&&camera.width>0&&Number.isFinite(camera.height)&&camera.height>0;
 const minX=-18,minY=-18,maxX=(camera.width||0)+18,maxY=(camera.height||0)+18;
 for(let y=0;y<DISK_NY;y++){
  const v=y/DISK_NY,V=(y+1)/DISK_NY;
  const rowA=y*DISK_COLS,rowB=(y+1)*DISK_COLS;
  for(let x=0;x<DISK_NX;x++){
   const u=x/DISK_NX,U=(x+1)/DISK_NX;
   if(cullGeometry){
    // Cull empty transparent corners well outside the inscribed circular stone disk (r=0.5 -> r^2=0.25).
    const du=(u+U)*.5-.5,dv=(v+V)*.5-.5;
    if(du*du+dv*dv>.315)continue;
   }
   const ia=rowA+x,ib=rowA+x+1,id=rowB+x,ie=rowB+x+1;
   if(gridVis[ia]&&gridVis[ib]&&gridVis[ie]){
    drawProjectedTriangle(c,image,u,v,U,v,U,V,gridX[ia],gridY[ia],gridX[ib],gridY[ib],gridX[ie],gridY[ie],cullGeometry,minX,minY,maxX,maxY);
   }
   if(gridVis[ia]&&gridVis[ie]&&gridVis[id]){
    drawProjectedTriangle(c,image,u,v,U,V,u,V,gridX[ia],gridY[ia],gridX[ie],gridY[ie],gridX[id],gridY[id],cullGeometry,minX,minY,maxX,maxY);
   }
  }
 }
}

function drawProjectedTriangle(c,image,u,v,U,V,s,t,ax,ay,bx,by,dx,dy,cullViewport,minX,minY,maxX,maxY){
 if(cullViewport){
  if((ax<minX&&bx<minX&&dx<minX)||(ax>maxX&&bx>maxX&&dx>maxX)||(ay<minY&&by<minY&&dy<minY)||(ay>maxY&&by>maxY&&dy>maxY))return;
 }
 const det=(U-u)*(t-v)-(s-u)*(V-v);if(Math.abs(det)<1e-9)return;
 const xx=((bx-ax)*(t-v)-(dx-ax)*(V-v))/det;
 const xy=((dx-ax)*(U-u)-(bx-ax)*(s-u))/det;
 const yx=((by-ay)*(t-v)-(dy-ay)*(V-v))/det;
 const yy=((dy-ay)*(U-u)-(by-ay)*(s-u))/det;
 // Adjacent antialiased clips leave hairline cracks. Expand only the clip by
 // a subpixel margin; keep texture coordinates/projected vertices unchanged.
 const cx=(ax+bx+dx)/3,cy=(ay+by+dy)/3;
 const dax=ax-cx,day=ay-cy,ka=.65/Math.max(1,Math.hypot(dax,day));
 const dbx=bx-cx,dby=by-cy,kb=.65/Math.max(1,Math.hypot(dbx,dby));
 const ddx=dx-cx,ddy=dy-cy,kd=.65/Math.max(1,Math.hypot(ddx,ddy));
 c.save();
 c.beginPath();
 c.moveTo(ax+dax*ka,ay+day*ka);
 c.lineTo(bx+dbx*kb,by+dby*kb);
 c.lineTo(dx+ddx*kd,dy+ddy*kd);
 c.closePath();
 c.clip();
 c.transform(xx,yx,xy,yy,ax-xx*u-xy*v,ay-yx*u-yy*v);
 c.drawImage(image,0,0,1,1);
 c.restore();
}
