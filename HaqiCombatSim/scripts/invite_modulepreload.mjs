// The source page can preload js/adventure_app.js directly. During a build,
// Vite treats that link as an asset and copies the unbundled source under
// another hash. Remove it before asset discovery and use Rollup's graph.
const sourceHint = /<link\b(?=[^>]*\brel\s*=\s*["']modulepreload["'])(?=[^>]*\bhref\s*=\s*["'](?:\.\/)?js\/adventure_app\.js["'])[^>]*>/gi;

export function inviteModulePreload() {
    return [{
        name: 'invite-remove-source-preload',
        apply: 'build',
        transformIndexHtml: {
            order: 'pre',
            handler(html, ctx) {
                if (ctx.path === '/Haqi.html') return html.replace(sourceHint, '');
            },
        },
    }, {
        name: 'invite-preload-adventure',
        apply: 'build',
        transformIndexHtml: {
            order: 'post',
            handler(html, {path, bundle}) {
                if (path !== '/Haqi.html') return;
                const app = Object.values(bundle).find(file => file.type === 'chunk' &&
                    file.moduleIds.some(id => id.replaceAll('\\', '/').endsWith('/js/adventure_app.js')));
                if (!app) throw Error('邀请包缺少冒险入口模块');

                // Preserve boot order (including locale selection). Fetch only
                // static imports and leave lazy features to import() as usual.
                const seen = new Set();
                const existing = new Set(Array.from(html.matchAll(
                    /<(?:link|script)\b[^>]*?\s(?:href|src)\s*=\s*["'](?:\.\/)?([^"']+)["']/gi
                ), match => match[1]));
                const tags = [];
                function visit(chunk) {
                    if (chunk?.type !== 'chunk' || seen.has(chunk.fileName)) return;
                    seen.add(chunk.fileName);
                    const href = './' + chunk.fileName;
                    if (!existing.has(chunk.fileName)) {
                        tags.push({tag: 'link', injectTo: 'head', attrs: {rel: 'modulepreload', crossorigin: true, href}});
                    }
                    for (const name of chunk.imports) visit(bundle[name]);
                }
                visit(app);
                return tags;
            },
        },
    }];
}
