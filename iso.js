const blogOf = () => (location.pathname.match(/^\/blog\/[^/]+\/[^/]+\/(\d+)/) || [])[1] || '';

async function apply() {
    const { dark = true, md = {} } = await browser.storage.local.get(['dark', 'md']);
    const root = document.documentElement;
    root.classList.toggle('blggaq-dark', dark);
    const blog = blogOf();
    root.dataset.blggaqMd = blog && md[blog] ? '1' : '0';
    root.dataset.blggaqBlog = blog;
}

apply();
browser.storage.onChanged.addListener(apply);
let last = location.href;
setInterval(() => { if (location.href !== last) { last = location.href; apply(); } }, 500);
