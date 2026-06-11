# Panorama Tour 360°

Aplikasi web interaktif untuk menampilkan tur panorama 360 derajat menggunakan teknologi web modern. Proyek ini memungkinkan pengguna untuk menjelajahi berbagai lokasi secara virtual dengan kontrol rotasi dan zoom yang mulus.

## 🚀 Teknologi yang Digunakan

Proyek ini dibangun menggunakan kombinasi library dan framework berikut:

### 1. **React 19**
- **Fungsi:** Framework utama untuk membangun antarmuka pengguna (UI).
- **Keunggulan:** Menggunakan Hooks (`useEffect`, `useRef`, `useState`) untuk mengelola state aplikasi dan siklus hidup viewer secara efisien.

### 2. **Marzipano**
- **Fungsi:** Engine utama untuk menampilkan panorama 360°.
- **Detail:** Library ini sangat ringan dan performan. Di proyek ini, Marzipano digunakan untuk:
    - Merender gambar *Equirectangular*.
    - Mengelola kontrol kamera (Yaw, Pitch, FOV).
    - Menangani transisi antar scene.
    - Mendukung interaksi mouse (drag) dan zoom.

### 3. **Vite**
- **Fungsi:** Build tool dan development server.
- **Keunggulan:** Memberikan pengalaman pengembangan yang sangat cepat dengan Hot Module Replacement (HMR) dan optimasi build produksi yang efisien.

### 4. **Three.js** (Dependency)
- **Fungsi:** Meskipun viewer utama menggunakan Marzipano, library ini tersedia sebagai pendukung untuk rendering grafis 3D jika diperlukan pengembangan lebih lanjut.

### 5. **CSS3 (Custom Styling)**
- **Fungsi:** Digunakan untuk styling antarmuka, termasuk kontainer viewer, tombol kontrol navigasi, dan elemen UI lainnya agar terlihat modern dan responsif.

---

## 🛠 Fitur Utama

- **360° View:** Navigasi penuh ke segala arah menggunakan mouse atau touch.
- **Scene Switcher:** Navigasi mudah untuk berpindah antar lokasi (gambar).
- **Zoom In/Out:** Kontrol mendetail untuk melihat objek lebih dekat atau lebih jauh.
- **Responsive Design:** Tampilan yang menyesuaikan dengan ukuran layar perangkat.
- **Smooth Transition:** Perpindahan antar panorama yang bersih.

---

## 📂 Struktur Proyek

panorama-tour/
├── public/
│   └── panoramas/       # File gambar panorama (.jpeg)
├── src/
│   ├── components/      # Komponen React (PanoramaViewer.jsx)
│   ├── data/            # Konfigurasi data scene (scenes.js)
│   ├── App.jsx          # Root component
│   └── main.jsx         # Entry point aplikasi
├── package.json         # Daftar dependensi dan script
└── vite.config.js       # Konfigurasi Vite


## ⚙️ Cara Menjalankan Proyek

1. **Instal dependensi:**

   npm install


2. **Jalankan server pengembangan:**

   npm run dev


3. **Buka di browser:**
   Akses `http://localhost:5173` untuk melihat hasilnya.


## 📸 Kredit Gambar
Gambar panorama yang digunakan dalam proyek ini disimpan di folder `public/panoramas/`. Pastikan gambar memiliki format *Equirectangular* (proyeksi 2:1) untuk hasil terbaik.
