import {button,el} from '../ui/dom.js';
import {createCloseButton} from '../ui/controls.js';
import {petPortrait} from '../views/adventure/view_adventure_pets.js';
import {COMPASS} from '../star_pond_core.js';

export function createCompanionView(canvas,assets,{visitor,language},cb) {
    const name=assets.content.pets[visitor].name;
    const prompt=el('strong');
    prompt.lang=language;
    const translation=el('span');
    const arrow=el('b');
    const listen=button([arrow,el('span','',prompt,translation)],cb.listen,'pond-call');
    listen.title='听一听';
    const talk=el('div','pond-caption',listen,createCloseButton(cb.stop,'送花园来客回家'));
    const pet=button(petPortrait(assets,visitor,0,70),cb.listen,'pond-buddy');
    pet.setAttribute('aria-label',name+' · 听方向或送它回家');
    const layer=el('section','pond-companion',pet,talk);
    canvas.after(layer);
    let lastX,lastY;
    return {
        place(p,w,h) {
            const x=Math.round(Math.max(34,Math.min(w-34,p.x+(p.x>w-108?-72:72))));
            const y=Math.round(Math.max(64,Math.min(h-34,p.y+30)));
            if (x===lastX && y===lastY) return;
            lastX=x;lastY=y;
            pet.style.transform='translate('+x+'px,'+y+'px)';
            talk.style.left=Math.max(119,Math.min(w-119,x))+'px';
            talk.style.top=(y+135<h ? y+35 : y-135)+'px';
        },
        speak(text,meaning,dir) {
            prompt.textContent=text;
            translation.textContent=meaning;
            arrow.textContent=dir?COMPASS[dir].arrow:'';
            talk.hidden=false;
            return prompt;
        },
        quiet(){talk.hidden=true;},
        visible(on){layer.hidden=!on;},
        dispose(){layer.remove();},
    };
}
