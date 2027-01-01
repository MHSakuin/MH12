import { formatDate, money, monthKey, monthLabel, todayISO } from './lib/format.js?v=10';
import { STORAGE_KEY, emptyState, loadState, saveState, archiveLocalState, clearArchivedState, clearLocalState, newId, downloadFile } from './lib/storage.js?v=10';
import { formatDigits, moneyMood, streakDays } from './lib/insights.js?v=10';
import { exportTransactionsCSV, nextOccurrence, walletBalances } from './lib/transactions.js?v=10';
import { diffRecords, stateToRecords } from './lib/records.js?v=10';
import { createCloud, loadFirebase } from './lib/cloud.js?v=10';
import { firebaseConfig } from './firebase-config.js?v=10';

const $ = (selector, root = document) => root.querySelector(selector);
const esc = (value = '') => String(value).replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch]);
const icons = {
  home: '<path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
  transfer: '<path d="M7 7h14m0 0-4-4m4 4-4 4M17 17H3m0 0 4 4m-4-4 4-4"/>',
  wallet: '<rect x="3" y="5" width="18" height="15" rx="2"/><path d="M3 8h18M16 14h.01"/>',
  target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
  calendar: '<rect x="3" y="4" width="18" height="17" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
  chart: '<path d="M4 19V5m0 14h17M8 15l3-4 3 2 5-7"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  search: '<circle cx="10.8" cy="10.8" r="6.8"/><path d="m16 16 4 4"/>',
  filter: '<path d="M4 6h16M7 12h10m-7 6h4"/>',
  down: '<path d="M12 4v16m0 0-6-6m6 6 6-6"/>',
  up: '<path d="M12 20V4m0 0L6 10m6-6 6 6"/>',
  edit: '<path d="m14 5 5 5M4 20l4-.8L19 8a2.1 2.1 0 0 0-3-3L5 16z"/>',
  trash: '<path d="M4 7h16M10 11v6m4-6v6M5 7l1 14h12l1-14M9 7V4h6v3"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>',
  check: '<path d="m5 12 4 4L19 6"/>',
  download: '<path d="M12 3v12m0 0 5-5m-5 5-5-5M4 20h16"/>',
  file: '<path d="M14 2H6a2 2 0 0 0-2 2v16h16V8zM14 2v6h6M8 13h8m-8 4h8"/>',
  help: '<circle cx="12" cy="12" r="9"/><path d="M9.6 9a2.5 2.5 0 1 1 4.7 1.2c-.8 1.2-2.3 1.3-2.3 3M12 17h.01"/>',
  more: '<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M19 5l-1.5 1.5m-11 11L5 19"/>',
  moon: '<path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z"/>',
  eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7z"/><circle cx="12" cy="12" r="3"/>',
  eyeOff: '<path d="M3 3l18 18M10 5.2Q11 5 12 5c6.5 0 10 7 10 7a18 18 0 0 1-3 3.8M6.5 6.5C3.5 8.5 2 12 2 12s3.5 7 10 7q2.7 0 4.8-1.2"/>',
  lock: '<rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',
  spark: '<path d="m12 3 1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8zM19 16l.8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8z"/>',
};
const ico = (name, size = 18) => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[name] || ''}</svg>`;
const nav = [['dashboard', 'Ringkasan', 'home'], ['transactions', 'Transaksi', 'transfer'], ['wallets', 'Dompet', 'wallet'], ['planning', 'Anggaran & target', 'target'], ['categories', 'Kategori', 'file'], ['schedule', 'Terjadwal', 'calendar'], ['reports', 'Laporan', 'chart']];
const types = { income: 'Pemasukan', expense: 'Pengeluaran', transfer: 'Transfer' };
const categoryEmoji = { Makanan: '🍜', Transportasi: '🚗', Belanja: '🛍️', Tagihan: '💡', Hiburan: '🎬', Kesehatan: '🩺', Pendidikan: '📚', Rumah: '🏠', Gaji: '💼', Investasi: '📈', Bonus: '🎉', Hadiah: '🎁', Lainnya: '📦', 'Biaya transfer': '💸' };
const emojiChoices = ['✨', '☕', '🍔', '🧋', '🎮', '🎧', '👕', '💄', '🐱', '✈️', '🏋️', '📱', '🛵', '💊', '🎁', '💰'];
const emojiOf = (name, type = 'expense') => data.categories[type]?.find((item) => item.name === name)?.emoji || (Object.hasOwn(categoryEmoji, name) ? categoryEmoji[name] : '✨');
const walletEmoji = { Tunai: '💵', 'Rekening bank': '🏦', 'E-wallet': '📱', Tabungan: '🐷', Investasi: '📈', Lainnya: '👛' };
let today = todayISO();
let todayMonth = today.slice(0, 7);
const budgetMonthStorageKey = 'ruang-budget-month';
const initialBudgetMonth = () => {
  let saved = '';
  try {
    saved = window.localStorage.getItem(budgetMonthStorageKey) || '';
  } catch { /* use saved budget periods below */ }
  if (/^\d{4}-(0[1-9]|1[0-2])$/.test(saved)) return saved;
  const months = [...new Set((data?.budgets || []).map((item) => item.month).filter((month) => /^\d{4}-(0[1-9]|1[0-2])$/.test(month)))].sort();
  return months.includes(todayMonth) ? todayMonth : months[months.length - 1] || todayMonth;
};
const selectBudgetMonth = (value) => {
  budgetMonth = value;
  try { window.localStorage.setItem(budgetMonthStorageKey, value); } catch { /* optional view preference */ }
};
const lastDayOfMonth = (value) => {
  const [year, month] = value.split('-').map(Number);
  return `${value}-${String(new Date(Date.UTC(year, month, 0)).getUTCDate()).padStart(2, '0')}`;
};
const goalSaved = (goal) => Number(goal.saved || 0) + data.transactions.filter((item) => item.type === 'transfer' && item.goalId === goal.id).reduce((sum, item) => sum + Number(item.amount || 0), 0);
const transferFeeCategory = () => data.categories.expense.find((item) => item.id === 'expense-biaya-transfer')?.name || 'Biaya transfer';

const initialLoad = loadState();
let data = initialLoad.state;
let storageError = initialLoad.error;
let page = 'dashboard';
let modal = null;
let toastTimer;
let filterOpen = false;
let searchTerm = '';
let filterType = 'all';
let filterWallet = 'all';
let filterStart = '';
let filterEnd = '';
let reportRange = 'month';
let reportMonth = todayMonth;
let reportStart = `${todayMonth}-01`;
let reportEnd = todayISO();
let budgetMonth = initialBudgetMonth();
let pendingRestore = null;
const cloudEnabled = Boolean(firebaseConfig.apiKey && firebaseConfig.projectId && firebaseConfig.appId);
const signedInKey = 'ruang-signed-in';
// status: off (belum disetel) | loading | guest | syncing | user | failed
let account = { status: cloudEnabled ? 'loading' : 'off', user: null };
let cloud = null;
let gateError = '';
let notice = null;
let installPrompt = null;

// Aplikasi terpasang bisa terbuka berhari-hari: perbarui "hari ini" saat tanggal berganti.
function syncToday() {
  const now = todayISO();
  if (now === today) return false;
  const oldMonth = todayMonth;
  if (reportEnd === today) reportEnd = now;
  today = now;
  todayMonth = now.slice(0, 7);
  if (reportMonth === oldMonth) reportMonth = todayMonth;
  if (budgetMonth === oldMonth) budgetMonth = todayMonth;
  if (reportStart === `${oldMonth}-01`) reportStart = `${todayMonth}-01`;
  return true;
}
const themeKey = 'sakuin-theme';
const hideKey = 'sakuin-hide-balance';
const readPref = (key) => { try { return window.localStorage.getItem(key) || ''; } catch { return ''; } };
const writePref = (key, value) => { try { window.localStorage.setItem(key, value); } catch { /* preferensi tampilan saja */ } };
const systemDark = window.matchMedia('(prefers-color-scheme: dark)');
const currentTheme = () => readPref(themeKey) || (systemDark.matches ? 'dark' : 'light');
function applyPreferences() {
  const theme = currentTheme();
  document.documentElement.dataset.theme = theme;
  document.documentElement.toggleAttribute('data-hide-balance', readPref(hideKey) === '1');
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'dark' ? '#0d0d10' : '#e4e5df');
}

const walletName = (id) => data.wallets.find((wallet) => wallet.id === id)?.name || 'Dompet dihapus';
const cloudMessage = (error) => ({
  'permission-denied': 'Akses database ditolak. Pastikan aturan Firestore sudah dipasang.',
  unavailable: 'Database tidak bisa dihubungi. Cek internet dan pastikan Firestore sudah dibuat.',
  'auth/popup-blocked': 'Popup login diblokir browser. Izinkan popup untuk situs ini, lalu coba lagi.',
  'auth/unauthorized-domain': `Domain ${location.hostname} belum diizinkan di Firebase Authentication.`,
  'auth/operation-not-allowed': 'Login Google belum diaktifkan di Firebase Authentication.',
  'auth/user-mismatch': 'Pilih akun Google yang sama dengan yang sedang dipakai.',
})[error?.code] || error?.message || 'Terjadi kesalahan.';
const showNotice = (title, text) => { notice = { title, text }; render(); };
const setData = (next) => {
  const previous = data;
  data = typeof next === 'function' ? next(data) : next;
  if (account.status === 'user') {
    storageError = '';
    cloud.save(previous, data).catch((error) => showNotice('Gagal menyimpan ke akun', cloudMessage(error)));
  } else storageError = saveState(data);
  render();
};
const notify = (message) => { const node = $('#toast'); if (!node) return; node.setAttribute('role', 'status'); node.setAttribute('aria-live', 'polite'); node.innerHTML = `<span class="toast-check">${ico('check', 14)}</span>${esc(message)}<button data-action="dismiss-toast" aria-label="Tutup">${ico('close', 14)}</button>`; node.classList.add('visible'); clearTimeout(toastTimer); toastTimer = setTimeout(() => node.classList.remove('visible'), 2800); };
const escMoney = (value) => esc(money(value));

function sectionHeading(kicker, heading, description, actionLabel, actionName, actionIcon = 'plus') {
  return `<div class="section-heading"><div><span class="eyebrow">${esc(kicker)}</span><h2>${esc(heading)}</h2><p>${esc(description)}</p></div>${actionLabel ? `<button class="outline-button" data-action="${actionName}">${ico(actionIcon, 16)}${esc(actionLabel)}</button>` : ''}</div>`;
}
function emptyStateMarkup(title, description, label, action) {
  return `<div class="empty-state"><div class="empty-art" aria-hidden="true"><i></i><i></i><i></i><b>Rp0</b></div><h3>${esc(title)}</h3><p>${esc(description)}</p>${label ? `<button class="primary-button" data-action="${action}">${ico('plus', 16)}${esc(label)}</button>` : ''}</div>`;
}
function emptyInline(icon, text, action, label) {
  return `<div class="empty-inline"><div>${ico(icon, 20)}</div><p>${esc(text)}</p><button data-action="${action}">${esc(label)} <span>→</span></button></div>`;
}
function progress(value, max, tone = 'budget') {
  const pct = max > 0 ? Math.min(100, Math.max(0, value / max * 100)) : 0;
  return `<div class="progress-track"><div class="progress-fill ${tone === 'budget' && pct >= 100 ? 'over-budget' : tone === 'expense' ? 'expense' : ''}" style="width:${pct}%"></div></div>`;
}
function statIcon(type) { return `<span class="stat-icon ${type === 'income' ? 'income-icon' : type === 'expense' ? 'expense-icon' : 'net-icon'}">${ico(type === 'income' ? 'down' : type === 'expense' ? 'up' : 'transfer', 16)}</span>`; }
function transactionRows(rows, compact = false, actions = true) {
  if (!rows.length) return '';
  return `<div class="table-wrap ${compact ? 'compact-table' : ''}"><table><thead><tr><th>TRANSAKSI</th><th>DOMPET</th><th>TANGGAL</th><th>NOMINAL</th><th></th></tr></thead><tbody>${rows.map((item) => {
    const transfer = item.type === 'transfer';
    const wallet = transfer ? `${walletName(item.fromWalletId)} → ${walletName(item.toWalletId)}` : walletName(item.walletId);
    return `<tr><td><div class="transaction-cell"><span class="transaction-type-icon ${esc(item.type)}">${ico(transfer ? 'transfer' : item.type === 'income' ? 'down' : 'up', 16)}</span><span><b>${esc(transfer ? 'Transfer antar dompet' : item.description || item.category || 'Tanpa deskripsi')}</b><small>${esc(transfer ? (item.note || wallet) : item.note || `${item.category || 'Tanpa kategori'} · ${types[item.type]}`)}</small></span></div></td><td>${transfer ? `<span class="transfer-route">${esc(wallet)}</span>` : `<span class="table-wallet">${esc(wallet)}</span>`}</td><td class="table-date">${esc(formatDate(item.date, { year: 'numeric' }))}</td><td><span class="amount ${esc(item.type)}">${item.type === 'income' ? '+' : item.type === 'expense' ? '−' : ''}${escMoney(item.amount)}</span></td><td>${actions ? `<div class="row-actions"><button title="Ubah" aria-label="Ubah transaksi" data-action="edit-transaction" data-id="${esc(item.id)}">${ico('edit', 14)}</button><button title="Hapus" aria-label="Hapus transaksi" data-action="delete-transaction" data-id="${esc(item.id)}">${ico('trash', 14)}</button></div>` : ''}</td></tr>`;
  }).join('')}</tbody></table></div>`;
}

// Streak digambar sebagai turus (garis hitung), lima per ikat.
function tallyMarks(count) {
  let marks = '';
  for (let left = Math.min(count, 15); left > 0; left -= 5) marks += left >= 5 ? '<i class="five"></i>' : `<i style="--n:${left}"></i>`;
  return `<span class="tally" aria-hidden="true">${marks}</span>`;
}

function dashboard() {
  const balances = walletBalances(data);
  const total = Object.values(balances).reduce((sum, amount) => sum + amount, 0);
  const current = data.transactions.filter((item) => monthKey(item.date) === todayMonth);
  const sumOf = (rows, type) => rows.filter((item) => item.type === type).reduce((sum, item) => sum + Number(item.amount), 0);
  const income = sumOf(current, 'income');
  const expense = sumOf(current, 'expense');
  const [currentYear, currentMonth] = todayMonth.split('-').map(Number);
  const months = Array.from({ length: 6 }, (_, index) => {
    const date = new Date(Date.UTC(currentYear, currentMonth - 1 - (5 - index), 15));
    const key = `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}`;
    const entries = data.transactions.filter((item) => monthKey(item.date) === key);
    return { key, label: monthLabel(key), income: sumOf(entries, 'income'), expense: sumOf(entries, 'expense') };
  });
  const peak = Math.max(0, ...months.map((item) => Math.max(item.income, item.expense)));
  const max = peak || 1;
  const budgets = data.budgets.filter((item) => item.month === todayMonth);
  const recent = [...data.transactions].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 5);
  const mood = moneyMood(income, expense);
  const streak = streakDays(data.transactions, today);
  const monthName = new Intl.DateTimeFormat('id-ID', { month: 'long', year: 'numeric' }).format(new Date());
  const hidden = readPref(hideKey) === '1';
  const onboarding = data.wallets.length ? '' : `<section class="onboard"><h2>Langkah 1: bikin dompet</h2><p>Wajib dulu, baru bisa catat pemasukan dan pengeluaran. Uangmu disimpan di mana? Pilih satu, sisanya bisa ditambah nanti.</p>${walletChoices()}</section>`;
  return `${onboarding}<div class="overview-grid"><section class="slip" aria-label="Ringkasan saldo"><div class="slip-head"><b>Struk saku</b><span>${esc(monthName)}</span></div><div class="slip-total"><div class="slip-total-top"><span>Total saldo</span><button class="eye-button" data-action="toggle-balance" aria-pressed="${hidden}">${ico(hidden ? 'eyeOff' : 'eye', 14)}${hidden ? 'Tampilkan' : 'Tutupin'}</button></div><div class="balance-number">${escMoney(total)}</div><small>Gabungan ${data.wallets.length} dompet</small></div><dl class="slip-lines"><div><dt>Masuk</dt><dd class="amount income">+${escMoney(income)}</dd></div><div><dt>Keluar</dt><dd class="amount expense">−${escMoney(expense)}</dd></div><div class="slip-sum"><dt>Sisa bulan ini</dt><dd class="${income - expense >= 0 ? 'positive-text' : 'negative-text'}">${income - expense < 0 ? '−' : '+'}${escMoney(Math.abs(income - expense))}</dd></div></dl><div class="slip-mood"><p>${esc(mood.text)}</p><span class="stamp ${mood.tone}">${esc(mood.stamp)}</span></div><div class="streak ${streak ? 'on' : ''}" title="Hari berturut-turut mencatat"><span>Streak nyatet</span>${tallyMarks(streak)}<b>${streak} hari</b></div><div class="barcode" aria-hidden="true"></div></section>
  <section class="panel cashflow-panel"><div class="panel-heading"><div><h3>Arus kas</h3><p>Enam bulan terakhir</p></div><button class="small-select" data-action="navigate" data-page="reports">Laporan →</button></div><div class="chart-legend"><span><i class="legend-income"></i> Masuk</span><span><i class="legend-expense"></i> Keluar</span></div><div class="bar-chart"><div class="chart-axis">${peak ? `<span>${esc(money(max, true))}</span><span>${esc(money(max / 2, true))}</span>` : '<span></span><span></span>'}<span>Rp0</span></div><div class="chart-grid"><i></i><i></i><i></i></div><div class="chart-bars">${months.map((month) => `<div class="chart-month"><div class="bar-pair"><div class="bar income-bar" style="height:${month.income ? Math.max(5, month.income / max * 100) : 2}%" title="Masuk ${escMoney(month.income)}"></div><div class="bar expense-bar" style="height:${month.expense ? Math.max(5, month.expense / max * 100) : 2}%" title="Keluar ${escMoney(month.expense)}"></div></div><span>${esc(month.label)}</span></div>`).join('')}</div>${peak ? '' : '<p class="chart-empty">Grafiknya muncul setelah ada catatan.</p>'}</div></section></div>
  <div class="dashboard-columns"><section class="panel recent-panel"><div class="panel-heading"><div><h3>Transaksi terbaru</h3><p>Yang terakhir kamu catat</p></div><button class="link-button" data-action="navigate" data-page="transactions">Semua →</button></div>${recent.length ? transactionRows(recent, true) : emptyStateMarkup('Masih kosong', 'Catat jajan pertamamu, biar ketahuan uangnya lari ke mana.', 'Catat transaksi', 'new-transaction')}</section>
  <section class="panel budget-preview"><div class="panel-heading"><div><h3>Anggaran bulan ini</h3><p>${budgets.length ? `${budgets.length} kategori dipantau` : 'Biar jajan ada batasnya'}</p></div><button class="circle-link" data-action="navigate" data-page="planning" aria-label="Buka anggaran">→</button></div>${budgets.length ? `<div class="budget-mini-list">${budgets.slice(0, 3).map((budget) => { const spent = current.filter((item) => item.type === 'expense' && item.category === budget.category).reduce((sum, item) => sum + Number(item.amount), 0); return `<div class="budget-mini"><div class="mini-budget-top"><span class="category-bubble">${esc(emojiOf(budget.category))}</span><div class="mini-budget-name"><b>${esc(budget.category)}</b><span>${escMoney(spent)} dari ${escMoney(budget.amount)}</span></div><span class="budget-percent">${Math.round(spent / budget.amount * 100)}%</span></div>${progress(spent, budget.amount)}</div>`; }).join('')}</div>` : emptyInline('target', 'Belum ada anggaran bulan ini.', 'navigate-planning', 'Atur anggaran')}</section></div>
  <div class="lower-grid"><section class="panel wallets-preview"><div class="panel-heading"><div><h3>Dompetmu</h3><p>${data.wallets.length} dompet</p></div><button class="circle-link" data-action="navigate" data-page="wallets" aria-label="Buka dompet">→</button></div>${data.wallets.length ? `<div class="wallet-mini-list">${data.wallets.slice(0, 4).map((wallet) => `<div class="wallet-mini"><span class="wallet-dot" style="background:${esc(wallet.color)}">${walletEmoji[wallet.type] || '👛'}</span><span><b>${esc(wallet.name)}</b><small>${esc(wallet.type)}</small></span><strong>${escMoney(balances[wallet.id] || 0)}</strong></div>`).join('')}</div>` : emptyInline('wallet', 'Tambahkan dompet untuk mulai.', 'new-wallet', 'Tambah dompet')}</section>
  <section class="panel dashboard-goals"><div class="panel-heading"><div><h3>Target tabungan</h3><p>${data.goals.length ? `${data.goals.length} target aktif` : 'Konser, gadget, atau dana darurat?'}</p></div><button class="circle-link" data-action="navigate" data-page="planning" aria-label="Buka target">→</button></div>${data.goals.length ? `<div class="dashboard-goal-list">${data.goals.slice(0, 3).map((goal) => { const saved = goalSaved(goal); return `<div class="dashboard-goal"><div><b>${esc(goal.name)}</b><span>${escMoney(saved)} dari ${escMoney(goal.target)}</span></div><strong>${goal.target ? Math.min(100, Math.round(saved / goal.target * 100)) : 0}%</strong>${progress(saved, goal.target, 'saving')}</div>`; }).join('')}</div>` : emptyInline('target', 'Belum ada target tabungan.', 'new-goal', 'Buat target')}</section></div>`;
}

function transactionsPage() {
  const rows = filteredTransactions();
  return `${sectionHeading('CATATAN KEUANGAN', 'Semua transaksi', 'Cari dan kelola pemasukan, pengeluaran, serta transfermu.', 'Transaksi baru', 'new-transaction')}<section class="panel transactions-panel"><div class="transaction-toolbar"><label class="search-box">${ico('search', 16)}<input data-search value="${esc(searchTerm)}" placeholder="Cari transaksi atau catatan..." /><kbd>⌘ K</kbd></label><select class="filter-select" data-filter-type><option value="all" ${filterType === 'all' ? 'selected' : ''}>Semua jenis</option><option value="income" ${filterType === 'income' ? 'selected' : ''}>Pemasukan</option><option value="expense" ${filterType === 'expense' ? 'selected' : ''}>Pengeluaran</option><option value="transfer" ${filterType === 'transfer' ? 'selected' : ''}>Transfer</option></select><button class="filter-button ${filterOpen ? 'filter-active' : ''}" data-action="toggle-filters">${ico('filter', 15)} Filter</button></div>${filterOpen ? `<div class="advanced-filters"><label>Dompet<select data-filter-wallet><option value="all">Semua dompet</option>${data.wallets.map((wallet) => `<option value="${esc(wallet.id)}" ${filterWallet === wallet.id ? 'selected' : ''}>${esc(wallet.name)}</option>`).join('')}</select></label><label>Dari tanggal<input type="date" data-filter-start value="${esc(filterStart)}" /></label><label>Sampai tanggal<input type="date" data-filter-end value="${esc(filterEnd)}" /></label><button class="text-button" data-action="reset-filters">Reset filter</button></div>` : ''}<div class="filter-date-error" data-filter-date-error role="status" ${filterStart && filterEnd && filterStart > filterEnd ? '' : 'hidden'}>Tanggal awal harus lebih awal dari tanggal akhir.</div><div class="table-meta"><span><b data-row-count>${rows.length}</b> transaksi ditemukan</span><span>Diurutkan dari terbaru ↓</span></div><div data-transaction-results>${rows.length ? transactionRows(rows) : emptyStateMarkup(data.transactions.length ? 'Tidak ada yang cocok' : 'Belum ada transaksi', data.transactions.length ? 'Coba ubah kata kunci atau filter tanggalmu.' : 'Transaksi yang kamu catat akan tampil di sini.', data.transactions.length ? '' : 'Catat transaksi', 'new-transaction')}</div></section>`;
}
function filteredTransactions() {
  if (filterStart && filterEnd && filterStart > filterEnd) return [];
  return data.transactions.filter((item) => {
    const term = searchTerm.toLocaleLowerCase('id-ID');
    const searchable = [item.description, item.category, item.note, walletName(item.walletId), walletName(item.fromWalletId), walletName(item.toWalletId)].filter(Boolean).join(' ').toLocaleLowerCase('id-ID');
    const walletMatches = filterWallet === 'all' || [item.walletId, item.fromWalletId, item.toWalletId].includes(filterWallet);
    return (!term || searchable.includes(term)) && (filterType === 'all' || item.type === filterType) && walletMatches && (!filterStart || item.date >= filterStart) && (!filterEnd || item.date <= filterEnd);
  }).sort((a, b) => b.date.localeCompare(a.date));
}
function refreshTransactionResults() {
  const rows = filteredTransactions();
  const count = $('[data-row-count]'), results = $('[data-transaction-results]'), error = $('[data-filter-date-error]');
  if (!count || !results) return;
  count.textContent = rows.length;
  results.innerHTML = rows.length ? transactionRows(rows) : emptyStateMarkup(data.transactions.length ? 'Tidak ada yang cocok' : 'Belum ada transaksi', data.transactions.length ? 'Coba ubah kata kunci atau filter tanggalmu.' : 'Transaksi yang kamu catat akan tampil di sini.', data.transactions.length ? '' : 'Catat transaksi', 'new-transaction');
  if (error) error.hidden = !(filterStart && filterEnd && filterStart > filterEnd);
}
function walletsPage() {
  const balances = walletBalances(data), total = Object.values(balances).reduce((sum, amount) => sum + amount, 0);
  return `${sectionHeading('TEMPAT MENYIMPAN UANG', 'Dompet & rekening', 'Pantau saldo tunai, rekening bank, dan e-wallet di satu tempat.', 'Tambah dompet', 'new-wallet')}<div class="wallet-summary"><span class="summary-icon">${ico('wallet', 19)}</span><div><small>Saldo keseluruhan</small><strong>${escMoney(total)}</strong></div><button class="outline-button" data-action="new-transfer">${ico('transfer', 16)} Transfer dana</button></div><div class="wallet-grid">${data.wallets.map((wallet, index) => `<article class="wallet-card" style="--wallet-color:${esc(wallet.color)}"><div class="wallet-card-top"><span class="wallet-card-icon">${ico('wallet', 18)}</span><button class="more-button" data-action="edit-wallet" data-id="${esc(wallet.id)}">${ico('more', 19)}</button></div><span class="wallet-kind">${esc(wallet.type)}</span><h3>${esc(wallet.name)}</h3><small>Saldo saat ini</small><strong class="wallet-amount">${escMoney(balances[wallet.id] || 0)}</strong><div class="wallet-card-bottom"><span class="wallet-account">Dompet ${String(index + 1).padStart(2, '0')}</span><button data-action="delete-wallet" data-id="${esc(wallet.id)}">${ico('trash', 14)} Hapus</button></div></article>`).join('')}<button class="add-wallet-card" data-action="new-wallet"><span>${ico('plus', 20)}</span><b>Tambah dompet baru</b><small>Tunai, rekening, e-wallet, dan lainnya</small></button></div><div class="info-strip"><span>i</span><p>Transfer antar dompet hanya memindahkan saldo. Transfer tidak dihitung sebagai pemasukan atau pengeluaran.</p></div>`;
}
function planningPage() {
  return `${sectionHeading('RENCANA BULANAN', 'Anggaran & target', 'Buat batas pengeluaran dan sisihkan uang untuk tujuanmu.', 'Tambah anggaran', 'new-budget')}<div class="planning-grid"><section class="panel planning-panel"><div class="panel-heading budget-panel-heading"><div><h3>Anggaran kategori</h3><p>Periode <span data-budget-period>${esc(monthLabel(budgetMonth))}</span></p></div><div class="budget-panel-actions"><label class="month-picker">Pilih bulan<input type="month" data-budget-month aria-label="Pilih bulan anggaran" value="${esc(budgetMonth)}"></label><button class="icon-button plain-icon" data-action="new-budget" aria-label="Tambah anggaran">${ico('plus', 17)}</button></div></div><div data-budget-items>${budgetListMarkup()}</div><button class="dashed-add" data-action="new-budget">${ico('plus', 16)} Tambah kategori anggaran</button></section>
  <section class="panel goals-panel"><div class="panel-heading"><div><h3>Target tabungan</h3><p>Setiap langkah kecil berarti</p></div><button class="icon-button plain-icon" data-action="new-goal">${ico('plus', 17)}</button></div>${data.goals.length ? `<div class="goal-list">${data.goals.map((goal) => { const saved = goalSaved(goal); const pct = goal.target ? Math.min(100, Math.round(saved / goal.target * 100)) : 0; return `<article class="goal-card"><div class="goal-card-top"><span class="goal-icon">${ico('target', 20)}</span><span class="goal-status">${pct >= 100 ? 'Tercapai' : `${pct}% terkumpul`}</span><button class="tiny-delete" title="Ubah target" aria-label="Ubah target" data-action="edit-goal" data-id="${esc(goal.id)}">${ico('edit', 14)}</button><button class="tiny-delete" title="Hapus target" data-action="delete-goal" data-id="${esc(goal.id)}">${ico('trash', 14)}</button></div><h4>${esc(goal.name)}</h4><div class="goal-values"><b>${escMoney(saved)}</b><span>dari ${escMoney(goal.target)}</span></div>${progress(saved, goal.target, 'saving')}<div class="goal-foot"><span>${goal.deadline ? `Target ${esc(formatDate(goal.deadline, { year: 'numeric' }))}` : 'Tidak ada tenggat'}</span><button data-action="contribute-goal" data-id="${esc(goal.id)}">Tambah kontribusi ${ico('plus', 12)}</button></div></article>`; }).join('')}</div>` : emptyStateMarkup('Apa yang ingin kamu capai?', 'Buat target tabungan untuk liburan, dana darurat, atau rencana lainnya.', 'Buat target', 'new-goal')}<button class="dashed-add" data-action="new-goal">${ico('plus', 16)} Buat target tabungan</button></section></div>`;
}
function budgetListMarkup() {
  const budgets = data.budgets.filter((item) => item.month === budgetMonth);
  if (!budgets.length) return emptyStateMarkup('Belum ada anggaran', `Belum ada batas pengeluaran untuk ${monthLabel(budgetMonth)}.`, 'Atur anggaran', 'new-budget');
  return `<div class="planning-list">${budgets.map((budget) => { const spent = data.transactions.filter((item) => item.type === 'expense' && item.category === budget.category && monthKey(item.date) === budget.month).reduce((sum, item) => sum + Number(item.amount), 0); const remaining = budget.amount - spent; return `<div class="budget-row"><div class="budget-row-top"><span class="category-bubble">${esc(emojiOf(budget.category))}</span><div class="budget-row-info"><b>${esc(budget.category)}</b><small>${spent > budget.amount ? `Melebihi ${escMoney(Math.abs(remaining))}` : `Sisa ${escMoney(remaining)}`}</small></div><strong>${escMoney(budget.amount)}</strong><button class="tiny-delete" title="Hapus anggaran" data-action="delete-budget" data-id="${esc(budget.id)}">${ico('trash', 14)}</button></div>${progress(spent, budget.amount)}<div class="budget-row-foot"><span>${escMoney(spent)} terpakai</span><span class="${remaining < 0 ? 'negative-text' : ''}">${Math.min(100, Math.round(spent / budget.amount * 100))}%</span></div></div>`; }).join('')}</div>`;
}
function categoriesPage() {
  return `${sectionHeading('PENGELOMPOKAN TRANSAKSI', 'Kategori', 'Kelola kategori untuk menjaga catatan dan laporan tetap rapi.', 'Kategori baru', 'new-category')}<div class="category-manager-grid">${['expense', 'income'].map((type) => `<section class="panel category-manager"><div class="panel-heading"><div><h3>${type === 'expense' ? 'Pengeluaran' : 'Pemasukan'}</h3><p>${data.categories[type].length} kategori</p></div></div><div class="managed-category-list">${data.categories[type].map((category) => `<div class="managed-category"><span class="category-bubble">${esc(emojiOf(category.name, type))}</span><b>${esc(category.name)}</b>${category.builtIn ? '<small>Bawaan</small>' : ''}<div class="row-actions"><button data-action="edit-category" data-id="${esc(category.id)}" title="Ubah kategori">${ico('edit', 14)}</button><button data-action="delete-category" data-id="${esc(category.id)}" title="Hapus kategori">${ico('trash', 14)}</button></div></div>`).join('')}</div><button class="dashed-add" data-action="new-category" data-type="${type}">${ico('plus', 16)} Tambah kategori ${type === 'expense' ? 'pengeluaran' : 'pemasukan'}</button></section>`).join('')}</div>`;
}
function schedulePage() {
  const due = data.recurring.filter((item) => item.nextDate <= today).length;
  return `${sectionHeading('CATAT MANUAL, TETAP TERKENDALI', 'Transaksi terjadwal', 'Atur transaksi berulang dan catat saat sudah jatuh tempo.', 'Jadwal baru', 'new-recurring')}<div class="schedule-banner"><div class="schedule-banner-icon">${ico('calendar', 20)}</div><div><b>${due ? `${due} jadwal siap dicatat` : 'Jadwal tetap dalam kendalimu'}</b><p>Transaksi berulang baru dicatat saat kamu memilih “Catat yang jatuh tempo”.</p></div><button class="primary-button" data-action="process-due">${ico('check', 16)} Catat yang jatuh tempo</button></div><section class="panel schedule-panel"><div class="panel-heading"><div><h3>Jadwal aktif</h3><p>${data.recurring.length} transaksi berulang</p></div></div>${data.recurring.length ? `<div class="schedule-list">${[...data.recurring].sort((a, b) => a.nextDate.localeCompare(b.nextDate)).map((item) => `<div class="schedule-item"><div class="schedule-icon ${esc(item.type)}">${ico(item.type === 'income' ? 'down' : 'up', 18)}</div><div class="schedule-main"><b>${esc(item.category)}</b><span>${esc(item.note || `${types[item.type]} · ${walletName(item.walletId)}`)}</span></div><div class="schedule-frequency"><b>${item.frequency === 'monthly' ? 'Bulanan' : item.frequency === 'weekly' ? 'Mingguan' : 'Tahunan'}</b><span>Berikutnya ${esc(formatDate(item.nextDate, { year: 'numeric' }))}</span></div><strong class="amount ${esc(item.type)}">${item.type === 'income' ? '+' : '−'}${escMoney(item.amount)}</strong><button class="row-action-single" data-action="delete-recurring" data-id="${esc(item.id)}">${ico('trash', 15)}</button></div>`).join('')}</div>` : emptyStateMarkup('Belum ada jadwal berulang', 'Jadwalkan gaji, tagihan bulanan, atau transaksi rutin lainnya.', 'Buat jadwal', 'new-recurring')}</section><p class="schedule-note">${ico('help', 14)} Jadwal tersimpan bersama datamu. Pengingat tidak dikirim ke notifikasi ponsel.</p>`;
}
function reportModel() {
  const from = reportRange === 'month' ? `${reportMonth}-01` : reportRange === 'all' ? '0000-00-00' : reportStart;
  const to = reportRange === 'month' ? lastDayOfMonth(reportMonth) : reportRange === 'all' ? '9999-99-99' : reportEnd;
  const valid = reportRange !== 'custom' || (validDate(reportStart) && validDate(reportEnd) && reportStart <= reportEnd);
  const rows = valid ? data.transactions.filter((item) => item.date >= from && item.date <= to) : [];
  const dateText = reportRange === 'month' ? `${reportMonth === todayMonth ? 'Bulan ini · ' : ''}${monthLabel(reportMonth)}` : reportRange === 'all' ? 'Seluruh transaksi' : valid ? `${formatDate(from)} – ${formatDate(to)}` : 'Periksa rentang tanggal';
  return { rows, valid, dateText };
}
function reportResults({ rows }) {
  const income = rows.filter((item) => item.type === 'income').reduce((sum, item) => sum + Number(item.amount), 0);
  const expense = rows.filter((item) => item.type === 'expense').reduce((sum, item) => sum + Number(item.amount), 0);
  const grouped = Object.entries(rows.filter((item) => item.type === 'expense').reduce((result, item) => { const key = item.category || 'Lainnya'; result[key] = (result[key] || 0) + Number(item.amount); return result; }, Object.create(null))).sort((a, b) => b[1] - a[1]);
  const months = [...new Set(rows.map((item) => monthKey(item.date)))].sort().reverse();
  const max = grouped[0]?.[1] || 1;
  return `<div class="report-stats"><div class="report-stat">${statIcon('income')}<div><small>Total masuk</small><strong>${escMoney(income)}</strong></div></div><div class="report-stat">${statIcon('expense')}<div><small>Total keluar</small><strong>${escMoney(expense)}</strong></div></div><div class="report-stat">${statIcon('transfer')}<div><small>Selisih</small><strong class="${income - expense < 0 ? 'negative-text' : 'positive-text'}">${income - expense < 0 ? '−' : '+'}${escMoney(Math.abs(income - expense))}</strong></div></div></div><div class="reports-grid"><section class="panel category-report"><div class="panel-heading"><div><h3>Paling boros di mana?</h3><p>${grouped.length} kategori dalam periode ini</p></div></div>${grouped.length ? `<div class="category-bars">${grouped.map(([category, amount]) => `<div class="category-report-row"><span class="category-bubble">${esc(emojiOf(category))}</span><b>${esc(category)}</b><div class="category-bar-wrap">${progress(amount, max, 'expense')}</div><strong>${escMoney(amount)}</strong><small>${expense ? Math.round(amount / expense * 100) : 0}%</small></div>`).join('')}</div>` : emptyInline('chart', 'Belum ada pengeluaran di periode ini.', 'navigate-transactions', 'Lihat transaksi')}</section><section class="panel monthly-report"><div class="panel-heading"><div><h3>Rincian per bulan</h3><p>Rekap per bulan</p></div></div>${months.length ? `<div class="monthly-list">${months.slice(0, 6).map((month) => { const subset = rows.filter((item) => monthKey(item.date) === month); const inc = subset.filter((item) => item.type === 'income').reduce((sum, item) => sum + Number(item.amount), 0); const exp = subset.filter((item) => item.type === 'expense').reduce((sum, item) => sum + Number(item.amount), 0); return `<div class="month-report-row"><span>${esc(monthLabel(month))}</span><div><small>Masuk</small><b class="positive-text">+${escMoney(inc)}</b></div><div><small>Keluar</small><b class="negative-text">−${escMoney(exp)}</b></div><strong class="${inc - exp < 0 ? 'negative-text' : 'positive-text'}">${inc - exp < 0 ? '−' : '+'}${escMoney(Math.abs(inc - exp))}</strong></div>`; }).join('')}</div>` : emptyInline('chart', 'Tambahkan transaksi untuk melihat laporan.', 'navigate-transactions', 'Lihat transaksi')}</section></div><section class="panel report-transactions"><div class="panel-heading"><div><h3>Transaksi dalam periode</h3><p>${rows.length} baris · transfer tidak dihitung masuk/keluar</p></div><button class="link-button" data-action="export-csv">${ico('download', 15)} Unduh CSV</button></div>${rows.length ? transactionRows([...rows].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 8), true, false) : '<p class="report-empty-text">Belum ada transaksi untuk periode ini.</p>'}</section>`;
}
function reportPage() {
  const model = reportModel();
  return `${sectionHeading('LIHAT GAMBAR BESAR', 'Laporan', 'Pahami pola uang masuk dan keluarmu.', 'Ekspor CSV', 'export-csv', 'file')}<section class="panel report-filter"><div class="range-switch"><button data-action="report-current-month" class="${reportRange === 'month' && reportMonth === todayMonth ? 'selected' : ''}">Bulan ini</button><button data-action="report-month" class="${reportRange === 'month' && reportMonth !== todayMonth ? 'selected' : ''}">Pilih bulan</button><button data-action="report-custom" class="${reportRange === 'custom' ? 'selected' : ''}">Rentang</button><button data-action="report-all" class="${reportRange === 'all' ? 'selected' : ''}">Semua</button></div>${reportRange === 'month' ? `<label class="month-picker">Bulan laporan<input type="month" data-report-month aria-label="Pilih bulan laporan" value="${esc(reportMonth)}"></label>` : ''}${reportRange === 'custom' ? `<div class="range-inputs"><label>Dari<input type="date" data-report-start value="${esc(reportStart)}" required></label><span>–</span><label>Sampai<input type="date" data-report-end value="${esc(reportEnd)}" required></label></div>` : ''}<span class="report-date" data-report-date>${esc(model.dateText)}</span><span class="report-range-error" role="status" data-report-error ${model.valid ? 'hidden' : ''}>Isi kedua tanggal, dan tanggal awal harus lebih dulu.</span></section><div data-report-results>${reportResults(model)}</div>`;
}
function refreshReport() {
  const results = $('[data-report-results]');
  if (!results) return;
  const model = reportModel();
  results.innerHTML = reportResults(model);
  $('[data-report-date]').textContent = model.dateText;
  $('[data-report-error]').hidden = model.valid;
  $('[data-action="report-current-month"]').classList.toggle('selected', reportRange === 'month' && reportMonth === todayMonth);
  $('[data-action="report-month"]').classList.toggle('selected', reportRange === 'month' && reportMonth !== todayMonth);
}

const googleIcon = '<svg width="16" height="16" viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/><path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/></svg>';
const avatar = (user) => (user.photoURL
  ? `<img class="avatar" src="${esc(user.photoURL)}" alt="" referrerpolicy="no-referrer">`
  : `<span class="avatar">${esc((user.displayName || user.email || '?').slice(0, 1).toUpperCase())}</span>`);
function accountButton() {
  if (account.status === 'user') return `<button class="account-button" data-action="account" title="Akun">${avatar(account.user)}<span class="account-label">${esc((account.user.displayName || 'Akun').split(' ')[0])}</span></button>`;
  return `<button class="account-button" data-action="sign-in" title="Masuk dengan Google">${googleIcon}<span class="account-label">Masuk</span></button>`;
}
const isStandalone = () => window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const storageNote = () => {
  if (account.status !== 'user') return 'Data tersimpan di perangkatmu';
  return navigator.onLine ? 'Data tersimpan di akun Google-mu' : 'Offline · disinkronkan nanti';
};

const brand = '<div class="brand"><img class="brand-mark" src="../icon.svg" alt=""><span>sakuin<span class="brand-dot">.</span></span></div>';

function appMarkup() {
  const title = nav.find(([id]) => id === page)?.[1] || 'Ringkasan';
  const dateText = new Intl.DateTimeFormat('id-ID', { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date());
  const pageContent = ({ dashboard, transactions: transactionsPage, wallets: walletsPage, planning: planningPage, categories: categoriesPage, schedule: schedulePage, reports: reportPage })[page]();
  const firstName = account.status === 'user' ? (account.user.displayName || '').split(' ')[0] : '';
  const dueCount = data.recurring.filter((item) => item.nextDate <= today).length;
  const tab = (id, label, icon) => `<button class="tab ${page === id ? 'active' : ''}" data-action="navigate" data-page="${id}">${ico(icon, 20)}<span>${label}</span></button>`;
  const dark = currentTheme() === 'dark';
  return `<aside class="sidebar">${brand}<nav class="side-nav">${nav.map(([id, label, icon]) => `<button class="nav-item ${page === id ? 'active' : ''}" data-action="navigate" data-page="${id}">${ico(icon, 18)}<span>${label}</span>${id === 'schedule' && dueCount ? '<i class="nav-dot"></i>' : ''}</button>`).join('')}</nav><div class="sidebar-bottom"><div class="privacy-note">${ico('lock', 14)}<span>${storageNote()}</span></div>${isStandalone() ? '' : `<button class="install-button" data-action="install">${ico('download', 14)} Pasang aplikasi</button>`}<div class="sidebar-utilities"><button data-action="export-json">${ico('download', 14)} Backup</button><label>${ico('file', 14)} Pulihkan<input id="restore-input" type="file" accept="application/json,.json"></label></div><div class="sidebar-links">${account.status === 'user' ? '' : '<button data-action="wipe-local">Hapus semua data</button>'}<a href="../privacy.html">Kebijakan privasi</a></div></div></aside><button class="scrim" data-action="close-menu" aria-label="Tutup menu"></button><main class="main-area"><header class="topbar"><div class="topbar-left"><img class="topbar-logo" src="../icon.svg" alt=""><div><div class="breadcrumb">${esc(dateText)}</div><h1>${page === 'dashboard' ? `Halo${firstName ? `, ${esc(firstName)}` : ''}!` : esc(title)}</h1></div></div><div class="top-actions"><button class="icon-button" data-action="toggle-theme" title="${dark ? 'Mode terang' : 'Mode gelap'}" aria-label="${dark ? 'Mode terang' : 'Mode gelap'}">${ico(dark ? 'sun' : 'moon', 18)}</button>${accountButton()}<button class="primary-button add-button" data-action="new-transaction">${ico('plus', 17)} Catat transaksi</button></div></header>${storageError ? `<div class="storage-alert"><span>⚠</span><div><b>Penyimpanan bermasalah</b><p>${esc(storageError)} Ekspor backup sebelum memuat ulang halaman.</p></div><button data-action="dismiss-storage" aria-label="Tutup">${ico('close', 16)}</button></div>` : ''}${notice ? `<div class="storage-alert" role="status"><span>ⓘ</span><div><b>${esc(notice.title)}</b><p>${esc(notice.text)}</p></div><button data-action="dismiss-notice" aria-label="Tutup">${ico('close', 16)}</button></div>` : ''}<div class="page-content">${pageContent}</div><footer class="app-footer"><span>Sakuin · biar gak boncos</span><a href="../privacy.html">Privasi</a></footer></main><nav class="tabbar" aria-label="Navigasi utama">${tab('dashboard', 'Beranda', 'home')}${tab('transactions', 'Transaksi', 'transfer')}<button class="tab-add" data-action="new-transaction" aria-label="Catat transaksi">${ico('plus', 26)}</button>${tab('planning', 'Anggaran', 'target')}<button class="tab ${['wallets', 'categories', 'schedule', 'reports'].includes(page) ? 'active' : ''}" data-action="open-menu">${ico('more', 20)}<span>Lainnya</span></button></nav><div id="modal-root"></div>`;
}

function modalHeader(title) { return `<div class="modal-header"><div><span class="eyebrow">SAKUIN</span><h2>${esc(title)}</h2></div><button class="icon-button" data-action="close-modal" aria-label="Tutup">${ico('close', 19)}</button></div>`; }
function walletOptions(selected, omit = '') { return data.wallets.filter((wallet) => wallet.id !== omit).map((wallet) => `<option value="${esc(wallet.id)}" ${wallet.id === selected ? 'selected' : ''}>${esc(wallet.name)}</option>`).join(''); }
function field(label, control, extra = '') { return `<label class="field-label"><span>${label}${extra}</span>${control}</label>`; }
const walletChoices = () => `<div class="onboard-choices">${[['Tunai', 'Dompet tunai'], ['Rekening bank', 'Rekening utama'], ['E-wallet', 'E-wallet']].map(([type, name]) => `<button type="button" data-action="preset-wallet" data-type="${type}" data-name="${name}"><span>${walletEmoji[type]}</span>${name}</button>`).join('')}</div>`;
// Transaksi butuh dompet. Tanpa dompet, tampilkan langkah pertama, bukan form yang pasti gagal disimpan.
function needWalletModal() {
  return `<div class="form-body"><p class="restore-intro">Pemasukan dan pengeluaran dicatat ke dompet, dan kamu belum punya. Uangmu disimpan di mana? Pilih satu, habis itu langsung lanjut mencatat.</p>${walletChoices()}<button type="button" class="text-button" data-action="new-wallet">Jenis dompet lain →</button></div>`;
}
function transactionModal(item = null, initialType = 'expense') {
  const type = item?.type || initialType;
  const categories = data.categories[type === 'income' ? 'income' : 'expense'].map((entry) => entry.name);
  const preferred = type === 'income' ? 'Gaji' : 'Makanan';
  const category = categories.includes(item?.category) ? item.category : categories.includes(preferred) ? preferred : categories[0];
  const source = item?.fromWalletId || item?.walletId || data.wallets[0]?.id || '';
  const target = item?.toWalletId || data.wallets.find((wallet) => wallet.id !== source)?.id || '';
  const amountChips = `<div class="amount-chips">${[10000, 20000, 50000, 100000].map((value) => `<button type="button" data-action="quick-amount" data-value="${value}">+${value / 1000}rb</button>`).join('')}</div>`;
  const categoryChips = `<fieldset class="chip-field"><legend>Kategori</legend><div class="chips">${categories.map((name) => `<label class="chip"><input type="radio" name="category" value="${esc(name)}" ${name === category ? 'checked' : ''}><span>${esc(emojiOf(name, type === 'income' ? 'income' : 'expense'))} ${esc(name)}</span></label>`).join('')}</div></fieldset>`;
  return `<form class="form-body" data-form="transaction" data-id="${esc(item?.id || '')}" novalidate><div class="type-tabs">${['expense', 'income', 'transfer'].map((value) => `<button type="button" class="${type === value ? `chosen ${value}` : ''}" data-action="set-transaction-type" data-type="${value}">${types[value]}</button>`).join('')}</div><input type="hidden" name="type" value="${type}">${field('Nominal', `<div class="money-input big"><span>Rp</span><input name="amount" type="text" inputmode="numeric" value="${esc(formatDigits(item?.amount))}" placeholder="0" required autofocus></div>`)}${amountChips}${type === 'transfer' ? field('Ke dompet', `<select name="toWalletId">${walletOptions(target, source)}</select>`) : categoryChips}<div class="form-two-col">${field(type === 'transfer' ? 'Dari dompet' : 'Dompet', `<select name="walletId" required>${walletOptions(source)}</select>`)}${field('Tanggal', `<input name="date" type="date" value="${esc(item?.date || todayISO())}" required>`)}</div>${field('Nama', `<input name="description" type="text" maxlength="80" value="${esc(item?.description == null ? (item?.type === 'transfer' ? '' : item?.note || '') : item.description === item.category ? '' : item.description)}" placeholder="${type === 'transfer' ? 'Transfer dana' : 'Contoh: Kopi susu'}">`, '<span class="optional-label">Opsional</span>')}${type === 'transfer' ? field('Biaya transfer', `<div class="money-input"><span>Rp</span><input name="feeAmount" type="text" inputmode="numeric" value="${item?.feeAmount ? esc(formatDigits(item.feeAmount)) : ''}" placeholder="0"></div>`, '<span class="optional-label">Opsional · dicatat sebagai pengeluaran</span>') : ''}${field('Catatan', `<input name="note" type="text" maxlength="120" value="${esc(item?.note || '')}" placeholder="Tulis catatan singkat...">`, '<span class="optional-label">Opsional</span>')}${type === 'transfer' ? `<div class="transfer-hint">↔ Transfer pokok tidak mengubah pemasukan atau pengeluaran.${data.goals.some((goal) => goal.id === item?.goalId) ? ` Kontribusi untuk “${esc(data.goals.find((goal) => goal.id === item.goalId).name)}”.` : ''}</div>` : ''}<div class="form-error" data-form-error hidden></div><div class="form-actions"><button type="button" class="outline-button" data-action="close-modal">Batal</button><button class="primary-button" type="submit">${item?.id ? 'Simpan perubahan' : 'Simpan'}</button></div></form>`;
}
function walletModal(item = null) {
  return `<form class="form-body" data-form="wallet" data-id="${esc(item?.id || '')}">${field('Nama dompet', `<input name="name" maxlength="40" value="${esc(item?.name || '')}" placeholder="Contoh: Tabungan rumah" required autofocus>`)}${field('Jenis dompet', `<select name="type">${['Tunai', 'Rekening bank', 'E-wallet', 'Tabungan', 'Investasi', 'Lainnya'].map((type) => `<option ${item?.type === type ? 'selected' : ''}>${type}</option>`).join('')}</select>`)}${field('Saldo awal', `<div class="money-input"><span>Rp</span><input name="initialBalance" type="text" inputmode="numeric" value="${esc(formatDigits(item?.initialBalance ?? 0))}"></div>`, '<span class="optional-label">Opsional</span>')}<div class="form-error" data-form-error hidden></div><div class="form-actions"><button type="button" class="outline-button" data-action="close-modal">Batal</button><button class="primary-button">Simpan dompet</button></div></form>`;
}
function budgetModal() {
  const categories = [...new Set([...data.categories.expense.map((item) => item.name), ...data.budgets.map((item) => item.category)])];
  return `<form class="form-body" data-form="budget">${field('Kategori', `<select name="category">${categories.map((category) => `<option>${esc(category)}</option>`).join('')}</select>`)}${field('Batas anggaran', '<div class="money-input"><span>Rp</span><input name="amount" type="text" inputmode="numeric" placeholder="0" required autofocus></div>')}${field('Bulan', `<input name="month" type="month" value="${esc(budgetMonth)}" required>`, '<span class="optional-label">Tahun berikutnya juga bisa dipilih.</span>')}<div class="form-error" data-form-error hidden></div><div class="form-actions"><button type="button" class="outline-button" data-action="close-modal">Batal</button><button class="primary-button">Simpan anggaran</button></div></form>`;
}
function goalModal(item = null) {
  return `<form class="form-body" data-form="goal" data-id="${esc(item?.id || '')}">${field('Nama target', `<input name="name" maxlength="48" value="${esc(item?.name || '')}" placeholder="Contoh: Dana darurat" required autofocus>`)}${field('Nominal target', `<div class="money-input"><span>Rp</span><input name="target" type="text" inputmode="numeric" value="${esc(formatDigits(item?.target))}" placeholder="0" required></div>`)}${field('Saldo awal terkumpul', `<div class="money-input"><span>Rp</span><input name="saved" type="text" inputmode="numeric" value="${esc(formatDigits(item?.saved ?? 0))}"></div>`, '<span class="optional-label">Kontribusi berikutnya dicatat sebagai transfer antar dompet</span>')}${field('Tanggal target', `<input name="deadline" type="date" value="${esc(item?.deadline || '')}">`, '<span class="optional-label">Opsional</span>')}<div class="form-error" data-form-error hidden></div><div class="form-actions"><button type="button" class="outline-button" data-action="close-modal">Batal</button><button class="primary-button">Simpan target</button></div></form>`;
}
function recurringModal() {
  return `<form class="form-body" data-form="recurring"><div class="type-tabs compact-tabs"><button type="button" class="chosen expense" data-action="set-recurring-type" data-type="expense">Pengeluaran</button><button type="button" data-action="set-recurring-type" data-type="income">Pemasukan</button></div><input type="hidden" name="type" value="expense">${field('Nominal', '<div class="money-input"><span>Rp</span><input name="amount" type="text" inputmode="numeric" placeholder="0" required autofocus></div>')}<div class="form-two-col">${field('Kategori', `<select name="category">${data.categories.expense.map((category) => `<option ${category.name === 'Tagihan' ? 'selected' : ''}>${esc(category.name)}</option>`).join('')}</select>`)}${field('Frekuensi', '<select name="frequency"><option value="monthly">Bulanan</option><option value="weekly">Mingguan</option><option value="yearly">Tahunan</option></select>')}</div><div class="form-two-col">${field('Dompet', `<select name="walletId">${walletOptions(data.wallets[0]?.id)}</select>`)}${field('Jatuh tempo pertama', `<input name="nextDate" type="date" value="${todayISO()}" required>`)}</div>${field('Catatan', '<input name="note" maxlength="120" placeholder="Contoh: Internet rumah">', '<span class="optional-label">Opsional</span>')}<div class="form-error" data-form-error hidden></div><div class="form-actions"><button type="button" class="outline-button" data-action="close-modal">Batal</button><button class="primary-button">Simpan jadwal</button></div></form>`;
}
function categoryModal(item = null, type = 'expense') {
  const selectedType = item?.type || type;
  return `<form class="form-body" data-form="category" data-id="${esc(item?.id || '')}"><input type="hidden" name="type" value="${selectedType}">${field('Jenis kategori', `<select name="type" ${item ? 'disabled' : ''}><option value="expense" ${selectedType === 'expense' ? 'selected' : ''}>Pengeluaran</option><option value="income" ${selectedType === 'income' ? 'selected' : ''}>Pemasukan</option></select>`)}${field('Nama kategori', `<input name="name" maxlength="32" value="${esc(item?.name || '')}" placeholder="Contoh: Hewan peliharaan" required autofocus>`)}<fieldset class="chip-field"><legend>Emoji</legend><div class="chips emoji-chips">${[...new Set([item?.emoji || (item ? emojiOf(item.name, item.type) : '✨'), ...emojiChoices])].map((emoji, index) => `<label class="chip"><input type="radio" name="emoji" value="${esc(emoji)}" ${index === 0 ? 'checked' : ''}><span>${esc(emoji)}</span></label>`).join('')}</div></fieldset><div class="form-error" data-form-error hidden></div><div class="form-actions"><button type="button" class="outline-button" data-action="close-modal">Batal</button><button class="primary-button">Simpan kategori</button></div></form>`;
}
function restoreModal() {
  const summary = pendingRestore?.summary || {};
  return `<div class="form-body"><p class="restore-intro">Backup ini siap dipulihkan. ${account.status === 'user' ? 'Data di akunmu (semua perangkat)' : 'Data yang tersimpan saat ini'} akan diganti.</p><div class="restore-summary"><div><b>${summary.wallets || 0}</b><span>dompet</span></div><div><b>${summary.transactions || 0}</b><span>transaksi</span></div><div><b>${summary.budgets || 0}</b><span>anggaran</span></div><div><b>${summary.goals || 0}</b><span>target</span></div><div><b>${summary.recurring || 0}</b><span>jadwal</span></div><div><b>${summary.categories || 0}</b><span>kategori</span></div></div><div class="form-actions"><button type="button" class="outline-button" data-action="cancel-restore">Batal</button><button class="primary-button" data-action="apply-restore">Pulihkan backup</button></div></div>`;
}
function accountModal() {
  const { user } = account;
  return `<div class="form-body"><div class="account-card">${avatar(user)}<div><b>${esc(user.displayName || 'Akun Google')}</b><span>${esc(user.email || '')}</span></div></div><p class="restore-intro">${navigator.onLine ? 'Datamu tersimpan di akun ini dan tersinkron antar perangkat.' : 'Sedang offline. Perubahan dikirim saat online lagi.'}</p><div class="form-actions"><button type="button" class="outline-button" data-action="close-modal">Tutup</button><button type="button" class="primary-button" data-action="sign-out">Keluar</button></div><button type="button" class="danger-link" data-action="delete-account-open">Hapus akun & semua data</button></div>`;
}
function deleteAccountModal() {
  return `<div class="form-body"><p class="restore-intro">Semua dompet, transaksi, anggaran, target, dan jadwal di akun <b>${esc(account.user?.email || '')}</b> akan dihapus permanen, begitu juga akun aplikasimu. Ini tidak bisa dibatalkan.</p><p class="restore-intro">Mau simpan salinan dulu? Tutup jendela ini lalu pilih Backup. Setelah menekan tombol di bawah, kamu diminta memilih akun Google yang sama sekali lagi.</p><div class="form-actions"><button type="button" class="outline-button" data-action="close-modal">Batal</button><button type="button" class="danger-button" data-action="delete-account-confirm">Ya, hapus permanen</button></div></div>`;
}
function installModal() {
  return '<div class="form-body"><ul class="install-steps"><li><b>Mac, Safari:</b> menu File → Add to Dock.</li><li><b>Mac atau Windows, Chrome/Edge:</b> klik ikon pasang di ujung kanan bilah alamat.</li><li><b>iPhone atau iPad, Safari:</b> tombol Bagikan → Tambah ke Layar Utama.</li><li><b>Android, Chrome:</b> menu ⋮ → Instal aplikasi.</li></ul></div>';
}
function modalMarkup() {
  if (!modal) return '';
  let title = '', body = '';
  if (modal.kind === 'transaction') { title = modal.item?.id ? 'Ubah transaksi' : modal.type === 'transfer' ? 'Transfer antar dompet' : `Catat ${modal.type === 'income' ? 'pemasukan' : 'pengeluaran'}`; body = transactionModal(modal.item, modal.type); }
  if (modal.kind === 'transaction' && !data.wallets.length) { title = 'Bikin dompet dulu'; body = needWalletModal(); }
  if (modal.kind === 'wallet') { title = modal.item?.id ? 'Ubah dompet' : 'Tambah dompet'; body = walletModal(modal.item); }
  if (modal.kind === 'budget') { title = 'Atur anggaran'; body = budgetModal(); }
  if (modal.kind === 'goal') { title = modal.item ? 'Ubah target' : 'Buat target tabungan'; body = goalModal(modal.item); }
  if (modal.kind === 'recurring') { title = 'Buat transaksi berulang'; body = recurringModal(); }
  if (modal.kind === 'category') { title = modal.item ? 'Ubah kategori' : 'Kategori baru'; body = categoryModal(modal.item, modal.type); }
  if (modal.kind === 'restore') { title = 'Pratinjau backup'; body = restoreModal(); }
  if (modal.kind === 'account') { title = 'Akun'; body = accountModal(); }
  if (modal.kind === 'delete-account') { title = 'Hapus akun'; body = deleteAccountModal(); }
  if (modal.kind === 'install') { title = 'Pasang aplikasi'; body = installModal(); }
  return `<div class="modal-backdrop" data-action="backdrop-close"><div class="modal-card" role="dialog" aria-modal="true" aria-label="${esc(title)}">${modalHeader(title)}${body}</div></div>`;
}
function gateMarkup() {
  if (account.status === 'failed') return `<div class="gate"><div class="gate-card"><b>Datamu belum bisa dimuat</b><p>${esc(gateError)}</p><div class="form-actions"><button class="outline-button" data-action="use-guest">Pakai tanpa login</button><button class="primary-button" data-action="retry-cloud">Coba lagi</button></div></div></div>`;
  return '<div class="gate"><div class="gate-card" role="status"><img class="brand-mark" src="../icon.svg" alt=""><p>Memuat datamu…</p></div></div>';
}
function render() {
  syncToday();
  applyPreferences();
  // Selama data akun belum siap, jangan tampilkan form supaya tidak ada catatan yang salah simpan.
  if (['loading', 'syncing', 'failed'].includes(account.status)) { $('#root').innerHTML = gateMarkup(); return; }
  $('#root').innerHTML = appMarkup();
  $('#modal-root').innerHTML = modalMarkup();
  syncHistory();
  if (modal) setTimeout(() => $('input[autofocus]', $('#modal-root'))?.focus(), 0);
  runStartAction();
}
// Selama ada form terbuka, simpan satu langkah riwayat supaya tombol Back menutupnya.
let leavingSheet = false;
function syncHistory() {
  if (leavingSheet) return;
  if (modal && !history.state?.sheet) history.pushState({ sheet: true }, '');
  else if (!modal && history.state?.sheet) { leavingSheet = true; history.back(); }
}
window.addEventListener('popstate', () => {
  if (leavingSheet) { leavingSheet = false; syncHistory(); return; }
  if (modal) { modal = null; pendingRestore = null; render(); }
});
// Pintasan dari ikon aplikasi: ?aksi=pengeluaran atau ?aksi=pemasukan
let startAction = new URLSearchParams(location.search).get('aksi');
function runStartAction() {
  if (!startAction) return;
  const type = { pengeluaran: 'expense', pemasukan: 'income' }[startAction];
  startAction = null;
  history.replaceState(null, '', location.pathname);
  if (type) showModal('transaction', null, type);
}

function showModal(kind, item = null, type = 'expense') { modal = { kind, item, type }; render(); }
// Buka form dompet. Kalau datang dari tombol catat, ingat supaya bisa lanjut ke sana.
function openWalletForm(item) {
  const resume = modal?.kind === 'transaction' ? modal.type : null;
  modal = { kind: 'wallet', item, type: 'expense', resume };
  render();
}
function parseMoney(value) { return Math.round(Number(String(value || '').replace(/\./g, '').replace(',', '.'))); }
function validDate(value) {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split('-').map(Number);
  const check = new Date(Date.UTC(year, month - 1, day));
  return check.getUTCFullYear() === year && check.getUTCMonth() === month - 1 && check.getUTCDate() === day;
}
function formError(form, message) { const node = $('[data-form-error]', form); node.textContent = message; node.setAttribute('role', 'alert'); node.hidden = false; }
function exportJson() { downloadFile(`sakuin-backup-${todayISO()}.json`, JSON.stringify(data, null, 2), 'application/json'); }
function exportCsv() {
  const rows = page === 'reports' ? reportModel().rows : data.transactions;
  if (!rows.length) { notify('Belum ada transaksi untuk diekspor.'); return; }
  downloadFile(`transaksi-${todayISO()}.csv`, exportTransactionsCSV(rows, walletName), 'text/csv;charset=utf-8');
}
function prepareBackup(value) {
  if (!value || typeof value !== 'object' || !Array.isArray(value.wallets) || !Array.isArray(value.transactions)) throw new Error('Struktur berkas bukan backup Sakuin yang valid.');
  const defaults = emptyState();
  const candidate = { ...defaults, ...value };
  for (const key of ['budgets', 'recurring', 'goals']) if (!Array.isArray(candidate[key])) throw new Error(`Bagian ${key} harus berupa daftar.`);
  const walletIds = new Set();
  for (const wallet of candidate.wallets) {
    if (!wallet || typeof wallet.id !== 'string' || !wallet.id || walletIds.has(wallet.id) || typeof wallet.name !== 'string' || !Number.isSafeInteger(Number(wallet.initialBalance)) || Number(wallet.initialBalance) < 0) throw new Error('Backup berisi dompet dengan format atau ID yang tidak valid.');
    walletIds.add(wallet.id);
  }
  const transactionIds = new Set();
  for (const item of candidate.transactions) {
    if (!item || typeof item.id !== 'string' || !item.id || transactionIds.has(item.id) || !['income', 'expense', 'transfer'].includes(item.type) || !Number.isSafeInteger(Number(item.amount)) || Number(item.amount) <= 0 || !validDate(item.date)) throw new Error('Backup berisi transaksi dengan format atau ID yang tidak valid.');
    transactionIds.add(item.id);
    if (item.type === 'transfer') {
      if (!walletIds.has(item.fromWalletId) || !walletIds.has(item.toWalletId) || item.fromWalletId === item.toWalletId) throw new Error('Transfer backup mengarah ke dompet yang tidak tersedia.');
      if (item.feeAmount !== undefined && (!Number.isSafeInteger(Number(item.feeAmount)) || Number(item.feeAmount) < 0)) throw new Error('Nominal biaya transfer tidak valid.');
    } else if (!walletIds.has(item.walletId)) throw new Error('Transaksi backup mengarah ke dompet yang tidak tersedia.');
  }
  const uniqueRecords = (rows, label) => {
    const ids = new Set();
    for (const row of rows) {
      if (!row || typeof row.id !== 'string' || !row.id || ids.has(row.id)) throw new Error(`Backup berisi ${label} dengan ID yang tidak valid atau duplikat.`);
      ids.add(row.id);
    }
  };
  uniqueRecords(candidate.budgets, 'anggaran'); uniqueRecords(candidate.recurring, 'jadwal'); uniqueRecords(candidate.goals, 'target');
  for (const item of candidate.budgets) if (typeof item.category !== 'string' || !Number.isSafeInteger(Number(item.amount)) || Number(item.amount) <= 0 || !/^\d{4}-(0[1-9]|1[0-2])$/.test(item.month)) throw new Error('Backup berisi anggaran dengan nominal, bulan, atau kategori yang tidak valid.');
  for (const item of candidate.recurring) if (!['income', 'expense'].includes(item.type) || !Number.isSafeInteger(Number(item.amount)) || Number(item.amount) <= 0 || !walletIds.has(item.walletId) || !['weekly', 'monthly', 'yearly'].includes(item.frequency) || !validDate(item.nextDate) || typeof item.category !== 'string') throw new Error('Backup berisi jadwal berulang yang tidak valid.');
  for (const item of candidate.goals) if (typeof item.name !== 'string' || !item.name.trim() || !Number.isSafeInteger(Number(item.target)) || Number(item.target) <= 0 || !Number.isSafeInteger(Number(item.saved || 0)) || Number(item.saved || 0) < 0 || (item.deadline && !validDate(item.deadline))) throw new Error('Backup berisi target tabungan yang tidak valid.');
  let categories = value.categories && Array.isArray(value.categories.income) && Array.isArray(value.categories.expense)
    ? { income: [...value.categories.income], expense: [...value.categories.expense] }
    : { income: [...defaults.categories.income], expense: [...defaults.categories.expense] };
  for (const type of ['income', 'expense']) {
    const names = new Set(); const ids = new Set();
    for (const category of categories[type]) {
      if (!category || typeof category.id !== 'string' || !category.id || typeof category.name !== 'string' || !category.name.trim() || category.type !== type || ids.has(category.id) || names.has(category.name.toLocaleLowerCase('id-ID'))) throw new Error('Backup berisi kategori yang tidak valid atau duplikat.');
      ids.add(category.id); names.add(category.name.toLocaleLowerCase('id-ID'));
    }
  }
  const inferred = [...candidate.transactions.filter((item) => item.type !== 'transfer').map((item) => ({ type: item.type, name: item.category })), ...candidate.budgets.map((item) => ({ type: 'expense', name: item.category })), ...candidate.recurring.map((item) => ({ type: item.type, name: item.category }))];
  for (const item of inferred) if (item.name && ['income', 'expense'].includes(item.type) && !categories[item.type].some((category) => category.name === item.name)) categories[item.type].push({ id: newId(), name: String(item.name), type: item.type, builtIn: false });
  // Warna ikut masuk ke atribut style, jadi hanya terima kode hex.
  const wallets = candidate.wallets.map((wallet) => ({ ...wallet, color: /^#[0-9a-f]{3,8}$/i.test(wallet.color) ? wallet.color : '#2436e6' }));
  return { ...candidate, wallets, categories };
}
function processDue() {
  syncToday();
  const created = [];
  const known = new Set(data.transactions.map((item) => item.id));
  const schedules = data.recurring.map((schedule) => {
    if (schedule.nextDate > today) return schedule;
    const anchorDay = schedule.anchorDay || Number(schedule.nextDate.slice(8));
    let current = schedule.nextDate, guard = 0;
    while (current <= today && guard < 120) {
      // Id tetap per jadwal + tanggal: dua perangkat tidak membuat catatan ganda.
      const id = `rec-${schedule.id}-${current}`;
      if (!known.has(id)) created.push({ id, type: schedule.type, amount: Number(schedule.amount), date: current, category: schedule.category, description: schedule.note || schedule.category, walletId: schedule.walletId, note: schedule.note ? `${schedule.note} · berulang` : 'Transaksi berulang', createdAt: new Date().toISOString() });
      current = nextOccurrence(current, schedule.frequency, anchorDay);
      guard += 1;
    }
    return { ...schedule, anchorDay, nextDate: current };
  });
  if (!schedules.some((schedule, index) => schedule !== data.recurring[index])) { notify('Belum ada jadwal yang jatuh tempo.'); return; }
  setData((previous) => ({ ...previous, recurring: schedules, transactions: [...created.reverse(), ...previous.transactions] }));
  notify(created.length ? `${created.length} transaksi jatuh tempo dicatat.` : 'Jadwal sudah diperbarui.');
}
function restoreBackup(file) {
  if (!file) return;
  if (file.size > 20 * 1024 * 1024) { notify('Backup terlalu besar. Pilih berkas maksimal 20 MB.'); return; }
  const reader = new FileReader();
  reader.onload = () => {
    try { const restored = prepareBackup(JSON.parse(reader.result)); pendingRestore = { state: restored, summary: { wallets: restored.wallets.length, transactions: restored.transactions.length, budgets: restored.budgets.length, goals: restored.goals.length, recurring: restored.recurring.length, categories: restored.categories.income.length + restored.categories.expense.length } }; showModal('restore'); }
    catch (error) { notify(`Backup gagal dibuka: ${error.message}`); }
  };
  reader.onerror = () => notify('Berkas tidak dapat dibaca.');
  reader.readAsText(file);
}

let pressedOn = null;
document.addEventListener('pointerdown', (event) => { pressedOn = event.target; });
document.addEventListener('click', (event) => {
  const button = event.target.closest('[data-action]');
  if (!button) return;
  const action = button.dataset.action;
  if (action === 'navigate') { page = button.dataset.page; filterOpen = false; render(); }
  else if (action.startsWith('navigate-')) { page = action.replace('navigate-', ''); render(); }
  else if (action === 'new-transaction') showModal('transaction');
  else if (action === 'new-expense') showModal('transaction', null, 'expense');
  else if (action === 'new-income') showModal('transaction', null, 'income');
  else if (action === 'new-transfer') showModal('transaction', null, 'transfer');
  else if (action === 'new-wallet') openWalletForm(null);
  else if (action === 'new-budget') showModal('budget');
  else if (action === 'new-goal') showModal('goal');
  else if (action === 'new-category') showModal('category', null, button.dataset.type || 'expense');
  else if (action === 'edit-category') { const item = [...data.categories.income, ...data.categories.expense].find((row) => row.id === button.dataset.id); if (item) showModal('category', item); }
  else if (action === 'delete-category') {
    const item = [...data.categories.income, ...data.categories.expense].find((row) => row.id === button.dataset.id);
    if (!item) return;
    if (item.id === 'expense-biaya-transfer') { notify('Kategori biaya transfer digunakan oleh pencatatan transfer. Ubah namanya jika diperlukan.'); return; }
    const used = data.transactions.some((row) => row.type === item.type && row.category === item.name) || (item.type === 'expense' && data.budgets.some((row) => row.category === item.name)) || data.recurring.some((row) => row.type === item.type && row.category === item.name);
    if (used) { notify('Kategori ini masih dipakai. Ubah atau hapus transaksi, anggaran, dan jadwal terkait terlebih dahulu.'); return; }
    if (window.confirm(`Hapus kategori “${item.name}”?`)) setData((previous) => ({ ...previous, categories: { ...previous.categories, [item.type]: previous.categories[item.type].filter((row) => row.id !== item.id) } }));
  }
  else if (action === 'contribute-goal') { const goal = data.goals.find((row) => row.id === button.dataset.id); if (!goal) return; if (data.wallets.length < 2) { notify('Kontribusi dicatat sebagai transfer, jadi siapkan minimal dua dompet.'); page = 'wallets'; render(); return; } showModal('transaction', { goalId: goal.id, description: `Kontribusi · ${goal.name}`, note: `Kontribusi · ${goal.name}` }, 'transfer'); }
  else if (action === 'new-recurring') showModal('recurring');
  else if (action === 'close-modal') { modal = null; render(); }
  else if (action === 'backdrop-close' && event.target === button && pressedOn === button) { modal = null; render(); }
  else if (action === 'open-menu') $('.sidebar').classList.add('sidebar-open');
  else if (action === 'close-menu') $('.sidebar').classList.remove('sidebar-open');
  else if (action === 'help') notify('Catat transaksi, lalu pantau arus kas dan anggaranmu.');
  else if (action === 'dismiss-storage') { storageError = ''; render(); }
  else if (action === 'dismiss-toast') $('#toast').classList.remove('visible');
  else if (action === 'toggle-filters') { filterOpen = !filterOpen; render(); }
  else if (action === 'reset-filters') { searchTerm = ''; filterType = 'all'; filterWallet = 'all'; filterStart = ''; filterEnd = ''; $('[data-search]').value = ''; $('[data-filter-type]').value = 'all'; $('[data-filter-wallet]').value = 'all'; $('[data-filter-start]').value = ''; $('[data-filter-end]').value = ''; refreshTransactionResults(); }
  else if (action === 'edit-transaction') { const item = data.transactions.find((row) => row.id === button.dataset.id); if (item) showModal('transaction', item); }
  else if (action === 'delete-transaction') { if (window.confirm('Hapus transaksi ini? Tindakan ini tidak dapat dibatalkan.')) { const target = data.transactions.find((item) => item.id === button.dataset.id); setData((previous) => ({ ...previous, transactions: previous.transactions.filter((item) => item.id !== button.dataset.id && item.transferId !== button.dataset.id).map((item) => target?.transferId && item.id === target.transferId ? { ...item, feeAmount: 0 } : item) })); notify('Transaksi dihapus.'); } }
  else if (action === 'edit-wallet') { const item = data.wallets.find((row) => row.id === button.dataset.id); if (item) showModal('wallet', item); }
  else if (action === 'delete-wallet') { const item = data.wallets.find((row) => row.id === button.dataset.id); if (!item) return; const used = data.transactions.some((tx) => [tx.walletId, tx.fromWalletId, tx.toWalletId].includes(item.id)) || data.recurring.some((row) => row.walletId === item.id); if (used) { notify('Dompet ini masih dipakai transaksi atau jadwal, jadi tidak dapat dihapus.'); return; } if (window.confirm(`Hapus “${item.name}”?`)) { setData((previous) => ({ ...previous, wallets: previous.wallets.filter((wallet) => wallet.id !== item.id) })); notify('Dompet dihapus.'); } }
  else if (action === 'delete-budget') { const item = data.budgets.find((row) => row.id === button.dataset.id); if (item && window.confirm(`Hapus anggaran ${item.category}?`)) setData((previous) => ({ ...previous, budgets: previous.budgets.filter((row) => row.id !== item.id) })); }
  else if (action === 'edit-goal') { const item = data.goals.find((row) => row.id === button.dataset.id); if (item) showModal('goal', item); }
  else if (action === 'delete-goal') { const item = data.goals.find((row) => row.id === button.dataset.id); if (item && window.confirm(`Hapus target “${item.name}”?`)) setData((previous) => ({ ...previous, goals: previous.goals.filter((row) => row.id !== item.id) })); }
  else if (action === 'delete-recurring') { if (window.confirm('Hapus jadwal berulang ini?')) setData((previous) => ({ ...previous, recurring: previous.recurring.filter((row) => row.id !== button.dataset.id) })); }
  else if (action === 'process-due') processDue();
  else if (action === 'export-json') exportJson();
  else if (action === 'export-csv') exportCsv();
  else if (action === 'cancel-restore') { pendingRestore = null; modal = null; render(); }
  else if (action === 'apply-restore') { if (!pendingRestore) return; const restored = pendingRestore.state; pendingRestore = null; modal = null; setData(restored); notify(storageError || 'Backup berhasil dipulihkan.'); }
  else if (action === 'sign-in') signIn();
  else if (action === 'account') showModal('account');
  else if (action === 'sign-out') { modal = null; render(); cloud.signOut().catch((error) => showNotice('Gagal keluar', cloudMessage(error))); }
  else if (action === 'retry-cloud') location.reload();
  else if (action === 'use-guest') useGuest();
  else if (action === 'dismiss-notice') { notice = null; render(); }
  else if (action === 'install') {
    if (!installPrompt) showModal('install');
    else { installPrompt.prompt(); installPrompt = null; }
  }
  else if (action === 'toggle-theme') { writePref(themeKey, currentTheme() === 'dark' ? 'light' : 'dark'); render(); }
  else if (action === 'toggle-balance') { writePref(hideKey, readPref(hideKey) === '1' ? '0' : '1'); render(); }
  else if (action === 'preset-wallet') openWalletForm({ name: button.dataset.name, type: button.dataset.type });
  else if (action === 'quick-amount') { const input = $('[data-form="transaction"] input[name="amount"]'); input.value = formatDigits((parseMoney(input.value) || 0) + Number(button.dataset.value)); }
  else if (action === 'delete-account-open') showModal('delete-account');
  else if (action === 'delete-account-confirm') deleteAccount(button);
  else if (action === 'wipe-local') { if (window.confirm('Hapus semua data di perangkat ini? Tindakan ini tidak dapat dibatalkan.')) { clearLocalState(); data = emptyState(); storageError = ''; page = 'dashboard'; render(); notify('Semua data di perangkat ini dihapus.'); } }
  else if (action === 'report-current-month') { reportRange = 'month'; reportMonth = todayMonth; render(); }
  else if (action === 'report-month') { reportRange = 'month'; render(); }
  else if (action === 'report-custom') { reportRange = 'custom'; render(); }
  else if (action === 'report-all') { reportRange = 'all'; render(); }
  else if (action === 'set-transaction-type') {
    const form = $('[data-form="transaction"]');
    const prior = Object.fromEntries(new FormData(form));
    const newType = button.dataset.type;
    modal.type = newType;
    modal.item = { ...(modal.item || {}), type: newType, amount: prior.amount, date: prior.date, description: prior.description, feeAmount: prior.feeAmount, category: prior.category, walletId: prior.walletId, fromWalletId: prior.walletId, toWalletId: prior.toWalletId, note: prior.note };
    render();
  }
  else if (action === 'set-recurring-type') {
    const form = $('[data-form="recurring"]');
    const type = button.dataset.type;
    form.elements.type.value = type;
    form.querySelectorAll('[data-action="set-recurring-type"]').forEach((tab) => { tab.classList.toggle('chosen', tab.dataset.type === type); tab.classList.toggle('expense', tab.dataset.type === 'expense'); tab.classList.toggle('income', tab.dataset.type === 'income'); });
    const category = form.elements.category;
    const choices = data.categories[type].map((value) => value.name);
    category.innerHTML = choices.map((value) => `<option>${esc(value)}</option>`).join('');
    const preferred = type === 'income' ? 'Gaji' : 'Tagihan';
    if (choices.includes(preferred)) category.value = preferred;
  }
});

// Titik ribuan otomatis, dengan posisi kursor dipertahankan.
function formatMoneyInput(input) {
  const digitsBefore = input.value.slice(0, input.selectionStart).replace(/\D/g, '').length;
  input.value = formatDigits(input.value);
  let position = 0, seen = 0;
  while (position < input.value.length && seen < digitsBefore) { if (/\d/.test(input.value[position])) seen += 1; position += 1; }
  input.setSelectionRange(position, position);
}
document.addEventListener('input', (event) => {
  if (event.target.matches('input[inputmode="numeric"]')) formatMoneyInput(event.target);
  if (event.target.matches('[data-search]')) {
    searchTerm = event.target.value;
    refreshTransactionResults();
  }
});
document.addEventListener('change', (event) => {
  const target = event.target;
  if (target.matches('[data-filter-type]')) { filterType = target.value; refreshTransactionResults(); }
  if (target.matches('[data-filter-wallet]')) { filterWallet = target.value; refreshTransactionResults(); }
  if (target.matches('[data-filter-start]')) { filterStart = target.value; refreshTransactionResults(); }
  if (target.matches('[data-filter-end]')) { filterEnd = target.value; refreshTransactionResults(); }
  if (target.matches('[data-budget-month]') && /^\d{4}-(0[1-9]|1[0-2])$/.test(target.value)) {
    selectBudgetMonth(target.value);
    $('[data-budget-period]').textContent = monthLabel(budgetMonth);
    $('[data-budget-items]').innerHTML = budgetListMarkup();
  }
  if (target.matches('[data-report-month]') && /^\d{4}-(0[1-9]|1[0-2])$/.test(target.value)) { reportMonth = target.value; refreshReport(); }
  if (target.matches('[data-report-start]')) { reportStart = target.value; refreshReport(); }
  if (target.matches('[data-report-end]')) { reportEnd = target.value; refreshReport(); }
  // Dompet tujuan mengikuti dompet asal, supaya arah transfer bisa dibalik.
  if (target.matches('[data-form="transaction"] select[name="walletId"]') && target.form.elements.toWalletId) {
    const destination = target.form.elements.toWalletId;
    const keep = destination.value;
    destination.innerHTML = walletOptions(keep, target.value);
  }
  if (target.matches('#restore-input')) { restoreBackup(target.files?.[0]); target.value = ''; }
});

document.addEventListener('submit', (event) => {
  const form = event.target.closest('[data-form]');
  if (!form) return;
  event.preventDefault();
  const values = Object.fromEntries(new FormData(form));
  const amount = parseMoney(values.amount);
  const id = form.dataset.id || undefined;
  const fail = (message) => formError(form, message);
  navigator.vibrate?.(12);
  if (form.dataset.form === 'transaction') {
    if (!Number.isFinite(amount) || amount <= 0) return fail('Masukkan nominal lebih dari Rp0.');
    if (values.type !== 'transfer' && !values.category) return fail('Pilih kategori dulu.');
    const feeAmount = values.type === 'transfer' && String(values.feeAmount || '').trim() ? parseMoney(values.feeAmount) : 0;
    if (!Number.isSafeInteger(amount) || (values.type === 'transfer' && (!Number.isSafeInteger(feeAmount) || feeAmount < 0))) return fail('Nominal dan biaya transfer harus berupa bilangan bulat Rupiah.');
    if (!validDate(values.date)) return fail('Pilih tanggal yang valid.');
    if (data.wallets.length < (values.type === 'transfer' ? 2 : 1)) return fail(values.type === 'transfer' ? 'Transfer membutuhkan minimal dua dompet.' : 'Tambahkan dompet terlebih dahulu.');
    if (values.type === 'transfer' && values.walletId === values.toWalletId) return fail('Pilih dompet tujuan yang berbeda.');
    const transactionId = id || newId();
    const parentTransferId = modal.item?.transferId;
    const linkedFee = parentTransferId && values.type === 'expense' && values.category === transferFeeCategory();
    const item = { ...(modal.item || {}), id: transactionId, type: values.type, amount, date: values.date, description: values.description.trim() || (values.type === 'transfer' ? 'Transfer dana' : values.category), category: values.type === 'transfer' ? 'Transfer' : values.category, walletId: values.type === 'transfer' ? undefined : values.walletId, fromWalletId: values.type === 'transfer' ? values.walletId : undefined, toWalletId: values.type === 'transfer' ? values.toWalletId : undefined, feeAmount: values.type === 'transfer' ? feeAmount : undefined, goalId: values.type === 'transfer' ? modal.item?.goalId : undefined, transferId: linkedFee ? modal.item.transferId : undefined, note: values.note.trim() };
    const feeId = data.transactions.find((row) => row.transferId === transactionId)?.id;
    const feeTransaction = values.type === 'transfer' && feeAmount > 0 ? { id: feeId || newId(), type: 'expense', amount: feeAmount, date: values.date, description: transferFeeCategory(), category: transferFeeCategory(), walletId: values.walletId, note: `Biaya transfer${values.note.trim() ? ` · ${values.note.trim()}` : ''}`, transferId: transactionId, createdAt: new Date().toISOString() } : null;
    modal = null; setData((previous) => {
      const clean = previous.transactions.filter((row) => row.transferId !== transactionId);
      const next = id ? clean.map((row) => row.id === transactionId ? item : row) : [{ ...item, createdAt: new Date().toISOString() }, ...clean];
      if (feeTransaction) next.push(feeTransaction);
      if (parentTransferId) return { ...previous, transactions: next.map((row) => row.id === parentTransferId ? { ...row, feeAmount: linkedFee ? amount : 0 } : row) };
      return { ...previous, transactions: next };
    }); notify(id ? 'Transaksi diperbarui.' : 'Transaksi berhasil dicatat.');
  } else if (form.dataset.form === 'wallet') {
    const opening = parseMoney(values.initialBalance);
    if (!values.name.trim()) return fail('Nama dompet wajib diisi.');
    if (!Number.isSafeInteger(opening) || opening < 0) return fail('Saldo awal harus berupa bilangan bulat Rupiah nol atau lebih.');
    const wallet = { ...(modal.item || {}), id: id || newId(), name: values.name.trim(), type: values.type, initialBalance: opening, color: modal.item?.color || ['#2436e6', '#e0452b', '#0f8a4d', '#d18a00', '#c2408a'][Math.floor(Math.random() * 5)] };
    const first = !data.wallets.length;
    modal = modal.resume ? { kind: 'transaction', item: null, type: modal.resume } : null;
    setData((previous) => ({ ...previous, wallets: id ? previous.wallets.map((row) => row.id === id ? wallet : row) : [...previous.wallets, wallet] })); notify(id ? 'Dompet diperbarui.' : first ? 'Dompet jadi. Sekarang bisa catat pemasukan dan pengeluaran.' : 'Dompet berhasil ditambahkan.');
  } else if (form.dataset.form === 'budget') {
    if (!Number.isSafeInteger(amount) || amount <= 0) return fail('Anggaran harus berupa bilangan bulat lebih dari Rp0.');
    if (!/^\d{4}-\d{2}$/.test(values.month) || Number(values.month.slice(5)) < 1 || Number(values.month.slice(5)) > 12) return fail('Pilih bulan yang valid.');
    const budget = { id: newId(), category: values.category, amount, month: values.month };
    selectBudgetMonth(values.month);
    page = 'planning'; modal = null; setData((previous) => ({ ...previous, budgets: [...previous.budgets.filter((row) => !(row.category === budget.category && row.month === budget.month)), budget] })); notify('Anggaran tersimpan dan ditampilkan.');
  } else if (form.dataset.form === 'goal') {
    const target = parseMoney(values.target), saved = parseMoney(values.saved);
    if (!values.name.trim()) return fail('Nama target wajib diisi.');
    if (!Number.isSafeInteger(target) || target <= 0 || !Number.isSafeInteger(saved) || saved < 0 || (values.deadline && !validDate(values.deadline))) return fail('Nominal target harus lebih dari Rp0, tabungan tidak negatif, dan tanggal valid.');
    const goal = { ...(modal.item || {}), id: id || newId(), name: values.name.trim(), target, saved, deadline: values.deadline };
    modal = null; setData((previous) => ({ ...previous, goals: id ? previous.goals.map((row) => row.id === id ? goal : row) : [...previous.goals, goal] })); notify(id ? 'Target diperbarui.' : 'Target tabungan dibuat.');
  } else if (form.dataset.form === 'category') {
    const categoryType = values.type, name = values.name.trim();
    if (!name) return fail('Nama kategori wajib diisi.');
    if (!['income', 'expense'].includes(categoryType)) return fail('Pilih jenis kategori yang valid.');
    if (data.categories[categoryType].some((row) => row.name.toLocaleLowerCase('id-ID') === name.toLocaleLowerCase('id-ID') && row.id !== id)) return fail('Kategori dengan nama itu sudah ada.');
    const prior = id ? data.categories[categoryType].find((row) => row.id === id) : null;
    const category = { id: prior?.id || newId(), name, type: categoryType, builtIn: prior?.builtIn || false, emoji: values.emoji || prior?.emoji || '✨' };
    modal = null; setData((previous) => {
      const categories = { ...previous.categories, [categoryType]: prior ? previous.categories[categoryType].map((row) => row.id === id ? category : row) : [...previous.categories[categoryType], category] };
      if (!prior || prior.name === name) return { ...previous, categories };
      return { ...previous, categories, transactions: previous.transactions.map((row) => row.type === categoryType && row.category === prior.name ? { ...row, category: name, description: row.description === prior.name ? name : row.description } : row), budgets: categoryType === 'expense' ? previous.budgets.map((row) => row.category === prior.name ? { ...row, category: name } : row) : previous.budgets, recurring: previous.recurring.map((row) => row.type === categoryType && row.category === prior.name ? { ...row, category: name } : row) };
    }); notify(id ? 'Kategori diperbarui.' : 'Kategori ditambahkan.');
  } else if (form.dataset.form === 'recurring') {
    if (!Number.isSafeInteger(amount) || amount <= 0) return fail('Nominal harus berupa bilangan bulat lebih dari Rp0.');
    if (!values.walletId || !validDate(values.nextDate)) return fail('Pilih dompet dan tanggal jadwal yang valid.');
    if (!values.category) return fail('Pilih kategori dulu.');
    const recurring = { id: newId(), type: values.type, amount, category: values.category, walletId: values.walletId, frequency: values.frequency, nextDate: values.nextDate, anchorDay: Number(values.nextDate.slice(8)), note: values.note.trim() };
    modal = null; setData((previous) => ({ ...previous, recurring: [...previous.recurring, recurring] })); notify('Jadwal berulang disimpan.');
  }
});

document.addEventListener('keydown', (event) => {
  if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') { event.preventDefault(); page = 'transactions'; render(); $('[data-search]')?.focus(); }
  if (event.key === 'Escape' && modal) { modal = null; render(); }
  if (event.key === 'Tab' && modal) {
    const dialog = $('.modal-card');
    const focusable = [...dialog.querySelectorAll('button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex="0"]')].filter((node) => node.offsetParent !== null);
    if (!focusable.length) { event.preventDefault(); dialog.focus(); return; }
    const first = focusable[0], last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
    else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
  }
});

function signIn() {
  if (!cloudEnabled) { notify('Login Google belum disetel di aplikasi ini.'); return; }
  if (!cloud) { notify('Layanan login belum siap. Cek internet lalu muat ulang.'); return; }
  cloud.signIn().catch((error) => {
    if (['auth/popup-closed-by-user', 'auth/cancelled-popup-request'].includes(error.code)) return;
    showNotice('Login gagal', cloudMessage(error));
  });
}
function deleteAccount(button) {
  button.disabled = true;
  button.textContent = 'Menghapus…';
  cloud.deleteAccount()
    .then(() => { clearArchivedState(); notify('Akun dan datanya sudah dihapus.'); })
    .catch((error) => {
      modal = null;
      if (['auth/popup-closed-by-user', 'auth/cancelled-popup-request'].includes(error.code)) { render(); return; }
      showNotice('Gagal menghapus akun', cloudMessage(error));
    });
}
function resetView() {
  modal = null; pendingRestore = null; notice = null; searchTerm = ''; filterType = 'all'; filterWallet = 'all'; filterStart = ''; filterEnd = '';
}
function rememberSignIn(signedIn) {
  try {
    if (signedIn) window.localStorage.setItem(signedInKey, '1');
    else window.localStorage.removeItem(signedInKey);
  } catch { /* hanya petunjuk untuk pesan saat offline */ }
}
function wasSignedIn() {
  try { return window.localStorage.getItem(signedInKey) === '1'; } catch { return false; }
}
function showLocalData() {
  resetView();
  ({ state: data, error: storageError } = loadState());
  budgetMonth = initialBudgetMonth();
}
function useGuest() {
  if (cloud && account.user) { cloud.signOut(); return; }
  account = { status: 'guest', user: null };
  showLocalData();
  render();
}

let hasUnmergedLocalData = false;
let freshSignIn = false;
const cloudHandlers = {
  defaults: emptyState,
  localState: () => loadState().state,
  uploaded: () => archiveLocalState(),
  existingAccount: () => { const local = loadState().state; hasUnmergedLocalData = local.wallets.length + local.transactions.length > 0; },
  loading: (user) => { freshSignIn = !wasSignedIn(); resetView(); account = { status: 'syncing', user }; rememberSignIn(true); render(); },
  data: (state) => {
    const first = account.status !== 'user';
    const changed = diffRecords(stateToRecords(data), stateToRecords(state)).length > 0;
    data = state;
    storageError = '';
    account = { ...account, status: 'user' };
    if (first) {
      budgetMonth = initialBudgetMonth();
      if (hasUnmergedLocalData && freshSignIn) notice = { title: 'Data tanpa login tidak digabung', text: 'Data lama di perangkat ini masih utuh. Untuk memindahkannya: Keluar, pilih Backup, masuk lagi, lalu Pulihkan (data akun akan diganti).' };
      hasUnmergedLocalData = false;
      render();
    } else if (changed && !modal) {
      const searching = document.activeElement?.matches('[data-search]');
      render();
      const input = $('[data-search]');
      if (searching && input) { input.focus(); input.setSelectionRange(input.value.length, input.value.length); }
    }
  },
  signedOut: () => {
    const hadUser = account.user !== null;
    account = { status: 'guest', user: null };
    rememberSignIn(false);
    if (hadUser) showLocalData();
    render();
  },
  failed: (error) => { resetView(); account = { ...account, status: 'failed' }; gateError = cloudMessage(error); render(); },
};

window.addEventListener('beforeinstallprompt', (event) => { event.preventDefault(); installPrompt = event; });
window.addEventListener('appinstalled', () => { installPrompt = null; notify('Aplikasi terpasang.'); });
for (const type of ['online', 'offline']) window.addEventListener(type, () => { if (!modal) render(); });
systemDark.addEventListener('change', applyPreferences);
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && syncToday() && !modal) render(); });
// Dua tab tanpa login: muat ulang data supaya tidak saling menimpa.
window.addEventListener('storage', (event) => {
  if (event.key !== STORAGE_KEY || account.status === 'user') return;
  ({ state: data, error: storageError } = loadState());
  if (!modal) render();
});

render();
if (cloudEnabled) {
  loadFirebase()
    .then((sdk) => {
      cloud = createCloud(sdk, firebaseConfig, cloudHandlers);
      setTimeout(() => { if (account.status === 'loading') cloudHandlers.failed(new Error('Layanan login tidak merespons.')); }, 15000);
    })
    .catch((error) => {
      console.error(error);
      if (wasSignedIn()) { cloudHandlers.failed(new Error('Layanan login tidak bisa dimuat. Cek koneksi internet.')); return; }
      account = { status: 'guest', user: null };
      showNotice('Login belum tersedia', 'Layanan login tidak bisa dimuat. Catatanmu tersimpan di perangkat ini.');
    });
}
if ('serviceWorker' in navigator) window.addEventListener('load', () => navigator.serviceWorker.register(new URL('../sw.js', import.meta.url)).catch(() => {}));
