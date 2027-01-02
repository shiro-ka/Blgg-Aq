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
        h1, h2, h3, h4, h5, h6 { box-shadow: -6px 0 0 #d2367a; position: relative; }
        h1::before, h2::before, h3::before, h4::before, h5::before, h6::before {
            position: absolute; right: 100%; margin-right: 10px; font: 700 11px/1.6 monospace; color: #d2367a; }
        h1::before { content: 'H1'; } h2::before { content: 'H2'; } h3::before { content: 'H3'; }
        h4::before { content: 'H4'; } h5::before { content: 'H5'; } h6::before { content: 'H6'; }
        body { padding-left: 32px !important; }
        html.blggaq-invert img, html.blggaq-invert video { filter: invert(1) hue-rotate(180deg); }`;

    function darkText(color) {
        const [red, green, blue] = (color.match(/[\d.]+/g) || [255, 255, 255]).map(Number);
        return (red * 299 + green * 587 + blue * 114) / 1000 < 128;
    }

    function frames() {
        const root = document.documentElement.classList;
        const inverted = root.contains('blggaq-invert');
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
            const plain = root.contains('blggaq-dark') && !inverted && doc.body && darkText(doc.defaultView.getComputedStyle(doc.body).color);
            f.classList.toggle('blggaq-light', !!plain);
            doc.documentElement.classList.toggle('blggaq-invert', inverted || !!plain);
        });
    }

    function scan() {
        document.querySelectorAll('.CodeMirror').forEach(n => n.CodeMirror && hook(n.CodeMirror));
        frames();
    }

    new MutationObserver(scan).observe(document.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });
    scan();
    window.__blggaqUnwrap = unwrapImages;
})();
