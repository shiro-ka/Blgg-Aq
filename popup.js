const q = s => document.querySelector(s);

(async () => {
    const [tab] = await browser.tabs.query({ active: true, currentWindow: true });
    const blog = ((tab && tab.url || '').match(/^https:\/\/www\.blogger\.com\/blog\/(?:[a-z-]+\/)+(\d+)/) || [])[1] || '';
    const { dark = true, md = {} } = await browser.storage.local.get(['dark', 'md']);
    q('.dark').checked = dark;
    q('.dark').addEventListener('change', e => browser.storage.local.set({ dark: e.target.checked }));
    if (!blog) {
        q('.blog-row').hidden = true;
        q('.note').textContent = 'Blogger の記事の一覧か編集画面で開くと、ブログごとの切り替えが出ます';
        return;
    }
    q('.md').checked = !!md[blog];
    q('.md').addEventListener('change', async e => {
        const { md: cur = {} } = await browser.storage.local.get('md');
        cur[blog] = e.target.checked;
        await browser.storage.local.set({ md: cur });
    });
})();
