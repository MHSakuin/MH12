# Panduan: dari sini sampai Sakuin ada di Play Store

Kerjakan berurutan. Tiap langkah ada tanda "Berhasil kalau" supaya kamu tahu kapan boleh lanjut.

**Siapkan dulu:**

- Akun GitHub **MHSakuin** (hanya pemiliknya yang bisa menyalakan website).
- Akun Google.
- Kartu untuk bayar pendaftaran Play Console, **US$25 sekali bayar**.
- **Minimal 12 orang** pengguna Android yang mau jadi penguji selama **14 hari berturut-turut** (syarat Google untuk akun developer pribadi baru).

---

## 1. Nyalakan website ✅

> Sudah selesai per 1 Januari 2027. Lewati.

1. Login GitHub sebagai MHSakuin, buka repo **MH12**.
2. **Settings → Pages**.
3. Di *Build and deployment*, pilih **Deploy from a branch**, branch **main**, folder **/ (root)**, lalu **Save**.
4. Tunggu beberapa menit.

**Berhasil kalau:** https://mhsakuin.github.io/MH12/ menampilkan halaman Sakuin.

## 2. Aktifkan login Google (Firebase, paket gratis) ✅

> Sudah selesai per 1 Januari 2027 (project `sakuin-tema1945`). Lewati, lanjut ke langkah 3.

1. Buka https://console.firebase.google.com → **Create project** → beri nama, misalnya `sakuin`. Google Analytics matikan saja.
2. Di halaman project, klik ikon **Web** (`</>`), beri nama `sakuin-web`, **Register app**. Akan muncul `firebaseConfig`.
3. Salin nilai `apiKey`, `authDomain`, `projectId`, dan `appId` ke file `src/firebase-config.js`. Nilai ini memang ikut terkirim ke browser, jadi bukan rahasia. Boleh juga kirim ke Claude biar dipasangkan.
4. Menu **Authentication → Get started → Sign-in method → Google → Enable**, pilih email dukungan, **Save**.
5. **Authentication → Settings → Authorized domains → Add domain** → `mhsakuin.github.io`.
6. Menu **Firestore Database → Create database** → lokasi `asia-southeast2 (Jakarta)` → **production mode**.
7. Buka tab **Rules**, hapus isinya, tempel seluruh isi file `firestore.rules`, lalu **Publish**. Jangan lewati langkah ini.
8. Simpan dan unggah perubahan:
   ```bash
   git add src/firebase-config.js
   git commit -m "Pasang konfigurasi Firebase"
   git push
   ```

**Berhasil kalau:** di website, tombol **Masuk** membuka pilihan akun Google, dan catatan yang kamu buat di HP muncul juga di laptop.

## 3. Coba dulu di HP sungguhan

Buka https://mhsakuin.github.io/MH12/app/ di Chrome Android dan pakai beberapa hari: catat, ubah, hapus, login, keluar, backup. Kalau ada yang aneh, catat apa yang kamu tekan dan apa yang muncul.

Kalau nanti kamu mengubah file aplikasi, naikkan angka versinya (`?v=10` di semua file dan `sakuin-shell-v10` di `sw.js`) supaya HP pengguna ikut mengambil yang baru.

## 4. Bungkus jadi aplikasi Android (PWABuilder)

1. Buka https://www.pwabuilder.com dan masukkan `https://mhsakuin.github.io/MH12/`.
2. **Package for stores → Android**.
3. Isi:
   - **Package ID:** `io.github.mhsakuin.sakuin` (tidak bisa diganti setelah terbit)
   - **App name:** `Sakuin - Catat Keuangan`
   - **Launcher name:** `Sakuin`
   - **Signing key:** buat baru (*New*)
4. **Download**, lalu buka file zip-nya.

**Penting:** file `signing.keystore` dan `signing-key-info.txt` di dalam zip adalah kunci aplikasimu. Simpan di tempat aman (misalnya Google Drive pribadi), **jangan** dimasukkan ke repo GitHub, dan jangan dikirim ke siapa pun.

**Berhasil kalau:** kamu punya file berakhiran `.aab`.

## 5. Sambungkan website dengan aplikasi (biar tidak muncul bilah alamat)

1. Di akun MHSakuin, buat repo **publik** bernama persis `MHSakuin.github.io`.
2. Buat file kosong bernama `.nojekyll`.
3. Buat file `.well-known/assetlinks.json`. Contohnya ada di `store/assetlinks.template.json`; isi sidik jari (SHA-256) dari file `assetlinks.json` yang ada di zip PWABuilder.

Sidik jari kedua diambil dari Play Console di langkah 6.

**Berhasil kalau:** https://mhsakuin.github.io/.well-known/assetlinks.json bisa dibuka.

## 6. Daftar Play Console dan uji tertutup

1. Daftar di https://play.google.com/console, bayar US$25, selesaikan verifikasi identitas.
2. **Create app** → nama `Sakuin - Catat Keuangan`, bahasa Indonesia, aplikasi, gratis.
3. Isi halaman toko dan formulir **App content** memakai [listing.md](listing.md).
4. **Testing → Closed testing** → buat rilis → unggah file `.aab`. Kalau ditolak soal *target API level*, buat ulang paketnya di PWABuilder (syarat saat panduan ini ditulis: API 36).
5. Buka **App integrity → App signing**, salin **SHA-256** dari *App signing key certificate*, tambahkan ke `assetlinks.json` di langkah 5. Tanpa ini, aplikasi dari Play Store akan menampilkan bilah alamat.
6. Tambahkan email para penguji, bagikan link uji, dan pastikan minimal 12 orang **bergabung dan tetap tergabung 14 hari berturut-turut**.

**Berhasil kalau:** aplikasi terpasang dari link uji, terbuka tanpa bilah alamat, dan login Google jalan.

## 7. Ajukan ke produksi

Setelah 14 hari, di Dashboard Play Console klik **Apply for production**, jawab pertanyaan tentang hasil uji dengan jujur, lalu buat rilis produksi. Selanjutnya tinggal menunggu peninjauan Google.

---

## Sumber aturan Google

- [Syarat pengujian untuk akun pribadi baru](https://support.google.com/googleplay/android-developer/answer/14151465)
- [Syarat target API level](https://support.google.com/googleplay/android-developer/answer/11926878)
- [Deklarasi fitur keuangan](https://support.google.com/googleplay/android-developer/answer/13849271)

Aturan Play Store sering berubah. Kalau isi Play Console berbeda dengan panduan ini, ikuti Play Console.
