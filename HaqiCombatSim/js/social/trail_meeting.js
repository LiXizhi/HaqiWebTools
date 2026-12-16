import {travelStatus} from '../adventure_world_map_core.js';

// Called only after the player sees the instance and island and confirms.
// Let the existing gateway handle server assignment, and let normal world
// travel handle restrictions, questions and save transitions.
export async function goToMeeting({meeting,getContext,current,travel,arrive,preferences}) {
    const {gameServerSession:server,save,assets,roleEpoch,roleStorage}=getContext();
    const before=server?.state.instanceId;
    if (!before) throw Error('游戏服未连接，请重新打开在线语伴。');
    if (save.zone!==meeting.zone) {
        const status=travelStatus(save,assets.content,meeting.zone);
        if (!status.allowed) throw Error(status.reason);
    }
    const sameRole=()=>{
        const c=getContext();
        return c.roleEpoch===roleEpoch && c.roleStorage===roleStorage && c.gameServerSession===server && c.stage==='world';
    };
    if (before!==meeting.instanceId) {
        server.switchInstance(meeting.instanceId);
        try {
            await server.waitUntilConnected(15000);
            if (server.state.instanceId!==meeting.instanceId) throw Error();
        } catch {
            if (!current() || !sameRole()) return false;
            if (!server.state.connected) {
                server.switchInstance(before);
                await server.waitUntilConnected(15000).catch(()=>{});
            }
            throw Error('会合服务器暂时不可用。请和朋友确认新的会合码。');
        }
    }
    if (!current() || !sameRole()) return false;
    if (save.zone===meeting.zone) return true;
    const ok=await travel(meeting.zone);
    if (!ok) {
        if (current() && sameRole() && before!==meeting.instanceId && server.state.instanceId===meeting.instanceId) {
            server.switchInstance(before);
            await server.waitUntilConnected(15000).catch(()=>{});
        }
        throw Error('没有前往会合地点，可以稍后再试。');
    }
    const ctx=getContext();
    if (sameRole() && ctx.save.zone===meeting.zone && !ctx.panel && !ctx.dialog) {
        server.tick();
        arrive({...preferences,meeting});
    }
    return false;
}
