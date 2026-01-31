export const Store = {
  async put(db, store, value) {
    return tx(db, store, "readwrite", s => s.put(value));
  },
  async get(db, store, key) {
    return tx(db, store, "readonly", s => s.get(key));
  },
  async delete(db, store, key) {
    return tx(db, store, "readwrite", s => s.delete(key));
  },
  async getAll(db, store) {
    return tx(db, store, "readonly", s => s.getAll());
  },
  async indexGetAll(db, store, index, key) {
    return tx(db, store, "readonly", s => s.index(index).getAll(key));
  }
};

function tx(db, storeName, mode, fn) {
  return new Promise((resolve, reject) => {
    const t = db.transaction(storeName, mode);
    const s = t.objectStore(storeName);
    const req = fn(s);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}
