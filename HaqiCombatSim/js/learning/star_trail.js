import {inviteImageUrl} from '../invite_image_url.js';
import {createTrailPair} from '../social/star_trail_pair.js';
import {hasTideSeat} from '../social/tide_transport.js';
import {goToMeeting} from '../social/trail_meeting.js';
import {findMeeting,meetingLink,parseMeeting} from '../star_meeting_core.js';
import {nextTrailMove, trailTurn} from '../star_trail_pair_core.js';
import {fetchJson} from '../runtime_data.js';
import {assetUrl} from '../adventure_media_core.js';
import {wordTreeKey} from '../word_lexicon_core.js';
import {chooseWish, collectWish, finishTrail, matchesSpell, pickReplyPart, replyStep, startReply,
    startTrail, trailLanguages, trailLine, trailRound, TRAIL_LANGUAGES, WISHES} from '../star_trail_core.js';
import {languageTreeContext, languageTreeStore, watchTreeText} from './language_tree_capture.js';
import {recordWordPractice} from './language_course.js';
import {cancelBrowserSpeech, speakBrowserText} from './browser_speech.js';
import {createTrailView} from './view_star_trail.js';
import {openStarFlight} from './star_flight.js';
import {openStarGarden} from './star_garden.js';
import {openStarPond} from './star_pond.js';
import {trailPilot,trailId} from './trail_pilot.js';
import {familyCheckpoint, familySlot, familySummary, restoreFamily} from './trail_checkpoint.js';
import {tr} from '../locale_runtime.js';

let source;
export async function trailResources(mode) {
    async function read(path) {
        const response = await fetch(path);
        if (!response.ok) throw Error('寻宝地图还没准备好');
        return response.json();
    }
    source ??= Promise.all([
        fetchJson('data/adventure/star-trail.json'), read('data/adventure/home/catalog.json'), fetchJson('data/adventure/battle-scenery.json'),
    ]).catch(error => { source = null; throw error; });
    const [data, catalog, scenery] = await source;
    const art = Object.fromEntries(catalog.items.map(item => [item.id, item.art]));
    const used=[...data.garden.art,...data.trails.flatMap(trail => [...trail.items, trail.art])];
    const items = Object.fromEntries(used.map(id =>
        [id, {...art[id], url: inviteImageUrl(assetUrl(art[id], mode))}]));
    const backgrounds = Object.fromEntries(data.trails.map(({scene}) => [scene, inviteImageUrl(assetUrl(scenery.assets[scene], mode))]));
    return {data, items, backgrounds};
}

export function openStarTrail({root, getContext, close, toast, sound, courier, stroll, travel, arrive, arrival, companion,
    load = trailResources, makeView = createTrailView}) {
    const {assets, save, world, roleEpoch, roleStore} = getContext();
    const slot=familySlot(roleStore);
    const context = languageTreeContext();
    const sameLearner = () => {
        const learner = languageTreeContext();
        return getContext().roleEpoch===roleEpoch && context?.key===learner?.key && context?.epoch===learner?.epoch;
    };
    const current = () => {
        const ctx = getContext();
        return !dead && ctx.stage === 'world' && ctx.panel === 'star-trail' && ctx.world === world && sameLearner();
    };
    let dead = false, resources, run, receipt, pilotId, selected = arrival?.selected || 0, album = {}, views = 0;
    let warned=false;
    let camp = arrival?.camp, delivered = false;
    let deliveries = {}, scores = {}, activity;
    let pair, team, poll, lastMessage = 0, finalMoveReceived = false;
    const zone = 'haqi:' + String(save.zone || 'camp').slice(0,48);
    const myTurn = () => !team || trailTurn(run) === team.seat;
    let {language, native:sourceLanguage} = trailLanguages(arrival?.native??save.languageLearning?.native,arrival?.language??save.languageLearning?.target);
    let meeting=arrival?.meeting || parseMeeting(globalThis.location?.hash), waiting, lookup;
    let draft = null;
    let timer, unwatch, busy = false, attempts = 0, assisted = false, pending = null, status = '';
    const treeKey = () => wordTreeKey(context.key, language);
    const line = (id, locale = language) => trailLine(resources.data, id, locale);
    const pilot = trailPilot();
    const view = makeView(root, {assets, save}, {
        pilotStatus: () => pilot.status(),
        showOffer: () => { if (current()) pilot.offer(); },
        previewFrame: () => { if (current()) pilot.preview(); },
        chooseFrame: value => pilot.choose(value),
        sharePilot: value => pilot.share(value),
        exportPilot: () => pilot.export(),
        close, start, resume, wish, reselect, collect:(id,spell)=>collect(id,spell), submit, listen,
        meet,
        find(code) {
            if (!current() || !waiting || !pair) return;
            const parsed=parseMeeting(code);
            if (!parsed) {view.badCode();return;}
            meeting=parsed;
            showLobby(waiting);
        },
        all() {
            meeting=null;
            if (globalThis.location?.hash?.startsWith('#haqi-meet=')) {
                history.replaceState(history.state,'',location.pathname+location.search);
            }
            if (waiting) showLobby(waiting);
        },
        go:goToFriend,
        async copy(value) {
            if (!current() || !lookup || !value) return false;
            try {await navigator.clipboard.writeText(value);return true;}
            catch {return false;}
        },
        stroll:()=>walkTogether(lookup?.peer?.id),
        async tide(){
            const ticket=views;
            try{
                const {openTidePost}=await import('../social/tide_post.js');
                if(current()&&ticket===views)playActivity('tide',openTidePost);
            }catch{if(current())toast('暂时打不开潮汐邮局，请稍后再试。');}
        },
        fly:()=>playActivity('flight',openStarFlight),
        grow:()=>playActivity('garden',params=>openStarGarden({...params,pond:guest=>{
            if (!params.valid()) return;
            playActivity('pond',options=>openStarPond(options,guest,
                world.isDungeon || world.isEarth ? null : companion),true);
        }})),
        deliver() {
            if (!current() || !courier || busy) return;
            if (world.isDungeon || world.isEarth) {
                toast('先回营地或其他岛屿，再开始星光快递。');
                return;
            }
            const trail = resources.data.trails[selected];
            const config = {...resources, trail, album:album[trail.id], wishes:run?.wishes, language, native:sourceLanguage};
            close();
            courier.start(config);
        },
        toggleCharm() {
            const key = resources.data.trails[selected].id;
            if (!courier || !deliveries[key]) return;
            courier.equip(courier.equipped()===key?null:key);
            close();
        },
        invite:(id,key)=>pair?.invite(id,key,{usePeerRoute:lookup?.peer?.id===id}),
        cancel:()=>pair?.cancel(),
        ready() {
            if (!current() || !team || busy || !run || trailRound(run).phase!=='won') return;
            if (pair?.ready()) view.rematch(pair.rematch());
        },
        say(index) {
            if (pair?.say(index)) view.message(index,true);
            else toast('等一下再说吧。');
        },
        select(index) { selected = index; paint(); },
        async setLanguages(from, to) {
            if (!current() || run || pair) return;
            ({language, native:sourceLanguage}=trailLanguages(from,to));
            cancelBrowserSpeech();
            await loadAlbum();
        },
        compose, piece, sendLetter,
        cancelLetter() { draft=null; view.closeComposer(); },
        hintLetter() {
            if (!draft) return;
            draft = {...draft, assisted:true};
            view.edit(draft,true);
        },
        hint() { if (!busy) { assisted = true; remember(); } },
        lobby:()=>lobby(),
        relay() {
            if (!current() || busy || !delivered || !run?.visitor || run.step!==WISHES || run.relayRequested) return;
            run={...run,relayRequested:true};
            view.center();
            paint();
        },
        next() { start(run.mode,undefined,(selected+1)%resources.data.trails.length); },
        retry: init,
    });

    function walkTogether(partner,greeted=false) {
        if (!current() || !pair || team || !stroll) return;
        const session={pair,resources,album,scores,deliveries,language,native:sourceLanguage,selected,zone,partner,greeted};
        pair=null;
        close();
        stroll.start(session);
    }

    // Looking at the card is private. Recheck the original visitor before
    // opting into the island's public phrase exchange, never retarget a tap.
    function previewNearby({id,key}) {
        const find=()=>getContext().gameServerSession?.trailRoom(zone)?.peers.find(p=>
            p.id===id && p.profile.trail.key===key && p.profile.trail.phase==='open');
        const peer=find();
        const gone=()=>lobby('语伴已经离开，可以再找一位。');
        if (!peer) {gone();return;}
        const ticket=views;
        const valid=()=>current() && ticket===views;
        unwatch=view.nearby({data:resources.data,peer,language,native:sourceLanguage},{
            close,listen,
            watch:(node,text,zh)=>watchTreeText(node,{text,zh,locale:language,source:'star-stroll',label:'岛上问候'}),
            hide() {
                if (!valid()) return;
                stroll.hideBubble(id);
                close();
            },
            send(card) {
                if (!valid() || ![8,9,14].includes(card)) return;
                const target=find();
                if (!target) {gone();return;}
                selected=target.profile.trail.route;
                meeting=null;
                meet();
                if (!pair?.say(card)) {gone();return;}
                walkTogether(id,true);
            },
        });
    }

    function playActivity(kind,open,replace=false) {
        if (!current() || run || (activity && !replace) || pair) return;
        reset();
        const ticket=views;
        activity=open({page:view.activityRoot(kind), assets, save, resources, trail:resources.data.trails[selected],
            album, scores, language, native:sourceLanguage, context, valid:()=>current() && ticket===views,
            back:()=>{lobby();if(kind==='tide')view.focusTide?.();},
            close:kind==='tide'&&view.closeActivity||close, listen, toast, sound});
    }
    function reset() {
        views++;
        activity?.dispose();
        activity=null;
        clearTimeout(timer);
        unwatch?.();
        cancelBrowserSpeech();
        busy = false;
        attempts = 0;
        pending = null;
        draft = null;
        finalMoveReceived = false;
        assisted = false;
        status = '';
    }

    function disconnect() {
        clearInterval(poll);
        pair?.dispose();
        pair = team = null;
        waiting = lookup = null;
        lastMessage = 0;
    }

    function lobby(message='') {
        disconnect();
        reset();
        camp = null;
        delivered = false;
        run = null;
        status = message;
        paint();
    }

    function showLobby(state) {
        waiting=state;
        lookup=findMeeting(state,save.zone,meeting);
        const link=meetingLink(globalThis.location?.href,lookup.mine);
        const local=['localhost','127.0.0.1','[::1]'].includes(globalThis.location?.hostname);
        view.meet({...state, ...resources, ...lookup, link, local, selected, language, native:sourceLanguage,
            stroll:!!stroll && !world.isDungeon && !world.isEarth});
    }

    async function goToFriend() {
        if (!current() || !pair || !lookup?.travel || !meeting || busy) return;
        disconnect();
        reset();
        busy=true;
        const ticket=views;
        const valid=()=>current() && ticket===views;
        view.travelling(meeting);
        try {
            if (await goToMeeting({meeting,getContext,current:valid,travel,arrive,preferences:{language,native:sourceLanguage,selected}})
                && valid()) meet();
        } catch (error) {
            if (valid()) {meet();toast(error.message);}
        }
    }

    function pairEvents() {
        return {
            onLobby:showLobby,
            onPair:({seat, seed, route, peer})=>{
                selected=route;
                lastMessage=0;
                team={seat, partner:peer.profile};
                start('online',seed);
            },
            onUpdate(remote, history) {
                if (remote.seq > lastMessage) {
                    lastMessage = remote.seq;
                    view.message(remote.say, false);
                }
                if (busy || !team) return;
                if (run.step===WISHES*2) {
                    view.rematch(pair.rematch());
                    return;
                }
                if (myTurn()) return;
                const move = nextTrailMove(run,history,remote.moves,1-team.seat);
                if (!move) return;
                if (move.kind==='wish') {
                    pair.append(move.token);
                    run = chooseWish(run,move.id);
                    paint();
                } else {
                    finalMoveReceived = run.step === WISHES * 2 - 1;
                    void collect(move.id,false,true,!!(remote.letters & (1<<run.step)));
                }
            },
            onLeave(message) {
                if (run && (finalMoveReceived || trailRound(run).phase==='won')) {
                    disconnect();
                    if (!busy) paint();
                    toast(message);
                } else lobby(message);
            },
        };
    }

    function meet(session) {
        if (!current()) return;
        disconnect();
        reset();
        run = null;
        const events=pairEvents();
        if (session?.match) {
            ({resources,album,scores,deliveries,language,native:sourceLanguage,pair}=session);
            pair.bind(events);
            events.onPair(session.match);
        } else {
            pair = createTrailPair({
                server:getContext().gameServerSession, roomId:zone, language, route:selected, ...events,
            });
        }
        if (!pair) {
            view.meet({offline:true, signedIn:!!getContext().roleStore?.owner});
            return;
        }
        poll = setInterval(()=>{
            if (current()) pair?.tick();
            else disconnect();
        },300);
    }

    async function loadAlbum({paintMap = true} = {}) {
        const ticket = ++views;
        view.loading();
        const result = context?.key && await languageTreeStore.read(treeKey());
        if (!current() || ticket !== views) return;
        album = result?.state.starTrails || {};
        deliveries = result?.state.starCourier || {};
        scores = result?.state.starFlights || {};
        status = result?.persisted ? '' : tr('本机记录不可用，本次可以照常玩。');
        if (paintMap) paint();
    }

    async function init() {
        view.loading();
        try {
            resources = await load(assets.mode);
            const family = arrival?.mode === 'family';
            if (current()) await loadAlbum({paintMap: !camp && !family && !arrival?.resumeFamily});
            if (arrival && current()) {
                if (arrival.resumeFamily) await resume();
                else if (camp) {
                    selected = resources.data.trails.findIndex(t => t.id === camp.trail && t.items.includes(camp.wish));
                    if (selected < 0) throw Error('找不到灯下的心愿');
                    start(camp.mode);
                } else if (family) {
                    if (slot.read()) paint();
                    start('family');
                }
                else if (arrival.nearby) previewNearby(arrival.nearby);
                else meet();
            }
        } catch { if (current()) view.failed(); }
    }

    function paint() {
        if (!current()) return;
        unwatch?.();
        const round = run && trailRound(run);
        const mark = !run && slot.read();
        const saved = mark && restoreFamily(mark,resources.data.trails);
        const paused = saved && {...familySummary(mark),selected:saved.selected};
        view.paint({...resources, selected, language, native: sourceLanguage, album, status, run, round, pending, line, team, myTurn:myTurn(),
            guest:camp?.pet, delivered, thanks:camp?.thanks, canReselect:canReselect(), paused, tideSeat:!run&&hasTideSeat(context),
            courier:!!courier, deliveries, equipped:courier?.equipped(),meeting,rematch:team && pair.rematch()});
        if (round?.target && !pending) {
            const request = round.relay ? 'word' : 'request';
            if (run.mode === 'family' && !round.relay) return;
            unwatch = watchTreeText(view.prompt(), {
                source: 'star-trail', label: run.trail.title, text: line(round.target)[request],
                zh: line(round.target, 'zh')[request], locale: language,
            });
        }
    }

    function remember() {
        if (run?.mode!=='family' || run.visitor || !current() || !roleStore?.catalog?.activeId) return;
        const mark=familyCheckpoint({run,receipt,pilot:pilotId,native:sourceLanguage,language,attempts,assisted});
        if (!slot.write(mark) && mark && !warned) {
            warned=true;
            toast?.(tr('本页可以继续，刷新后无法接着找。'));
        }
    }

    async function resume() {
        if (!current() || run || busy || team || activity) return;
        const saved=restoreFamily(slot.read(),resources.data.trails);
        if (!saved) return lobby(tr('这一局已结束，请重新选一条路线。'));
        reset();
        const changeLanguage=language!==saved.language;
        ({run,receipt,selected,language,native:sourceLanguage,attempts,assisted}=saved);
        pilotId=pilot.start('family',saved.pilot);
        if (changeLanguage) {
            await loadAlbum({paintMap:false});
            if (!current() || run!==saved.run) return;
        }
        view.center();
        paint();
    }

    function start(mode, seed, route=selected) {
        if (!current()) return;
        // Guest requests use a separate run. Their results can also lead to a
        // normal duet, so confirm here before switching mode, route or receipt.
        const saved=mode==='family' && (!camp || run) && restoreFamily(slot.read(),resources.data.trails);
        // A picker with no handoff has no commitment to replace. A first
        // clue, even before the first star, belongs to the other player.
        if (saved && saved.run.wishes.length) {
            const ticket=views;
            view.confirmRestart(resources.data.trails[route],saved.run.step,!!run,()=>{
                if (current() && ticket===views) begin(mode,seed,route);
            });
            return;
        }
        begin(mode,seed,route);
    }

    function begin(mode,seed,route) {
        selected=route;
        reset();
        const trail = resources.data.trails[selected];
        receipt = trailId();
        const swap=mode==='family' && run?.mode==='family' && trailRound(run).phase==='won' && !run.swap;
        if (run) { camp = null; delivered = false; }
        const review = camp && mode === 'solo' ? [camp.wish] : album[trail.id]?.review;
        run = startTrail(trail, seed ?? parseInt(receipt.slice(0, 8), 16), mode, review, album[trail.id]?.stickers,swap);
        pilotId=pilot.start(mode);
        if(camp && mode!=='online')run.visitor=true;
        // The visitor supplies the first clue. The speaker still has to pass
        // it on, and both people can choose their own items in later rounds.
        if (camp && mode === 'family') pending = camp.wish;
        remember();
        view.center();
        paint();
    }

    function listen(text) {
        if (!speakBrowserText(text,TRAIL_LANGUAGES[language].voice)) toast(tr('设备暂时无法朗读，可以看文字线索。'));
    }

    // A private preview is not a submitted wish. The visitor's first clue is fixed.
    function canReselect() {
        return !!pending && run?.mode==='family' && !(camp && run.step===0);
    }

    function reselect() {
        if (!current() || busy || !canReselect()) return;
        cancelBrowserSpeech();
        pending = null;
        paint();
    }

    function wish(id) {
        if (!current() || busy || !myTurn()) return;
        if (!pending) {
            if (chooseWish(run, id) === run) return;
            pilot.play();
            pending = id;
        } else {
            if (id!==undefined) return;
            pair?.append(String(run.trail.items.indexOf(pending)));
            run = chooseWish(run, pending);
            pending = null;
            cancelBrowserSpeech();
            remember();
        }
        paint();
    }

    function submit(text) {
        if (!current() || busy || draft || !myTurn() || !text.trim()) return;
        const {target} = trailRound(run);
        if (!target) return;
        if (matchesSpell(text, line(target), language)) collect(target, true);
        else {
            assisted = true;
            attempts++;
            remember();
            view.feedback(tr('再试试这个词')+' · '+line(target).word, false);
        }
    }

    function compose() {
        if (!current() || busy || draft || !run || !myTurn()) return;
        const {target}=trailRound(run);
        if (!target) return;
        draft=startReply(line(target),run.seed+run.step*47);
        // The reply card shows the picture and a translation. Even if closed,
        // a subsequent answer is no longer an unaided first choice.
        assisted=true;
        remember();
        view.compose({draft, language, translation:line(target,sourceLanguage).reply, image:resources.items[target]});
    }
    function piece(index) {
        if (!draft || !current() || busy) return;
        const prior = draft;
        draft=pickReplyPart(draft,index);
        if (draft===prior) return;
        const wrong = draft.mistakes > prior.mistakes;
        if (wrong) { attempts++; assisted=true; remember(); }
        view.edit(draft,wrong && draft.mistakes>1,wrong);
    }
    function sendLetter() {
        if (!draft || !current() || busy || !myTurn() || !replyStep(draft).ready) return;
        const {target}=trailRound(run);
        if (!target || draft.line.reply!==line(target).reply) return;
        assisted ||= draft.assisted;
        draft=null;
        view.closeComposer();
        void collect(target,false,false,true);
    }

    function record(target, spell, id) {
        if (!context?.key) return;
        const ticket = views;
        // collect() already checked the view after the walk. A tap on Back
        // after the star lit must not cancel an accepted word while its
        // dictionary loads. Changing learner still invalidates the receipt.
        const accepted=run.mode==='family' && !run.visitor;
        void recordWordPractice({
            id, words: [line(target).word], language, source: 'star-trail',
            input: spell ? 'text' : 'read', attempts, assisted,
        }, accepted ? sameLearner : () => current() && ticket === views).catch(() => {
            if (current() && ticket === views) toast(tr('这次练习未能保存，仍可继续寻宝。'));
        });
    }

    async function collect(id, spell = false, remote = false, letter = false) {
        if (!current() || busy || draft || myTurn() === remote) return;
        const round = trailRound(run);
        if (round.phase !== 'find' || !round.choices.includes(id)) return;
        if (!remote) pilot.play();
        const ticket = views;
        busy = true;
        attempts++;
        cancelBrowserSpeech();
        await view.walk(id, spell || letter);
        if (!current() || ticket !== views) return;
        const before = run;
        run = collectWish(run, id, spell, letter && !remote);
        if (run.step === before.step) {
            busy = false;
            assisted = true;
            remember();
            view.feedback(line(id).word+' · '+line(id, sourceLanguage).word+'  '+tr('再找找看！'), false, id);
            return;
        }
        sound.play('petJoin');
        pair?.append('+',letter && !remote ? before.step : undefined);
        if (!remote) record(id, spell, 'trail:' + receipt + ':' + before.step);
        // A lit star already belongs to the next turn, even during the walk's
        // success feedback. Only a confirmed selection can become its clue.
        attempts = 0;
        assisted = false;
        remember();
        const response = line(id).reply;
        const sender=letter ? tr(remote?'语伴回信':'我的回信')+' · ' : '';
        view.feedback(sender + response + '  ' + line(id, sourceLanguage).reply, true, id, run);
        const won = trailRound(run).phase==='won';
        if (won && !run.relayRequested) {
            const completed = run, trip = receipt;
            finishTrail(album, completed, trip);
            pilot.finish();
            if (camp && completed.trail.id === camp.trail && completed.wishes.includes(camp.wish)) {
                delivered = arrival.delivered();
            }
            if (context?.key) {
                void languageTreeStore.update(treeKey(), state => {
                    const accepted=completed.mode==='family' && !completed.visitor;
                    if (accepted ? sameLearner() : current() && ticket === views) finishTrail(state.starTrails ??= {}, completed, trip);
                }).then(result => {
                    if (!current() || ticket !== views) return;
                    if (!result.persisted) {
                        status = tr('这次贴纸只保留到关闭页面。');
                        toast(status);
                    }
                });
            }
        }
        timer = setTimeout(() => {
            if (!current() || ticket !== views) return;
            busy = false;
            paint();
        }, letter ? 2250 : won && team ? 1800 : round.relay ? 900 : 1450);
    }

    const session=stroll?.take();
    if (session) meet(session);
    else void init();
    return {dispose() { dead = true; disconnect(); reset(); view.dispose(); }};
}
