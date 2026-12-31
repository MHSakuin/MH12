// Mengubah state aplikasi <-> satu dokumen per catatan. Dengan begitu hanya
// catatan yang benar-benar berubah yang ditulis, sehingga perubahan dari
// perangkat lain tidak tertimpa.
export const COLLECTIONS = ['wallets', 'transactions', 'budgets', 'recurring', 'goals', 'categories'];
const CATEGORY_TYPES = ['income', 'expense'];

const docId = (id) => encodeURIComponent(String(id)).replaceAll('.', '%2E');
const clean = (item) => JSON.parse(JSON.stringify(item));
const sortKeys = (_key, value) => (value && typeof value === 'object' && !Array.isArray(value)
  ? Object.fromEntries(Object.keys(value).sort().map((key) => [key, value[key]]))
  : value);
const fingerprint = (value) => JSON.stringify(value, sortKeys);

export const emptyRecords = () => Object.fromEntries(COLLECTIONS.map((name) => [name, new Map()]));

export function stateToRecords(state) {
  const records = emptyRecords();
  for (const name of COLLECTIONS) {
    if (name === 'categories') continue;
    for (const item of state[name] || []) records[name].set(docId(item.id), clean(item));
  }
  for (const type of CATEGORY_TYPES) {
    for (const item of state.categories[type]) records.categories.set(`${type}_${docId(item.id)}`, clean({ ...item, type }));
  }
  return records;
}

export function diffRecords(before, after) {
  const changes = [];
  for (const name of COLLECTIONS) {
    for (const [id, data] of after[name]) {
      const old = before[name].get(id);
      if (!old || fingerprint(old) !== fingerprint(data)) changes.push({ collection: name, id, data });
    }
    for (const id of before[name].keys()) if (!after[name].has(id)) changes.push({ collection: name, id, data: null });
  }
  return changes;
}

export function recordsToState(records, defaults) {
  const byId = (a, b) => String(a.id).localeCompare(String(b.id));
  const newestFirst = (a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')) || byId(b, a);
  const list = (name) => [...records[name].values()];
  const categories = {};
  for (const type of CATEGORY_TYPES) {
    const order = defaults.categories[type].map((item) => item.id);
    const rank = (item) => (order.includes(item.id) ? order.indexOf(item.id) : order.length);
    categories[type] = list('categories').filter((item) => item.type === type).sort((a, b) => rank(a) - rank(b) || byId(a, b));
  }
  return {
    ...defaults,
    wallets: list('wallets').sort(byId),
    transactions: list('transactions').sort(newestFirst),
    budgets: list('budgets').sort(byId),
    recurring: list('recurring').sort(byId),
    goals: list('goals').sort(byId),
    categories,
  };
}
