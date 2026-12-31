export const DEFAULT_CATEGORIES = {
  income: ['Gaji', 'Bonus', 'Investasi', 'Hadiah', 'Lainnya'],
  expense: ['Makanan', 'Transportasi', 'Belanja', 'Tagihan', 'Hiburan', 'Kesehatan', 'Pendidikan', 'Rumah', 'Biaya transfer', 'Lainnya'],
};

// Tanggal menurut jam perangkat, supaya benar juga untuk pengguna WITA dan WIT.
export const todayISO = (date = new Date()) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
export const money = (value, compact = false) => new Intl.NumberFormat('id-ID', {
  style: 'currency', currency: 'IDR', maximumFractionDigits: 0,
  notation: compact && Math.abs(value) >= 1_000_000 ? 'compact' : 'standard',
}).format(Number(value) || 0);
export const formatDate = (value, options = {}) => value ? new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Jakarta', ...options }).format(new Date(`${value}T12:00:00+07:00`)) : '—';
export const monthKey = (value) => (value || '').slice(0, 7);
export const monthLabel = (value) => {
  const [year, month] = value.split('-').map(Number);
  return new Intl.DateTimeFormat('id-ID', { month: 'short', year: '2-digit', timeZone: 'Asia/Jakarta' }).format(new Date(Date.UTC(year, month - 1, 15)));
};
