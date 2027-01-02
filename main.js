(() => {
    const HEAD = /^(#{1,6})\s/;
    const done = new WeakSet();
    const marked = new WeakMap();
    const md = () => document.documentElement.dataset.blggaqMd === '1';

    const FENCE = /^ {0,3}(`{3,}|~{3,})(.*)$/;

    function fenceAfter(text, open) {
        const m = FENCE.exec(text);
        if (!m) return open;
        if (!open) return m[1][0] === '`' && m[2].includes('`') ? '' : m[1];
        return m[1][0] === open[0] && m[1].length >= open.length && !m[2].trim() ? '' : open;
    }

    const LEVELS = [1, 2, 3, 4, 5, 6].map(n => 'blggaq-h' + n);

    function markLines(cm) {
        cm.operation(() => {
            let fence = '';
            cm.eachLine(line => {
                const m = md() && !fence && HEAD.exec(line.text);
                fence = fenceAfter(line.text, fence);
                const now = m ? LEVELS[m[1].length - 1] : '';
                const was = marked.get(line) || '';
                if (now === was) return;
                if (was) cm.removeLineClass(line, 'text', `blggaq-hline ${was}`);
                if (now) cm.addLineClass(line, 'text', `blggaq-hline ${now}`);
                marked.set(line, now);
            });
        });
    }

    function attrOf(tag, name) {
        const m = tag.match(new RegExp(`\\s${name}\\s*=\\s*("([^"]*)"|'([^']*)')`, 'i'));
        return m ? (m[2] ?? m[3]) : null;
    }

    const quote = s => s.replace(/"/g, '&quot;');

    function unwrapImages(text) {
        return text.replace(/<(div|p)\b[^>]*class\s*=\s*["'][^"']*\bseparator\b[^"']*["'][^>]*>([\s\S]*?)<\/\1>/gi, (all, _t, inner) => {
            const imgs = inner.match(/<img\b[^>]*>/gi) || [];
            if (imgs.length !== 1) return all;
            const rest = inner.replace(/<img\b[^>]*>/i, '').replace(/<\/?a\b[^>]*>/gi, '').replace(/&nbsp;|\s/g, '');
            if (rest) return all;
            const src = attrOf(imgs[0], 'src');
            if (!src) return all;
            const alt = attrOf(imgs[0], 'alt') || '';
            const a = inner.match(/<a\b[^>]*>/i);
            const href = a && attrOf(a[0], 'href');
            const full = href && /^https:\/\/blogger\.googleusercontent\.com\//.test(href) ? href : src;
            return `<img src="${quote(full)}" alt="${quote(alt)}">`;
        });
    }

    function hook(cm) {
        if (done.has(cm)) return;
        done.add(cm);
        const sync = () => markLines(cm);
        sync();
        new MutationObserver(sync).observe(document.documentElement, { attributes: true, attributeFilter: ['data-blggaq-md'] });
        cm.on('changes', () => markLines(cm));
        cm.on('beforeChange', (_cm, ch) => {
            if (!md() || !ch.update || ch.origin === 'setValue') return;
            const joined = ch.text.join('\n');
            if (!/separator/i.test(joined)) return;
            let out = unwrapImages(joined);
            if (out === joined) return;
            if (!out.endsWith('\n')) out += '\n';
            ch.update(ch.from, ch.to, out.split('\n'));
        });
    }

    const FRAME_CSS = `
        h1, h2, h3, h4, h5, h6 { position: relative; }
        h1::before, h2::before, h3::before, h4::before, h5::before, h6::before {
            position: absolute; right: 100%; margin-right: 8px; font: 700 11px/1.6 monospace; color: #7a8bb5; }
        h1::before { content: 'H1'; } h2::before { content: 'H2'; } h3::before { content: 'H3'; }
        h4::before { content: 'H4'; } h5::before { content: 'H5'; } h6::before { content: 'H6'; }
        body { padding-left: 32px !important; }
        html.blggaq-look { color-scheme: dark; background: transparent; }
        html.blggaq-look body {
            box-sizing: border-box; max-width: 824px; margin: 0 auto !important; padding: 32px 32px 96px !important;
            background: transparent !important; color: oklch(94% 0.015 270); font-size: 16px; line-height: 1.75; caret-color: oklch(75% 0.111 255); }
        html.blggaq-look a { color: oklch(78% 0.1 255); }`;

    const looking = () => document.documentElement.classList.contains('blggaq-look');

    function frames() {
        document.querySelectorAll('iframe.editable').forEach(f => {
            let doc;
            try { doc = f.contentDocument; } catch { return; }
            if (!doc || !doc.head) return;
            if (!doc.querySelector('style.blggaq-frame')) {
                const st = doc.createElement('style');
                st.className = 'blggaq-frame';
                st.textContent = FRAME_CSS;
                doc.head.append(st);
            }
            doc.documentElement.classList.toggle('blggaq-look', looking());
        });
    }

    const TOOLS = '.oqVKcb, .Qy5T6b';
    const MENUS = '.JPdR6b, .oqVKcb .ncFHed, .Qy5T6b .ncFHed';
    const MENU_GAP = 8;
    const MENU_WAIT_MS = 1000;
    const OPEN_KEYS = new Set(['Enter', ' ', 'ArrowDown', 'ArrowUp']);
    const lifted = new Set();
    let liftRun = 0;

    function liftMenus(run, until) {
        if (run !== liftRun) return;
        const tools = [...document.querySelectorAll(TOOLS)].find(t => t.offsetHeight);
        if (!tools || !looking()) return;
        const top = tools.getBoundingClientRect().top - MENU_GAP;
        for (const menu of document.querySelectorAll(MENUS)) {
            const now = menu.getBoundingClientRect();
            if (!now.height) continue;
            const moved = parseFloat((menu.style.translate || '0px 0px').split(' ')[1]) || 0;
            const shift = Math.round(top - (now.bottom - moved));
            if (shift === moved) continue;
            menu.style.translate = `0px ${shift}px`;
            lifted.add(menu);
        }
        if (performance.now() < until) requestAnimationFrame(() => liftMenus(run, until));
    }

    function onPress(e) {
        if (e.type === 'keydown' && !OPEN_KEYS.has(e.key)) return;
        const inTools = e.target.closest && e.target.closest(TOOLS);
        liftRun++;
        if (!inTools) {
            if (e.target.closest && e.target.closest('.JPdR6b')) return;
            for (const menu of lifted) menu.style.translate = '';
            lifted.clear();
            return;
        }
        liftMenus(liftRun, performance.now() + MENU_WAIT_MS);
    }

    document.addEventListener('mousedown', onPress, true);
    document.addEventListener('keydown', onPress, true);

    let looked = null;

    function refreshEditors() {
        if (looked === looking()) return;
        looked = looking();
        document.querySelectorAll('.CodeMirror').forEach(n => n.CodeMirror && n.CodeMirror.refresh());
    }

    function titleHint() {
        const title = document.querySelector('.LYkI7 input[aria-label]');
        if (!title) return;
        const text = looking() ? title.getAttribute('aria-label') : '';
        if (title.placeholder !== text) title.placeholder = text;
    }

    function scan() {
        document.querySelectorAll('.CodeMirror').forEach(n => n.CodeMirror && hook(n.CodeMirror));
        frames();
        refreshEditors();
        titleHint();
    }

    new MutationObserver(scan).observe(document.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });
    scan();
    window.__blggaqUnwrap = unwrapImages;
})();
