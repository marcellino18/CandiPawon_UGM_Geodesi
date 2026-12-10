/* ============================================================
   PENGATURAN ISI WEB (edit file ini saja, tidak perlu ubah kode lain)
   ============================================================ */
window.SITE = {

  // Pengali hasil ukur. Biarkan 1 kalau model SketchUp sudah berskala asli (meter).
  // Contoh: kalau hasil ukur di web 2% lebih kecil dari ukuran lapangan, isi 1.02
  skalaUkur: 1,

  // Foto profil pembuat: simpan file di folder "foto" dengan nama profil.jpg
  // (boleh juga profil.png / profil.webp, lalu ubah nama di bawah)
  pembuat: {
    nama: 'Mario Marcellino',
    foto: 'foto/profil.jpg'
  },

  // Nilai akurasi. Isi angkanya saja, misalnya '12' (satuan ikut di bawah).
  // Selama masih kosong (''), web menampilkan tanda "—".
  akurasi: {
    totalStation: { rmse3D: '', satuan: 'mm' },
    pita: { horizontal: '', vertikal: '', satuan: 'mm' }
  },

  // Lokasi
  maps: {
    link: 'https://maps.app.goo.gl/9mHMTqoHQZkLXtHi9',
    pencarian: 'Candi Pawon, Magelang'   // dipakai untuk pratinjau peta di halaman
  },

  // Foto lapangan: taruh file di folder "foto-lapangan" dengan nama 1.jpg, 2.jpg, 3.jpg, dst.
  // Web mendeteksinya otomatis sampai nomor yang tidak ada. Kalau mau nama/keterangan sendiri,
  // isi daftar di bawah, contoh: { file: 'foto-lapangan/pengukuran.jpg', ket: 'Pengukuran total station' }
  fotoLapangan: [],

  // Point cloud: simpan file .las di folder "pointcloud" dengan nama ini.
  // File yang terlalu besar untuk GitHub (>100 MB) tetap bisa dibuka lewat tombol "Buka file .las".
  pointCloud: 'pointcloud/candi-pawon.las',

  // Model interior (hasil ekspor SketchUp, format GLB)
  interior: 'model/interior.glb'
};
