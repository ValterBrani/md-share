/* Light or dark. Loaded in <head>, before the page is drawn, so the saved choice never flashes. */
(function () {
    'use strict';

    const KEY = 'md-share-theme';
    const root = document.documentElement;
    const system = matchMedia('(prefers-color-scheme: dark)');

    let saved = null;
    try { saved = localStorage.getItem(KEY); } catch { /* storage blocked: follow the system */ }
    if (saved === 'light' || saved === 'dark') root.dataset.theme = saved;

    const isDark = () => (root.dataset.theme || (system.matches ? 'dark' : 'light')) === 'dark';

    document.addEventListener('DOMContentLoaded', () => {
        const button = document.getElementById('theme');
        const label = () => { button.textContent = isDark() ? 'Light theme' : 'Dark theme'; };
        button.addEventListener('click', () => {
            root.dataset.theme = isDark() ? 'light' : 'dark';
            try { localStorage.setItem(KEY, root.dataset.theme); } catch { /* applies to this visit only */ }
            label();
        });
        system.addEventListener('change', label);
        label();
    });
})();
