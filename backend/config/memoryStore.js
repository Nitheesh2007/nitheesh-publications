import crypto from 'crypto';
import fs from 'fs';
import path from 'path';

let activeMemoryFlag = false;
let persistPath = '';
const collections = new Map();
const collectionMeta = new Map();

export function setMemoryMode(enabled, persistFilePath = '') {
  activeMemoryFlag = Boolean(enabled);
  persistPath = persistFilePath || '';
  if (enabled && persistPath && fs.existsSync(persistPath)) {
    try {
      const raw = JSON.parse(fs.readFileSync(persistPath, 'utf8'));
      for (const [name, docs] of Object.entries(raw || {})) {
        if (Array.isArray(docs)) {
          collections.set(name, docs.map((d) => reviveDates(d)));
        }
      }
    } catch {
      // Ignore corrupt local snapshot and start clean
    }
  }
}

export function isMemoryMode() {
  return activeMemoryFlag;
}

export function resetMemoryStores() {
  for (const name of collections.keys()) {
    collections.set(name, []);
  }
}

export function getRegisteredCollectionNames() {
  return Array.from(collectionMeta.keys());
}

function reviveDates(value) {
  if (Array.isArray(value)) return value.map(reviveDates);
  if (value && typeof value === 'object') {
    const out = {};
    for (const [k, v] of Object.entries(value)) {
      out[k] = reviveDates(v);
    }
    return out;
  }
  if (
    typeof value === 'string' &&
    /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?Z$/.test(value)
  ) {
    return new Date(value);
  }
  return value;
}

function cloneDoc(doc) {
  if (!doc) return doc;
  return reviveDates(JSON.parse(JSON.stringify(doc)));
}

function saveToDisk() {
  if (!persistPath) return;
  try {
    fs.mkdirSync(path.dirname(persistPath), { recursive: true });
    const snapshot = {};
    for (const [name, docs] of collections.entries()) {
      snapshot[name] = docs;
    }
    fs.writeFileSync(persistPath, JSON.stringify(snapshot, null, 2), 'utf8');
  } catch {
    // Non-fatal in test/read-only cases
  }
}

function getValuesAtPath(obj, dotPath) {
  const parts = dotPath.split('.');
  let current = [obj];
  for (const part of parts) {
    const next = [];
    for (const item of current) {
      if (item == null) continue;
      if (Array.isArray(item)) {
        for (const el of item) {
          if (el != null && typeof el === 'object' && part in el) {
            next.push(el[part]);
          }
        }
      } else if (typeof item === 'object' && part in item) {
        next.push(item[part]);
      }
    }
    current = next;
  }
  return current;
}

function normalizeComparable(val) {
  if (val instanceof Date) return val.getTime();
  return val;
}

function matchesCondition(values, cond) {
  if (cond instanceof RegExp) {
    return values.some((v) => typeof v === 'string' && cond.test(v));
  }
  if (cond && typeof cond === 'object' && !Array.isArray(cond) && !(cond instanceof Date)) {
    const keys = Object.keys(cond);
    const hasOperator = keys.some((k) => k.startsWith('$'));
    if (hasOperator) {
      for (const op of keys) {
        const arg = cond[op];
        if (op === '$eq') {
          if (!values.some((v) => normalizeComparable(v) === normalizeComparable(arg))) return false;
        } else if (op === '$ne') {
          if (values.some((v) => normalizeComparable(v) === normalizeComparable(arg))) return false;
        } else if (op === '$gt') {
          const t = normalizeComparable(arg);
          if (!values.some((v) => v != null && normalizeComparable(v) > t)) return false;
        } else if (op === '$gte') {
          const t = normalizeComparable(arg);
          if (!values.some((v) => v != null && normalizeComparable(v) >= t)) return false;
        } else if (op === '$lt') {
          const t = normalizeComparable(arg);
          if (!values.some((v) => v != null && normalizeComparable(v) < t)) return false;
        } else if (op === '$lte') {
          const t = normalizeComparable(arg);
          if (!values.some((v) => v != null && normalizeComparable(v) <= t)) return false;
        } else if (op === '$in') {
          const set = Array.isArray(arg) ? arg.map(normalizeComparable) : [];
          const flat = values.flatMap((v) => (Array.isArray(v) ? v : [v]));
          if (!flat.some((v) => set.includes(normalizeComparable(v)))) return false;
        } else if (op === '$nin') {
          const set = Array.isArray(arg) ? arg.map(normalizeComparable) : [];
          const flat = values.flatMap((v) => (Array.isArray(v) ? v : [v]));
          if (flat.some((v) => set.includes(normalizeComparable(v)))) return false;
        } else if (op === '$exists') {
          const exists = values.length > 0 && values.some((v) => v !== undefined);
          if (Boolean(arg) !== exists) return false;
        } else if (op === '$regex') {
          const re =
            arg instanceof RegExp
              ? arg
              : new RegExp(String(arg), cond.$options || '');
          if (!values.some((v) => typeof v === 'string' && re.test(v))) return false;
        } else if (op === '$options') {
          // Handled with $regex
        }
      }
      return true;
    }
  }

  const target = normalizeComparable(cond);
  for (const val of values) {
    if (Array.isArray(val)) {
      if (val.some((el) => normalizeComparable(el) === target)) return true;
    } else if (normalizeComparable(val) === target) {
      return true;
    }
  }
  return values.length === 0 && cond === null;
}

function matchesFilter(doc, filter = {}) {
  if (!filter || Object.keys(filter).length === 0) return true;
  for (const [key, cond] of Object.entries(filter)) {
    if (key === '$and') {
      if (!Array.isArray(cond) || !cond.every((sub) => matchesFilter(doc, sub))) {
        return false;
      }
    } else if (key === '$or') {
      if (!Array.isArray(cond) || !cond.some((sub) => matchesFilter(doc, sub))) {
        return false;
      }
    } else {
      const values = getValuesAtPath(doc, key);
      if (!matchesCondition(values, cond)) return false;
    }
  }
  return true;
}

function applySelect(doc, selectSpec) {
  if (!selectSpec || !doc) return doc;
  const fields =
    typeof selectSpec === 'string'
      ? selectSpec.trim().split(/\s+/).filter(Boolean)
      : Object.entries(selectSpec)
          .filter(([, v]) => Boolean(v))
          .map(([k]) => k);
  if (fields.length === 0) return doc;

  const isExclusion = fields.every((f) => f.startsWith('-'));
  if (isExclusion) {
    const out = cloneDoc(doc);
    for (const f of fields) delete out[f.slice(1)];
    return out;
  }

  const out = { _id: doc._id };
  for (const f of fields) {
    if (f in doc) out[f] = cloneDoc(doc[f]);
  }
  return out;
}

function sortDocs(docs, sortSpec) {
  if (!sortSpec || Object.keys(sortSpec).length === 0) return docs;
  const entries = Object.entries(sortSpec);
  return [...docs].sort((a, b) => {
    for (const [field, dirRaw] of entries) {
      const dir = dirRaw === -1 || dirRaw === 'desc' ? -1 : 1;
      const va = normalizeComparable(getValuesAtPath(a, field)[0]);
      const vb = normalizeComparable(getValuesAtPath(b, field)[0]);
      if (va === vb) continue;
      if (va == null) return 1;
      if (vb == null) return -1;
      return va < vb ? -1 * dir : 1 * dir;
    }
    return 0;
  });
}

function checkUniqueConstraints(store, candidate, meta, ignoreId = null) {
  for (const idx of meta.uniqueIndexes || []) {
    const fields = idx.fields;
    const vals = fields.map((f) => candidate[f]);
    if (idx.sparse && vals.every((v) => v === undefined || v === null || v === '')) {
      continue;
    }
    const conflict = store.find((existing) => {
      if (ignoreId !== null && existing._id === ignoreId) return false;
      return fields.every((f, i) => {
        const ev = existing[f];
        const cv = vals[i];
        if (idx.sparse && (ev === undefined || ev === null || ev === '')) return false;
        return normalizeComparable(ev) === normalizeComparable(cv);
      });
    });
    if (conflict) {
      const err = new Error(
        `E11000 duplicate key error collection: ${meta.name} index: ${fields.join('_')}`
      );
      err.code = 11000;
      throw err;
    }
  }
}

function applyUpdateDoc(target, update = {}, meta, isInsert = false) {
  const next = cloneDoc(target);
  const keys = Object.keys(update || {});
  const hasOps = keys.some((k) => k.startsWith('$'));

  if (!hasOps) {
    Object.assign(next, cloneDoc(update));
  } else {
    if (update.$set) {
      for (const [k, v] of Object.entries(update.$set)) {
        setByPath(next, k, cloneDoc(v));
      }
    }
    if (isInsert && update.$setOnInsert) {
      for (const [k, v] of Object.entries(update.$setOnInsert)) {
        setByPath(next, k, cloneDoc(v));
      }
    }
    if (update.$inc) {
      for (const [k, v] of Object.entries(update.$inc)) {
        const cur = Number(getValuesAtPath(next, k)[0] || 0);
        setByPath(next, k, cur + Number(v));
      }
    }
    if (update.$push) {
      for (const [k, v] of Object.entries(update.$push)) {
        const cur = Array.isArray(next[k]) ? next[k] : [];
        cur.push(cloneDoc(v));
        next[k] = cur;
      }
    }
    if (update.$pull) {
      for (const [k, cond] of Object.entries(update.$pull)) {
        if (Array.isArray(next[k])) {
          next[k] = next[k].filter((el) => !matchesFilter(el, cond));
        }
      }
    }
  }

  if (meta.timestamps) {
    if (!next.createdAt) next.createdAt = new Date();
    next.updatedAt = new Date();
  }
  return next;
}

function setByPath(obj, dotPath, value) {
  const parts = dotPath.split('.');
  let cur = obj;
  for (let i = 0; i < parts.length - 1; i++) {
    if (!cur[parts[i]] || typeof cur[parts[i]] !== 'object') {
      cur[parts[i]] = {};
    }
    cur = cur[parts[i]];
  }
  cur[parts[parts.length - 1]] = value;
}

function makeQuery(execFn) {
  const state = {
    sortSpec: null,
    skipCount: 0,
    limitCount: null,
    selectSpec: null,
  };
  const q = {
    sort(spec) {
      state.sortSpec = spec;
      return q;
    },
    skip(n) {
      state.skipCount = Math.max(0, Number(n) || 0);
      return q;
    },
    limit(n) {
      state.limitCount = Number(n);
      return q;
    },
    select(spec) {
      state.selectSpec = spec;
      return q;
    },
    lean() {
      return q;
    },
    exec() {
      return execFn(state);
    },
    then(resolve, reject) {
      return Promise.resolve()
        .then(() => execFn(state))
        .then(resolve, reject);
    },
    catch(reject) {
      return Promise.resolve()
        .then(() => execFn(state))
        .catch(reject);
    },
  };
  return q;
}

export function createMemoryModel(name, meta = {}) {
  if (!collections.has(name)) {
    collections.set(name, []);
  }
  const fullMeta = {
    name,
    timestamps: Boolean(meta.timestamps),
    uniqueIndexes: meta.uniqueIndexes || [],
    defaultId: meta.defaultId || (() => crypto.randomUUID()),
    defaults: meta.defaults || (() => ({})),
  };
  collectionMeta.set(name, fullMeta);

  const getStore = () => collections.get(name);

  function buildNewDoc(input = {}) {
    const baseDefaults = fullMeta.defaults();
    const doc = {
      ...baseDefaults,
      ...cloneDoc(input),
    };
    if (doc._id === undefined || doc._id === null) {
      doc._id = fullMeta.defaultId();
    }
    if (fullMeta.timestamps) {
      doc.createdAt = doc.createdAt || new Date();
      doc.updatedAt = doc.updatedAt || new Date();
    }
    return doc;
  }

  return {
    modelName: name,
    createIndexes: async () => {},
    find(filter = {}) {
      return makeQuery((state) => {
        let matched = getStore()
          .filter((d) => matchesFilter(d, filter))
          .map(cloneDoc);
        if (state.sortSpec) matched = sortDocs(matched, state.sortSpec);
        if (state.skipCount > 0) matched = matched.slice(state.skipCount);
        if (state.limitCount !== null && state.limitCount >= 0) {
          matched = matched.slice(0, state.limitCount);
        }
        if (state.selectSpec) {
          matched = matched.map((d) => applySelect(d, state.selectSpec));
        }
        return matched;
      });
    },
    findOne(filter = {}) {
      return makeQuery((state) => {
        let matched = getStore()
          .filter((d) => matchesFilter(d, filter))
          .map(cloneDoc);
        if (state.sortSpec) matched = sortDocs(matched, state.sortSpec);
        const first = matched[0] || null;
        return first ? applySelect(first, state.selectSpec) : null;
      });
    },
    findById(id) {
      return this.findOne({ _id: id });
    },
    async create(input) {
      const store = getStore();
      const createSingle = (item) => {
        const doc = buildNewDoc(item);
        checkUniqueConstraints(store, doc, fullMeta, null);
        store.push(doc);
        return cloneDoc(doc);
      };
      if (Array.isArray(input)) {
        const created = input.map(createSingle);
        saveToDisk();
        return created;
      }
      const created = createSingle(input);
      saveToDisk();
      return created;
    },
    async findOneAndUpdate(filter, update, options = {}) {
      const store = getStore();
      const idx = store.findIndex((d) => matchesFilter(d, filter));
      if (idx === -1) {
        if (!options.upsert) return null;
        const seeded = {};
        for (const [k, v] of Object.entries(filter || {})) {
          if (!k.startsWith('$') && (typeof v !== 'object' || v instanceof Date)) {
            seeded[k] = v;
          }
        }
        const inserted = applyUpdateDoc(buildNewDoc(seeded), update, fullMeta, true);
        checkUniqueConstraints(store, inserted, fullMeta, null);
        store.push(inserted);
        saveToDisk();
        return cloneDoc(inserted);
      }

      const prev = cloneDoc(store[idx]);
      const next = applyUpdateDoc(prev, update, fullMeta, false);
      checkUniqueConstraints(store, next, fullMeta, prev._id);
      store[idx] = next;
      saveToDisk();
      return options.new === false ? prev : cloneDoc(next);
    },
    async findByIdAndUpdate(id, update, options = {}) {
      return this.findOneAndUpdate({ _id: id }, update, options);
    },
    async updateOne(filter, update, options = {}) {
      const existing = await this.findOne(filter);
      if (!existing && !options.upsert) {
        return { matchedCount: 0, modifiedCount: 0 };
      }
      await this.findOneAndUpdate(filter, update, { ...options, new: true });
      return {
        matchedCount: existing ? 1 : 0,
        modifiedCount: 1,
        upsertedCount: existing ? 0 : 1,
      };
    },
    async updateMany(filter, update) {
      const store = getStore();
      let modifiedCount = 0;
      for (let i = 0; i < store.length; i++) {
        if (matchesFilter(store[i], filter)) {
          const next = applyUpdateDoc(store[i], update, fullMeta, false);
          checkUniqueConstraints(store, next, fullMeta, store[i]._id);
          store[i] = next;
          modifiedCount += 1;
        }
      }
      if (modifiedCount > 0) saveToDisk();
      return { matchedCount: modifiedCount, modifiedCount };
    },
    async findOneAndDelete(filter) {
      const store = getStore();
      const idx = store.findIndex((d) => matchesFilter(d, filter));
      if (idx === -1) return null;
      const [removed] = store.splice(idx, 1);
      saveToDisk();
      return cloneDoc(removed);
    },
    async findByIdAndDelete(id) {
      return this.findOneAndDelete({ _id: id });
    },
    async deleteOne(filter) {
      const deleted = await this.findOneAndDelete(filter);
      return { deletedCount: deleted ? 1 : 0 };
    },
    async deleteMany(filter = {}) {
      const store = getStore();
      const remaining = [];
      let deletedCount = 0;
      for (const doc of store) {
        if (matchesFilter(doc, filter)) {
          deletedCount += 1;
        } else {
          remaining.push(doc);
        }
      }
      collections.set(name, remaining);
      if (deletedCount > 0) saveToDisk();
      return { deletedCount };
    },
    async countDocuments(filter = {}) {
      return getStore().filter((d) => matchesFilter(d, filter)).length;
    },
    async distinct(field, filter = {}) {
      const seen = new Set();
      const out = [];
      for (const doc of getStore()) {
        if (!matchesFilter(doc, filter)) continue;
        for (const val of getValuesAtPath(doc, field)) {
          if (val === undefined) continue;
          const key = JSON.stringify(val);
          if (!seen.has(key)) {
            seen.add(key);
            out.push(cloneDoc(val));
          }
        }
      }
      return out;
    },
  };
}
