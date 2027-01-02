const blogOf = () => (location.pathname.match(/^\/blog\/(?:[a-z-]+\/)+(\d+)/) || [])[1] || '';

const pageOf = () => /^\/blog\/(post|page)\/edit\//.test(location.pathname) ? 'edit' : '';

function keepOtherDarkAway(on) {
    const old = document.querySelector('meta.blggaq-lock');
    if (!on) return old && old.remove();
    if (old || !document.head) return;
    const meta = document.createElement('meta');
    meta.className = 'blggaq-lock';
    meta.name = 'darkreader-lock';
    document.head.append(meta);
}

async function apply() {
    const { dark = true, md = {} } = await browser.storage.local.get(['dark', 'md']);
    const root = document.documentElement;
    look = dark;
    root.classList.toggle('blggaq-look', look);
    root.dataset.blggaqPage = pageOf();
    keepOtherDarkAway(look);
    const blog = blogOf();
    root.dataset.blggaqMd = blog && md[blog] ? '1' : '0';
    root.dataset.blggaqBlog = blog;
}

let look = false;
apply();
browser.storage.onChanged.addListener(apply);
let last = location.href;
setInterval(() => {
    keepOtherDarkAway(look);
    if (location.href !== last) { last = location.href; apply(); }
}, 500);
