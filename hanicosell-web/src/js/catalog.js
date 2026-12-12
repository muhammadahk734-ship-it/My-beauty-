import { $, $$, scrollToEl } from './ui.js';

/* Category chips + search work together: a product shows only if it matches both. */
export function initCatalog(headerHeight) {
  const grid = $('[data-product-grid]');
  if (!grid) return;
  const cards = $$('[data-product]', grid);
  const chips = $$('[data-filter]');
  const searches = $$('[data-search]');
  const empty = $('[data-empty]');
  const status = $('[data-results-status]');
  const section = $('#collection');
  let category = 'all';
  let query = '';

  const norm = (s) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').trim();

  function apply() {
    const words = norm(query).split(/\s+/).filter(Boolean);
    let shown = 0;
    cards.forEach((c) => {
      // A card can belong to several categories (its filter id, product type and tags), space-separated.
      const okCat = category === 'all' || c.dataset.category.split(' ').includes(category);
      const okSearch = words.every((w) => c.dataset.searchText.includes(w));
      const show = okCat && okSearch;
      c.hidden = !show;
      c.classList.toggle('hidden', !show);
      if (show) shown++;
    });
    chips.forEach((ch) => ch.setAttribute('aria-pressed', String(ch.dataset.filter === category)));
    empty.hidden = shown > 0;
    grid.hidden = shown === 0;
    status.textContent = shown ? `${shown} product${shown === 1 ? '' : 's'} shown` : 'No products found';
  }

  chips.forEach((ch) => ch.addEventListener('click', () => { category = ch.dataset.filter; apply(); }));

  searches.forEach((input) => {
    input.addEventListener('input', () => {
      query = input.value;
      searches.forEach((o) => { if (o !== input) o.value = input.value; });
      apply();
    });
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') { e.preventDefault(); scrollToEl(section, headerHeight); }
    });
  });

  $('[data-reset-filters]')?.addEventListener('click', () => {
    category = 'all';
    query = '';
    searches.forEach((s) => { s.value = ''; });
    apply();
    chips[0]?.focus();
  });

  $$('[data-category-jump]').forEach((a) => a.addEventListener('click', (e) => {
    e.preventDefault();
    category = a.dataset.categoryJump;
    apply();
    scrollToEl(section, headerHeight);
    history.replaceState(null, '', '#collection');
    setTimeout(() => $(`[data-filter="${category}"]`)?.focus({ preventScroll: true }), 400);
  }));

  apply();
}
