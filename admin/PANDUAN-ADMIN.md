# Panduan Admin Panel PPUQHM

## Buat token (sekali saja, diulang kalau token kedaluwarsa)

1. Login GitHub dengan akun `ppuq-hasyim-muzadi`.
2. Buka https://github.com/settings/personal-access-tokens/new
3. Isi:
   - **Token name:** Admin Panel
   - **Expiration:** pilih masa berlaku, misalnya 1 tahun
   - **Repository access:** Only select repositories, lalu pilih `pesantren-website`
   - **Permissions → Repository permissions → Contents:** Read and write
4. Klik **Generate token**, lalu salin tokennya.

Token itu seperti password. Jangan dikirim lewat chat atau disimpan di file website.

## Login

1. Buka https://santripapua.com/admin/
2. Klik **Sign In Using Access Token**, lalu tempel token.

Browser akan mengingat token itu. Jangan login di komputer umum.

## Tambah berita

1. Buka **Berita Pesantren**, lalu buat berita baru.
2. Isi judul, kategori, tanggal, foto, deskripsi singkat, dan isi artikel.
3. Simpan. Berita tayang di website dalam beberapa menit.

Foto otomatis dikecilkan saat diupload. Berita lama (berita-1 sampai berita-7)
dibuat manual, jadi tidak muncul di panel.

## Kalau berita tidak muncul

Cek https://github.com/ppuq-hasyim-muzadi/pesantren-website/actions
Tanda merah berarti pembuatan halaman gagal. Klik untuk melihat pesannya.
