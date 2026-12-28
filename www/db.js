/* Saara data isi phone me (IndexedDB) rehta hai - internet ki zarurat nahi. */
(function () {
  'use strict';
  let dbp;

  function open() {
    if (!dbp) {
      dbp = new Promise(function (resolve, reject) {
        const r = indexedDB.open('dukaan', 1);
        r.onupgradeneeded = function () {
          r.result.createObjectStore('products', { keyPath: 'id' }); // naam, price, thumb
          r.result.createObjectStore('photos'); // badi photo, key = product id
        };
        r.onsuccess = function () { resolve(r.result); };
        r.onerror = function () { dbp = null; reject(r.error); };
      });
    }
    return dbp;
  }

  async function run(stores, mode, fn) {
    const db = await open();
    return new Promise(function (resolve, reject) {
      const tx = db.transaction(stores, mode);
      const req = fn(tx);
      tx.oncomplete = function () { resolve(req && req.result); };
      tx.onerror = tx.onabort = function () { reject(tx.error); };
    });
  }

  window.DB = {
    all: function () {
      return run(['products'], 'readonly', function (tx) { return tx.objectStore('products').getAll(); });
    },
    photo: function (id) {
      return run(['photos'], 'readonly', function (tx) { return tx.objectStore('photos').get(id); });
    },
    save: function (product, photo) {
      return run(['products', 'photos'], 'readwrite', function (tx) {
        tx.objectStore('products').put(product);
        if (photo) tx.objectStore('photos').put(photo, product.id);
      });
    },
    remove: function (id) {
      return run(['products', 'photos'], 'readwrite', function (tx) {
        tx.objectStore('products').delete(id);
        tx.objectStore('photos').delete(id);
      });
    }
  };
})();
