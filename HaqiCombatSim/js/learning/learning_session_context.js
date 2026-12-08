// Background saves may replace the save object without changing the active lesson.
// Role and scene identity, and the two lesson languages, must remain unchanged.
export function learningSessionContext(state) {
    return {
        role:state.role,identity:state.identity,roleEpoch:state.roleEpoch,roleId:state.roleId,
        world:state.world,stage:state.stage,zone:state.save?.zone,
        target:state.save?.languageLearning?.target,native:state.save?.languageLearning?.native,
    };
}
export function learningSessionCurrent(context,state) {
    if(!context||!state.save?.languageLearning?.enabled)return false;
    const current=learningSessionContext(state);
    return Object.keys(context).every(key=>context[key]===current[key]);
}
