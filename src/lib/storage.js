export const STORAGE_KEY = 'ruang-keuangan-v1';

export function emptyState() {
  return {
    version: 1,
    wallets: [],
    transactions: [],
    budgets: [],
    recurring: [],
    goals: [],
    categories: {
      income: ['Gaji', 'Bonus', 'Investasi', 'Hadiah', 'Lainnya'].map((name) => ({ id: `income-${name.toLowerCase()}`, name, type: 'income', builtIn: true })),
      expense: ['Makanan', 'Transportasi', 'Belanja', 'Tagihan', 'Hiburan', 'Kesehatan', 'Pendidikan', 'Rumah', 'Biaya transfer', 'Lainnya'].map((name) => ({ id: `expense-${name.toLowerCase().replaceAll(' ', '-')}`, name, type: 'expense', builtIn: true })),
    },
  };
}

export function loadState() {
  let raw = null;
  try {
    raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { state: emptyState(), error: '' };
    const parsed = JSON.parse(raw);
    if (!parsed || !Array.isArray(parsed.wallets) || !Array.isArray(parsed.transactions)) throw new Error('Format data tidak valid.');
    const defaults = emptyState();
    const categories = parsed.categories && Array.isArray(parsed.categories.income) && Array.isArray(parsed.categories.expense)
      ? { income: [...parsed.categories.income], expense: [...parsed.categories.expense] }
      : { income: [...defaults.categories.income], expense: [...defaults.categories.expense] };
    const inferred = [...parsed.transactions.filter((item) => item.type !== 'transfer').map((item) => ({ type: item.type, name: item.category })), ...(parsed.budgets || []).map((item) => ({ type: 'expense', name: item.category })), ...(parsed.recurring || []).map((item) => ({ type: item.type, name: item.category }))];
    for (const item of inferred) if (item.name && ['income', 'expense'].includes(item.type) && !categories[item.type].some((category) => category.name === item.name)) categories[item.type].push({ id: newId(), name: String(item.name), type: item.type, builtIn: false });
    return { state: { ...defaults, ...parsed, categories }, error: '' };
  } catch (error) {
    // Simpan salinan sebelum ada kemungkinan tertimpa oleh penyimpanan berikutnya.
    try { if (raw) localStorage.setItem(`${STORAGE_KEY}-rusak`, raw); } catch { /* tidak ada ruang */ }
    return { state: emptyState(), error: `Data lokal tidak dapat dibaca: ${error.message}` };
  }
}

export function saveState(state) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    return '';
  } catch (error) {
    return `Penyimpanan gagal: ${error.name === 'QuotaExceededError' ? 'ruang penyimpanan browser penuh.' : error.message}`;
  }
}

// Setelah data lokal berhasil dipindahkan ke akun, simpan sebagai cadangan
// supaya tidak muncul lagi saat keluar dari akun.
export function archiveLocalState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return;
    localStorage.setItem(`${STORAGE_KEY}-sebelum-login`, raw);
    localStorage.removeItem(STORAGE_KEY);
  } catch { /* biarkan data asli bila cadangan gagal ditulis */ }
}

export function clearArchivedState() {
  try { localStorage.removeItem(`${STORAGE_KEY}-sebelum-login`); } catch { /* tidak apa-apa */ }
}

export function clearLocalState() {
  try {
    for (const suffix of ['', '-sebelum-login', '-rusak']) localStorage.removeItem(`${STORAGE_KEY}${suffix}`);
  } catch { /* tidak apa-apa */ }
}

export const newId = () =>`${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;

export function downloadFile(filename, content, type) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
