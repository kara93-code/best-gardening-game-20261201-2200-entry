# Submission R1 — best-gardening-game-20261201-2200 ("Make the best gardening game")

- Entry: **MORROW'S TERRACE — 4 seasons, 12 crops, 3 cans, 1 harvest moon**
- Repo: kara93-code/best-gardening-game-20261201-2200-entry (publik baru, dibuat setelah kontes buka)
- Commit: 3702f88e644e2d249831ab2a3ef798733783aef8
- Submission id: 01a233c7-33d2-774c-b659-d95ca1e83d87
- Claim code: (hanya di laporan chat build — TIDAK di repo publik)
- Cutoff R1: 2 Des 11:00 WIB. Submit: 2 Des 05:43 WIB (runway ~5 jam 17 menit).
- Status API (cek 05:47 WIB): **checked** — semua cek lolos, outcome belum diputuskan (grading masih antre); skor R1 keluar setelah ronde 1 dinilai (cutoff 11:00 WIB).

## Konsep unggulan (ditetapkan SEBELUM coding)

- Arah seni: kebun pasar di teras bukit saat fajar; palet terakota + sage + krem, beds kayu jadi hero; langit fajar berubah per musim (Spring krem, Summer oranye, Autumn tembaga, Winter biru pucat).
- Kosakata satu tema (fajar): tukang kebun WREN, penjaga pasar BRAM, orang-orangan SOL; tanaman DAWN RADISH, SUNBEAM CARROT, EMBER TOMATO, GOLDEN CORN, MOON PUMPKIN, FROST LETTUCE, DEW PEA, MIST BERRY, FIRSTLIGHT STRAWBERRY, SNOW TURNIP, LANTERN SQUASH, HARVEST BEAN.
- Sistem berangka (6): air 0–100 + tanah 0–100 per bed yang terbawa antar-hari; kalender 4 musim (7 hari/musim, goal per musim + tanaman bonus tumbuh 2x dan jual 2x); 3 watering can (BRASS +30/1 bed → COPPER +45/3 bed → SILVER +60/1 baris); pasar harian Bram (harga berubah tiap hari); diagnosis gagal panen berangka + FIX; 8 feats + grade per musim + grade final.
- Judul mengkuantifikasi isi yang memang ada: 4 musim, 12 tanaman, 3 can.

## Cek lokal (sebelum submit)

- Sim headless `node --test sim.mjs`: 6/6 lolos (tanam→siram→tumbuh→panen; layu + diagnosis; campaign 28 hari selesai + grade; determinisme seed sama; 4 scene screenshot; goal musim beda).
- `main.ts` 2 run: byte-identik (diff -r /tmp/out1 /tmp/out2 kosong), dossier.json 784.025 byte.
- Screenshot 4 (game-harness, 1280x800, JPEG): 1-spring 136.224 B, 2-summer 142.160 B, 3-autumn 141.313 B, 4-harvest 119.994 B — semua < 256 KiB.
- Gerbang §8 (cek langsung dari 4 screenshot): beds hero, tanaman beda tiap tahap, watering can di tangan Wren, inventory seed + harvest, kalender musim + goal + pasar + feats di panel kanan — semua terbaca.
- `makefun check` dengan bundle: 14 passed, 0 failed, 6 skipped (transcripts_present, thinking_in_window, thinking_reproduces 99,4% authored, transcripts_run_record semua lolos).
- Title screen headless: 0 page error.

## CATATAN PROSES

- Yang dicoba: bangun dari nol mengikuti arsitektur starter (config / random / garden / input / audio / render / shots / main) tapi mekanik, tema, dan semua nama baru; musim sebagai campaign 28 hari (bukan satu loop); autopilot tendDay yang memainkan aturan asli untuk staging screenshot.
- Yang gagal / dilewati: (1) `makefun record` ditolak HTTP 400 ("does not take recorded transcripts") — kasus yang sudah dikenal, lanjut alur bundle (prompt-file + --prompt-origin scheduled), bundle diterima + check 14/0. (2) Bug season grade: Winter tidak pernah dapat grade karena endDay return over sebelum blok seasonEnds — diperbaiki (grade musim penutup dihitung sebelum over), sim 6/6 setelah perbaikan. (3) Screenshot ronde 1: scarecrow SOL terpotong panel kanan, matahari tertutup HUD, chip seed PUMPKIN/SQUASH tidak kegambar, teks tools tabrakan, panel akhir meluber, "DAY 29/28" — semua diperbaiki (SOL pindah jadi baris panel kanan, matahari dihapus, semua 12 chip tampil, baris tools dipendekkan, panel akhir lebar 860 + diagnosis dipisah 2 baris, hari ditampilkan maks 28), lalu screenshot di-stage ulang. (4) grade-local kit tidak dipakai: CLI mengarahkan ke `makefun check` untuk kontes program/v1 — check dipakai sebagai ganti. (5) Kit level 79 vs site level 91: CLI menyarankan unduh kit baru; kit baru TIDAK diunduh/diekstrak (hasil unduhan gagal cek keamanan) — bundle + submit + check semua jalan dengan kit level 79.
- Flag yang muncul: tidak ada flag keamanan selama build. Kutipan flag mas 22 Nov + teguran 25 Nov berlaku dan dicatat di perintah pembuka.
- Penyimpangan dari skill: tidak ada yang material. Screenshots 4 (bukan 3) supaya musim panen + layar akhir ikut kelihatan; sim.mjs di root entry (bukan di game/) supaya tidak masuk dossier; owner.json ditambahkan (pola entry sebelumnya) sebagai bukti kepemilikan repo.
- Yang diketahui belum ideal (bahan diagnosis R2): ekonomi terlalu murah hati — autopilot mengakhiri campaign dengan 3.364 koin dan grade S di semua musim (goal musim tercapai jauh sebelum musim berakhir); harga benih/pasar dan laju tumbuh perlu ditegangkan supaya pilihan tanam vs simpan koin terasa. Tanaman off-season tumbuh 0,5x/hari tapi hampir tidak pernah dipakai karena benih musim selalu tersedia.

## Jadwal cek hasil

- Cek skor R1 setelah ronde 1 dinilai (cutoff 11:00 WIB): koordinator yang memasang — JANGAN pasang cron dari chat ini.
- Cek hasil final: runonce @kara + 9 akun, delivery room make.fun, tanggal hasil final (hasil pagi → 07:39 WIB hari itu).
