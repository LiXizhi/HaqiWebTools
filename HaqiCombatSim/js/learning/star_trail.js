import {fetchJson} from '../runtime_data.js';
import {assetUrl} from '../adventure_media_core.js';
import {wordLanguage, wordTreeKey} from '../word_lexicon_core.js';
import {chooseWish, collectWish, finishTrail, matchesSpell, startTrail, trailLine, trailRound, WISHES} from '../star_trail_core.js';
import {languageTreeContext, languageTreeStore, watchTreeText} from './language_tree_capture.js';
import {recordWordPractice} from './language_course.js';
import {cancelBrowserSpeech, speakBrowserText} from './browser_speech.js';
import {createTrailView} from './view_star_trail.js';

let source;
async function trailResources(mode) {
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
    const items = Object.fromEntries(data.trails.flatMap(trail => [...trail.items, trail.art]).map(id =>
        [id, {...art[id], url: assetUrl(art[id], mode)}]));
    const backgrounds = Object.fromEntries(data.trails.map(({scene}) => [scene, assetUrl(scenery.assets[scene], mode)]));
    return {data, items, backgrounds};
}

export function openStarTrail({root, getContext, close, toast, sound, load = trailResources, makeView = createTrailView}) {
    const {assets, save, world, roleEpoch} = getContext();
    const context = languageTreeContext();
    const current = () => {
        const ctx = getContext(), learner = languageTreeContext();
        return !dead && ctx.stage === 'world' && ctx.panel === 'star-trail' && ctx.world === world
            && ctx.roleEpoch === roleEpoch && context?.key === learner?.key && context?.epoch === learner?.epoch;
    };
    let dead = false, resources, run, receipt, selected = 0, album = {}, views = 0;
    let language = wordLanguage(save.languageLearning?.target) === 'zh' ? 'zh' : 'en';
    let timer, unwatch, busy = false, attempts = 0, assisted = false, pending = null, status = '';
    const native = () => language === 'en' ? 'zh' : 'en';
    const treeKey = () => wordTreeKey(context.key, language);
    const line = (id, locale = language) => trailLine(resources.data, id, locale);
    const view = makeView(root, {assets, save}, {
        close, start, wish, collect, submit, listen,
        select(index) { selected = index; paint(); },
        async swap() { language = native(); await loadAlbum(); },
        hint() { assisted = true; },
        lobby() { reset(); run = null; paint(); },
        next() { selected = (selected + 1) % resources.data.trails.length; start(run.mode); },
        retry: init,
    });

    function reset() {
        views++;
        clearTimeout(timer);
        unwatch?.();
        cancelBrowserSpeech();
        busy = false;
        attempts = 0;
        pending = null;
        assisted = false;
        status = '';
    }

    async function loadAlbum() {
        const ticket = ++views;
        view.loading();
        const result = context?.key && await languageTreeStore.read(treeKey());
        if (!current() || ticket !== views) return;
        album = result?.state.starTrails || {};
        status = result?.persisted ? '' : '本机记录不可用，本次可以照常玩。';
        paint();
    }

    async function init() {
        view.loading();
        try {
            resources = await load(assets.mode);
            if (current()) await loadAlbum();
        } catch { if (current()) view.failed(); }
    }

    function paint() {
        if (!current()) return;
        unwatch?.();
        const round = run && trailRound(run);
        view.paint({...resources, selected, language, native: native(), album, status, run, round, pending, line});
        if (round?.target && !pending) {
            const request = round.relay ? 'word' : 'request';
            if (run.mode === 'family' && !round.relay) return;
            unwatch = watchTreeText(view.prompt(), {
                source: 'star-trail', label: run.trail.title, text: line(round.target)[request],
                zh: line(round.target, 'zh')[request], locale: language,
            });
        }
    }

    function start(mode) {
        reset();
        const trail = resources.data.trails[selected];
        receipt = crypto.randomUUID();
        run = startTrail(trail, parseInt(receipt.slice(0, 8), 16), mode, album[trail.id]?.review, album[trail.id]?.stickers);
        view.center();
        paint();
    }

    function listen(text) {
        if (!speakBrowserText(text, language === 'zh' ? 'zh-CN' : language)) toast('设备暂时无法朗读，可以看文字线索。');
    }

    function wish(id) {
        if (!current() || busy) return;
        if (!pending) {
            if (chooseWish(run, id) === run) return;
            pending = id;
        } else {
            run = chooseWish(run, pending);
            pending = null;
            cancelBrowserSpeech();
        }
        paint();
    }

    function submit(text) {
        if (!current() || busy || !text.trim()) return;
        const {target} = trailRound(run);
        if (!target) return;
        if (matchesSpell(text, line(target), language)) collect(target, true);
        else {
            assisted = true;
            view.feedback('再试试这个词 · ' + line(target).word, false);
        }
    }

    function record(target, spell, id) {
        if (!context?.key) return;
        const ticket = views;
        void recordWordPractice({
            id, words: [line(target).word], language, source: 'star-trail',
            input: spell ? 'text' : 'read', attempts, assisted,
        }, () => current() && ticket === views).catch(() => {
            if (current() && ticket === views) toast('这次练习未能保存，仍可继续寻宝。');
        });
    }

    async function collect(id, spell = false) {
        if (!current() || busy) return;
        const round = trailRound(run);
        if (round.phase !== 'find' || !round.choices.includes(id)) return;
        const ticket = views;
        busy = true;
        attempts++;
        cancelBrowserSpeech();
        await view.walk(id, spell);
        if (!current() || ticket !== views) return;
        const before = run;
        run = collectWish(run, id, spell);
        if (run.step === before.step) {
            busy = false;
            assisted = true;
            view.feedback(line(id).word + ' · ' + line(id, native()).word + '，再找找看！', false, id);
            return;
        }
        sound.play('petJoin');
        record(id, spell, 'trail:' + receipt + ':' + before.step);
        const response = line(id).reply;
        view.feedback(response + '  ' + line(id, native()).reply, true, id, run);
        const won = run.step === WISHES * 2;
        if (won) {
            const completed = run, trip = receipt;
            finishTrail(album, completed, trip);
            if (context?.key) {
                void languageTreeStore.update(treeKey(), state => {
                    if (current() && ticket === views) finishTrail(state.starTrails ??= {}, completed, trip);
                }).then(result => {
                    if (!current() || ticket !== views) return;
                    if (!result.persisted) {
                        status = '这次贴纸只保留到关闭页面。';
                        toast(status);
                    }
                });
            }
        }
        timer = setTimeout(() => {
            if (!current() || ticket !== views) return;
            busy = false;
            attempts = 0;
            assisted = false;
            paint();
        }, round.relay ? 900 : 1450);
    }

    void init();
    return {dispose() { dead = true; reset(); view.dispose(); }};
}
