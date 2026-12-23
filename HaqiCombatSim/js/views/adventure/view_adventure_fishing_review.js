import {setText,tr} from '../../locale_runtime.js';

// The two players share one visible word. Passing it hides the clue, never casts
// a new line, and leaves the same exposure observer running until they turn the page.
export function createFishingReview({el,button,original,answers,steps,lang,startBlind,directions,canUse,watch,onDone}){
    let index=-1,solved=false,cancel=null;
    const line=el('div','fishing-review-line');
    line.setAttribute('role','status');
    const number=el('small','fishing-review-step');
    const pass=button('',startGuess,'primary fishing-pass');
    setText(pass,'换人猜');
    const more=button('',continueQuiz,'primary fishing-more');
    const doneLabel=answers?'回到对话':'完成本轮';
    const next=button('',advance,'secondary fishing-review');
    const entry=startBlind?'猜方向':'回看方向';
    setText(next,entry);
    const head=el('div','fishing-review-head',original,line,next);
    const arrows=el('div','fishing-guess-arrows');
    line.hidden=arrows.hidden=more.hidden=true;
    // Move across the row from left to right, including when tabbing.
    const ordered=[...directions].sort((a,b)=>a.x-b.x||a.y-b.y);
    const buttons=ordered.map(({id,label,symbol})=>{
        const arrow=button(symbol,()=>guess(id),'secondary fishing-guess');
        arrow.dataset.direction=id;
        arrow.setAttribute('aria-label',tr(label));
        arrow.setAttribute('aria-keyshortcuts','Arrow'+id[0].toUpperCase()+id.slice(1));
        arrows.append(arrow);
        return arrow;
    });
    const meaning=el('small','fishing-review-hint');

    function hideQuestion(){
        more.hidden=true;
        arrows.hidden=true;
        if(answers)answers.hidden=false;
    }

    function reveal(){
        hideQuestion();
        pass.hidden=false;
        meaning.textContent=steps[index].hint;
        setText(next,index===steps.length-1?doneLabel:'下一个词');
    }

    function advance(){
        if(!canUse())return;
        if(!arrows.hidden){
            reveal();
            return;
        }
        turnPage(false);
    }

    function continueQuiz(){
        if(more.hidden||!solved||!canUse())return;
        turnPage(true);
    }

    function turnPage(blind){
        cancel?.();
        cancel=null;
        index=index+1===steps.length?-1:index+1;
        original.hidden=index>=0;
        line.hidden=index<0;
        if(index<0){
            hideQuestion();
            setText(next,entry);
            next.focus?.({preventScroll:true});
            onDone();
            return;
        }
        const word=el('strong','fishing-review-word');
        word.lang=lang;
        word.textContent=steps[index].text;
        number.textContent=`${index+1}/${steps.length}`;
        // Keep progress visible when passing the phone, outside the observed word.
        const title=el('div','fishing-review-title',number,word);
        line.replaceChildren(pass,more,el('div','fishing-review-clue',title,meaning));
        if(blind||(startBlind&&index===0))showQuestion();
        else reveal();
        cancel=watch(word,lang);
    }

    function startGuess(){
        if(index<0||!arrows.hidden||!canUse())return;
        showQuestion();
    }

    function showQuestion(){
        solved=false;
        more.hidden=true;
        pass.hidden=true;
        if(answers)answers.hidden=true;
        for(const arrow of buttons){
            arrow.dataset.feedback='';
            arrow.setAttribute('aria-disabled','false');
        }
        meaning.textContent=tr('轮到你，选箭头！');
        setText(next,'看提示');
        arrows.hidden=false;
        buttons[0].focus?.({preventScroll:true});
    }

    function guess(id){
        if(arrows.hidden||solved||!canUse())return;
        const step=steps[index];
        solved=id===step.id;
        for(const arrow of buttons){
            arrow.dataset.feedback=arrow.dataset.direction!==id?'':solved?'good':'miss';
            arrow.setAttribute('aria-disabled',String(solved));
            if(!solved&&arrow.dataset.direction===id)arrow.focus?.({preventScroll:true});
        }
        meaning.textContent=solved?tr('答对了')+' · '+step.hint:tr('再试一次');
        if(solved){
            setText(next,'继续回看');
            setText(more,index===steps.length-1?doneLabel:'再猜一个');
            more.hidden=false;
            more.focus?.({preventScroll:true});
        }
    }

    return {head,arrows,guess,get reading(){return index>=0;},cancel:()=>cancel?.()};
}
