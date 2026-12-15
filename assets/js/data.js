/*
 * Corporate Policy dashboard — data file.
 *
 * Everything the dashboard shows comes from this one object, so HR can update
 * the page by editing this file only (no build step). Dates are ISO (YYYY-MM-DD).
 *
 * Text in two languages
 * ---------------------
 * Any text value can be a plain string, or an object with one entry per
 * language code, for example:
 *     title: { id: "SOP Perjalanan Dinas", en: "Business Travel SOP" }
 * The page shows the reader's language and falls back to English, then to the
 * first value it finds. A plain string is shown as-is in every language.
 * For document titles, put the official title under `id` (the legal wording)
 * and a translation under `en`; the policy page shows both.
 *
 * Policy development and internal regulation rows are SAMPLE data.
 * External regulations are real Indonesian regulations; their requirement,
 * concern and fulfillment notes are illustrative examples.
 */
window.CP_DATA = {
  meta: {
    asOf: "2026-12-09",
    period: { en: "Q4 2026", id: "K4 2026" },
    org: "Emtek Group · HR"
  },

  /* Demo accounts -------------------------------------------------------- */
  // There is no real sign-in yet. These sample people can be picked from the
  // profile menu (top right) to see the page as HR or as an employee.
  // role: "hr" sees everything; "employee" sees published policies only.
  demoUsers: [
    { id: "hr-admin", initials: "HA", role: "hr",
      name: { en: "HR Admin", id: "Admin HR" },
      title: { en: "HR department", id: "Departemen HR" } },
    { id: "hr-officer", initials: "DL", role: "hr", name: "Dewi Lestari",
      title: { en: "Policy officer · HR", id: "Staf kebijakan · HR" } },
    { id: "employee", initials: "BS", role: "employee", name: "Budi Santoso",
      title: { en: "Employee · Finance", id: "Karyawan · Keuangan" } }
  ],

  /* A. Policy development ------------------------------------------------ */
  // Stage order is fixed: index 0 = Drafted … 4 = Publication. Keep five.
  stages: [
    { en: "Drafted", id: "Draf" },
    { en: "Initial Review", id: "Tinjauan Awal" },
    { en: "In Progress", id: "Dalam Proses" },
    { en: "Final Approval", id: "Persetujuan Akhir" },
    { en: "Publication", id: "Publikasi" }
  ],

  // Documents per stage across 2026 (aggregate; the table below lists recent ones).
  stageCounts: [3, 2, 4, 2, 6],

  // Average days from first draft to publication, by month (lower is better).
  // month is YYYY-MM; the page writes the month name in the reader's language.
  timeToClose: [
    { month: "2026-07", days: 34 },
    { month: "2026-08", days: 31 },
    { month: "2026-09", days: 29 },
    { month: "2026-10", days: 25 },
    { month: "2026-11", days: 23 },
    { month: "2026-12", days: 21 }
  ],

  // stage: 0–4 (see `stages`). status: Pending · Approved · Declined.
  // history: when the document reached each stage (optional, oldest first).
  policies: [
    {
      id: "PD-2026-017", type: "Policy", fn: "HR", stage: 3, status: "Pending", pic: "Sri", updated: "2026-12-08",
      title: { id: "Kebijakan Kerja Hybrid", en: "Hybrid Work Policy" },
      pillar: "governance-strategy", version: "1.0",
      summary: {
        en: "Sets who can work from home, for how many days a week, and how teams agree on shared office days. Covers equipment, working hours and data security at home.",
        id: "Mengatur siapa yang dapat bekerja dari rumah, berapa hari per minggu, dan cara tim menyepakati hari bersama di kantor. Mencakup perangkat kerja, jam kerja, dan keamanan data di rumah."
      },
      related: ["PP-35-2021", "POL/03/IT"],
      history: [
        { date: "2026-09-15", stage: 0, by: "Sri" },
        { date: "2026-10-06", stage: 1, by: "Legal" },
        { date: "2026-10-28", stage: 2, by: "Sri" },
        { date: "2026-12-08", stage: 3, by: "Sri" }
      ]
    },
    {
      id: "PD-2026-016", type: "SOP", fn: "HR", stage: 3, status: "Pending", pic: "Sri", updated: "2026-12-08",
      title: { id: "SOP Lembur & Kompensasi", en: "Overtime & Compensation SOP" },
      pillar: "governance-strategy", version: "2.0",
      summary: {
        en: "How overtime is requested, approved and paid, including the daily and weekly limits and the pay rates set by regulation.",
        id: "Cara pengajuan, persetujuan, dan pembayaran lembur, termasuk batas harian dan mingguan serta tarif upah lembur sesuai regulasi."
      },
      related: ["PP-35-2021"],
      history: [
        { date: "2026-08-20", stage: 0, by: "Sri" },
        { date: "2026-09-10", stage: 1, by: "Finance" },
        { date: "2026-11-02", stage: 2, by: "Sri" },
        { date: "2026-12-08", stage: 3, by: "Sri" }
      ]
    },
    {
      id: "PD-2026-012", type: "SOP", fn: "Finance", stage: 4, status: "Approved", pic: "Radit", updated: "2026-10-23",
      title: { id: "SOP Perjalanan Dinas", en: "Business Travel SOP" },
      pillar: "digitalization", version: "3.0",
      summary: {
        en: "Booking, approval and settlement of business trips, with daily allowances by grade and the e-form used for advances.",
        id: "Pemesanan, persetujuan, dan penyelesaian perjalanan dinas, dengan uang harian per golongan dan e-form untuk uang muka."
      },
      related: ["SOP/04/FIN"],
      history: [
        { date: "2026-07-01", stage: 0, by: "Radit" },
        { date: "2026-07-22", stage: 1, by: "HR" },
        { date: "2026-08-14", stage: 2, by: "Radit" },
        { date: "2026-10-02", stage: 3, by: "Radit" },
        { date: "2026-10-23", stage: 4, by: "Corporate Policy" }
      ]
    },
    {
      id: "PD-2026-004", type: "SOP", fn: "HR", stage: 1, status: "Declined", pic: "", updated: "2026-03-03",
      title: { id: "SOP Pengajuan Cuti", en: "Leave Request SOP" },
      pillar: "governance-strategy", version: "0.1",
      summary: {
        en: "Proposed a new leave request flow. Declined at initial review because the existing work instruction already covers it.",
        id: "Usulan alur pengajuan cuti baru. Ditolak pada tinjauan awal karena sudah dicakup oleh instruksi kerja yang ada."
      },
      history: [
        { date: "2026-02-10", stage: 0, by: "HR" },
        { date: "2026-03-03", stage: 1, by: "Legal", declined: true }
      ]
    },
    {
      id: "PD-2026-001", type: "SOP", fn: "HR", stage: 4, status: "Approved", pic: "Pieter", updated: "2026-01-09",
      title: { id: "SOP Onboarding Karyawan", en: "Employee Onboarding SOP" },
      pillar: "awareness-program", version: "2.1",
      summary: {
        en: "The first 30 days for a new employee: accounts, equipment, mandatory policy briefings and the buddy programme.",
        id: "30 hari pertama karyawan baru: akun, perangkat, sosialisasi kebijakan wajib, dan program buddy."
      },
      related: ["SOP/01/HRD", "POL/01/HRD"],
      history: [
        { date: "2025-11-03", stage: 0, by: "Pieter" },
        { date: "2025-11-17", stage: 1, by: "HR" },
        { date: "2025-12-01", stage: 2, by: "Pieter" },
        { date: "2025-12-19", stage: 3, by: "Pieter" },
        { date: "2026-01-09", stage: 4, by: "Corporate Policy" }
      ]
    }
  ],

  /* B. External regulation ------------------------------------------------ */
  // group drives the filter chips: OJK · BI · Kementerian · Other
  // status: Fulfilled · In progress · Monitoring
  regulations: [
    {
      id: "POJK-11-2022", institution: "OJK", group: "OJK",
      number: "POJK No. 11/POJK.03/2022",
      title: { id: "Penyelenggaraan Teknologi Informasi oleh Bank Umum", en: "Use of Information Technology by Commercial Banks" },
      effective: "2022-10-07",
      requirement: { id: "Pusat data & DRC wajib di wilayah Indonesia", en: "Data centre and DRC must be located in Indonesia" },
      concern: { id: "Kesiapan arsitektur cloud sekunder dan audit sistem berkala", en: "Readiness of the secondary cloud setup and regular system audits" },
      fulfillment: { id: "Sertifikasi ISO/IEC 27001 pusat data", en: "ISO/IEC 27001 certification of the data centre" },
      status: "In progress"
    },
    {
      id: "PBI-23-6-2021", institution: "Bank Indonesia", group: "BI",
      number: "PBI No. 23/6/PBI/2021",
      title: { id: "Penyedia Jasa Pembayaran", en: "Payment Service Providers" },
      effective: "2021-07-01",
      requirement: { id: "Implementasi standar nasional open API pembayaran (SNAP)", en: "Adopt the national open API payment standard (SNAP)" },
      concern: { id: "Kompatibilitas enkripsi dan latency API mitra pihak ketiga", en: "Encryption compatibility and API latency of third-party partners" },
      fulfillment: { id: "Uji modul sandbox SNAP", en: "SNAP sandbox module testing" },
      status: "In progress"
    },
    {
      id: "PMK-136-2023", institution: "Kemenkeu", group: "Kementerian",
      number: "PMK No. 136/PMK.03/2023",
      title: { id: "NIK sebagai NPWP (format 16 digit)", en: "National ID number as tax ID (16-digit format)" },
      effective: "2023-12-12",
      requirement: { id: "Pemadanan NIK 16 digit untuk pemotongan pajak dan modul payroll", en: "Match 16-digit NIK for tax withholding and the payroll module" },
      concern: { id: "Data vendor dan karyawan lama belum sinkron dengan Dukcapil", en: "Older vendor and employee records are not yet matched with Dukcapil" },
      fulfillment: { id: "Pembaruan skema database payroll", en: "Payroll database schema update" },
      status: "Fulfilled"
    },
    {
      id: "PP-35-2021", institution: "Pemerintah RI", group: "Other",
      number: "PP No. 35 Tahun 2021",
      title: { id: "PKWT, Alih Daya, Waktu Kerja dan Waktu Istirahat, dan PHK", en: "Fixed-term contracts, outsourcing, working and rest hours, and termination" },
      effective: "2021-02-02",
      requirement: { id: "Batas PKWT maksimal 5 tahun dan uang kompensasi", en: "Fixed-term contracts capped at 5 years, with compensation pay" },
      concern: { id: "Kontrak PKWT yang mendekati batas waktu", en: "Fixed-term contracts close to the limit" },
      fulfillment: { id: "Review kontrak kuartalan", en: "Quarterly contract review" },
      status: "Monitoring"
    },
    {
      id: "UU-27-2022", institution: "DPR RI & Presiden", group: "Other",
      number: "UU No. 27 Tahun 2022",
      title: { id: "Pelindungan Data Pribadi", en: "Personal Data Protection" },
      effective: "2022-10-17",
      requirement: { id: "Dasar pemrosesan data pribadi karyawan dan penunjukan DPO", en: "Legal basis for processing employee data, and a named DPO" },
      concern: { id: "Persetujuan data pelamar pada proses rekrutmen", en: "Applicant consent during recruitment" },
      fulfillment: { id: "Kebijakan privasi karyawan", en: "Employee privacy policy" },
      status: "Fulfilled"
    }
  ],

  /* C. Internal regulation ------------------------------------------------ */
  // status: Approved (published) · Under review · Draft
  // reviewDue: when the document must be reviewed again (optional).
  // history event: created · revised · reviewed · approved · published
  internal: [
    {
      id: "WI/07/HRD", type: "WI", dept: "HR", issued: "2026-12-02", status: "Approved", pic: "Joe",
      title: { id: "Instruksi Kerja Pengajuan Klaim Medis", en: "Work Instruction: Submitting Medical Claims" },
      version: "1.2", effective: "2026-12-02", reviewDue: "2027-06-02", pillar: "digitalization",
      summary: {
        en: "Step by step: collecting receipts, filling the medical claim e-form, and the documents the insurer needs. Claims are paid within 14 working days.",
        id: "Langkah demi langkah: mengumpulkan kuitansi, mengisi e-form klaim medis, dan dokumen yang diperlukan asuransi. Klaim dibayar dalam 14 hari kerja."
      },
      history: [
        { date: "2026-10-01", event: "created", by: "Joe" },
        { date: "2026-11-18", event: "reviewed", by: "Finance" },
        { date: "2026-12-02", event: "published", by: "Corporate Policy" }
      ]
    },
    {
      id: "MEMO/05/HRD", type: "Memo", dept: "HR", issued: "2026-11-28", status: "Approved", pic: "Joe",
      title: { id: "Memo Jadwal Kerja Libur Akhir Tahun 2026", en: "Memo: Year-End Holiday Work Schedule 2026" },
      version: "1.0", effective: "2026-12-22", pillar: "awareness-program",
      summary: {
        en: "Office closure dates for the year-end holidays, the skeleton crew rota and how to request leave for the bridge days.",
        id: "Tanggal libur kantor akhir tahun, jadwal piket, dan cara mengajukan cuti untuk hari kejepit."
      }
    },
    {
      id: "POL/02/IT", type: "Policy", dept: "IT", issued: "2026-11-12", status: "Under review", pic: "Dean",
      title: { id: "Kebijakan Keamanan Informasi dan Manajemen Akses", en: "Information Security and Access Management Policy" },
      version: "2.0", pillar: "governance-strategy",
      summary: {
        en: "Who gets access to which systems, how access is approved and removed, password and MFA rules, and how security incidents are reported.",
        id: "Siapa yang mendapat akses ke sistem apa, cara akses disetujui dan dicabut, aturan kata sandi dan MFA, serta cara melaporkan insiden keamanan."
      },
      related: ["POJK-11-2022", "UU-27-2022", "WI/02/IT"],
      history: [
        { date: "2026-09-30", event: "revised", by: "Dean" },
        { date: "2026-11-12", event: "reviewed", by: "Legal" }
      ]
    },
    {
      id: "SOP/01/HRD", type: "SOP", dept: "HR", issued: "2026-10-20", status: "Approved", pic: "Joe",
      title: { id: "Prosedur Rekrutmen dan Seleksi Karyawan", en: "Employee Recruitment and Selection Procedure" },
      version: "3.0", effective: "2026-11-01", reviewDue: "2027-10-20", pillar: "governance-strategy",
      summary: {
        en: "From job requisition to offer letter: approvals, interview panels, background checks and how applicant data is handled.",
        id: "Dari permintaan tenaga kerja hingga surat penawaran: persetujuan, panel wawancara, pemeriksaan latar belakang, dan penanganan data pelamar."
      },
      related: ["UU-27-2022", "PD-2026-001"],
      history: [
        { date: "2026-08-04", event: "revised", by: "Joe" },
        { date: "2026-09-21", event: "reviewed", by: "Legal" },
        { date: "2026-10-13", event: "approved", by: "HR Director" },
        { date: "2026-10-20", event: "published", by: "Corporate Policy" }
      ]
    },
    {
      id: "GL/03/GA", type: "Guideline", dept: "GA", issued: "2026-09-11", status: "Draft", pic: "Olivia",
      title: { id: "Panduan Keselamatan dan Kesehatan Kerja (K3)", en: "Occupational Health and Safety (K3) Guideline" },
      version: "0.3", pillar: "awareness-program",
      summary: {
        en: "Fire evacuation, first aid points, reporting near-misses and the safety briefing every new employee receives.",
        id: "Evakuasi kebakaran, titik P3K, pelaporan nyaris celaka, dan pengarahan keselamatan untuk setiap karyawan baru."
      },
      history: [{ date: "2026-09-11", event: "created", by: "Olivia" }]
    },
    {
      id: "SK/12/DIR", type: "SK", dept: "HR", issued: "2026-08-05", status: "Approved", pic: "Sri",
      title: { id: "SK Direksi tentang Struktur Organisasi HR 2026", en: "Board of Directors' Decree on the 2026 HR Organisation Structure" },
      version: "1.0", effective: "2026-08-05", pillar: "governance-strategy",
      summary: {
        en: "Confirms the 2026 HR structure, the reporting lines and the units that own each policy area.",
        id: "Menetapkan struktur HR 2026, garis pelaporan, dan unit pemilik setiap area kebijakan."
      }
    },
    {
      id: "POL/03/IT", type: "Policy", dept: "IT", issued: "2026-07-07", status: "Approved", pic: "Dean",
      title: { id: "Kebijakan Penggunaan Perangkat Pribadi (BYOD)", en: "Bring Your Own Device (BYOD) Policy" },
      version: "1.1", effective: "2026-07-15", reviewDue: "2027-07-07", pillar: "digitalization",
      summary: {
        en: "Rules for using personal phones and laptops for work: device enrolment, what IT can see, and what happens when you leave.",
        id: "Aturan penggunaan ponsel dan laptop pribadi untuk bekerja: pendaftaran perangkat, apa yang dapat dilihat TI, dan apa yang terjadi saat Anda keluar."
      },
      related: ["UU-27-2022", "POL/02/IT"]
    },
    {
      id: "SOP/04/FIN", type: "SOP", dept: "Finance", issued: "2026-06-30", status: "Approved", pic: "Radit",
      title: { id: "Prosedur Penggantian Biaya (Reimbursement)", en: "Expense Reimbursement Procedure" },
      version: "2.3", effective: "2026-07-01", reviewDue: "2026-12-31", pillar: "digitalization",
      summary: {
        en: "Which expenses can be claimed, the limits per category, the receipts needed and the monthly cut-off date.",
        id: "Biaya yang dapat diklaim, batas per kategori, bukti yang diperlukan, dan tanggal tutup buku bulanan."
      },
      related: ["PD-2026-012"]
    },
    {
      id: "WI/02/IT", type: "WI", dept: "IT", issued: "2026-05-18", status: "Approved", pic: "Dean",
      title: { id: "Instruksi Kerja Reset Kata Sandi dan Akun", en: "Work Instruction: Password and Account Resets" },
      version: "1.0", effective: "2026-05-18", reviewDue: "2027-05-18", pillar: "digitalization",
      summary: {
        en: "How to reset a password or unlock an account through the self-service portal, and when to contact the IT helpdesk.",
        id: "Cara mengatur ulang kata sandi atau membuka akun melalui portal swalayan, dan kapan menghubungi helpdesk TI."
      }
    },
    {
      id: "SOP/02/GA", type: "SOP", dept: "GA", issued: "2026-03-23", status: "Approved", pic: "Olivia",
      title: { id: "Prosedur Peminjaman dan Pengelolaan Aset Kantor", en: "Office Asset Loan and Management Procedure" },
      version: "1.4", effective: "2026-04-01", reviewDue: "2027-03-23", pillar: "governance-strategy",
      summary: {
        en: "Borrowing laptops, projectors and vehicles, the asset register, and what to do when an asset is lost or damaged.",
        id: "Peminjaman laptop, proyektor, dan kendaraan, daftar aset, serta langkah jika aset hilang atau rusak."
      }
    },
    {
      id: "POL/01/HRD", type: "Policy", dept: "HR", issued: "2026-02-16", status: "Approved", pic: "Sri",
      title: { id: "Kebijakan Kode Etik Karyawan", en: "Employee Code of Conduct Policy" },
      version: "4.1", effective: "2026-03-01", reviewDue: "2027-02-16", pillar: "awareness-program",
      summary: {
        en: "The standards every employee follows: conflicts of interest, gifts, respectful behaviour, social media and how to raise a concern.",
        id: "Standar yang diikuti setiap karyawan: benturan kepentingan, gratifikasi, perilaku saling menghormati, media sosial, dan cara menyampaikan keluhan."
      },
      related: ["UU-27-2022"],
      history: [
        { date: "2025-12-01", event: "revised", by: "Sri" },
        { date: "2026-01-19", event: "reviewed", by: "Legal" },
        { date: "2026-02-09", event: "approved", by: "Board of Directors" },
        { date: "2026-02-16", event: "published", by: "Corporate Policy" }
      ]
    },
    {
      id: "GL/01/HRD", type: "Guideline", dept: "HR", issued: "2025-11-10", status: "Approved", pic: "Pieter",
      title: { id: "Pedoman Penilaian Kinerja Tahunan", en: "Annual Performance Appraisal Guideline" },
      version: "2.0", effective: "2025-11-10", reviewDue: "2026-11-10", pillar: "governance-strategy",
      summary: {
        en: "The yearly appraisal cycle: goal setting, mid-year check-in, rating scale and calibration meetings.",
        id: "Siklus penilaian tahunan: penetapan sasaran, evaluasi tengah tahun, skala penilaian, dan rapat kalibrasi."
      }
    }
  ],

  // Published internal regulations by document type (fixed colour order).
  publishedByType: [
    { type: "SOP", count: 14 },
    { type: "WI", count: 11 },
    { type: "Policy", count: 8 },
    { type: "SK", count: 5 },
    { type: "Memo", count: 4 }
  ],
  publishedThisQuarter: 3,

  /* Policy pillars --------------------------------------------------------- */
  // icon must be landmark, monitor or megaphone (or a new icon in index.html).
  pillars: [
    {
      key: "governance-strategy", progress: 68, icon: "landmark",
      name: { en: "Governance & Strategy", id: "Tata Kelola & Strategi" },
      workstreams: [
        { en: "Policy Making", id: "Penyusunan Kebijakan" },
        { en: "External Reg Analysis", id: "Analisis Regulasi Eksternal" },
        { en: "Policy Analysis", id: "Analisis Kebijakan" },
        { en: "Existing Internal Reg", id: "Regulasi Internal Eksisting" }
      ]
    },
    {
      key: "digitalization", progress: 45, icon: "monitor",
      name: { en: "Digitalization", id: "Digitalisasi" },
      workstreams: [
        { en: "E-Form Update", id: "Pembaruan E-Form" },
        { en: "Accessible Policy Library", id: "Perpustakaan Kebijakan yang Mudah Diakses" },
        { en: "Policy Integrated Dashboard", id: "Dasbor Kebijakan Terintegrasi" },
        { en: "Policy Compliance Assessment", id: "Penilaian Kepatuhan Kebijakan" }
      ]
    },
    {
      key: "awareness-program", progress: 30, icon: "megaphone",
      name: { en: "Awareness Program", id: "Program Sosialisasi" },
      workstreams: [
        { en: "Policy Media Campaign", id: "Kampanye Media Kebijakan" },
        { en: "Email for Regulation Release", id: "Email Rilis Regulasi" },
        { en: "Policy Socialization", id: "Sosialisasi Kebijakan" },
        { en: "Annual Corp Policy Community Forum", id: "Forum Komunitas Kebijakan Tahunan" }
      ]
    }
  ]
};
