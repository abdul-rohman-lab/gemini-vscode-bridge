# Gemini VS Code Bridge

Ekstensi jembatan lokal (*Local Bridge*) yang menghubungkan **Visual Studio Code** dengan **Google Gemini Web (`gemini.google.com`)** di Google Chrome. Dengan alat ini, kamu bisa mengirim kode aktif, semua tab terbuka, struktur folder proyek, maupun seluruh isi kode proyek dari VS Code langsung ke kolom chat Gemini dengan satu kali klik.

Mendukung **Workspace Lokal (Windows/macOS/Linux)** maupun **Remote - SSH (Ubuntu Server / Linux Server)**.

---

## Fitur Utama

* **4 Mode Pengiriman Konteks di Halaman Gemini:**
  * **📄 File Aktif:** Mengirim isi file yang sedang aktif dibuka di editor (atau hanya baris kode yang sedang diblok/*highlight*).
  * **📑 Semua Tab:** Mengirim isi lengkap dari seluruh tab file yang sedang berjejer terbuka di bagian atas editor VS Code.
  * **🗂️ Tree + Tab:** Mengirim peta struktur folder proyek (*directory tree*) beserta isi semua tab yang sedang terbuka.
  * **📦 Full Project:** Memindai dan mengirim struktur folder beserta seluruh file kode di dalam workspace secara otomatis tanpa perlu membuka tab satu per satu.
* **Dukungan Remote - SSH:** Tetap berjalan mulus di browser komputer lokal meskipun kamu membuka folder proyek di server Ubuntu melalui ekstensi *Remote - SSH*.
* **Keamanan & Filter Otomatis:**
  * Berjalan 100% secara lokal di `127.0.0.1:54321` (tidak melewati server pihak ketiga).
  * Otomatis memblokir file sensitif seperti `.env`, `.env.*`, `.pem`, `.key`, serta file yang mengandung kata `secret` atau `credential`.
  * Otomatis melewati folder sampah/dependensi (`node_modules`, `.git`, `venv`, `__pycache__`, `dist`, `build`, `screenshots`, dll.) dan file biner/gambar.

---

## Struktur Repositori

```text
gemini-vscode-bridge/
├── vscode-gemini-bridge/       # Ekstensi untuk Visual Studio Code (Server Lokal)
│   ├── package.json
│   └── extension.js
├── chrome-gemini-vscode/       # Ekstensi untuk Google Chrome (Antarmuka di Gemini)
│   ├── manifest.json
│   └── content.js
├── .gitignore
└── README.md
```

---

## Cara Instalasi

### 1. Pasang Ekstensi di VS Code

1. Salin folder `vscode-gemini-bridge` ke direktori ekstensi VS Code di komputer kamu:
   * **Windows:** `%USERPROFILE%\.vscode\extensions\vscode-gemini-bridge`
   * **macOS / Linux:** `~/.vscode/extensions/vscode-gemini-bridge`
2. Buka aplikasi **VS Code**.
3. Tekan **`Ctrl + Shift + P`** (atau **`Cmd + Shift + P`** di macOS) untuk membuka *Command Palette*.
4. Ketik dan pilih **`Developer: Install Extension from Location`**.
5. Arahkan dan pilih folder `vscode-gemini-bridge` yang tadi disalin, lalu klik **Select Folder**.
6. Tekan **`Ctrl + Shift + P`** lagi, lalu jalankan **`Developer: Reload Window`**.

> **Verifikasi:** Buka `http://127.0.0.1:54321/context` di browser. Jika berhasil, browser akan menampilkan data JSON berisi informasi file/workspace VS Code kamu.

---

### 2. Pasang Ekstensi di Google Chrome

1. Buka Google Chrome dan ketik **`chrome://extensions/`** pada address bar.
2. Aktifkan sakelar **Developer mode** di pojok kanan atas.
3. Klik tombol **Load unpacked** di pojok kiri atas.
4. Pilih folder **`chrome-gemini-vscode`**.

---

## Cara Menggunakan

1. Buka proyek atau file kode kamu di **VS Code** (baik folder lokal maupun melalui **Remote - SSH**).
2. Buka halaman **[gemini.google.com](https://gemini.google.com)** di Google Chrome.
3. Di pojok kanan bawah layar Gemini akan muncul panel melayang berisi 4 tombol:
   * **📄 File Aktif**
   * **📑 Semua Tab**
   * **🗂️ Tree + Tab**
   * **📦 Full Project**
4. *(Khusus penggunaan pertama kali)* Jika Chrome memunculkan pop-up izin **"gemini.google.com wants to Access other apps and services on this device"**, klik **Allow**.
5. Klik salah satu tombol sesuai kebutuhan, dan kode dari VS Code akan langsung tertempel (*paste*) ke dalam kolom chat Gemini.

---

## Tips Penggunaan

* **Memilih Beberapa File Tertentu:** Klik ganda (*double-click*) beberapa file yang berkaitan di panel *Explorer* sebelah kiri VS Code agar terbuka permanen di barisan tab atas, lalu klik **🗂️ Tree + Tab** di Gemini.
* **Kirim Potongan Kode Tertentu:** Blok (*highlight*) beberapa baris kode di VS Code, lalu klik **📄 File Aktif** di Gemini — hanya baris yang diblok tersebut yang akan dikirim.
* **Menambah Pengecualian Folder:** Jika proyek kamu memiliki folder aset besar lain yang tidak perlu dipindai, tambahkan nama foldernya ke dalam daftar `IGNORED_DIRS` di file `vscode-gemini-bridge/extension.js`, lalu jalankan **`Developer: Reload Window`** di VS Code.
