import { $ } from './util.js';

export function initContact() {
  const btn = $('#copyMail');
  const msg = $('#copyMsg');
  if (!btn) return;
  btn.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(btn.dataset.mail);
      btn.textContent = 'Copied ✓';
      msg.textContent = 'Email address copied to clipboard';
    } catch {
      btn.textContent = 'Press Ctrl+C';
      const range = document.createRange();
      range.selectNodeContents($('.mega'));
      const sel = getSelection(); sel.removeAllRanges(); sel.addRange(range);
    }
    setTimeout(() => { btn.textContent = 'Copy'; }, 2000);
  });
}
