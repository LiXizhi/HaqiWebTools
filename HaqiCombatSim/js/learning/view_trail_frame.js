import {el, button, svgEl} from '../ui/dom.js';
import {tr, fill} from '../locale_runtime.js';
import {popup} from './view_trail_letters.js';
import {MOON_FRAME} from './trail_pilot.js';

const price = '¥' + MOON_FRAME.priceFen / 100;
const priced = pattern => fill(pattern, {price}).text;

// The cutout in the centre stays transparent over the actual expedition photo.
function moonlight() {
    const art = svgEl('svg', {viewBox:'0 0 360 216', 'aria-hidden':true, class:'moonlight'});
    art.innerHTML = `
        <defs>
            <linearGradient id="moon-gold" x2="0" y2="1"><stop stop-color="#fffadc"/><stop offset=".55" stop-color="#ffda7b"/><stop offset="1" stop-color="#d78537"/></linearGradient>
            <linearGradient id="moon-sea" x2="0" y2="1"><stop stop-color="#60eccd"/><stop offset=".46" stop-color="#258f9d"/><stop offset="1" stop-color="#112957"/></linearGradient>
            <path id="moon-spark" d="M0-8Q1-1 6 0Q1 1 0 8Q-1 1-6 0Q-1-1 0-8Z" fill="#fff4ab"/>
            <g id="moon-corner" stroke="url(#moon-gold)" stroke-width="1.5" fill="none">
                <path d="M0 74Q27 51 13 33Q9 26 6 32T15 42Q36 37 41 17Q41 7 33 7T31 16Q45 29 79 1L0 0Z" fill="#192d59"/>
                <path d="M3 47Q6 10 48 3M8 8Q21 6 23 20Q8 24 8 8" fill="#71e1cc"/>
                <path d="M18 40V68M36 30V44" stroke-width="1"/>
                <path d="M18 58L22 66 18 74 14 66Z" fill="#66ead5"/>
                <use href="#moon-spark" x="36" y="43"/>
            </g>
            <g id="moon-wave">
                <path d="M0 132Q26 144 27 164Q27 176 17 173Q11 171 16 165Q8 172 19 181Q43 198 65 172Q61 186 46 193Q72 199 98 186Q87 198 78 200L168 216H0Z" fill="url(#moon-sea)" stroke="#fff1ae" stroke-width="1.4"/>
                <path d="M1 153Q8 194 42 188Q25 191 12 184Q38 206 84 196Q54 211 28 202L65 216H0Z" fill="#16395f" stroke="#53dbd6"/>
                <path d="M0 172Q15 212 91 206L146 216H0Z" fill="#141f46" stroke="#ffd987" stroke-width="2"/>
                <circle cx="10" cy="125" r="3" fill="#9aeee6"/><circle cx="24" cy="141" r="2" fill="#fff4b8"/>
                <use href="#moon-spark" x="40" y="162"/>
            </g>
        </defs>
        <rect x="4" y="4" width="352" height="208" rx="16" fill="none" stroke="url(#moon-gold)" stroke-width="3"/>
        <rect x="9" y="9" width="342" height="198" rx="12" fill="none" stroke="#ffe6a8"/>
        <path d="M39 9Q77 46 131 15Q180 61 229 15Q283 46 321 9" stroke="#f7d18a" fill="none"/>
        <use href="#moon-corner"/><use href="#moon-corner" transform="translate(360 0)scale(-1 1)"/>
        <g fill="url(#moon-gold)" stroke="#fff3b3">
            <path d="M178 10C142 17 156 65 190 53Q202 49 204 36Q191 50 177 38T178 10"/>
            <path d="M187 18L189 25 196 27 190 31 191 38 185 33 179 36 181 29 177 24 184 24Z"/>
        </g>
        <use href="#moon-wave"/><use href="#moon-wave" transform="translate(360 0)scale(-1 1)"/>
        <path d="M54 216Q125 189 180 201Q232 191 306 216Z" fill="#1a4963" stroke="#ffdc88"/>
        <path d="M155 195Q181 201 205 195L196 205H165Z" fill="url(#moon-gold)" stroke="#fff4c7"/>
        <path d="M180 191V164Q177 181 162 191ZM184 174L198 191H184Z" fill="#8bfcdf" stroke="#fff2bb" stroke-width="1.5"/>
        <path d="M180 163L193 166 180 170Z" fill="#ffd572"/>
    `;
    for (const [i,[x,y]] of [[74,29],[113,47],[245,49],[288,31],[60,74],[306,81],[137,20],[221,21],[127,186],[231,186]].entries()) {
        const star = svgEl('use', {href:'#moon-spark', x, y, class:'moon-glint'});
        star.style.animationDelay = -i * .47 + 's';
        art.append(star);
    }
    return art;
}

export function frameOffer(page, makePhoto, cb) {
    const label = el('span');
    const update = () => {
        label.textContent = cb.pilotStatus().wanted ? tr('已记意向') : tr('预览');
    };
    const offer = button([el('b','',tr('月湾星帆相框')), el('span','frame-price',priced('拟售 {price}')), label],
        () => previewFrame(page, makePhoto, cb, update), 'trail-frame-offer');
    update();
    // A result may be below the fold on small or landscape screens.
    if (typeof IntersectionObserver !== 'function') return {offer};
    let visible = false;
    function check() {
        if (!visible || !offer.isConnected || document.hidden) return;
        cb.showOffer();
        stop();
    }
    function stop() {
        document.removeEventListener('visibilitychange',check);
        observer.disconnect();
    }
    const observer = new IntersectionObserver(entries => {
        visible = entries.at(-1).intersectionRatio >= .75;
        check();
    }, {threshold:.75});
    document.addEventListener('visibilitychange',check);
    observer.observe(offer);
    return {offer, stop};
}

function previewFrame(page, makePhoto, cb, update) {
    const {modal, body, dismiss} = popup(page, tr('月湾星帆相框'));
    modal.classList.add('trail-frame-popup');
    const photo = makePhoto();
    const art = moonlight();
    const mount = el('div','trail-frame-preview',photo,art);
    const tabs = el('div','gui-tabs frame-switch');
    const original = button(tr('原图'), () => switchFrame(false));
    const framed = button(tr('相框预览'), () => switchFrame(true));
    tabs.append(original,framed);
    function switchFrame(on) {
        original.setAttribute('aria-pressed',String(!on));
        framed.setAttribute('aria-pressed',String(on));
        art.style.display = on ? '' : 'none';
        mount.classList.toggle('framed',on);
    }
    switchFrame(true);
    const feedback = el('p','frame-feedback');
    feedback.setAttribute('role','status');
    let want;
    const choice = button('', () => {
        const status = cb.chooseFrame(want);
        refresh(status,true);
        update();
    });
    function refresh({wanted,persistent},changed) {
        want = !wanted;
        choice.className = wanted ? 'secondary' : 'primary';
        choice.textContent = wanted ? tr('撤回意向') : priced('愿意花 {price} 买');
        feedback.textContent = wanted ? tr('已记录购买意向，没有扣款。') :
            changed ? tr('已撤回，没有扣款。') : tr('仅调查购买意向，未开售，不扣款。');
        if (!persistent) feedback.append(' ',tr('本次选择仅在此页面有效。'));
    }
    refresh(cb.pilotStatus(),false);
    const details = el('div','frame-detail',el('strong','',priced('拟售 {price}')),el('span','',tr('一次解锁，适用于所有寻宝合影。')));
    body.append(el('div','frame-content',mount,tabs,details,feedback,
        el('div','trail-actions',button(tr('返回游戏'),dismiss,'secondary'),choice)));
    modal.showModal();
    cb.previewFrame();
}

export function showTrailRecords(page, cb) {
    const {modal, body} = popup(page, tr('试玩记录'));
    modal.classList.add('trail-frame-popup');
    const state = cb.pilotStatus();
    const contents = el('div','frame-content trail-records',
        el('strong','',fill('本机寻宝 {played} 局，完成 {finished} 局。',state).text),
        el('p','',tr('记录包含随机浏览器编号、时间、玩法、相框预览和意向选择。没有姓名、聊天内容或照片。')));
    if (!state.persistent) contents.append(el('p','',tr('关闭此页面后，本次记录会丢失。')));
    if (state.truncated) contents.append(el('p','',tr('记录已达上限，只保留早期数据和最近选择。')));
    if (state.canShare) {
        const consent = el('input');
        consent.type = 'checkbox';
        consent.checked = state.sharing;
        consent.onchange = () => cb.sharePilot(consent.checked);
        contents.append(el('label','',consent,tr('允许将之后的试玩记录匿名发给开发组，可随时关闭。')));
        if (state.failed) contents.append(el('p','',tr('有记录未发出，可导出本机记录。')));
    } else contents.append(el('p','',tr('记录只保存在本机。导出后可自行分享给开发组。')));
    const link = el('a','secondary',tr('导出匿名记录'));
    link.download = 'haqi-trail.json';
    link.onclick = () => {
        const url = URL.createObjectURL(new Blob([JSON.stringify(cb.exportPilot())], {type:'application/json'}));
        link.href = url;
        setTimeout(() => URL.revokeObjectURL(url), 30000);
    };
    contents.append(link);
    body.append(contents);
    modal.showModal();
}
