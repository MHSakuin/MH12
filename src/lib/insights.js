const previousDay = (iso) => {
  const date = new Date(`${iso}T12:00:00Z`);
  date.setUTCDate(date.getUTCDate() - 1);
  return date.toISOString().slice(0, 10);
};

// Jumlah hari berturut-turut (sampai hari ini atau kemarin) yang punya catatan.
export function streakDays(transactions, today) {
  const days = new Set(transactions.map((item) => item.date));
  let cursor = days.has(today) ? today : previousDay(today);
  let count = 0;
  while (days.has(cursor)) {
    count += 1;
    cursor = previousDay(cursor);
  }
  return count;
}

// Cap pada struk: kata singkat + warna (tone) + kalimat penjelas.
export function moneyMood(income, expense) {
  if (!income && !expense) return { stamp: 'Kosong', tone: 'idle', text: 'Belum ada catatan bulan ini. Yuk mulai satu!' };
  if (!income) return { stamp: 'Nanggung', tone: 'warn', text: 'Pengeluaran sudah tercatat. Jangan lupa catat pemasukan juga.' };
  if (expense > income) return { stamp: 'Boncos', tone: 'bad', text: 'Waduh, bulan ini boncos. Rem dikit, ya.' };
  if (expense > income * 0.8) return { stamp: 'Mepet', tone: 'warn', text: 'Hampir mepet. Jajannya dipikir dua kali dulu.' };
  return { stamp: 'Aman', tone: 'ok', text: 'Uang masuk masih lebih banyak daripada yang keluar.' };
}

export const formatDigits = (value) => {
  const digits = String(value ?? '').replace(/\D/g, '').slice(0, 15);
  return digits ? Number(digits).toLocaleString('id-ID') : '';
};
