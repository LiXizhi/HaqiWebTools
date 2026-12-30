// The host owns both notebooks. A view contains only the visitor's discoveries
// and the parts of the other notebook explicitly sent across the water.
import {createRng} from './rng_core.js';
import {islands} from './tide_tales_core.js';
import {moments} from './tide_moment_tales_core.js';

const pair=fn=>[fn(0),fn(1)];
const slot=v=>[0,1,2].includes(v);
const bit=v=>v===0||v===1;
const line=(en,zh)=>({en,zh});
const shore=(round,i)=>i^((round-1)%2);
const seatData=()=>({pos:-1,reported:null,questions:[],proposal:null,found:[],shared:[],explained:[],mine:null,theirs:null,locked:false,
    idea:null,worked:false,explainedPlan:false,noticed:false,favorite:null,note:null,wish:null,sealed:false,opened:false,guess:null,next:null});
const checked=n=>Number.isInteger(n)&&n>=0&&n<islands.length;
function begin(seed,round,island,book,serial,chat){
    const r=createRng((seed^Math.imul(round,0x4532d4b))>>>0);
    const past=book.find(c=>c.island===island);
    const shuffle=()=>r.shuffle([0,1,2]);
    const layouts=pair(shuffle);
    // Pick two distinct landmarks. Both shores change their winning find on a return.
    const allowed=pair(i=>{
        const old=past?.gifts.find(g=>g.side===shore(round,i));
        return [0,1,2].filter(p=>layouts[i][p]!==old?.clue);
    });
    const [left,right]=r.pick(allowed[0].flatMap(p=>allowed[1].filter(q=>p!==q).map(q=>[p,q])));
    // Every sound and sight occurs exactly once on each side. Keep the winning
    // pair intact, then swap just the sights on the other two sound tracks.
    const sounds=shuffle(),signs=shuffle(),rest=r.shuffle([0,1,2].filter(k=>k!==left));
    const other=[0,1,2].filter(k=>k!==right);
    const tracks=[sounds.map((sound,k)=>({sound,sign:signs[k]})),[]];
    tracks[1][right]={...tracks[0][left]};
    for(const j of [0,1])tracks[1][other[j]]={sound:sounds[rest[j]],sign:signs[rest[1-j]]};
    return {seed,round,island,stage:'hunt',past,layouts,tracks,beats:shuffle().slice(0,2),
        miss:null,players:pair(seatData),book,serial,chat};
}
export function newTide(seed){return begin(seed,1,0,[],0,[]);}
function cardOf(s){
    const gifts=s.players.map((p,i)=>({side:shore(s.round,i),place:p.favorite,
        memory:s.layouts[i][p.favorite],note:p.note,clue:s.layouts[i][p.mine],where:p.mine,
        beat:p.noticed?s.beats[i]:null,explained:p.explainedPlan,wish:p.wish}));
    return {round:s.round,island:s.island,choice:s.players[0].idea,gifts,moment:{...s.tracks[0][s.players[0].mine]}};
}
export function tideView(s,seat){
    const me=s.players[seat],other=s.players[1-seat],side=shore(s.round,seat);
    const found=me.found.map(place=>({place,clue:s.layouts[seat][place],...s.tracks[seat][place]}));
    const shared=other.shared.map(place=>{
        const {sound,sign}=s.tracks[1-seat][place],both=other.explained.includes(place);
        return {place,clue:s.layouts[1-seat][place],sound:both||side===1?sound:null,sign:both||side===0?sign:null};
    });
    return {seat,side,round:s.round,stage:s.stage,island:s.island,chat:s.chat,miss:s.miss,
        me:{...me,found,beat:s.stage==='hunt'?null:s.beats[seat]},
        // Keep the last pending place for clients that only show one reply.
        peer:{questions:other.questions,question:other.questions.at(-1)??null,
            // Both places were named in a sent message. Show them in the
            // reader's column order, independent of either current selection.
            proposal:other.proposal?{mine:other.proposal.theirs,theirs:other.proposal.mine}:null,
            pos:other.pos,count:other.found.length,shared,locked:other.locked,
            beat:other.noticed?s.beats[1-seat]:null,idea:other.idea,worked:other.worked,
            sealed:other.sealed,opened:other.opened,next:other.next},
        card:me.opened?cardOf(s):null,past:s.past??null,book:s.book};
}
export const tideNames=['朝阳岸','晚霞岸'];
export function tideLines(g){
    const island=islands[g.island],me=g.me,o=g.peer,tale=moments[g.island];
    const current=me.found.find(e=>e.place===me.pos);
    const say={};
    if(g.stage==='hunt'){
        say.ask=line('What did you find?','你发现了什么？');
        say.why=line('Why that one?','为什么选这个？');
        say.help=g.side===0?line('What did you see?','你看到了什么？'):line('What did you hear?','你听到了什么？');
        if(current){
            const clue=island.clues[g.side][current.clue],sound=tale.sounds[current.sound],sign=tale.signs[current.sign];
            const observation=g.side===0?line('I heard '+sound.en+'.','听到了'+sound.zh+'。'):line('I saw '+sign.en+'.','看到了'+sign.zh+'。');
            say.found=line(clue.see.en+' '+observation.en,clue.see.zh+observation.zh);
            say.reason=line('I heard '+sound.en+' and saw '+sign.en+'.','我听见'+sound.zh+'，还看到了'+sign.zh+'。');
            say.probe=g.side===0?line('Did you hear '+sound.en+' too?','你也听见'+sound.zh+'了吗？'):
                line('Did you see '+sign.en+' too?','你也看见'+sign.zh+'了吗？');
        }
        const own=me.found.find(f=>f.place===me.mine);
        if(own){
            const sound=tale.sounds[own.sound],sign=tale.signs[own.sign];
            say.argue=g.side===0?line('I picked it because I heard '+sound.en+'.','我选它，因为听到了'+sound.zh+'。'):
                line('I picked it because I saw '+sign.en+'.','我选它，因为看到了'+sign.zh+'。');
            if(me.theirs!==null){
                const a=island.places[me.mine],b=island.places[me.theirs];
                say.suggest=a===b?line('What if we both pick '+a.en+'?', '我们都选'+a.zh+'怎么样？'):
                    line('How about '+a.en+' and '+b.en+'?','我这边的'+a.zh+'和你那边的'+b.zh+'，怎么样？');
            }
        }
        for(const f of o.shared){
            if((f.sound!==null&&f.sign!==null)||me.questions?.includes(f.place))continue;
            const loc=island.places[f.place];
            const at=loc.en==='Shell Beach'?'at Shell Beach':'by the '+loc.en.toLowerCase();
            say['askAt'+f.place]=line('What did you '+(f.sound===null?'hear':'see')+' '+at+'?',
                '在'+loc.zh+'你'+(f.sound===null?'听':'看')+'到了什么？');
        }
        for(const f of me.found.filter(f=>me.shared.includes(f.place))){
            const sound=tale.sounds[f.sound],sign=tale.signs[f.sign];
            say['tellAt'+f.place]=line('I heard '+sound.en+' and saw '+sign.en+'.',
                island.places[f.place].zh+'有'+sound.zh+'和'+sign.zh+'。');
        }
        say.where=line('Where did you find it?','你在哪儿找到的？');
        const reported=me.reported??current?.place;
        if(slot(reported)){
            const loc=island.places[reported];
            const answer=loc.en==='Shell Beach'?'At Shell Beach!':'By the '+loc.en.toLowerCase()+'!';
            say.here=line(answer,'在'+loc.zh+'找到的！');
        }
        say.again=line('Can you say that again?','可以再说一次吗？');
        say.wait=line('Give me a moment.','等我一下。');
    }
    if(g.stage==='plan'){
        say.curious=line('What did you notice?','你注意到什么了？');
        say.noticed=tale.beats[me.beat];
        say.how=line('How can we help?','我们怎么帮它？');
        if(o.idea!==null)say.why=line('Why do you like that idea?','你为什么喜欢这个办法？');
        if(me.idea!==null)say.because=island.plans[me.idea].why;
        say.together=line('Ready when you are!','我准备好了，等你！');
        say.pick=line("Let's try your idea.",'试试你的主意吧。');
    }
    if(g.stage==='post'||g.stage==='peek'){
        say.part=line('What was your favorite part?','你最喜欢哪一刻？');
        say.secret=line("There's a surprise for you.",'我给你留了个惊喜。');
        say.fun=line('That made me laugh!','那一下逗笑我了！');
    }
    if(g.stage==='book'){
        say.memory=line('Why did you pick that moment?','为什么想记住那一刻？');
        const gift=g.card?.gifts[g.seat];
        if(gift)say.kept=island.clues[g.side][gift.memory].reason;
        say.tomorrow=line('Same time tomorrow?','明天这个时候见？');
        say.yes=line("I'd love to!",'好呀！');
        say.later=line('Maybe another day.','也许改天吧。');
        say.remember=line('Do you remember our first stop?','还记得第一站吗？');
        say.again=line("Let's switch shores!",'我们换一边吧！');
    }
    if(g.past)say.old=line('Remember the '+island.guestEn+'?', '还记得'+island.guest+'吗？');
    say.thanks=line('Thanks for helping me!','谢谢你帮我！');
    return say;
}
const clean=text=>typeof text==='string'?text.replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g,' ').trim():'';
export function stepTide(s,i,a){
    if(!bit(i)||a?.stage!==s.stage||a.round!==s.round)return null;
    const {type,v}=a,me={...s.players[i]},o={...s.players[1-i]};
    const p={...s,players:i?[o,me]:[me,o]},isle=islands[s.island],side=shore(s.round,i);
    const send=(l,kind=type)=>{p.chat=[...p.chat.slice(-23),{...l,from:i,kind,n:++p.serial,round:s.round}];};
    if(type==='say'){
        const phrases=tideLines(tideView(s,i));
        if(typeof v!=='string'||!Object.hasOwn(phrases,v))return null;
        if(v==='found'||v==='reason'||v.startsWith('tellAt')){
            const loc=v.startsWith('tellAt')?Number(v.slice(-1)):me.pos;
            me.reported=loc;
            if(!me.shared.includes(loc))me.shared=[...me.shared,loc];
            if(v!=='found'&&!me.explained.includes(loc)){
                me.explained=[...me.explained,loc];
                o.questions=o.questions.filter(place=>place!==loc);
            }
        }
        // At most one unanswered request per shared, incomplete place. Requests
        // outlive the rolling chat history but never enter a postcard.
        if(v.startsWith('askAt'))me.questions=[...me.questions,Number(v.slice(-1))];
        if(v==='suggest')me.proposal={mine:me.mine,theirs:me.theirs};
        if(v==='because')me.explainedPlan=true;
        if(v==='noticed')me.noticed=true;
        send(phrases[v],v);
        return p;
    }
    if(type==='text'){
        const en=clean(v);
        if(!en||en.length>96)return null;
        send({en,zh:''});
        return p;
    }
    if(s.stage==='hunt'){
        if(type==='visit'&&slot(v)){
            me.pos=v;
            if(!me.found.includes(v))me.found=me.found.concat(v);
            return p;
        }
        if(type==='unlock'&&me.locked){me.locked=false;return p;}
        if(me.locked)return null;
        if(type==='mine'&&slot(v)&&me.shared.includes(v)){me.mine=v;return p;}
        if(type==='theirs'&&slot(v)&&o.shared.includes(v)){me.theirs=v;return p;}
        if(type!=='lock'||!slot(me.mine)||!slot(me.theirs)||v!==me.mine*3+me.theirs)return null;
        me.locked=true;
        if(!o.locked)return p;
        // Until both have locked there is no oracle for testing a single find.
        me.proposal=null;o.proposal=null;
        const a=s.tracks[i][me.mine],b=s.tracks[1-i][o.mine];
        const crossed=me.mine!==o.theirs||o.mine!==me.theirs;
        const sound=a.sound===b.sound,sign=a.sign===b.sign;
        if(!crossed&&sound&&sign){
            me.questions=[];o.questions=[];
            p.stage='plan';p.miss=null;
            return p;
        }
        p.miss=crossed?'cross':sound?'sign':sign?'sound':'both';
        for(const who of [me,o]){
            who.locked=false;who.mine=null;who.theirs=null;
        }
        return p;
    }
    if(s.stage==='plan'){
        if(type==='choose'&&bit(v)&&!me.worked&&v!==me.idea){
            me.idea=v;me.explainedPlan=false;
            if(o.worked)o.worked=false;
            send(isle.plans[v].say);
            return p;
        }
        if(type==='work'&&bit(v)&&me.idea===v&&o.idea===v&&!me.worked){
            me.worked=true;
            if(o.worked)p.stage='post';
            return p;
        }
        if(type==='undo'&&me.worked){me.worked=false;return p;}
    }
    if(s.stage==='post'){
        if(type==='unseal'&&me.sealed){me.sealed=false;return p;}
        if(me.sealed)return null;
        if(type==='favorite'&&me.found.includes(v)){me.favorite=v;return p;}
        if(type==='wish'&&(bit(v)||v===-1)){me.wish=v===-1?null:v;return p;}
        if(type==='note'&&bit(v)){me.note=v;return p;}
        if(type==='seal'&&bit(me.note)&&slot(me.favorite)){
            me.sealed=true;
            if(o.sealed)p.stage='peek';
            return p;
        }
    }
    if(s.stage==='peek'&&type==='open'&&!me.opened&&(slot(v)||v===-1)){
        me.guess=v;me.opened=true;
        if(o.opened){
            p.stage='book';
            p.book=[cardOf(p),...p.book.slice(0,23)];
        }
        return p;
    }
    if(s.stage==='book'){
        // A reply to a visible invitation is never a new invitation. A
        // delayed tap after withdrawal must not silently make a counteroffer.
        if(type==='go'&&o.next!==v)return null;
        if((type==='invite'||type==='go')&&checked(v)&&me.next!==v){
            me.next=v;
            if(o.next===v)return begin(s.seed,s.round+1,v,s.book,s.serial,s.chat);
            send(line('Shall we go to '+islands[v].nameEn+' next?','下一站一起去'+islands[v].name+'好吗？'));
            return p;
        }
        if(type==='cancel'&&me.next!==null){me.next=null;return p;}
    }
    return null;
}
