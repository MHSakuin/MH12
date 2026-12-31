export function walletBalances(state) {
  const balances = Object.fromEntries(state.wallets.map((wallet) => [wallet.id, Number(wallet.initialBalance) || 0]));
  for (const transaction of state.transactions) {
    const amount = Number(transaction.amount) || 0;
    if (transaction.type === 'income') balances[transaction.walletId] = (balances[transaction.walletId] || 0) + amount;
    if (transaction.type === 'expense') balances[transaction.walletId] = (balances[transaction.walletId] || 0) - amount;
    if (transaction.type === 'transfer') {
      balances[transaction.fromWalletId] = (balances[transaction.fromWalletId] || 0) - amount;
      balances[transaction.toWalletId] = (balances[transaction.toWalletId] || 0) + amount;
    }
  }
  return balances;
}

// anchorDay = tanggal asli jadwal, supaya "tiap tanggal 31" tidak bergeser
// permanen ke 28 setelah melewati Februari.
export function nextOccurrence(date, frequency, anchorDay) {
  const [year, month, day] = date.split('-').map(Number);
  let nextYear = year;
  let nextMonth = month;
  if (frequency === 'weekly') {
    const next = new Date(Date.UTC(year, month - 1, day + 7, 12));
    nextYear = next.getUTCFullYear();
    nextMonth = next.getUTCMonth() + 1;
    return `${nextYear}-${String(nextMonth).padStart(2, '0')}-${String(next.getUTCDate()).padStart(2, '0')}`;
  }
  if (frequency === 'yearly') nextYear += 1;
  else if (month === 12) { nextYear += 1; nextMonth = 1; }
  else nextMonth += 1;
  const finalDay = Math.min(anchorDay || day, new Date(Date.UTC(nextYear, nextMonth, 0)).getUTCDate());
  return `${nextYear}-${String(nextMonth).padStart(2, '0')}-${String(finalDay).padStart(2, '0')}`;
}

export function exportTransactionsCSV(transactions, walletName) {
  const headers = ['Tanggal', 'Jenis', 'Nominal', 'Deskripsi', 'Kategori', 'Dompet', 'Dari', 'Ke', 'Catatan'];
  const rows = transactions.map((item) => [item.date, item.type === 'income' ? 'Pemasukan' : item.type === 'expense' ? 'Pengeluaran' : 'Transfer', item.amount, item.description || '', item.category || '', item.walletId ? walletName(item.walletId) : '', item.fromWalletId ? walletName(item.fromWalletId) : '', item.toWalletId ? walletName(item.toWalletId) : '', item.note || '']);
  const quote = (value) => `"${String(value).replace(/^[=+\-@]/, (prefix) => `'${prefix}`).replaceAll('"', '""')}"`;
  return '\uFEFF' + [headers, ...rows].map((row) => row.map(quote).join(',')).join('\r\n');
}
