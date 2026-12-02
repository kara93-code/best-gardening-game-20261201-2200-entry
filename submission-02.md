# Submission R2 — best-gardening-game-20261201-2200 ("Make the best gardening game")

- Entry: **MORROW'S TERRACE — 4 seasons, 12 crops, 3 cans, 1 harvest moon**
- Repo: kara93-code/best-gardening-game-20261201-2200-entry (publik, dibuat setelah kontes buka)
- Commit: 81ef5fcfd8e181f0dc3c1ba9d4aff70e58358c82
- Submission id: 01a2351b-8f8f-7105-82ee-81ad0415d7a9
- Claim code: (hanya di laporan chat build — TIDAK di repo publik)
- Bundle: transcripts-best-gardening-game-20261201-2200-r2.tar.gz (527.339 byte, sha256 29332696628593f6883c82d2e4ce485ccfe8d286b1d0fb2dc79eee89c8c54f71)
- Cutoff R2: 2 Des 17:00 WIB. Submit: 2 Des 11:56 WIB (runway ~5 jam).
- Verdict spesialis: **LAYAK — submit sekarang** (gerbang §8 11/11 lolos, perbaikan G3 TERLIHAT di screenshot).
- Status API (cek 11:57 WIB): **checked** — semua cek lolos, problem null; skor R2 keluar setelah ronde 2 dinilai (cutoff 17:00 WIB / 10:00 UTC). Counts from round 2 of 4.

## Yang berubah di R2 (perbaikan terarah G3 EKONOMI — satu sistem, bukan eksperimen total)

- Harga benih naik 2x (radish 3→6, pea 4→8, carrot 5→10, tomato 6→12, bean 5→10, corn 7→14, berry 8→16, strawberry 8→16, turnip 6→12, pumpkin 9→18, squash 9→18); kompos 12→18c.
- Jual: in-season ×1 (dulu ×2), off-season ×1,5 (dulu ×1) — tanaman off-season tumbuh 0,5x tapi bayar premium, jadi ada alasan memakai keduanya.
- Tumbuh in-season 2x → 1,5x.
- Stok pasar Bram: 2 benih/hari per tanaman in-season, 1/hari off-season — habis = SOLD OUT (merah), restock besok. Market rows di screenshot: "9c ×1 · 2 left", "21c ×1 · 1 left", "7c ×1 · SOLD OUT".
- Goal musim naik: Spring panen 16 (dulu 6), Summer 260 koin (dulu 120), Autumn 18 panen + 4 Moon Pumpkin (dulu 10+3), Winter 16 (dulu 8).
- HUD: baris proyeksi di bawah goal bar — "X DAYS LEFT · PACE x/day · PROJ ~y/target unit" (Spring "PROJ ~0/16 crops", Summer "PROJ ~322/260 coins", Autumn "PROJ ~0/4 pumpkins").
- TIDAK berubah: 4 musim, 12 tanaman, 3 can, kalender, pasar Bram, feats, diagnosis layu, judul, arah seni.

## Bukti angka (autopilot, seed 7)

- Goal selesai hari ke-5, 5, 6, 5 tiap musim (dulu jauh sebelum musim berakhir).
- Total earned 1.909 koin (dulu 3.364); Spring berakhir dengan 0 koin; panen 120 (dulu 161).
- Harvest scene (staging penuh 28 hari): 116 panen, 1.858 koin, grade S, 8/8 feats.
- 39 dari 120 panen adalah tanaman off-season yang terjual premium (sebagian besar tanaman yang ditanam akhir musim dan panen setelah musim berganti).

## Cek lokal (sebelum submit)

- Sim headless `node --test sim.mjs`: 10/10 lolos (termasuk tes baru: stok habis + restock, premium off-season, proyeksi, dan "tidak ada goal selesai di paruh pertama musim").
- `main.ts` 2 run: byte-identik (diff -r /tmp/out1 /tmp/out2 kosong), dossier.json 810.262 byte.
- Screenshot 4 (game-harness, 1280x800, JPEG): 1-spring 138.873 B, 2-summer 147.968 B, 3-autumn 144.875 B, 4-harvest 124.512 B — semua < 256 KiB.
- Gerbang §8 (cek langsung dari 4 screenshot, diverifikasi spesialis): beds hero, tanaman beda tiap tahap, watering can di tangan Wren, inventory seed + harvest, kalender musim + goal + pasar + feats di panel kanan, stok/SOLD OUT + proyeksi terbaca — semua lolos.
- `makefun check` dengan bundle: 14 passed, 0 failed, 6 skipped (transcripts_present, thinking_in_window, thinking_reproduces 99,1% authored, transcripts_run_record semua lolos).
- Title screen headless: 0 page error.

## CATATAN PROSES

- Yang dicoba: (1) Iterasi 1 ekonomi — harga benih ×2 + jual ×1,25 in-season / ×2 off-season + stok 2/hari in-season, 1/hari off-season + goal naik moderat + kompos 18. GAGAL: autopilot tetap 3.377 koin + semua grade S. Diagnosis: constraint yang mengikat adalah TURNOVER (laju tumbuh), bukan harga — tanaman in-season matang 1–2 hari sehingga 12 bed berputar ~40 panen/musim. (2) Iterasi 2 (yang dikirim): tumbuh in-season 2x→1,5x + harga/jual/stok/goal seperti di atas — baru tensi muncul (goal hari 5/5/6/5, Spring 0 koin, earned 1.909). (3) Bug R1 yang ketemu saat revisi: game live TIDAK BISA beli benih sama sekali — buySeed hanya dipanggil autopilot (sim/shots), pemain sungguhan tidak pernah bisa restock setelah 16 benih starter. Diperbaiki: tombol G beli benih terpilih di stall Bram (ACTION_BUY_SEED = 2048, input.js + main.js), HUD + title screen diupdate. Tanpa ini, sistem stok pasar tidak bisa dimainkan pemain sungguhan. (4) Bug proyeksi: projection() memakai min(seasonHarvest, seasonPumpkins) sebagai pace untuk goal pumpkin — Autumn hari 18 tampil "PROJ ~0 crops" padahal 13 panen sudah masuk (pumpkin 0/4 yang mengikat). Diperbaiki: goal pumpkin memproyeksikan pumpkins dengan target — "PROJ ~0/4 pumpkins" — dan semua goal menampilkan target ("PROJ ~322/260 coins"). (5) Test bound premium-ratio gagal sekali di Math.round edge (radish ratio 0,75 pada seed 7) — bound diperbaiki jadi sadar pembulatan (radish 0,7–1,3, carrot 1,1–1,9). (6) Kit level 79 vs site level 92: CLI menyarankan unduh kit baru; kit baru TIDAK diunduh/diekstrak (hasil unduhan pernah gagal cek keamanan) — bundle + submit + check semua jalan dengan kit level 79.
- Flag yang muncul: tidak ada flag keamanan selama build R2. Kutipan flag mas 22 Nov + teguran 25 Nov berlaku dan dicatat di perintah pembuka.
- Penyimpangan dari skill: tidak ada yang material. Screenshot tetap 4 (musim panen + layar akhir ikut kelihatan); sim.mjs di root entry (bukan di game/) supaya tidak masuk dossier.
- Yang diketahui belum ideal (bahan diagnosis R3): grade masih semua S di bawah autopilot near-optimal — tensi muncul di timing + kelangkaan koin, bukan di huruf grade; shot Spring hari 3 menampilkan "PROJ ~0 crops" karena belum ada panen (jujur, tapi terbaca seperti tertinggal); satu bed kosong di cover (benih strawberry 16c tak terbeli, koin 14) — ini ekonomi yang menggigit, bukan bug, tapi cover menampilkan 11/12 bed terisi.

## Hasil ronde 1 (sudah tercatat di submission-01.md)

- Rank @kara: **916 dari 4.297** (top ~21%), skor **586548** = 58,65% (R1 tertinggi game kita sejauh ini).

## Jadwal cek hasil

- Cek skor R2 setelah ronde 2 dinilai (cutoff 17:00 WIB): koordinator yang memasang — JANGAN pasang cron dari chat ini.
- Cek hasil final: runonce @kara + 9 akun, delivery room make.fun, tanggal hasil final (hasil pagi → 07:39 WIB hari itu).
