import {distance} from '../adventure_world_core.js';
import {courierSites} from '../star_courier_core.js';

// Shared by animal orders and live requests. Own only our path, so ending
// a delivery cannot cancel a newer trip started by the player.
export function createCourierField({canvas,getContext,requestPath,toast,view,active,rings}) {
    let width,height,origin,guide,path,blocked,sites=[];
    function stop() {
        const ctx=getContext();
        if (path && path===ctx.path) ctx.clearMovementPath();
        path=guide=blocked=null;
        sites=[];
    }
    function place(choices,seed) {
        stop();
        const {renderer,save,world}=getContext();
        const center=renderer.worldToScreen(save.position);
        const scale=renderer.worldToScreen({x:1,y:0}).x-renderer.worldToScreen({x:0,y:0}).x;
        width=canvas.clientWidth;
        height=canvas.clientHeight;
        origin={...save.position};
        const points=courierSites(world,origin,{width,height,center,scale},seed,rings?.());
        sites=points.map((point,i)=>({point,id:choices[i]}));
        return sites;
    }
    function approach(id) {
        if (!active()) return;
        const site=sites.find(s=>s.id===id);
        if (!site || id===blocked) return;
        guide=site;
        view.highlight(id);
        const ctx=getContext();
        ctx.setDestination(null);
        ctx.setTalkApproach(null);
        ctx.setFishingApproach(null);
        canvas.focus({preventScroll:true});
        requestPath(site.point,route=>{
            if (guide!==site || !active()) return;
            if (route.length) {
                path=route;
                getContext().setPath(route);
            } else {
                guide=null;
                view.highlight(null);
                toast('路被挡住了，试试从旁边绕过去。');
            }
        });
    }
    function key(value) {
        if (!/^[123]$/.test(value) || !sites.length) return false;
        approach(sites[Number(value)-1].id);
        return true;
    }
    function needsPlacement(pos) {
        return !guide && (width!==canvas.clientWidth || height!==canvas.clientHeight || distance(origin,pos)>480);
    }
    function tick(ctx,busy) {
        if (!sites.length) return;
        const pos=ctx.save.position;
        view.position(ctx.renderer.worldToScreen,pos,width,height);
        if (busy) return;
        if (guide && (ctx.keys.size || ctx.joystick.x || ctx.joystick.y || ctx.heldPointer || ctx.destination)) {
            guide=null;
            view.highlight(null);
        }
        if (blocked && !sites.some(s=>s.id===blocked && distance(s.point,pos)<52)) blocked=null;
        const near=sites.find(s=>s.id!==blocked && (!guide || guide===s) && distance(pos,s.point)<36);
        if (!near) return;
        if (path && ctx.path===path) ctx.clearMovementPath();
        guide=path=null;
        blocked=near.id;
        return near;
    }
    return {stop,place,approach,key,needsPlacement,tick};
}
