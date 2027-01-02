const blogOf = () => (location.pathname.match(/^\/blog\/(?:[a-z-]+\/)+(\d+)/) || [])[1] || '';

function light(color) {
    const m = /rgba?\(([\d.]+), ([\d.]+), ([\d.]+)(?:, ([\d.]+))?\)/.exec(color);
    if (!m || m[4] === '0') return null;
    return (m[1] * 299 + m[2] * 587 + m[3] * 114) / 1000 > 127;
}

function alreadyDark() {
    if (document.documentElement.dataset.darkreaderScheme === 'dark') return true;
    if (!document.body) return false;
    const style = getComputedStyle(document.body);
    const back = light(style.backgroundColor);
    return back === null ? light(style.color) === true : !back;
}

let darkOn = false;

function paint() {
    const root = document.documentElement;
    root.classList.toggle('blggaq-dark', darkOn);
    root.classList.toggle('blggaq-invert', darkOn && !alreadyDark());
}

async function apply() {
    const { dark = true, md = {} } = await browser.storage.local.get(['dark', 'md']);
    const root = document.documentElement;
    darkOn = dark;
    paint();
    const blog = blogOf();
    root.dataset.blggaqMd = blog && md[blog] ? '1' : '0';
    root.dataset.blggaqBlog = blog;
}

apply();
browser.storage.onChanged.addListener(apply);
let last = location.href;
new MutationObserver(paint).observe(document.documentElement, { attributes: true, attributeFilter: ['data-darkreader-scheme'] });
setInterval(() => {
    paint();
    if (location.href !== last) { last = location.href; apply(); }
}, 500);
