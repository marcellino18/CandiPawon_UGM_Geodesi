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

  // Pembantu: foto disimpan di folder "foto".
  pembantu: [
    { nama: 'Abil Pilar Surastu', foto: 'foto/abil.jpg' },
    { nama: 'Bernadio Axel', foto: 'foto/bernadio.jpg' },
    { nama: 'Sadewa Fattahsatriya', foto: 'foto/sadewa.jpg' }
  ],
  terimaKasih: 'Terima kasih kepada pihak Museum dan Cagar Budaya Unit Warisan Dunia Borobudur.',

  // Nilai akurasi. Isi angkanya saja, misalnya '12' (satuan ikut di bawah).
  // Selama masih kosong (''), web menampilkan tanda "—".
  akurasi: {
    totalStation: { rmse3D: '0.0195', satuan: 'm' },
    pita: { horizontal: '0.0145', vertikal: '0.0145', satuan: 'm' }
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
  interior: 'model/interior.glb',

  // Kamera interior (di dalam bilik), satuan meter pada koordinat model.
  // y = tinggi mata (lantai bilik sekitar 1,70 m, jadi 3,20 = sekitar 1,5 m di atas lantai).
  // x dan z dikosongkan = otomatis di tengah ruangan.
  interiorKamera: { y: 3.2, fov: '100deg' },

  // Tiga bagian candi. Setiap bagian menjadi satu section dengan model 3D sendiri.
  // File model: taruh di folder "model". Kolom boleh dikosongkan, web menampilkan "—".
  bagian: {
    arupadatu: {
      nama: 'Arupadatu',
      model: 'model/bagian-arupadatu.glb',
      fisik: 'Atap',
      tinggi: 'dari 5,364 m sampai 11,609 m',
      dimensi: '6,245 × 6,251 × 6,245 m',
      material: 'Batu andesit',
      kondisi: 'Terawat dengan baik',
      makna: 'Arupadhatu merepresentasikan alam tertinggi atau alam tak berwujud (sphere of formlessness), tempat tercapainya kemurnian batin tertinggi tanpa keterikatan pada hawa nafsu maupun wujud jasmaniah. Pada puncak atapnya, struktur stupa melambangkan pencapaian kesempurnaan tertinggi serta penyatuan kesadaran menuju Nirwana.',
      ornamen: 'Berbeda dari Borobudur yang berteras melingkar, atap Candi Pawon berbentuk persegi bersusun yang dihiasi deretan dagoba (stupa) berukuran kecil pada masing-masing sisinya serta satu dagoba/stupa utama yang lebih besar di bagian puncak.',
      foto: []
    },
    rupadatu: {
      nama: 'Rupadatu',
      model: 'model/bagian-rupadatu.glb',
      fisik: 'Tubuh (termasuk bilik)',
      tinggi: 'dari 1,805 m sampai 5,364 m',
      dimensi: '6,240 × 7,718 × 3,557 m',
      material: 'Batu andesit',
      kondisi: 'Terawat dengan baik',
      makna: 'Rupadhatu merupakan alam antara atau alam berwujud (sphere of form) yang melambangkan tahapan transisi ketika manusia telah mulai membebaskan diri dari ikatan hawa nafsu duniawi, namun masih terikat oleh rupa dan bentuk. Dalam perjalanan spiritual menuju pencerahan, ranah ini mencerminkan disiplin batin dan pengamalan ajaran untuk menempuh jalan menuju kebuddhaan (mārga).',
      ornamen: 'Berbentuk bilik tunggal (cella) yang ramping dengan satu pintu masuk berhias Kala-Makara (kepala Kala tanpa rahang bawah di atas ambang pintu yang terhubung bingkai lengkung ke sepasang makara). Dinding luarnya memuat relief berupa pohon kehidupan Kalpataru yang tumbuh dari jambangan dan diapit pundi-pundi serta sepasang Kinnara-Kinnari (makhluk setengah manusia setengah burung), ditambah dua jendela ventilasi kecil dengan pahatan kumuda di antaranya.',
      foto: []
    },
    kamadatu: {
      nama: 'Kamadatu',
      model: 'model/bagian-kamadatu.glb',
      fisik: 'Kaki (batur dan tangga)',
      tinggi: 'dari 0,000 m sampai 1,805 m',
      dimensi: '9,529 × 11,864 × 1,703 m',
      material: 'Batu andesit',
      kondisi: 'Terawat dengan baik',
      makna: 'Kamadhatu melambangkan ranah terbawah dalam kosmologi Buddhis, yakni alam nafsu (sphere of desire) tempat manusia masih terikat oleh hasrat duniawi dan hukum sebab-akibat (karma). Bagian ini merepresentasikan fondasi eksistensi dunia fana yang harus dilampaui sebelum mencapai kesucian spiritual.',
      ornamen: 'Berupa batur setinggi sekitar 1,7 m yang menopang keseluruhan bangunan dengan tangga masuk dan pipi tangga berhias sepasang makara. Terdapat relief Kalpataru di sisi panil kanan tangga candi.',
      foto: []
    }
  },

  // Referensi halaman (format APA). Yang paling atas tampil paling atas.
  referensiBagian: [
    'Sedyawati, E., Santiko, H., Djafar, H., Maulana, R., Ramelan, W. D. S., & Ashari, C. (2013). Candi Indonesia: Seri Jawa. Direktorat Pelestarian Cagar Budaya dan Permuseuman.',
    'Brata, E. A. (2019). Mendut and Pawon temples tourism development model in Magelang Regency. Efficient: Indonesian Journal of Development Economics.',
    'Harriyadi, & Munandar, A. A. (2026). Tiga candi era Rakai Panangkaran: Interpretasi konsep Tantrayāna berdasarkan prasasti dan mitologi Bodhisattva. AMERTA: Jurnal Penelitian dan Pengembangan Arkeologi.',
    'Hidayati, N., & Arfinanti, N. (2025). Eksplorasi etnomatematika konsep geometri pada bangunan Candi Pawon. Polynom: Journal in Mathematics Education.',
    'Mulyadi, K., Widiastuti, S., & Suryadjaja, R. (2026). Analisis nilai spiritual budaya terhadap tata letak candi pada sumbu aksis budaya Borobudur, Pawon, dan Mendut.',
    'Rosalinda, H., Amzy, N., & Limbong, E. G. (2024). Perbandingan visualisasi motif Kalpataru pada berbagai candi peninggalan Mataram Kuno abad 8–10 Masehi.',
    'Suhartono, Y. (t.t.). Pelestarian sumber daya arkeologi dalam konteks keruangan di kawasan Borobudur (Studi kasus Candi Borobudur, Mendut dan Pawon). Balai Konservasi Peninggalan Borobudur.'
  ]
};
