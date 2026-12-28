(function () {
  'use strict';
  const $ = function (id) { return document.getElementById(id); };
  const native = window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform();
  const plugins = native ? window.Capacitor.Plugins : {};
  const LOW = 2; // itna ya isse kam stock = "kam stock"

  let products = [];
  let category = '';
  let lowOnly = false;
  let selected = null; // Set jab kai photo chun rahe ho
  let editing = null; // { product, photo, thumb }
  let current = null; // detail screen wala product
  const stack = []; // khuli hui screens
  const urls = {}; // screen ki photo ke object URL

  /* ---------- chhote helpers ---------- */
  function toast(msg) {
    const t = $('toast');
    t.textContent = msg;
    t.hidden = false;
    clearTimeout(toast.timer);
    toast.timer = setTimeout(function () { t.hidden = true; }, 3000);
  }
  function el(tag, cls, text) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined) e.textContent = text;
    return e;
  }
  const money = function (n) { return '₹' + Number(n).toLocaleString('en-IN'); };
  const has = function (v) { return v !== null && v !== undefined && v !== ''; };
  const num = function (v) { return v === '' || !isFinite(v) ? null : Math.max(0, Number(v)); };
  const newId = function () { return Date.now().toString(36) + Math.random().toString(36).slice(2, 8); };
  function setImage(img, blob) {
    if (urls[img.id]) URL.revokeObjectURL(urls[img.id]);
    urls[img.id] = blob ? URL.createObjectURL(blob) : '';
    if (blob) img.src = urls[img.id];
    else img.removeAttribute('src');
  }

  /* ---------- screens (phone ka back button bhi kaam kare) ---------- */
  function openScreen(id) {
    $(id).hidden = false;
    $(id).scrollTop = 0;
    stack.push(id);
    history.pushState({ n: stack.length }, '');
  }
  function closeTop() {
    const id = stack.pop();
    if (id) $(id).hidden = true;
  }
  window.addEventListener('popstate', closeTop);
  const back = function () { if (stack.length) history.back(); };
  document.addEventListener('click', function (e) {
    if (e.target.closest('[data-close]')) back();
  });
  if (plugins.App) {
    plugins.App.addListener('backButton', function () {
      if (stack.length) history.back();
      else if (selected) endSelect();
      else if ($('q').value) { $('q').value = ''; render(); }
      else plugins.App.exitApp();
    });
  }

  /* ---------- shortcut se khulne par ---------- */
  function runAction(action) {
    if (stack.length) return; // koi screen khuli hai to use mat chhedo
    if (action === 'add') openEditor(null); // camera ke liye ek tap chahiye
    else if (action === 'search') $('q').focus();
  }
  const actionOf = function (url) { return String(url || '').replace(/^dukaan:\/\//, ''); };

  /* ---------- list, search, suggestion ---------- */
  function visible() {
    const q = $('q').value.trim();
    let list = q ? Search.search(q, products)
      : products.slice().sort(function (a, b) { return (b.used || b.created) - (a.used || a.created); });
    if (category) list = list.filter(function (p) { return p.category === category; });
    if (lowOnly) list = list.filter(function (p) { return has(p.stock) && p.stock <= LOW; });
    return list;
  }

  const thumbs = new Map(); // id -> object URL
  function thumbUrl(p) {
    if (!p.thumb) return null;
    const c = thumbs.get(p.id);
    if (c && c.blob === p.thumb) return c.url;
    if (c) URL.revokeObjectURL(c.url);
    const url = URL.createObjectURL(p.thumb);
    thumbs.set(p.id, { blob: p.thumb, url: url });
    return url;
  }

  function card(p) {
    const c = el('div', 'card' + (selected && selected.has(p.id) ? ' sel' : ''));
    const url = thumbUrl(p);
    const img = el(url ? 'img' : 'div', url ? '' : 'ph');
    if (url) { img.src = url; img.alt = p.name; img.loading = 'lazy'; }
    const tap = function () { selected ? toggleSelect(p) : openDetail(p); };
    img.onclick = tap;
    const title = el('div', 't', p.name);
    title.onclick = tap;
    const bits = [];
    if (has(p.price)) bits.push(money(p.price));
    if (has(p.stock)) bits.push(p.stock === 0 ? 'Khatam' : 'Stock ' + p.stock);
    const sub = el('div', 's' + (has(p.stock) && p.stock <= LOW ? ' low' : ''), bits.join(' · '));
    c.append(img, title, sub);
    if (!selected) {
      const b = el('button', '', '📤 Photo bhejo');
      b.onclick = function () { share([p]); };
      c.append(b);
    }
    return c;
  }

  function render() {
    const q = $('q').value.trim();
    const list = visible();
    $('grid').replaceChildren(...list.map(card));

    // Poora naam suggestion: 1-2 akshar likhte hi
    $('suggest').replaceChildren(...(q ? list.slice(0, 6) : [])
      .filter(function (p) { return Search.norm(p.name) !== Search.norm(q); })
      .map(function (p) {
        const b = el('button', '', p.name);
        b.onclick = function () { $('q').value = p.name; render(); openDetail(p); };
        return b;
      }));

    const cats = [...new Set(products.map(function (p) { return p.category; }).filter(Boolean))].sort();
    if (category && !cats.includes(category)) category = '';
    const chips = cats.length ? [''].concat(cats) : [];
    const chipEls = chips.map(function (name) {
      const b = el('button', name === category ? 'on' : '', name || 'Sab');
      b.onclick = function () { category = name; render(); };
      return b;
    });
    if (lowOnly) {
      const b = el('button', 'on', 'Kam stock ✕');
      b.onclick = function () { lowOnly = false; render(); };
      chipEls.unshift(b);
    }
    $('chips').replaceChildren(...chipEls);

    $('empty').textContent = list.length ? ''
      : !products.length ? 'Abhi koi product nahi hai. Neeche "📷 Naya product" dabao, photo khincho aur naam likho.'
        : 'Ye product nahi mila.';
    $('selCount').textContent = selected ? selected.size + ' chune' : '';
  }
  $('q').addEventListener('input', render);
  $('q').addEventListener('keydown', function (e) {
    if (e.key === 'Enter') {
      const first = visible()[0];
      $('q').blur();
      if (first) openDetail(first);
    }
  });

  /* ---------- voice search (jahan phone support kare) ---------- */
  const Speech = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (Speech && !native) {
    $('voice').hidden = false;
    $('voice').onclick = function () {
      const r = new Speech();
      r.lang = 'en-IN';
      r.onresult = function (e) { $('q').value = e.results[0][0].transcript; render(); };
      r.onerror = function () { toast('Awaaz samajh nahi aayi'); };
      r.start();
    };
  }

  /* ---------- photo ---------- */
  async function shrink(file, max, quality) {
    const bmp = await createImageBitmap(file, { imageOrientation: 'from-image' });
    const k = Math.min(1, max / Math.max(bmp.width, bmp.height));
    const c = document.createElement('canvas');
    c.width = Math.round(bmp.width * k);
    c.height = Math.round(bmp.height * k);
    const g = c.getContext('2d');
    g.imageSmoothingQuality = 'high';
    g.fillStyle = '#fff';
    g.fillRect(0, 0, c.width, c.height);
    g.drawImage(bmp, 0, 0, c.width, c.height);
    bmp.close();
    return new Promise(function (resolve, reject) {
      c.toBlob(function (b) { b ? resolve(b) : reject(new Error('photo')); }, 'image/jpeg', quality);
    });
  }

  async function takePhoto(e) {
    const file = e.target.files[0];
    e.target.value = '';
    if (!file) return;
    try {
      // Badi photo: share/dikhane ke liye saaf. Thumb: list ke liye halki.
      const photo = await shrink(file, 1600, 0.88);
      const thumb = await shrink(photo, 540, 0.85);
      if ($('editor').hidden) openEditor(null);
      editing.photo = photo;
      editing.thumb = thumb;
      showPreview(photo);
    } catch (err) {
      toast('Photo nahi khul payi, dobara try karo');
    }
  }
  $('camera').onchange = takePhoto;
  $('gallery').onchange = takePhoto;
  $('retake').onclick = function () { $('camera').click(); };
  $('pick').onclick = function () { $('gallery').click(); };

  function showPreview(blob) {
    setImage($('preview'), blob);
    $('preview').hidden = !blob;
    $('noPhoto').hidden = !!blob;
  }

  /* ---------- add / edit ---------- */
  function fillList(id, values) {
    $(id).replaceChildren(...[...new Set(values.filter(Boolean))].map(function (v) {
      const o = el('option');
      o.value = v;
      return o;
    }));
  }
  function openEditor(p) {
    editing = { product: p, photo: null, thumb: null };
    $('editorTitle').textContent = p ? 'Product edit karo' : 'Naya product';
    $('form').reset();
    $('dup').hidden = true;
    if (p) {
      $('fName').value = p.name;
      $('fPrice').value = has(p.price) ? p.price : '';
      $('fStock').value = has(p.stock) ? p.stock : '';
      $('fCategory').value = p.category || '';
      $('fPlace').value = p.place || '';
    }
    showPreview(null);
    const session = editing;
    if (p) DB.photo(p.id).then(function (b) { if (editing === session && !session.photo) showPreview(b); });
    fillList('names', products.map(function (x) { return x.name; }));
    fillList('cats', products.map(function (x) { return x.category; }));
    if ($('editor').hidden) openScreen('editor');
  }
  function newProduct() {
    openEditor(null);
    $('camera').click(); // ek tap me seedha camera
  }
  $('addBtn').onclick = newProduct;

  $('fName').addEventListener('input', function () {
    const n = Search.norm($('fName').value);
    const d = products.find(function (p) {
      return Search.norm(p.name) === n && p !== editing.product;
    });
    $('dup').hidden = !d;
    if (d) $('dup').textContent = '"' + d.name + '" pehle se hai.';
  });

  let saving = false;
  $('form').onsubmit = async function (e) {
    e.preventDefault();
    if (saving) return;
    const name = $('fName').value.trim();
    if (!name) { toast('Product ka naam likho'); $('fName').focus(); return; }
    saving = true;
    const next = e.submitter && e.submitter.dataset.next;
    const old = editing.product;
    const p = Object.assign({ id: newId(), created: Date.now(), uses: 0, thumb: null }, old, {
      name: name,
      price: num($('fPrice').value),
      stock: num($('fStock').value),
      category: $('fCategory').value.trim(),
      place: $('fPlace').value.trim()
    });
    if (editing.thumb) p.thumb = editing.thumb;
    try {
      await DB.save(p, editing.photo);
    } catch (err) {
      toast('Save nahi hua. Phone me jagah check karo.');
      return;
    } finally {
      saving = false;
    }
    if (old) Object.assign(old, p);
    else products.push(p);
    render();
    toast('Save ho gaya ✓');
    if (next) newProduct();
    else {
      if (old && current === old) showDetail(old);
      back();
    }
  };

  /* ---------- detail ---------- */
  async function showDetail(p) {
    current = p;
    $('dName').textContent = p.name;
    $('dPrice').textContent = has(p.price) ? money(p.price) : 'Price nahi likha';
    $('dMeta').textContent = [p.category, p.place && '📍 ' + p.place].filter(Boolean).join(' · ');
    $('dStock').textContent = !has(p.stock) ? 'Stock nahi likha' : p.stock === 0 ? 'Khatam ho gaya' : 'Stock: ' + p.stock;
    setImage($('dPhoto'), p.thumb);
    const full = await DB.photo(p.id);
    if (current === p && full) setImage($('dPhoto'), full);
  }
  function openDetail(p) {
    $('q').blur();
    $('incPrice').checked = false;
    $('incStock').checked = false;
    showDetail(p);
    openScreen('detail');
    touch(p);
  }
  function touch(p) {
    p.used = Date.now();
    p.uses = (p.uses || 0) + 1;
    DB.save(p).catch(function () {});
  }
  async function changeStock(by) {
    const p = current;
    p.stock = Math.max(0, (p.stock || 0) + by);
    showDetail(p);
    render();
    await DB.save(p);
  }
  $('minus').onclick = function () { changeStock(-1); };
  $('plus').onclick = function () { changeStock(1); };
  $('dEdit').onclick = function () { openEditor(current); };
  $('dShare').onclick = function () {
    share([current], { price: $('incPrice').checked, stock: $('incStock').checked });
  };
  $('dShow').onclick = async function () {
    const blob = await DB.photo(current.id);
    if (!blob) return toast('Is product ki photo nahi hai');
    setImage($('showPhoto'), blob);
    openScreen('show');
  };
  $('dDelete').onclick = async function () {
    const p = current;
    if (!confirm('"' + p.name + '" delete karna hai?')) return;
    await DB.remove(p.id);
    products = products.filter(function (x) { return x !== p; });
    render();
    back();
  };

  /* ---------- share ---------- */
  function caption(list, inc) {
    if (!inc.price && !inc.stock) return ''; // default: sirf photo
    return list.map(function (p) {
      const bits = [p.name];
      if (inc.price && has(p.price)) bits.push('Price: ' + money(p.price));
      if (inc.stock && has(p.stock)) bits.push('Stock: ' + p.stock);
      return bits.join('\n');
    }).join('\n\n');
  }
  const toBase64 = function (blob) {
    return new Promise(function (resolve, reject) {
      const r = new FileReader();
      r.onload = function () { resolve(r.result.split(',')[1]); };
      r.onerror = function () { reject(r.error); };
      r.readAsDataURL(blob);
    });
  };
  const safeName = function (s) { return Search.norm(s).replace(/ /g, '-').slice(0, 40) || 'product'; };

  // files: [{ name, blob }]
  async function sendFiles(files, text) {
    if (native) {
      const uris = [];
      await plugins.Filesystem.rmdir({ path: 'share', directory: 'CACHE', recursive: true }).catch(function () {});
      for (const f of files) {
        const out = await plugins.Filesystem.writeFile({
          path: 'share/' + f.name, data: await toBase64(f.blob), directory: 'CACHE', recursive: true
        });
        uris.push(out.uri);
      }
      await plugins.Share.share(text ? { files: uris, text: text } : { files: uris });
      return;
    }
    const list = files.map(function (f) { return new File([f.blob], f.name, { type: f.blob.type }); });
    const data = text ? { files: list, text: text } : { files: list };
    if (navigator.canShare && navigator.canShare(data)) {
      await navigator.share(data);
      return;
    }
    // Computer / purana browser: photo download kar do
    list.forEach(function (f) {
      const a = el('a');
      a.href = URL.createObjectURL(f);
      a.download = f.name;
      a.click();
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 10000);
    });
    toast('Yahan share nahi hota, photo download ho gayi');
  }

  async function share(list, inc) {
    try {
      const files = [];
      for (let i = 0; i < list.length; i++) {
        const blob = await DB.photo(list[i].id);
        if (blob) files.push({ name: safeName(list[i].name) + '-' + (i + 1) + '.jpg', blob: blob });
      }
      if (!files.length) return toast('Photo nahi hai. Edit karke photo lagao.');
      await sendFiles(files, caption(list, inc || {}));
      list.forEach(touch);
    } catch (err) {
      if (!/abort|cancel/i.test(err.name + ' ' + err.message)) toast('Share nahi hua, dobara try karo');
    }
  }

  /* ---------- kai photo ek saath ---------- */
  function toggleSelect(p) {
    selected.has(p.id) ? selected.delete(p.id) : selected.add(p.id);
    render();
  }
  function endSelect() {
    selected = null;
    $('selectBar').hidden = true;
    $('addBtn').hidden = false;
    render();
  }
  $('selectMode').onclick = function () {
    back();
    selected = new Set();
    $('selectBar').hidden = false;
    $('addBtn').hidden = true;
    render();
  };
  $('selCancel').onclick = endSelect;
  $('selShare').onclick = async function () {
    if (!selected.size) return toast('Pehle product chuno');
    await share(products.filter(function (p) { return selected.has(p.id); }));
    endSelect();
  };

  /* ---------- menu, backup ---------- */
  $('menuBtn').onclick = function () {
    const low = products.filter(function (p) { return has(p.stock) && p.stock <= LOW; }).length;
    const value = products.reduce(function (s, p) { return s + (p.price || 0) * (p.stock || 0); }, 0);
    $('stats').textContent = 'Total product: ' + products.length + '\nKam stock: ' + low +
      '\nStock ki total keemat: ' + money(value);
    openScreen('menu');
  };
  $('lowBtn').onclick = function () { lowOnly = true; back(); render(); };

  const dataUrl = async function (blob) {
    return blob ? 'data:image/jpeg;base64,' + await toBase64(blob) : null;
  };
  // Backup file: pehli line header, uske baad har line me ek product.
  const HEADER = JSON.stringify({ app: 'dukaan-photo', version: 1 }) + '\n';
  const line = async function (p) {
    return JSON.stringify(Object.assign({}, p, {
      thumb: await dataUrl(p.thumb), photo: await dataUrl(await DB.photo(p.id))
    })) + '\n';
  };
  $('backup').onclick = async function () {
    if (!products.length) return toast('Abhi koi product nahi hai');
    const name = 'dukaan-backup-' + new Date().toISOString().slice(0, 10) + '.txt';
    toast('Backup ban raha hai...');
    try {
      if (native) {
        const file = { path: name, directory: 'CACHE', encoding: 'utf8' };
        const out = await plugins.Filesystem.writeFile(Object.assign({ data: HEADER }, file));
        for (const p of products) {
          await plugins.Filesystem.appendFile(Object.assign({ data: await line(p) }, file));
        }
        await plugins.Share.share({ files: [out.uri] });
        return;
      }
      const parts = [HEADER];
      for (const p of products) parts.push(new Blob([await line(p)]));
      const a = el('a');
      a.href = URL.createObjectURL(new Blob(parts, { type: 'text/plain' }));
      a.download = name;
      a.click();
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 10000);
    } catch (err) {
      if (!/abort|cancel/i.test(err.name + ' ' + err.message)) toast('Backup nahi bana');
    }
  };

  async function* readLines(file) {
    const reader = file.stream().pipeThrough(new TextDecoderStream()).getReader();
    let parts = [];
    for (;;) {
      const chunk = await reader.read();
      if (chunk.done) break;
      const bits = chunk.value.split('\n');
      parts.push(bits[0]);
      for (let i = 1; i < bits.length; i++) {
        yield parts.join('');
        parts = [bits[i]];
      }
    }
    if (parts.join('')) yield parts.join('');
  }

  function fromDataUrl(s) {
    const m = /^data:image\/jpeg;base64,([A-Za-z0-9+/=]*)$/.exec(s || '');
    if (!m) return null;
    const bin = atob(m[1]);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new Blob([bytes], { type: 'image/jpeg' });
  }
  $('restore').onclick = function () { $('restoreFile').click(); };
  $('restoreFile').onchange = async function (e) {
    const file = e.target.files[0];
    e.target.value = '';
    if (!file) return;
    let n = 0;
    let ok = false;
    try {
      for await (const text of readLines(file)) {
        if (!text.trim()) continue;
        const it = JSON.parse(text);
        if (!ok) {
          if (it.app !== 'dukaan-photo') break;
          ok = true;
          continue;
        }
        if (!it || typeof it.id !== 'string' || typeof it.name !== 'string') continue;
        await DB.save({
          id: it.id, name: it.name, category: String(it.category || ''), place: String(it.place || ''),
          price: has(it.price) ? num(it.price) : null, stock: has(it.stock) ? num(it.stock) : null,
          created: Number(it.created) || Date.now(), used: Number(it.used) || 0, uses: Number(it.uses) || 0,
          thumb: fromDataUrl(it.thumb)
        }, fromDataUrl(it.photo));
        n++;
      }
    } catch (err) {
      ok = false;
    }
    products = await DB.all();
    render();
    if (!ok) return toast(n ? 'File adhoori hai: ' + n + ' product hi aaye' : 'Ye backup file sahi nahi hai');
    back();
    toast(n + ' product wapas aa gaye ✓');
  };

  /* ---------- start ---------- */
  DB.all().then(function (list) {
    products = list;
    render();
    runAction(new URLSearchParams(location.search).get('action'));
    if (plugins.App) {
      plugins.App.getLaunchUrl().then(function (r) { if (r) runAction(actionOf(r.url)); });
      plugins.App.addListener('appUrlOpen', function (r) { runAction(actionOf(r.url)); });
    }
  }).catch(function () {
    $('empty').textContent = 'Data nahi khul raha. Private/incognito mode band karke dobara kholo.';
  });
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist();
  if (!native && 'serviceWorker' in navigator) navigator.serviceWorker.register('sw.js');
})();
