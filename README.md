# Live HTML Mockup — Kelola Unit Kerja (Ditjen PSDKP)

Interactive standalone HTML/CSS/JS mockup berdasarkan finalisasi desain Figma **Update Master Unit Kerja 05/12/2026** + referensi regulasi **Permen KP Nomor 19 Tahun 2026** & **Permen KP Nomor 69/PERMEN-KP/2020**.

## Cara Menjalankan
Cukup buka file `index.html` langsung di browser (tanpa build tool), atau jalankan local static server:
```bash
python3 -m http.server 8080
```
Lalu buka `http://localhost:8080`.

## Fitur & Skenario yang Bisa Diuji FE & BE
1. **Switch Role (`Superadmin` ↔ `Admin UPT`)** — klik profil di kanan atas.
2. **Aturan Checkbox & Dropdown `Aksi`**:
   - Tanpa ceklis → semua aksi aktif (pakai Search di modal).
   - Ceklis ≥1 baris (Kelas sama) → hanya `Perubahan` yang aktif; `Penambahan`, `Peningkatan`, `Penurunan` otomatis disabled.
   - Ceklis 2 baris beda Kelas Unit (contoh: `Kelas I Jakarta` + `Kelas II Medan`) → klik `Aksi → Perubahan` muncul pop-up error `Validasi Gagal — Kelas Unit Berbeda`.
3. **Tambah Unit Kerja Baru (`UPT` ↔ `Pusat`)**:
   - `UPT` → `Jenis Unit: Pangkalan`, `Kelas Unit: Kelas I / II / III`.
   - `Pusat` → `Jenis Unit: Eselon II / Eselon III`, `Kelas Unit` disabled (plus toggle uji *disabled* vs *hidden* untuk FE).
4. **Edit Informasi Umum + Validasi Nomenklatur Disabled**:
   - Klik field nomenklatur yang disabled memunculkan notifikasi validasi biru di atas modal.
   - Simpan perubahan Informasi Umum → Modal Konfirmasi → otomatis tercatat di Tab `Riwayat Informasi Umum`.
5. **Peningkatan & Penurunan**:
   - `Peningkatan Unit Kerja` (Asal `Satwas` ↔ `Wilker`, `Kategori Unit = UPT`).
   - `Penurunan Unit Kerja` (Radio `Satwas` ↔ `Wilker`).
   - `Peningkatan Satwas` (`Wilker` → `Satwas`) & `Penurunan Satwas` (`Satwas` → `Wilker`).
6. **Toggle Status On/Off → Tab Draft → `Publish` (Live Duplication Engine)**:
   - Klik tombol Power merah/hijau → Konfirmasi → masuk ke Tab Draft.
   - Di Tab Draft, klik **Publish** → Konfirmasi → data lama otomatis jadi `Tidak Aktif` (muted + link relasi), data baru jadi `Aktif`, dan tercatat di **Modal Riwayat (Opsi A — 2 Tab + Lihat Berkas)**.
7. **Panel `</> Spec FE & BE`** di pojok kanan atas untuk rangkuman aturan bisnis & kontrak JSON.
