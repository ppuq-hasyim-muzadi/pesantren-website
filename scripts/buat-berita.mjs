// Mengubah berita dari admin panel (_berita/*.md) menjadi halaman HTML,
// lalu memperbarui daftar di index.html, berita.html, dan sitemap.xml.
// Dijalankan otomatis oleh .github/workflows/berita.yml
import { readFileSync, writeFileSync, readdirSync, existsSync, unlinkSync } from 'node:fs';
import { marked } from 'marked';
import { load } from 'js-yaml';

const SITE = 'https://santripapua.com';
const TANDA = '<!-- DIBUAT OTOMATIS';
const FOTO_CADANGAN = '/sampul-pondok.jpg';

const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const src = (p) => esc(/^https?:/.test(p) ? p : encodeURI(decodeURI('/' + p.replace(/^\/+/, ''))));
const absolut = (p) => (/^https?:/.test(p) ? p : SITE + encodeURI(decodeURI('/' + p.replace(/^\/+/, ''))));

const berita = [];
for (const file of readdirSync('_berita').filter((f) => f.endsWith('.md'))) {
  const m = readFileSync(`_berita/${file}`, 'utf8').match(/^\uFEFF?---\r?\n([\s\S]*?)\r?\n---[ \t]*(?:\r?\n([\s\S]*))?$/);
  if (!m) throw new Error(`Format berita tidak dikenali: ${file}`);
  const d = load(m[1]);
  const t = d.tanggal instanceof Date ? d.tanggal.toISOString() : String(d.tanggal ?? '');
  const tgl = t.slice(0, 10);
  if (!d.title || !/^\d{4}-\d{2}-\d{2}$/.test(tgl)) throw new Error(`Judul/tanggal belum benar: ${file}`);
  const slug = file.slice(0, -3).normalize('NFKD').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  berita.push({ ...d, tgl, isi: m[2] ?? '', halaman: `berita-${slug}` });
}
berita.sort((a, b) => b.tgl.localeCompare(a.tgl) || a.halaman.localeCompare(b.halaman));

const buatanOtomatis = (f) => readFileSync(f, 'utf8').slice(0, 200).includes(TANDA);
const dipakai = new Set();
for (const b of berita) {
  const f = `${b.halaman}.html`;
  if (dipakai.has(f) || (existsSync(f) && !buatanOtomatis(f))) throw new Error(`Nama halaman bentrok: ${f}`);
  dipakai.add(f);
}

const tanggalID = (tgl) => new Intl.DateTimeFormat('id-ID', { dateStyle: 'full', timeZone: 'UTC' }).format(new Date(tgl));
const template = readFileSync('scripts/template-berita.html', 'utf8');

for (const b of berita) {
  const url = `${SITE}/${b.halaman}`;
  const gambar = absolut(b.foto_utama || FOTO_CADANGAN);
  const galeri = (b.galeri ?? []).filter((g) => g?.image);
  const isi = {
    judul: esc(b.title),
    subjudul: b.subjudul ? `\n  <p class="article-sub">${esc(b.subjudul)}</p>` : '',
    deskripsi: esc(b.deskripsi),
    url,
    gambar_url: esc(gambar),
    kategori: esc(b.kategori),
    tanggal: tanggalID(b.tgl),
    lokasi: b.lokasi ? `\n    <span>•</span>\n    <span>📍 ${esc(b.lokasi)}</span>` : '',
    foto_utama: b.foto_utama
      ? `<div class="article-img-wrap">\n  <img src="${src(b.foto_utama)}" alt="${esc(b.title)}" class="article-img">\n</div>`
      : '',
    isi: marked.parse(b.isi),
    galeri: galeri.length
      ? `<div class="gallery-section">\n  <div class="container">\n    <div class="gallery-head"><h2>Galeri Foto</h2></div>\n    <div class="gallery-grid">\n${galeri
          .map((g) => `      <div class="gallery-item"><img src="${src(g.image)}" alt="${esc(g.caption || b.title)}" loading="lazy"></div>`)
          .join('\n')}\n    </div>\n  </div>\n</div>`
      : '',
    jsonld: JSON.stringify({
      '@context': 'https://schema.org',
      '@type': 'NewsArticle',
      headline: b.title,
      description: b.deskripsi,
      image: gambar,
      datePublished: `${b.tgl}T08:00:00+09:00`,
      author: { '@type': 'Organization', name: 'Redaksi PPUQHM', url: `${SITE}/` },
      publisher: {
        '@type': 'Organization',
        name: "Pondok Pesantren Ulumul Qur'an Hasyim Muzadi",
        url: `${SITE}/`,
        logo: { '@type': 'ImageObject', url: `${SITE}/logo%20pesantren.jpg` },
      },
      mainEntityOfPage: { '@type': 'WebPage', '@id': url },
    }).replace(/</g, '\\u003c'),
  };
  writeFileSync(`${b.halaman}.html`, template.replace(/\{\{(\w+)\}\}/g, (_, k) => isi[k]));
}

// Hapus halaman yang beritanya sudah dihapus dari admin panel
for (const f of readdirSync('.').filter((f) => /^berita-.*\.html$/.test(f))) {
  if (!dipakai.has(f) && buatanOtomatis(f)) unlinkSync(f);
}

const kartu = (k) => (b) => `    <a href="${b.halaman}.html" class="${k}-card">
      <div class="${k}-img" style="padding:0"><img src="${src(b.foto_utama || FOTO_CADANGAN)}" alt="${esc(b.title)}" style="width:100%;height:100%;object-fit:cover"></div>
      <div class="${k}-body">
        <p class="${k}-cat">${esc(b.kategori)}</p>
        <h3 class="${k}-title">${esc(b.title)}</h3>
        <p class="${k}-date">${tanggalID(b.tgl)}</p>
        <p class="${k}-desc">${esc(b.deskripsi)}</p>
      </div>
    </a>`;

function isiBagian(file, baris) {
  const lama = readFileSync(file, 'utf8');
  const nl = lama.includes('\r\n') ? '\r\n' : '\n';
  const pola = /(<!-- BERITA-ADMIN:MULAI -->)[\s\S]*?(<!-- BERITA-ADMIN:SELESAI -->)/;
  if (!pola.test(lama)) throw new Error(`Penanda BERITA-ADMIN hilang di ${file}`);
  const teks = baris.map((b) => b + '\n').join('').replace(/\r?\n/g, nl);
  writeFileSync(file, lama.replace(pola, (_, a, z) => a + nl + teks + z));
}
isiBagian('index.html', berita.slice(0, 3).map(kartu('news')));
isiBagian('berita.html', berita.map(kartu('berita')));
isiBagian('sitemap.xml', berita.map((b) => `  <url>
    <loc>${SITE}/${b.halaman}</loc>
    <lastmod>${b.tgl}</lastmod>
    <changefreq>monthly</changefreq>
    <priority>0.8</priority>
  </url>`));
console.log(`${berita.length} berita diproses`);
