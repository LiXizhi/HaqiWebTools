// Shared by the entry controller and cinematic: claim modal focus before lazy imports.
export function createPrologueLoading(host, locale) {
    const doc = host.ownerDocument;
    const layer = doc.createElement('dialog');
    layer.className = 'prologue-layer';
    layer.setAttribute('aria-label', locale === 'en' ? 'Magic Haqi · Prologue' : '魔法哈奇 · 序章');
    layer.setAttribute('aria-busy', 'true');
    const stageNode = doc.createElement('div');
    stageNode.className = 'pl-stage';
    const loading = doc.createElement('p');
    loading.className = 'pl-loading';
    loading.setAttribute('role', 'status');
    loading.textContent = locale === 'en' ? 'Preparing the prologue…' : '正在准备序章…';
    layer.append(stageNode, loading);
    host.append(layer);
    layer.oncancel = event => event.preventDefault();
    layer.showModal();
    return { layer, stageNode, loading, dispose() { layer.close(); layer.remove(); } };
}
