/* Product search: 1-2 akshar se hi suggestion. Browser aur Node dono me chalta hai. */
(function (root) {
  'use strict';

  // Sirf Latin accents hataye jaate hain; Hindi ki matra waise hi rehti hai.
  function norm(s) {
    return String(s || '')
      .normalize('NFKD')
      .replace(/[\u0300-\u036f]/g, '')
      .normalize('NFC')
      .toLowerCase()
      .replace(/[^\p{L}\p{M}\p{N}]+/gu, ' ')
      .trim();
  }

  // Ek galti (galat, chhuta ya extra akshar, ya do akshar ulte) maaf.
  function oneEdit(a, b) {
    if (a === b) return true;
    if (Math.abs(a.length - b.length) > 1) return false;
    let i = 0;
    while (i < a.length && a[i] === b[i]) i++;
    if (a.length === b.length) {
      return a.slice(i + 1) === b.slice(i + 1) ||
        (a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2));
    }
    return a.length > b.length ? a.slice(i + 1) === b.slice(i) : a.slice(i) === b.slice(i + 1);
  }

  // Ek type kiya hua shabd product se kitna milta hai (0 = nahi milta).
  function tokenScore(t, words, joined) {
    let best = 0;
    words.forEach(function (w, i) {
      if (w.startsWith(t)) best = Math.max(best, i === 0 ? 100 : 80);
      else if (w.includes(t)) best = Math.max(best, 40);
      else if (t.length >= 4 &&
        (oneEdit(t, w.slice(0, t.length)) || oneEdit(t, w.slice(0, t.length + 1)) ||
          oneEdit(t, w.slice(0, t.length - 1)))) best = Math.max(best, 20);
    });
    if (!best && joined.includes(t)) best = 30;
    return best;
  }

  function score(query, product) {
    const q = norm(query);
    if (!q) return 0;
    const name = norm(product.name);
    const words = (name + ' ' + norm(product.category)).split(' ').filter(Boolean);
    const joined = name.replace(/ /g, '');
    let total = 0;
    for (const t of q.split(' ')) {
      const s = tokenScore(t, words, joined);
      if (!s) {
        // Pehle akshar: "at" => "Apollo Tyre"
        const initials = words.map(function (w) { return w[0]; }).join('');
        const flat = q.replace(/ /g, '');
        return flat.length > 1 && initials.startsWith(flat) ? 25 : 0;
      }
      total += s;
    }
    return total + (name.startsWith(q) ? 100 : 0);
  }

  function search(query, products) {
    return products
      .map(function (p) { return { p: p, s: score(query, p) }; })
      .filter(function (x) { return x.s > 0; })
      .sort(function (a, b) {
        return b.s - a.s || (b.p.uses || 0) - (a.p.uses || 0) || a.p.name.localeCompare(b.p.name);
      })
      .map(function (x) { return x.p; });
  }

  const api = { norm: norm, search: search };
  if (typeof module !== 'undefined') module.exports = api;
  else root.Search = api;
})(this);
