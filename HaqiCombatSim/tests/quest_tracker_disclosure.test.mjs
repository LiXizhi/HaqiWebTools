import test from 'node:test';
import assert from 'node:assert/strict';
import {captureQuestTracker,addQuestTrackerDisclosure} from '../js/views/adventure/view_quest_tracker_disclosure.js';

class Element{
 constructor(tag,doc){this.tag=tag;this.ownerDocument=doc;this.childNodes=[];this.dataset={};this.attributes={};}
 append(...children){for(const child of children){if(child.parentNode){const old=child.parentNode.childNodes;old.splice(old.indexOf(child),1);}this.childNodes.push(child);child.parentNode=this;}}
 replaceChildren(...children){for(const child of this.childNodes)child.parentNode=null;this.childNodes=[];this.append(...children);}
 setAttribute(key,value){this.attributes[key]=value;}
 getAttribute(key){return this.attributes[key]??null;}
 querySelector(selector){const match=node=>selector[0]==='.'?node.className?.split(' ').includes(selector.slice(1)):node.tag===selector;for(const child of this.childNodes){if(match(child))return child;const found=child.querySelector?.(selector);if(found)return found;}return null;}
}
function fixture(t,narrow=true){
 const before={document:globalThis.document,Node:globalThis.Node};
 const doc={defaultView:{matchMedia:()=>({matches:narrow})},createElement:tag=>new Element(tag,doc),createTextNode:text=>Object.assign(new Element('#text',doc),{textContent:text,nodeType:3})};
 globalThis.document=doc;globalThis.Node=Element;
 t.after(()=>{for(const [key,value] of Object.entries(before)){if(value===undefined)delete globalThis[key];else globalThis[key]=value;}});
 const root=doc.createElement('main');
 function render(previous){
  const tracker=doc.createElement('section'),heading=doc.createElement('h3'),card=doc.createElement('article'),action=doc.createElement('button'),other=doc.createElement('button');
  action.className='track-button';let calls=0;action.onclick=()=>calls++;
  card.append(heading,action,other);tracker.append(card);
  addQuestTrackerDisclosure(tracker,root,previous);root.replaceChildren(tracker);
  return {tracker,heading,action,other,body:tracker.querySelector('.quest-tracker-body'),toggle:tracker.querySelector('.quest-tracker-toggle'),calls:()=>calls};
 }
 return {root,doc,render};
}

test('phone keeps the current action clickable and folds the remaining controls',t=>{
 const f=fixture(t),ui=f.render();
 assert.equal(ui.body.hidden,true);
 assert.equal(ui.toggle.getAttribute('aria-expanded'),'false');
 assert.equal(ui.toggle.getAttribute('aria-controls'),ui.body.id);
 assert.equal(ui.tracker.querySelector('h3'),ui.heading);
 assert.equal(ui.body.querySelector('.track-button'),null);
 assert.equal(ui.action.parentNode.className,'quest-tracker-primary-actions');
 ui.action.onclick();assert.equal(ui.calls(),1);
 ui.toggle.onclick();assert.equal(ui.body.hidden,false);
 assert.equal(ui.toggle.getAttribute('aria-expanded'),'true');
 assert.ok(ui.body.querySelector('button'),'optional actions are preserved');
 ui.toggle.onclick();assert.equal(ui.body.hidden,true);
});

test('a HUD repaint retains the explicit disclosure choice and reports focused toggle',t=>{
 const f=fixture(t),first=f.render();first.toggle.onclick();f.doc.activeElement=first.toggle;
 const state=captureQuestTracker(f.root);
 assert.deepEqual(state,{expanded:true,focused:true});
 const next=f.render(state);assert.equal(next.body.hidden,false);
 next.toggle.onclick();const last=f.render(captureQuestTracker(f.root));assert.equal(last.body.hidden,true);
});

test('desktop starts expanded but preserves a player decision to collapse',t=>{
 const f=fixture(t,false),ui=f.render();assert.equal(ui.body.hidden,false);
 ui.toggle.onclick();const next=f.render(captureQuestTracker(f.root));assert.equal(next.body.hidden,true);
});

test('missing tracker during first render is not confused with a collapsed preference',t=>{
 const f=fixture(t,false);assert.equal(captureQuestTracker(f.root),null);
 assert.equal(f.render().body.hidden,false);
});
