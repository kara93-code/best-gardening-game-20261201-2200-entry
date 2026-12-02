# Submission R3 — best-gardening-game-20261201-2200 ("Make the best gardening game")

- Entry: **MORROW'S TERRACE — 4 seasons, 12 crops, 3 cans, 1 harvest moon**
- Repo: kara93-code/best-gardening-game-20261201-2200-entry (publik, dibuat setelah kontes buka)
- Commit: 5df222bd6034f7a8644cd44e2e22d01afd0c3ba3
- Submission id: 01a23750-16c9-75e1-a799-173494d96948
- Claim code: (TIDAK dicetak di chat, per perintah R3 — hanya di status page make.fun)
- Bundle: transcripts-best-gardening-game-20261201-2200-r3.tar.gz (629.087 byte, sha256 21e0dfabaa85b88ea9362794b019b9100a0ff7287d976fec75945a75c5b714e7)
- Cutoff R3: 2 Des 23:00 WIB. Submit: 2 Des 22:12 WIB (runway ~48 menit).
- Status API (cek 22:13 WIB): **scored** — semua cek lolos, problem null, outcome belum diputuskan; skor R3 keluar setelah ronde 3 dinilai (cutoff 23:00 WIB / 16:00 UTC). Counts from round 3 of 4.
- Kuota: lolos gate submit (submit ke-3 hari ini dari 10/hari, total 3 dari 20). CLI kit tidak punya subcommand quota; endpoint quota mentah butuh sign-in — kuota diverifikasi lewat gate submit + status (quota: pass).

## Yang berubah di R3 (perbaikan terarah visual/UX + grade — satu sistem, bukan eksperimen total)

- Proyeksi musim kini menghitung tanaman yang sudah ditanam: PROJ = yang sudah banked + setiap tanaman yang sedang tumbuh dan akan panen sebelum musim berakhir (asumsi disiram tiap hari). Spring hari 3: "5 DAYS LEFT · PACE 1.7/day · PROJ ~12/16 crops" (dulu "PACE 0/day · PROJ ~0/16 crops"). Summer hari 10: "PROJ ~285/260 coins". Autumn hari 18: "PROJ ~4/4 pumpkins" (dulu "~0/4 pumpkins"). Pace kini = projected / 7 (pace yang dipertahankan tanaman yang sudah ditanam).
- Cover penuh 12/12 bed: staging Spring — bed 11 ditanami radish (6c), bukan strawberry kedua (16c) yang tak terbeli dengan 14 koin. Feat FULL TERRACE kini menyala di cover. Ini staging, bukan perubahan ekonomi: radish di bed 11 persis yang dibeli pemain dengan 14 koin.
- Grade granular: S+ baru di ratio ≥ 1,5 (50% di atas goal); S = goal tercapai (≥ 1,0); A ≥ 0,75; B ≥ 0,5; C di bawahnya. Final: S+ bila rata-rata poin ≥ 4,5. Autopilot near-optimal: Spring S+ (27 panen), Summer S+ (33 panen, 500 koin), Autumn S (31 panen, 4 pumpkin — tepat di goal), Winter S+ (25 panen) → final S+. Layar akhir: "HARVEST MOON — GRADE S+" + "Seasons: SPRING S+ · SUMMER S+ · AUTUMN S · WINTER S+".
- Ekonomi TIDAK diubah: harga, stok, goal, laju tumbuh sama seperti R2 (earned 1.858, panen 116, Spring 0 koin — identik dengan R2).

## Kenapa ekonomi tidak dilonggarkan (keputusan R3, bukti lokal)

- Skor absolut turun 12,11 poin (58,65% → 46,54%) tapi rank relatif MEMBAIK: top ~21% (916/4.297) → ~20% (1108/5.501). Field tumbuh 4.297 → 5.501 entry; jatuhnya skor absolut bersama rank yang nyaris sama menunjuk recalibrasi skala judge/field, bukan entry kita yang memburuk relatif terhadap lawan.
- Bukti lokal R2: autopilot tetap menyelesaikan semua goal (hari 5/5/6/5), earned 1.909, Spring 0 koin — ketat tapi bisa diselesaikan. Tidak ada bukti lokal bahwa ekonomi terlalu pelit; melonggarkan berisiko mengembalikan R1 yang terlalu murah hati (3.364 koin, semua S). Perintah R3 mengizinkan pelonggaran HANYA bila bukti lokal mendukung — bukti tidak mendukung, jadi ekonomi dipertahankan.

## Cek lokal (sebelum submit)

- Sim headless `node --test sim.mjs`: 11/11 lolos (tes baru: grade S+/S/B lewat endDay langsung; proyeksi Spring hari 4 ≥ 8 dan Autumn hari 18 ≥ 2 pumpkin; campaign finalGrade S+).
- `main.ts` 2 run: byte-identik (diff -r /tmp/out1 /tmp/out2 kosong), dossier.json 814.742 byte.
- Screenshot 4 (game-harness, 1280x800, JPEG): 1-spring 139.583 B, 2-summer 148.065 B, 3-autumn 144.902 B, 4-harvest 125.498 B — semua < 256 KiB.
- Gerbang §8 (cek langsung dari 4 screenshot): cover 12/12 bed terisi, proyeksi bermakna di semua frame, grade S+ di layar akhir + daftar grade per musim, beds hero, tanaman beda tiap tahap, watering can di tangan Wren, inventory + kalender + pasar + feats terbaca — semua lolos.
- `makefun check` dengan bundle: 14 passed, 0 failed, 6 skipped (transcripts_present, thinking_in_window, thinking_reproduces 98,9% authored, transcripts_run_record semua lolos).
- Title screen headless: 0 page error (dicek di R2; title tidak berubah di R3).

## CATATAN PROSES

- Yang dicoba: (1) Proyeksi ripening — implementasi pertama langsung benar: threshold panen = (STAGES−1)/STAGES = 0,8 progress; daysToRipe = ceil(sisa / (rate/days)); hanya tanaman yang panen ≤ hari terakhir musim yang dihitung; bed layu dilewati (tidak tumbuh sampai diperbaiki). (2) Cover 12/12 — dipilih perbaikan staging (radish di bed 11) di atas pelonggaran ekonomi (koin awal 30→36 atau harga strawberry 16→14): staging tidak mengubah angka ekonomi yang sudah terverifikasi R2, dan radish itu pembelian yang memang bisa dilakukan pemain dengan 14 koin. (3) Grade S+ — ambang 1,5 dipilih supaya autopilot (ratio 1,69/1,82/1,0/1,75) menghasilkan 3× S+ + 1× S, bukan 4× S+ (Autumn tepat di goal → S, membedakan musim yang pas-pasan dari yang jauh melampaui goal).
- Yang gagal / dilewati: (1) `makefun quota` bukan subcommand CLI (unknown command) — kuota diverifikasi lewat gate submit + status API. (2) Server http 8091 sempat mati antar-ronde (curl 000) — di-restart sebelum re-shoot. (3) Kit level 79 vs site level 92: CLI menyarankan unduh kit baru; kit baru TIDAK diunduh/diekstrak (hasil unduhan pernah gagal cek keamanan) — bundle + submit + check semua jalan dengan kit level 79.
- Flag yang muncul: tidak ada flag keamanan selama build R3. Kutipan flag mas 22 Nov + teguran 25 Nov berlaku dan dicatat di perintah pembuka.
- Penyimpangan dari skill: tidak ada yang material. Screenshot tetap 4; sim.mjs di root entry (bukan di game/) supaya tidak masuk dossier.
- Yang diketahui belum ideal (bahan R4 FINAL QA): proyeksi hari 1 musim masih 0 bila belum ada yang ditanam (jujur — tidak ada yang tumbuh, tidak ada yang datang); panel akhir menutupi sebagian panel kanan (market rows mengintip di balik panel — sama seperti R1/R2, diterima spesialis); goal bar 0% di cover sementara PROJ 12/16 — bar menunjukkan yang sudah banked, PROJ yang akan datang (by design, bukan bug).

## Hasil ronde (sudah tercatat)

- R1: rank 916/4.297, skor 586548 = 58,65% (cek 11:40 WIB).
- R2: rank 1108/5.501, skor 465390 = 46,54% (cek 17:40 WIB). Turun 12,11 poin absolut, rank relatif membaik ~21% → ~20%.

## Jadwal cek hasil

- Cek skor R3 setelah ronde 3 dinilai (cutoff 23:00 WIB): koordinator yang memasang — JANGAN pasang cron dari chat ini.
- R4 = FINAL QA pada versi R3, lalu SUBMIT OTOMATIS (aturan mas 1 Des 21:35 WIB) — tanpa membandingkan R1/R2/R3.
- Cek hasil final: runonce @kara + 9 akun, delivery room make.fun, tanggal hasil final (hasil pagi → 07:39 WIB hari itu).
