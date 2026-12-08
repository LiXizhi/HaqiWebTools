import {el,button} from './primitives.js';
import {setText} from '../../locale_runtime.js';

export function captureQuestTracker(root){
 const toggle=root.querySelector('.quest-tracker-toggle');
 if(!toggle)return null;
 return {expanded:toggle.getAttribute('aria-expanded')==='true',focused:root.ownerDocument?.activeElement===toggle};
}

// Keep the current task and its original action reachable while optional goals
// are folded away. Moving the actual nodes preserves their callbacks and labels.
export function addQuestTrackerDisclosure(tracker,root,previous){
 const heading=tracker.querySelector('h3');
 if(!heading)return;
 const action=tracker.querySelector('.track-button');
 const body=el('div','quest-tracker-body',...tracker.childNodes);
 const actions=el('div','quest-tracker-primary-actions');
 if(action)actions.append(action);
 const toggle=button('',()=>apply(!expanded),'quest-tracker-toggle');
 body.id='quest-tracker-details';
 toggle.setAttribute('aria-controls',body.id);
 let expanded=previous?.expanded??!root.ownerDocument?.defaultView?.matchMedia?.('(max-width: 650px)').matches;
 function apply(value){
  expanded=value;
  body.hidden=!value;
  toggle.setAttribute('aria-expanded',String(value));
  setText(toggle,value?'收起详情':'任务详情');
 }
 apply(expanded);
 actions.append(toggle);
 tracker.replaceChildren(el('div','quest-tracker-primary',heading,actions),body);
}
