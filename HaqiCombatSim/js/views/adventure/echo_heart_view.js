import {heartOptions,heartResult} from '../../echo_heart_core.js';
import {echoPhrase} from '../../social/echo_spring_phrases.js';

const chinese=word=>echoPhrase(word)?.zh.replace(/[。！]$/,'');
const labels={crossHeart:'猜猜心意',crossTell:'揭晓我的话',crossHeartBack:'回到约定',crossHeartEdit:'改猜'};
const active=s=>s.stage==='return'&&s.heart;
const waiting=(s,i)=>s.heart.picks[i]!=null&&!s.seen[i];
const finished=s=>[0,1].every(i=>!heartOptions(s,i).length||s.seen[i]);

export function heartButton(s,id,i){
    if(id.startsWith('crossMind-'))return chinese(heartOptions(s,i)[Number(id.at(-1))]);
    return labels[id]||null;
}
export function heartStory(s){
    if(!active(s))return null;
    if(finished(s)){
        const answers=[0,1].map(i=>heartResult(s,i)).filter(Boolean);
        return answers.every(a=>a.matched)?
            ['你还记得呀！','要是重来一次，还会这么选吗？']:
            ['原来你是这么想的！','那时候，你还留意到了什么？'];
    }
    return [waiting(s,0)||waiting(s,1)?'你猜到我的心意了吗？':'还记得那次吗？',
        waiting(s,0)&&waiting(s,1)?'各自揭晓自己的话，看看对方猜得怎么样。':'猜猜对方当时为什么这样选。'];
}
export function heartStatus(s,i,picks){
    if(!active(s))return null;
    const result=heartResult(s,i);
    if(result)return result.matched?'猜到了':'原来如此';
    if(!heartOptions(s,i).length)return s.seen[1-i]?'你懂我啦':waiting(s,1-i)?'由我揭晓':'等你猜我';
    if(waiting(s,i))return '猜好了';
    return '对方想先'+picks[s.cross.why[1-i].pick];
}
export function heartNote(s,i){
    const result=heartResult(s,i);
    if(!result)return null;
    return {label:result.matched?'你也记得这句话':'我猜的是「'+chinese(result.guess)+'」',word:result.answer};
}
export function heartPrompt(s){
    if(!active(s))return null;
    if(finished(s))return '点「回到约定」，一起做上次留下的事';
    if(waiting(s,0)||waiting(s,1))return '揭晓前能改猜，也可以问问为什么';
    return '猜好先扣住，轮到说这句话的人揭晓';
}
