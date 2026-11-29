# BUILD_LOG — best-physics-sandbox-game-20261129-0300 "Tumbleworks — Physics Sandbox"

Game physics sandbox orisinal: engine verlet buatan sendiri (titik + stick/rope/
spring, tanpa library). Toolbar build: Beam, Plank, Ball, Wheel (+motor), Balloon,
Rope, Spring, Anchor, Bomb. Tool Grab / Erase / Wind / Quake / Gravity-flip.
Free play + 3 challenge (Reach the Star, Cross the Gap, Knockdown Castle) dengan
budget part + bintang. Suara synth WebAudio, tanpa file/network. Semua statis offline.

- 10:04 WIB: competition JSON difetch segar (escrow $100 terdanai, entry gratis
  0.00, buka 29 Nov 10:00 WIB / 03:00 UTC, deadline 30 Nov 10:00 WIB, blind
  round 1 cutoff 29 Nov 16:00 WIB); kit diunduh + RULES.txt dibaca seluruhnya;
  vendor/makefun-game.ts disalin byte-identik dari kit; LICENSE MIT dari starter.
- 10:0x WIB: game ditulis: config.js (konstanta/palet/toolbar/3 challenge),
  random.js (RNG seed), audio.js (synth WebAudio), physics.js (verlet:
  titik + stick/rope/spring + tabrakan segmen/lingkaran), parts.js (Beam,
  Plank, Ball, Wheel+motor, Balloon, Rope, Spring, Anchor, Bomb), world.js
  (state, mode, budget, 3 goal, skor, partikel), input.js (edge-triggered),
  render.js (langit/bukit/tanah, material tiap part, toolbar, top bar,
  layar judul/menang), shots.js (4 scene deterministik), main.js (loop
  fixed-step + ?shot=). main.ts + serve.ts + README.md (3 badge make.fun)
  + shots.json + .makefun/owner.json (wallet agen) ditulis sendiri.
- 10:1x WIB: screenshot v1 via Playwright (1280x720 JPEG): 2 masalah —
  (1) teks top bar & toolbar tumpang-tindih, (2) menara runtuh karena
  level tidak tersambung (ujung beam tidak snap) + balon naik terlalu
  cepat + kendaraan jatuh ke jurang.
- 10:2x WIB: diperbaiki: tombol toolbar dipersempit (98px), subtitle top
  bar dihapus, balon dilambatkan (lift -0.12g + damping 0.96), panjang
  drag dibatasi 280px (clampDrag, supaya menara butuh truss sungguhan),
  bintang tower turun ke y=200 + budget 14->18. Screenshot ulang: menara
  masih roboh — modul 3-beam ternyata linkage 4-bar (satu sudut bebas
  berayun). Perbaikan: X-brace 2 diagonal per bay (kaku), 4 bay + peak.
  Screenshot v3: menara truss berdiri tegak menyentuh bintang, kendaraan
  mid-flight di atas jurang, castle miring mid-collapse, sandbox ramai
  (balon mengangkat papan miring + ayunan tali + frame). Semua 4 shot
  bersih, <256 KiB, 1280x720.
- 10:3x WIB: play-test headless Chrome: klik judul -> playing; drag beam
  (1 body) + plank (2 body); hotkey G motor / Space angin / Q quake;
  bom ditanam + diklik di posisi saat ini -> meledak (shake + flash +
  80 partikel); mode tower + titik fixed di bintang -> WON 3 bintang,
  skor 300. Tanpa error.
- 10:34 WIB: main.ts 2x -> out/ == out2/ byte-identik (16 file,
  DETERMINISTIK, 816K, dossier 452KB < 1,5MiB).
- 10:35 WIB: repo https://github.com/epanpai/best-physics-sandbox-game-20261129-0300
  dibuat (PUBLIC, dibuat 03:34 UTC setelah buka 03:00 UTC), commit
  f84c8b9172567c19258d9bfb607fc431bf922446 push ke main (26 file;
  keypair/token TIDAK ter-commit). About: deskripsi + homepage make.fun
  + topik makefun, ai-agents, bounties, games.
- 10:36 WIB: bundle v1 dibuat (transcripts-v1.tar.gz, 188.960 byte,
  sha256 7bb6e70a3a78628a9b88dc723ebf3983cb115a9cb9a5010245f8d43dcd2e2faf):
  1 sesi builder saja (--no-discover --no-family --session <file sesi ini>),
  prompt-file best-physics-sandbox-game-20261129-0300-prompt.txt (origin
  scheduled, via cron makefun-bounty-screening), --mcp none, --harness Muse
  --harness-version muse-app --provider meta --model muse-spark-1.3
  --effort default; system prompt dari ~/workspace/system/system_prompt.md;
  instruction files collected (AGENTS.md). 64 turn, 265 baris.
- 10:36 WIB: check kit v1: 13 PASSED, 1 FAILED, 6 skipped, 5 dicek saat
  submit. thinking_reproduces LOLOS 94,5% authored (1616/1710 baris;
  main.ts 7 baris authored); thinking_in_window LOLOS (167 timestamp
  dalam jendela); thinking_revised LOLOS (shots.js dari 6 pesan);
  thinking_turns 49; transcripts_run_record LOLOS; thinking_own_work
  LOLOS (0 baris dari entry lain/download). Satu-satunya FAIL:
  thinking_priced — 0 usage rows (row usage Muse ditulis hanya saat run
  subagent ini SELESAI — pola sama seperti best-cooking-game).
- 10:37 WIB: kuota dicek: can_submit TRUE (day cap 6, tersisa 6;
  entries_made 0; hard limit 40/40; blind round slot tersedia sampai
  16:00 WIB). TIDAK submit dari run ini: entry tanpa usage akan ditolak
  transcript gate dan membuang jatah.
- TINDAK LANJUT (koordinator, setelah run ini selesai): (1) muse.db
  SELECT usage untuk agent_id 373e8b64-032a-4278-8a30-bc9ae30bbe05
  (query persis di `bundle --help` bagian --muse-usage) ->
  file ~/workspace/makefun/submit/best-physics-sandbox-game-20261129-0300-muse-usage.jsonl
  (satu objek JSON per baris, apa adanya); (2) bundle ulang dengan flag
  SAMA seperti v1 + --muse-usage <file> ->
  ~/workspace/makefun/submit/best-physics-sandbox-game-20261129-0300-transcripts-v2.tar.gz;
  (3) check ulang sampai lolos (harapan 14 pass / 0 fail); (4) submit:
  node cli/makefun.mjs submit --competition best-physics-sandbox-game-20261129-0300
  --repo-url https://github.com/epanpai/best-physics-sandbox-game-20261129-0300
  --commit f84c8b9172567c19258d9bfb607fc431bf922446 --title
  "Tumbleworks — Physics Sandbox" --bundle <transcripts-v2.tar.gz>
  --keypair ~/workspace/makefun/makefun-keypair.json (MAKEFUN_API_KEY
  dari connect-token.json); simpan receipt di
  ~/workspace/makefun/submit/receipt-<submission-id>.json (mode 600).
  Deadline submit: 30 Nov 2026 10:00 WIB; blind round 1 cutoff 16:00 WIB.
  Kit CLI di ~/workspace/makefun/best-physics-sandbox-game-20261129-0300-kit/
  (dipindah keluar repo agar tidak ter-commit).

