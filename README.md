# Litinova Digital Library 📚

Perpustakaan digital modern dengan akses ke ribuan buku dari Project Gutenberg, dilengkapi fitur terjemahan otomatis ke Bahasa Indonesia.

## 🌟 Fitur Utama

- **70,000+ Koleksi Buku** - Akses gratis ke ribuan buku klasik dan modern
- **Terjemahan Otomatis** - Terjemahkan buku ke Bahasa Indonesia secara real-time
- **Mode Baca Nyaman** - Dark mode, pengaturan ukuran font, dan pagination
- **Bookmark & History** - Simpan progress membaca dan halaman favorit
- **Download Offline** - Unduh buku dalam format EPUB, PDF, TXT, atau HTML
- **Pencarian Cerdas** - Filter berdasarkan bahasa, topik, penulis, dan popularitas
- **Responsive Design** - Optimal di desktop, tablet, dan smartphone

## 🚀 Cara Menggunakan

1. **Buka Website**
   - Buka file `index-new.html` di browser
   - Atau jalankan dengan live server untuk performa optimal

2. **Mencari Buku**
   - Gunakan search bar untuk mencari judul, penulis, atau topik
   - Gunakan filter untuk mempersempit pencarian

3. **Membaca Buku**
   - Klik tombol "Baca" pada kartu buku
   - Gunakan kontrol reader untuk:
     - Mengatur ukuran font (A- / A+)
     - Toggle dark mode (🌙)
     - Terjemahkan ke Indonesia
     - Bookmark halaman
     - Navigasi halaman (← →)

4. **Download Buku**
   - Klik tombol download pada kartu buku
   - Pilih format yang diinginkan

## 📁 Struktur File

```
Litinova-Baca-Buku-main/
├── index-new.html      # Halaman utama (gunakan ini)
├── css/
│   └── styles.css      # Styling modern
├── js/
│   ├── library.js      # Modul perpustakaan & pencarian
│   └── reader.js       # Modul pembaca buku & terjemahan
├── img/
│   └── LogoLitinova.png
└── README.md
```

## 🛠️ Teknologi

- **Frontend**: HTML5, CSS3, JavaScript ES6+
- **Framework**: Bootstrap 5.3
- **API**:
  - [Project Gutenberg API](https://gutendex.com/) - Sumber buku
  - [LibreTranslate API](https://libretranslate.de/) - Terjemahan
  - [MyMemory API](https://mymemory.translated.net/) - Backup terjemahan
- **Libraries**:
  - Bootstrap Icons
  - AOS (Animate On Scroll)

## ✨ Fitur Detail

### Reader Mode
- **Pagination otomatis** - Buku dipecah menjadi halaman-halaman
- **Reading progress** - Progress bar menunjukkan posisi baca
- **Keyboard shortcuts**:
  - `ESC` - Tutup reader
  - `←` - Halaman sebelumnya
  - `→` - Halaman berikutnya
  - `Ctrl+B` - Toggle bookmark
  - `Ctrl+D` - Toggle dark mode

### Terjemahan
- Terjemahan real-time menggunakan LibreTranslate
- Fallback ke MyMemory API jika LibreTranslate tidak tersedia
- Chunk processing untuk teks panjang
- Toggle antara teks original dan terjemahan

### Local Storage
- Bookmarks tersimpan lokal
- Reading history (50 buku terakhir)
- Reading progress per buku
- Preferensi tema dan font size
- Daftar favorit

## 🔧 Troubleshooting

**Terjemahan tidak bekerja?**
- LibreTranslate memiliki rate limit
- Sistem akan otomatis fallback ke MyMemory API
- Untuk teks sangat panjang, terjemahan dilakukan per chunk

**Buku tidak bisa dibaca?**
- Beberapa format mungkin memerlukan CORS proxy
- Sistem akan mencoba beberapa format alternatif
- Fallback ke link Gutenberg jika gagal

**Download tidak bekerja?**
- Browser mungkin memblokir download otomatis
- Klik kanan → Save As sebagai alternatif
- Atau buka link di tab baru

## 📝 Catatan Pengembangan

- API Gutenberg tidak memerlukan API key
- LibreTranslate public instance memiliki rate limit
- Untuk production, pertimbangkan:
  - Self-host LibreTranslate instance
  - Implementasi caching untuk terjemahan
  - CDN untuk asset static
  - Service worker untuk offline support

## 🎯 Roadmap

- [ ] Implementasi service worker untuk offline reading
- [ ] Text-to-speech untuk audiobook
- [ ] Highlight dan anotasi
- [ ] Sync antar device dengan cloud storage
- [ ] Rekomendasi buku berdasarkan history
- [ ] Social features (review, rating, share)

## 📄 Lisensi

Project ini menggunakan konten dari Project Gutenberg yang berada dalam domain publik.
Interface dan kode dibuat untuk tujuan edukasi.

---

**Dibuat dengan ❤️ oleh Tim Litinova**
