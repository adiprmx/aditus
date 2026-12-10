# SPEC — aditus

Inventaris perilaku terminal sumber (space `vm-terminal` milik adip, live) digabung
dengan spec perilaku dari brief resmi (`PACKAGING-PLAN.md`). Dokumen ini adalah
acuan perilaku untuk aditus, versi standalone VM Terminal yang akan dibuka sebagai
repo publik buat user Muse (sasaran: user baru, zero-state).

Sumber bukti, ditandai per bagian:

- **[RENDER]** — terlihat di tangkapan render inspeksi (screenshot mobile + teks dokumen).
- **[DATA]** — terbukti dari data terisolasi (tabel sessions & history).
- **[SOURCE]** — terbaca dari source oleh inspektor (client/src/App.tsx,
  server/src/actions.ts, server/src/privileged.ts, schema.ts, theme.css).
- **[BRIEF]** — spec dari PACKAGING-PLAN.md (perilaku terminal adip yang terbukti
  selama pemakaian, dirumuskan di brief).
- **[BELUM]** — tidak bisa diverifikasi dari lingkungan inspeksi (lihat bagian 6).

Inspeksi: 2026-12-10, inspection `79796220-1bef-41c2-97e7-27db589c3c34`, observasi
murni — tidak ada perubahan apa pun pada space sumber. Tidak ada nilai kredensial
atau isi file sensitif dari riwayat terminal yang disalin ke dokumen ini; yang
dicatat hanya perilaku.

---

## 1. Identitas produk

- Terminal web yang menjalankan **bash asli** di VM Muse si pemakai — bukan
  simulasi, bukan shell pura-pura. [RENDER][DATA][SOURCE]
- Tiap user menjalankan aditus di VM Muse-nya sendiri. Tidak ada akses lintas
  pengguna. [BRIEF]
- Sasaran utama: user Muse baru (zero-state) — "zero kenal, zero memory, gada yg
  tau". Produk harus jalan tanpa asumsi pengetahuan awal apa pun. [BRIEF]

## 2. Aturan zero-state (dari brief, wajib)

1. Pasang = satu perintah, atau cukup bilang ke Muse mereka "pasangin ini".
2. Nol konfigurasi sebelum jalan.
3. Jalan pertama langsung mengajarin: "Muse lo punya komputer, ini pintunya."
4. UI phone-first (banyak user baru HP-only).
5. Auto-fix perintah salah ketik = ramah pemula.
6. Exit code & output jujur, tampilan prompt-type-output polos.

## 3. Perilaku teramati — space sumber

### 3.1 Tampilan / UI

- Palet gelap tetap di kedua mode sistem (`color-scheme: dark`): latar `#07090a`,
  panel `#0d1114`/`#11171b`, teks `#d7e0d5`, redup `#8a9a8e`, aksen hijau fosfor
  `#4ade80`, peringatan amber `#fbbf24`, bahaya `#f87171`. Semua teks terminal
  monospace; radius 6px; border hairline. [RENDER][SOURCE]
- Prompt dirender `user@host:cwd$` — `user@host` hijau, cwd biru muda (`#7dd3fc`),
  `$` redup. Di layar sempit (<420px) prompt menyusut jadi `$` saja. Kursor blok
  berkedip (animasi 1,06s) di editor kosong. Ukuran font terminal bisa diganti
  siklus 13/15/17px lewat tombol "AA". [RENDER][SOURCE]
- **Header status** satu baris ramping: titik status (hijau berdenyut saat live,
  amber saat memuat, merah saat error/"offline"), `user@host`, lalu
  `up <uptime> · <disk free> · <RAM free>`, RTT sinkronisasi **terukur** dari poll
  terakhir (bukan klaim), jam sinkron terakhir, tombol pause/play autosync, tombol
  refresh manual. [RENDER]
- **Bar tab & ikon**: tab sesi (nama + tombol X hapus bila sesi >1, tab aktif
  bergaris bawah hijau), tombol `+` buat sesi, lalu toggle ikon-saja: mode
  interaktif, monitor, file explorer, asisten AI, pencarian riwayat, ukuran font,
  unduh transkrip, hapus riwayat permanen. Layar bawaan hanya prompt + scrollback —
  tanpa kartu sambutan/chip perintah cepat/tombol Run besar. Sesi kosong
  menampilkan satu baris gaya MOTD: `<OS> · <kernel> · bash`. [RENDER][SOURCE]
- Editor prompt adalah contentEditable, merupakan baris **terakhir di dalam**
  scrollback (bukan bar terpisah di bawahnya), dengan spacer 96px sesudahnya dan
  penjaga viewport untuk keyboard HP. Tap di mana pun pada scrollback memfokuskan
  editor (tap ≠ scroll/drag; seleksi teks dilindungi). Semua tombol target sentuh
  ≥32px. [SOURCE]
- Bahasa UI campuran: label/chrome Inggris terminal (stop, fix, run), pesan &
  penjelasan AI Bahasa Indonesia santai. [RENDER][SOURCE]

### 3.2 Sesi

- Sesi **persisten** (tabel `sessions`: id, name, cwd, created_at). Teramati 4 sesi
  nyata. Bila belum ada sesi, server otomatis membuat sesi default bernama
  `utama` di home VM. [DATA][SOURCE]
- Sesi baru: nama `sesi-<N>` (N = nomor tertinggi terpakai + 1); server menegakkan
  keunikan nama (bentrok → nomor naik / sufiks ` (n)`). cwd awal sesi baru = cwd
  sesi terakhir. [SOURCE]
- Hapus sesi = menghapus seluruh riwayatnya + menutup shell interaktifnya. [SOURCE]
- **cwd per sesi persisten**: `cd` terbawa antar perintah, antar reload, antar
  perangkat (cwd dibaca dari sentinel `$PWD` di akhir eksekusi, ditulis balik ke
  baris sesi). [SOURCE][DATA]

### 3.3 Eksekusi perintah

- Perintah dijalankan sebagai bash asli di host VM lewat kontrak privileged
  `vm_exec`: spawn bash, skrip dilewatkan lewat **env var + eval** (bukan argv
  `bash -c`, supaya `pkill -f` tidak membunuh shell terminal sendiri), cwd = cwd
  sesi, stdin diabaikan, `TERM=xterm-256color`. [SOURCE]
- stderr digabung ke stdout **di dalam shell** (`exec 2>&1`) sehingga urutan
  output = urutan terminal asli dan teks error tidak hilang. [SOURCE]
- Batas: perintah maks 4.000 karakter; timeout 25 detik per perintah tunggal
  (kontrak 29 detik); output dipotong di 64KB per statement dengan catatan
  `[output dipotong di 64 KB]`. [SOURCE]
- Alias bawaan tiap shell: `ls` = `ls -A` — **dotfile selalu terlihat** (terbukti
  di riwayat data). [SOURCE][DATA]

### 3.4 Antrean & echo

- Perintah berjalan **satu-satu berurutan** per rantai antrean per sesi — Enter
  kedua menunggu yang pertama selesai. Sesi ditangkap saat submit (pindah tab di
  tengah jalan tidak memindahkan perintah). [SOURCE]
- Saat Enter: echo optimistis langsung muncul di scrollback dengan status running
  + penghitung detik berjalan (tick 500ms); draft langsung dikosongkan; fokus
  tetap di prompt. Hasil akhir menggantikan echo. [SOURCE]

### 3.5 Tampilan hasil

- Setiap entri = baris prompt (`user@host:cwd_sebelum$`) + perintah + tombol salin
  (perintah+output), output dalam `<pre>` (whitespace-pre-wrap, ANSI di-strip),
  lalu tombol "salin output" (output saja; status tersalin/gagal tampil di tombol
  itu sendiri). Salin: Clipboard API async, fallback textarea + execCommand.
  [RENDER][SOURCE]
- Exit 0: **tanpa** baris exit. Non-nol: baris amber `[exit <kode> · <durasi> dtk]`
  + tombol "fix". [RENDER]
- Transkrip sesi bisa diunduh sebagai file teks `vm-terminal-<nama-sesi>.txt`.
  Scrollback yang dimuat: 200 entri terbaru per sesi, kronologis lama→baru.
  [SOURCE]

### 3.6 Exit code — kejujuran (inti produk)

- Kode yang ditampilkan adalah kode asli proses **per statement**. [SOURCE][DATA]
- Mati kena sinyal dilaporkan `128+signum` + catatan `[proses dihentikan: sinyal
  <SIG…>]` — tidak disamarkan jadi exit 1. [SOURCE]
- Timeout dilaporkan exitCode `-1` + catatan `[proses dihentikan: melewati batas
  25 detik]`. [SOURCE]
- Exit code yang teramati langsung di data: 0, 2 (syntax error), 52 (curl).
  Setiap baris riwayat menyimpan command, output, exit_code, cwd_before,
  duration_ms, created_at. [DATA]

### 3.7 Paste & pemecahan blok

- Paste ditangani eksplisit (tidak mengandalkan paste native webview). Tiga jalur:
  onPaste di editor, listener paste level dokumen, tombol tempel di baris prompt
  (clipboard.readText; bila ditolak → error `clipboard: unavailable` + fokus ke
  prompt untuk menu long-press sistem). [SOURCE]
- Isi clipboard: CRLF/CR dinormalkan, karakter kontrol dibuang, newline di akhir
  dibuang, newline di tengah **dipertahankan** — blok tempel tetap blok. Teks
  disisipkan di posisi karet menggantikan seleksi, maks total 4.000 karakter.
  Paste **tidak pernah** menjalankan perintah — user menekan Enter sendiri.
  [SOURCE]
- Menu tekan-lama gaya Termux: tahan ~500ms (gerak <10px) di scrollback membuka
  menu berisi "Tempel" dan "Pilih teks". [SOURCE]
- **Pemecahan blok tempel (host)**: submission multi-baris dipecah jadi statement
  shell oleh `splitStatements` — pelacakan heredoc, backslash-continuation, dan
  parser bash sendiri (`bash -n`; grup belum lengkap bila error "unexpected EOF";
  syntax error beneran = grup lengkap yang gagal pada eksekusinya sendiri). Maks
  80 baris untuk dipecah (di atas itu satu statement utuh); baris kosong & komentar
  murni tidak menghasilkan baris riwayat. Semua statement satu blok berjalan dalam
  **satu proses bash bersama** (anggaran total 26 detik), jadi export/fungsi/
  source/`$?` antar baris berperilaku seperti terminal asli; sentinel per statement
  mencatat exit code, durasi, dan `$PWD` — tiap statement tersimpan sebagai baris
  riwayat sendiri dengan exit code sendiri-sendiri. [SOURCE] (Bukti tidak langsung
  di data: heredoc `cat > … <<'EOF'` tersimpan sebagai satu baris riwayat utuh
  dengan exit 0. [DATA])

### 3.8 Stop / Ctrl+C

- Perintah yang sedang berjalan menampilkan tombol "stop". Stop memanggil
  `cancelCommand` → kontrak `vm_kill`: membaca pid-file per sesi dan **SIGKILL
  seluruh process group** (shell detached = group leader; anak-anaknya ikut mati,
  bukan cuma shell-nya). Perintah yang terbang lalu selesai dengan nasib aslinya:
  exit 137 + catatan sinyal SIGKILL. [SOURCE]
- Ctrl+C punya tiga makna persis terminal: (a) draft tidak kosong → bersihkan
  draft; (b) draft kosong + ada perintah berjalan di sesi ini → stop perintah itu;
  (c) di mode interaktif, `^C` dikirim sebagai byte 0x03 ke PTY. [SOURCE]
- Ctrl+L dan perintah `clear` membersihkan scrollback yang **terlihat** saja
  (riwayat DB tetap ada); yang menghapus permanen adalah tombol Eraser
  (clearHistory + watermark delta-sync direset ke 0). [SOURCE]

### 3.9 File explorer

- Panel (scroll sendiri) untuk direktori cwd sesi aktif, refresh otomatis tiap
  800ms saat live. Membaca readdir asli: **semua entri termasuk dotfile** (tanpa
  filter), diurutkan direktori-dulu lalu nama, dibatasi 400 entri, menampilkan
  ikon folder/file, nama (folder dengan `/`), ukuran file. Header: path absolut +
  jumlah item + tombol reload. [SOURCE]
- Ketuk folder = menjalankan `cd -- '<path absolut>'` (path absolut dari direktori
  yang sedang dilist, dikutip shellQuote). Ketuk file = **mengisi** (tidak
  menjalankan) `cat -- '<path absolut>'` ke prompt dan memfokuskan editor.
  Error direktori tampil sebagai `ls: cannot open directory`; folder kosong
  tampil `(empty)`. [SOURCE]

### 3.10 Mode interaktif (PTY)

- Aksi `pty` (open/poll/input/close) menjembatani daemon Python stdlib-only di VM
  (socket unix) yang memiliki PTY asli + bash interaktif persisten per sesi +
  model layar VT; poll klien tiap 150ms menerima layar sebagai teks polos +
  posisi kursor. [SOURCE]
- Perintah berkepala nano/vim/vi/nvim/emacs/less/more/man/top/htop/ssh/telnet/mc/
  ncdu yang diketik di prompt biasa **otomatis dialihkan** ke mode ini. Keluar dari
  mode **tidak membunuh shell** — masuk lagi melanjutkan editor persis di posisi
  terakhir; cwd shell interaktif disinkronkan balik ke baris sesi. [SOURCE]
- Bar tombol HP: esc, tab, ctrl lengket (sticky), `^C ^O ^X ^K ^U`, panah ↑↓←→, ⏎.
  nano tersedia dari hasil ekstrak .deb di cache tools dengan self-heal saat open
  (lokasi /usr/bin bisa terhapus saat VM diganti). Shell interaktif yang mati
  menampilkan "shell interaktif berakhir." + tombol "mulai lagi". [SOURCE]

### 3.11 Sinkronisasi live

- `getSync` (delta, hanya baris lebih baru dari high-water mark per sesi) dipoll
  tiap 200ms saat live; `getSnapshot` (info VM) tiap 3 detik; `getStats` tiap
  600ms saat monitor terbuka; `listDir` tiap 800ms saat panel file terbuka.
  Autosync bisa di-pause dari header. [SOURCE]
- Mengetik/menempel mengaktifkan kembali stick-to-bottom; scroll ke atas
  melepaskannya (tombol lompat-ke-bawah melayang muncul). [SOURCE]

### 3.12 Monitor live

- `getStats` membaca /proc di VM (dua snapshot ~250ms dalam satu panggilan):
  grafik area CPU% & RAM% (~50 sampel terakhir), load average 3 angka, laju disk
  read/write dan net rx/tx, top 5 proses per CPU (pid, nama, %CPU, %RAM). Di HP
  monitor mulai tertutup; di layar ≥1024px mulai terbuka. [RENDER][SOURCE]

### 3.13 Fitur AI

- `suggestCommand` — panel AI: ketik tujuan bahasa alami → satu perintah bash +
  penjelasan Bahasa Indonesia santai. Perintah **tidak pernah auto-run** dari
  panel ini (tombol "run"/"edit" eksplisit). [SOURCE]
- `fixCommand` — **otomatis** diminta begitu sebuah perintah selesai non-nol:
  kartu fix inline di bawah entri gagal (perintah perbaikan + penjelasan + tombol
  "run fix"/"edit"/tutup; gagal → pesan + retry). Entri lama dari perangkat lain
  hanya dapat tombol "fix" manual. [SOURCE]
- Toggle "auto-run fix" (tersimpan di localStorage): fix yang siap menjalankan
  dirinya — maks sekali per kegagalan, dan perintah yang sendiri adalah hasil fix
  tidak pernah di-auto-run lagi (anti-loop). [SOURCE]
- Prompt sistem kedua aksi melarang perintah interaktif, >25 detik, dan destruktif
  tanpa diminta. [SOURCE]

### 3.14 Fitur lain

- Autocomplete Tab: pool = riwayat sesi ini (terbaru dulu) + daftar perintah umum
  bawaan; cocok-prefix saja, maks 6 saran, ↑/↓ menavigasi saran. Tanpa saran
  terbuka, ↑/↓ menelusuri riwayat perintah (draft multi-baris: panah menggerakkan
  karet antar baris, bukan riwayat). Shift+Enter menambah baris draft. Enter pada
  baris kosong = prompt segar tanpa pesan error. [SOURCE]
- Pencarian riwayat memfilter entri berdasarkan perintah/output (label hitungan
  "N hasil"). [SOURCE]
- Aksi terpublikasi (15): getVmInfo, getSnapshot, getSync, listSessions,
  createSession, deleteSession, getHistory, runCommand, cancelCommand, getStats,
  listDir, pty, suggestCommand, fixCommand, clearHistory. Skema DB: dua tabel —
  `sessions` & `history`. [SOURCE][DATA]

## 4. Inti perilaku yang wajib dipertahankan (kriteria penerimaan aditus)

Dari brief + preservation requirements inspeksi — pembeda terminal ini dari
"terminal web mainan":

1. Eksekusi bash asli (bukan simulasi).
2. Antrean serial per sesi — perintah tidak pernah tabrakan.
3. cwd persisten per sesi.
4. Exit code jujur per statement — termasuk 128+signum untuk mati kena sinyal dan
   -1 untuk timeout; tidak pernah disamarkan.
5. stderr tergabung ke stdout dengan urutan asli.
6. Paste blok utuh: pemecahan per statement (termasuk heredoc), satu shell
   bersama, exit code per statement.
7. Stop/Ctrl+C = kill seluruh process group.
8. Dotfile selalu terlihat (alias `ls -A` + listing explorer tanpa filter);
   isi file tidak auto-terbuka (ketuk file hanya mengisi `cat`, tidak menjalankan).
9. Riwayat persisten per sesi.
10. Mode PTY asli untuk program layar-penuh.
11. Kontrak keamanan eksekusi: skrip lewat env var (bukan argv), process group
    terpisah, batas 4.000 karakter / 25 detik / 64KB.
12. Angka sinkronisasi yang ditampilkan adalah hasil ukur, bukan klaim.

## 5. Yang TIDAK bisa diamati (jujur)

- **[BELUM] Perilaku di HP asli pemakai** — keyboard on-screen, pan halaman oleh
  host, penolakan clipboard webview. Inspeksi berjalan di browser audit; hanya
  mekanisme kodenya yang terbaca, bukan perilaku perangkat nyata.
- **[BELUM] Sesi PTY interaktif yang sedang hidup** (nano/top berjalan) — panel
  interaktif dalam keadaan tertutup pada capture render yang tersedia.
- **[BELUM] Baris riwayat timeout (-1) atau mati-kena-sinyal (137)** — tidak ada
  di data terisolasi; jalur ini terbukti dari source, bukan dari data.
- **[BELUM] Latensi jaringan nyata pemakai** — klaim sub-detik hanya didukung
  angka RTT yang ditampilkan header pada capture (29ms/61ms), bukan pengukuran
  independen.
- **[BELUM] Isi lengkap daemon PTY** (privileged.ts baris ~1300+) dan riwayat di
  luar 20 baris pertama tidak dibaca baris-per-baris; kontrak & perilaku utamanya
  terbaca dari header kontrak, actions.ts, dan komentar desain.

## 6. Klaim dari komentar source (hipotesis, bukan observasi)

- Siklus nano end-to-end di mode interaktif (open → ketik → Ctrl+O → Enter →
  Ctrl+X → isi file di disk persis sama) diklaim terverifikasi di komentar source
  sebelum daemon disematkan — tidak terlihat di capture sesi inspeksi.
- Bahwa blok tempel multi-statement berbagi satu shell (export/fungsi/`$?` antar
  baris) adalah desain yang terbaca di execBlock; bukti tidak langsung di data:
  heredoc tersimpan sebagai satu baris riwayat utuh dengan exit 0.

## 7. Ruang lingkup scaffold aditus v0.1 (langkah 2)

Scaffold awal di repo ini adalah **kerangka jalan minimal**, bukan produk jadi.
Yang sudah diimplementasikan di v0.1:

- Server Node.js (stdlib murni, nol dependensi) yang menjalankan bash asli per
  sesi lewat HTTP API.
- Antrean perintah serial per sesi; cwd persisten per sesi (sentinel `$PWD`).
- Satu submission = satu proses bash (blok multi-baris berjalan utuh dalam satu
  shell, seperti spec) — exit code yang dilaporkan adalah exit code proses
  (statement terakhir); **pemecahan per statement dengan exit code masing-masing
  belum** diimplementasikan di scaffold.
- Stop = SIGKILL seluruh process group; exit 137 dilaporkan apa adanya; timeout
  25 detik → exit -1 + catatan; output dipotong di 64KB + catatan; stderr
  tergabung urutan kedatangan.
- Sesi & riwayat in-memory (persistensi DB belum); file listing termasuk dotfile.
- UI satu halaman polos prompt-type-output, phone-first: prompt, scrollback,
  tombol stop, baris `[exit N · durasi]` untuk non-nol, daftar file sederhana.

Yang belum (target berikutnya, sesuai spec penuh): PTY interaktif, pemecahan
statement per baris riwayat, persistensi sesi/riwayat, delta-sync live, monitor
/proc, AI suggest/fix, autocomplete, unduh transkrip, menu long-press.

## 8. Pagar keamanan (dari brief)

- Nol secret, nol data pribadi pemilik terminal sumber, nol pointer ke VM
  pemilik — server generik buat VM Muse siapa pun.
- Riwayat terminal sumber memuat konten sensitif pemiliknya: tidak boleh
  disalin, diterbitkan, atau dijadikan contoh di repo ini.
- Repo publik nanti: tanpa GitHub Actions terjadwal/artefak; nama proyek sensitif
  lain tidak disebut di permukaan publik repo ini.
