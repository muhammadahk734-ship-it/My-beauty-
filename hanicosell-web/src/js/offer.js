import { $$, toast } from './ui.js';

export function initCopyCode() {
  $$('[data-copy-code]').forEach((btn) => btn.addEventListener('click', async () => {
    const code = btn.dataset.copyCode;
    let copied = false;
    try { await navigator.clipboard.writeText(code); copied = true; } catch {
      const ta = Object.assign(document.createElement('textarea'), { value: code });
      ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.append(ta); ta.select();
      try { copied = document.execCommand('copy'); } catch { copied = false; }
      ta.remove();
    }
    const label = btn.querySelector('[data-label]');
    label.textContent = copied ? 'Copied' : 'Copy';
    toast(copied ? `Code ${code} copied` : `Copy failed — the code is ${code}`);
    setTimeout(() => { label.textContent = 'Copy'; }, 1800);
  }));
}
