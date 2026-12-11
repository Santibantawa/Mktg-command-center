// Browser storage with the same interface as server/store.js (localStorage-backed, in-memory fallback).
const KEY = 'mcc_demo_db_v2';
let db = null;
const load = () => {
  if (db) return db;
  try { db = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch { db = null; }
  db ??= {}; db.collections ??= {}; db.docs ??= {}; return db;
};
const persist = () => { try { localStorage.setItem(KEY, JSON.stringify(db)); } catch {} };
const coll = (n) => (load().collections[n] ??= []);
export const newId = (p = 'id') => `${p}_${Math.random().toString(36).slice(2, 10)}`;
export const flush = persist;
export const store = {
  list(n, f) { const c = coll(n); return f ? c.filter(f) : [...c]; },
  get(n, id) { return coll(n).find((x) => x.id === id) || null; },
  insert(n, o, p) { const now = new Date().toISOString(); const r = { id: o.id || newId(p || n.slice(0, 3)), createdAt: now, updatedAt: now, ...o }; coll(n).push(r); persist(); return r; },
  update(n, id, patch) { const c = coll(n); const i = c.findIndex((x) => x.id === id); if (i < 0) return null; c[i] = { ...c[i], ...patch, id, updatedAt: new Date().toISOString() }; persist(); return c[i]; },
  remove(n, id) { const c = coll(n); const i = c.findIndex((x) => x.id === id); if (i < 0) return false; c.splice(i, 1); persist(); return true; },
  getDoc(k, fb) { return load().docs[k] ?? fb; },
  setDoc(k, v) { load().docs[k] = v; persist(); return v; },
  isSeeded() { return !!load().docs.__seeded; },
  reset() { db = { collections: {}, docs: {} }; persist(); },
  dump() { return structuredClone(load()); },
  restore(data) { db = { collections: structuredClone(data.collections || {}), docs: structuredClone(data.docs || {}) }; persist(); },
};
