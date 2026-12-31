// Entry-only gate. Normal walking continues to stream terrain without a modal.
export function createIslandSceneLoading({warm,prepare,show,hide,onStart=()=>{},onReady=()=>{},identity=save=>save,timeout=30000}){
    let current=null,completedWorld=null,completedIdentity=null;
    function cancel(){current=null;hide();}
    function retry(){current=null;}
    function update(world,save,now,enabled=true){
        if(!enabled||!world?.layout||world.isCityDungeon){if(current)cancel();return false;}
        // Routine saves replace snapshots without changing the player or scene.
        const playerIdentity=identity(save);
        if(world===completedWorld&&playerIdentity===completedIdentity){if(current)cancel();return false;}
        if(!current||current.world!==world||current.identity!==playerIdentity){
            const row={world,identity:playerIdentity,started:now,warmed:false,error:null};current=row;
            onStart();show({phase:'assets'});
            Promise.resolve().then(()=>current===row?warm(world,save):null).then(()=>{if(current===row)row.warmed=true;},()=>{if(current===row)row.error='场景资源暂时未能加载，请重试。';});
            return true;
        }
        const row=current;
        if(row.error){show({phase:'error',message:row.error});return true;}
        const timedOut=now-row.started>=timeout;
        if(!row.warmed){if(timedOut)show({phase:'error',message:'场景准备时间较长，可以重试或返回。'});return true;}
        try{
            const progress=prepare(world,save);
            if(progress&&progress.ready===progress.total){completedWorld=world;completedIdentity=playerIdentity;current=null;hide();onReady();return false;}
            show(timedOut?{phase:'error',message:'场景仍在准备，就绪后会自动进入；也可以重试或返回。'}:{phase:'terrain',ready:progress?.ready||0,total:progress?.total||0});
        }catch{row.error='地形暂时未能准备完成，请重试。';show({phase:'error',message:row.error});}
        return true;
    }
    return {update,cancel,retry,invalidate(){cancel();completedWorld=null;completedIdentity=null;},get active(){return current!==null;}};
}

// A linked first-time guest already has a camp preview behind the welcome form.
// Prime only those tiles. The real entry gate always validates its own viewport,
// density and world. The preview grants no movement, room access or progress.
export function createInviteCampPrimer(getContext,canPreview){
    const started=new WeakSet();
    return async function warmInviteCamp(){
        const {world,save,assets,renderer}=getContext();
        const current=()=>{
            const ctx=getContext();
            return ctx.stage==='title'&&ctx.world===world&&ctx.save===save&&ctx.renderer===renderer&&
                ctx.assets===assets&&!ctx.roleStore?.owner&&!ctx.roleStore?.catalog?.roles?.length&&canPreview();
        };
        if(world?.zone!=='camp'||!world.layout||!save?.position||!renderer?.prepareScene||started.has(world)||!current())return;
        started.add(world);
        try{
            await assets.warmScenery(world);
            if(current())renderer.prepareScene(world,save,{visibleOnly:true});
        }catch{
            // Optional optimisation. Normal entry retains its retry and exit controls.
            started.delete(world);
        }
    };
}
