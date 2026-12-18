# Aturan Redesign Portofolio

## Lingkungan
- Selalu laporkan dalam Bahasa Indonesia.
- Aplikasi Next.js ada di web/, yang juga merupakan root git. Semua path di aturan ini relatif ke web/.
- Referensi desain di ../design-refs/ (awesome-design-md, design.md). Blender Skills ada di ~/.claude/skills (global).
- WSL, Node 20, tanpa sudo: jangan npm install -g (pakai npx), jangan npx skills add.
- Blender berjalan di Windows; MCP blender terhubung lewat localhost:9876 (mirrored networking) atau BLENDER_HOST.

## Lapisan data: DILARANG DIUBAH
- src/services/api.ts, src/lib/api-client.ts, src/lib/api-config.ts, src/lib/portfolio/**,
  src/lib/skill-icon-resolver.ts, src/lib/skill-icons.ts, src/lib/image-loader.ts,
  src/app/api/**, src/proxy.ts, .env*, next.config.ts (kecuali menambah remotePatterns gambar).
- Semua data tetap dari API https://api.farhanzulkarnainhrp.com lewat fungsi yang sudah ada:
  /api/skills, /api/experiences, /api/portofolios, /api/documents, /api/contact.
  Komponen baru hanya MENGONSUMSI tipe dan fungsi yang sama. Jangan hardcode data yang berasal dari API.
- Logika /auth/login, /auth/register (JWT via jose) dan /dashboard (redirect ke /admin/home,
  dijaga proxy.ts untuk role ADMIN) jangan diubah. Tampilan /auth boleh diselaraskan.

## Dashboard
- Didesain ulang ke Midnight Ocean atas permintaan pemilik (2026-12-18). Komponennya ada di
  src/components/admin/ dan CSS-nya di src/app/dashboard/admin.css.
- admin.css di-scope ke `.dashboard-root` (wrapper di src/app/dashboard/layout.tsx, display: contents)
  dan memakai primitif warna/font dari `:root` globals.css (--ocean-*, --mist-*, --blue-*, --amber-*,
  --stack-*); nama lama (--background, --card, --text, --muted, --primary…) tetap ada sebagai alias.
  Kosakata halaman: .admin-page-heading, .dash-panel, .dash-label/.dash-input, .button
  (.secondary/.cta/.danger), .icon-button, .dash-card, .dash-dropzone, .dash-table (lihat kepala admin.css).
  Aturan baru di globals.css tetap bisa "bocor" ke dashboard, dan utilitas Tailwind dashboard memakai
  tema default Tailwind. Jadi: jangan reset namespace tema default Tailwind (mis. `--color-*: initial`),
  dan setelah mengubah globals.css jalankan `npx playwright test tests/admin-visual.spec.ts`
  (baseline screenshot dashboard hanya berubah dengan sengaja).
- Modul bersama yang dipindah dari kinetic/ (kode Kinetic sudah dihapus di Fase 11):
  src/hooks/useCollection.ts, src/types/content.ts (Skill, Experience), src/lib/site.ts (profile),
  src/components/admin/{Modal,Confirmation,CollectionState,DashboardShell,ProjectGallery}.tsx.
  DashboardShell (dipakai /dashboard/user) adalah header + footer sederhana tanpa framer-motion.
  Di rute publik framer-motion (Motion for React) HANYA lewat `<LazyMotion strict>` + komponen `m`
  (MotionProvider; fitur domMax dimuat async), tidak pernah `motion.*` langsung.
- next.config.ts boleh diubah untuk redirects atas izin eksplisit (Fase 1.5: /about/* → /about#…).

## Lint
- Lint harus 0 error, tanpa pengecualian file aplikasi di eslint.config.mjs.

## Struktur halaman (Midnight Ocean, lihat DESIGN.md §5)
- Beranda satu halaman dengan anchor berurutan: Hero `#home` → About `#about` → Projects `#projects` →
  Journey `#journey` → Contact `#contact` → Footer. Navbar: Home, About, Projects, Journey, Contact, Hire Me.
- /about, /journey, /projects, /projects/[slug], /contact tetap ada sebagai HALAMAN MANDIRI yang lebih
  dalam dari section beranda (URL lama dan redirect 308 dipertahankan).
- Pertahankan: rute yang ada, metadata dan canonical tiap halaman, sitemap.ts, robots.ts,
  skip-to-content, command palette ⌘K, dan form kontak yang berfungsi.

## Desain
- DESIGN.md ("Midnight Ocean") adalah sumber kebenaran visual dan motion. Semua warna, font, spacing,
  radius, dan motion memakai token di src/app/globals.css. Tidak ada nilai hardcode.
- Situs publik dark-only (`.site-scheme` / `html:has(.site-frame)` → color-scheme dark). Toggle tema
  publik sudah dihapus; ThemeProvider tetap dipasang di root hanya demi dashboard.
- Kontras diukur dengan `node design/contrast.mjs` (harus exit 0). Teks muted tidak boleh di atas Elevated.
- Copywriting: bahasa Inggris profesional, kecuali saya minta lain. Jangan mengarang kredensial,
  klien, angka, atau tanggal.
- Situs publik TIDAK mengikuti prefers-reduced-motion dari OS (keputusan pemilik, 2026-12-09: Windows
  "Animation effects: off" mematikan seluruh cerita scroll). Gantinya pilihan situs "Reduce motion" di ⌘K
  (localStorage `site-motion`, ditulis sebagai `<html data-motion-tier="reduced">` sebelum paint; lihat
  src/lib/motion/config.ts). CSS loop memakai `:where(html:not([data-motion-tier="reduced"]))`, bukan media
  query; varian Tailwind `motion-safe:`/`motion-reduce:` sudah didefinisikan ulang. Dashboard tetap mengikuti
  OS. Test memakai storageState dari tests/motion-pref.ts. Animasi tidak boleh memperburuk LCP/CLS.
  Scroll: Lenis disinkronkan ke gsap.ticker (satu jam untuk Lenis, ScrollTrigger dan hero player),
  hanya untuk wheel; sentuhan, keyboard dan scrollbar tetap native; tidak dibuat sama sekali saat
  "Reduce motion" situs dipilih atau di perangkat tanpa mouse/trackpad (`(any-pointer: fine)`). Tidak ada CSS
  `scroll-behavior: smooth`; posisi anchor hanya dari `scroll-padding-top` di root (jangan tambah
  `scroll-margin-top` di section). Pin/sticky selektif:
  track hero dan indeks proyek desktop. Mesin: GSAP (scroll, timeline, SplitText; efek teks kombinasi ala React Bits dibangun di atas GSAP,
  tanpa anime.js), Motion for React
  (spring hover/press/layout), CSS (loop ambient, hanya transform/opacity). Registry animasi:
  src/lib/motion/registry.ts; dokumentasi: docs/MOTION_SYSTEM.md, docs/ANIMATION_GUIDELINES.md,
  docs/SECTION_ANIMATION_MAP.md.
- Komponen dasar di src/components/ui/, frame situs di src/components/site/.
- Sistem visual lama (Kinetic, Fz card, fly-through, entrance, accents, StackAnatomy, ThemedPicture,
  public/3d) sudah dihapus di Midnight Ocean Fase 01; jangan dihidupkan lagi.

## Hero sinematik (Blender)
- Scene: design/blender/office-hero.blend, DIBANGUN ULANG oleh design/hero/blender/build_scene.py
  (Blender 5.2.1 headless dari WSL, `design/hero/blender/run.sh`; Cycles CUDA, OptiX gagal di GTX 1650).
- Frame diekstrak dari satu master render oleh design/hero/extract-frames.mjs (homografi rotasi eksak;
  bukti PSNR terhadap render asli di docs/PORTFOLIO_REDESIGN_PROGRESS.md). Pipeline lengkap:
  design/hero/README.md. Render mentah disimpan di luar Git (../hero-render-work/).
- Jangan memakai generate_3d / generate_image / generate_video atau layanan berbayar lain tanpa izin saya.
- DILARANG membuat geometri 3D dengan three.js sebagai pengganti aset Blender.

## Alur kerja
- Kerja hanya di branch redesign/professional. Commit kecil per fase/section.
- Sebelum menghapus file lama, grep dulu semua import-nya.
- Setiap fase/sub-fase yang selesai DAN lolos npm run lint + npm run build + test yang relevan:
  langsung commit lalu `git push origin redesign/professional`, tanpa menunggu persetujuan.
- Push HANYA ke redesign/professional. Jangan pernah push/merge ke main, jangan force push.
- Kalau lint/build/test gagal: JANGAN push; laporkan kegagalannya.
- Setelah push: laporkan hash commit dan link preview deploy jika ada.
- Fase tanpa perubahan file tidak perlu commit/push.
- Test di akhir fase: `npm run test:fast` (semua test kecuali `@live`; tag `@legacy3d` sudah tidak ada). `npm run test:full`
  = semua + `@live`. `npm run test:live` hanya tests/live.spec.ts yang SENGAJA memakai API produksi.
- Tidak ada test di test:fast yang boleh menyentuh API produksi: server Next untuk test memakai
  `API_URL` ke tests/fixture-api.mjs (port 3190; skenario normal/empty/fail/extreme via
  POST /__scenario) dan `CONTENT_CACHE=off`; data browser dimock per test atau lewat /api/public → fixture.
- Halaman publik merender data di SERVER (src/lib/server/content.ts: fungsi api.ts + unstable_cache 300 dtk),
  dengan fallback "Try again" ke useCollection di browser (src/components/site/ServerCollection.tsx).
  Pola ini juga dipakai untuk /about, /journey, /projects di Fase 6.
- Playwright lokal butuh
  `export LD_LIBRARY_PATH=~/.local/pw-libs/root/usr/lib/x86_64-linux-gnu:~/.local/pw-libs/root/usr/lib/x86_64-linux-gnu/nss`.
- `npm run test:browsers` (Fase 12.6, tidak termasuk test:fast): fly-through di Chromium, Firefox, WebKit.
  Lokal butuh `PLAYWRIGHT_SKIP_VALIDATE_HOST_REQUIREMENTS=1 LD_LIBRARY_PATH=~/.local/pw-libs/root/usr/lib/x86_64-linux-gnu`
  (TANPA folder nss: Firefox memakai NSS bawaannya), `GST_PLUGIN_SYSTEM_PATH_1_0=<lib>/gstreamer-1.0` dan
  `GST_PLUGIN_SCANNER=<lib>/gstreamer1.0/gstreamer-1.0/gst-plugin-scanner` (H.264 di WebKit). Pustaka WPE
  ditautkan ke `~/.cache/ms-playwright/webkit-*/minibrowser-wpe/sys/lib` (daftar: ~/.local/pw-libs/wpe-symlinks.txt).
- Tetap BERHENTI dan tunggu persetujuan saya sebelum memulai fase berikutnya.

## Proses
- Jangan pernah menghentikan proses berdasarkan pola nama (pkill/killall/kill dengan filter). Hentikan HANYA
  proses yang kamu jalankan sendiri, berdasarkan PID yang kamu catat. Jangan sentuh proses proyek lain
  (mis. data-entry-web) atau dev server milik saya.
