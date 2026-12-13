/**
 * Malay summaries, duties, and examples for the official scopes.
 * Kept separate from scopes.ts so the English data stays untouched.
 */
export type ScopeMs = {
  summary: string;
  tasks: string[];
  examples: string[];
};

export const SCOPE_MS: Record<string, ScopeMs> = {
  "president": {
    summary: "Ketua persatuan, pemimpin keseluruhan dan wakil rasmi.",
    tasks: [
      "Memimpin dan mengetuai Persatuan STEM.",
      "Merancang serta menyelaras aktiviti persatuan.",
      "Memastikan setiap EXCO menjalankan tugas dengan baik.",
      "Mempengerusikan mesyuarat dan membuat keputusan bersama AJK.",
      "Menjadi wakil rasmi persatuan dalam urusan universiti.",
    ],
    examples: ["Keputusan hala tuju persatuan", "Wakil persatuan di majlis universiti"],
  },
  "deputy-president": {
    summary: "Bantu Pengerusi, memangku tugas dan pantau pelaksanaan EXCO.",
    tasks: [
      "Membantu Pengerusi mengurus dan mentadbir persatuan.",
      "Memangku tugas Pengerusi apabila diperlukan.",
      "Memantau pelaksanaan program dan aktiviti EXCO.",
      "Memastikan setiap biro menjalankan tanggungjawab mengikut perancangan.",
      "Membantu menyelesaikan isu dan memastikan kelancaran gerak kerja.",
    ],
    examples: ["Pantau status program setiap EXCO", "Selesaikan kekeliruan antara biro"],
  },
  "secretary": {
    summary: "Minit mesyuarat, surat-menyurat dan rekod rasmi persatuan.",
    tasks: [
      "Mencatat dan menyediakan minit mesyuarat.",
      "Mengurus surat-menyurat dan dokumen persatuan.",
      "Menyediakan laporan aktiviti dan rekod persatuan.",
      "Memastikan maklumat pentadbiran dikemas kini.",
    ],
    examples: ["Minit mesyuarat", "Surat jemputan dan kebenaran", "Rekod keahlian"],
  },
  "assistant-secretary": {
    summary: "Bantu Setiausaha, ambil alih tugas dan susun dokumen.",
    tasks: [
      "Membantu Setiausaha mengurus urusan pentadbiran.",
      "Mengambil alih tugas Setiausaha apabila diperlukan.",
      "Membantu menyediakan minit mesyuarat dan laporan.",
      "Memastikan rekod dan dokumen persatuan tersusun.",
    ],
    examples: ["Bantu siapkan minit", "Susun fail program"],
  },
  "treasurer": {
    summary: "Kewangan persatuan: kutipan, perbelanjaan dan laporan.",
    tasks: [
      "Mengurus kutipan dan perbelanjaan kewangan persatuan.",
      "Merekod setiap transaksi kewangan.",
      "Menyediakan laporan kewangan.",
      "Memastikan penggunaan wang persatuan teratur dan telus.",
    ],
    examples: ["Bajet program", "Tuntutan resit", "Kutipan yuran"],
  },
  "exco-programs-activities": {
    summary: "Rancang dan laksana program, atur cara serta penilaian program.",
    tasks: [
      "Merancang, menyelaras dan melaksanakan program serta aktiviti persatuan.",
      "Menguruskan atur cara, logistik dan perjalanan program.",
      "Menilai keberkesanan program dan menyediakan laporan.",
    ],
    examples: ["Cadangan program tahunan", "Kertas kerja aktiviti", "Atur cara majlis"],
  },
  "exco-multimedia-creativity": {
    summary: "Bahan visual: poster, video, infografik dan arkib digital.",
    tasks: [
      "Menghasilkan bahan multimedia (poster, video, infografik) untuk program persatuan.",
      "Menyokong kreativiti dan identiti visual persatuan.",
      "Mendokumentasikan aktiviti dan mengurus arkib digital persatuan.",
    ],
    examples: ["Poster program", "Video montaj", "Infografik media sosial"],
  },
  "exco-media-publicity": {
    summary: "Hebahan, promosi dan liputan di media sosial serta saluran rasmi.",
    tasks: [
      "Menghebahkan maklumat program dan aktiviti persatuan melalui media sosial serta saluran rasmi.",
      "Mengurus publikasi, hebahan dan promosi program.",
      "Menyediakan konten, kenyataan media dan liputan aktiviti.",
    ],
    examples: ["Hebahan di Instagram dan WhatsApp", "Liputan program", "Kenyataan media"],
  },
  "exco-entrepreneurship": {
    summary: "Program jualan, gerai dan pendedahan perniagaan ahli.",
    tasks: [
      "Merancang dan melaksanakan program keusahawanan pelajar.",
      "Memberi pendedahan, latihan dan peluang perniagaan (contoh: gerai, jualan, kolaborasi).",
      "Memupuk minat dan kemahiran keusahawanan dalam kalangan ahli.",
      "Menjalin kerjasama dengan unit, pihak luar dan usahawan bagi menyokong aktiviti persatuan.",
    ],
    examples: ["Gerai jualan", "Program usahawan muda", "Kolaborasi dengan peniaga luar"],
  },
  "exco-corporate-protocol": {
    summary: "Urusan rasmi, penajaan, protokol majlis dan imej persatuan.",
    tasks: [
      "Mengurus hubungan dan jaringan kerjasama dengan pihak dalaman dan luar.",
      "Menyelaras urusan rasmi, jemputan dan penajaan program.",
      "Mengurus protokol majlis (susunan atur cara, kehadiran tetamu, penyambutan).",
      "Memastikan imej dan reputasi persatuan sentiasa profesional.",
    ],
    examples: ["Surat penajaan", "Protokol majlis perasmian", "Penyambutan tetamu VIP"],
  },
  "exco-relations-networking": {
    summary: "Kerjasama strategik, komunikasi rasmi dan peluang kolaborasi.",
    tasks: [
      "Membangun dan mengurus jaringan kerjasama strategik dengan pihak dalaman dan luar (universiti, industri, komuniti, agensi).",
      "Mengurus komunikasi dan hubungan rasmi persatuan.",
      "Mengenal pasti peluang kolaborasi, tajaan dan sokongan program.",
      "Memupuk hubungan baik bagi memperluas manfaat dan peluang kepada ahli persatuan.",
    ],
    examples: ["Kolaborasi dengan kelab lain", "Hubungan dengan industri", "Rangkaian alumni"],
  },
  "exco-operations-logistics": {
    summary: "Peralatan, technical setup dan sistem digital operasi persatuan.",
    tasks: [
      "Mengurus keperluan operasi dan logistik bagi semua program dan aktiviti persatuan.",
      "Menyediakan, menyelaras dan memastikan peralatan, bahan serta kemudahan mencukupi.",
      "Membangun dan menyelia sistem digital persatuan (contoh: sistem pendaftaran program, laman web ringkas, technical setup).",
      "Mengurus susun atur tempat, pemasangan dan pemulihan selepas program.",
      "Memastikan keselamatan, kelancaran dan keberkesanan operasi sepanjang aktiviti.",
    ],
    examples: ["Bina sistem pendaftaran program", "Setup khemah, meja dan PA sistem", "Susun atur dewan"],
  },
};
