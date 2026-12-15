/*
 * Corporate Policy dashboard — data file.
 *
 * Everything the dashboard shows comes from this one object, so HR can update
 * the page by editing this file only (no build step). Dates are ISO (YYYY-MM-DD).
 *
 * Policy development and internal regulation rows are SAMPLE data.
 * External regulations are real Indonesian regulations; their requirement,
 * concern and fulfillment notes are illustrative examples.
 */
window.CP_DATA = {
  meta: {
    asOf: "2026-12-09",
    period: "Q4 2026",
    org: "Emtek Group · HR"
  },

  /* A. Policy development ------------------------------------------------ */
  // Stage order is fixed: index 0 = Drafted … 4 = Publication.
  stages: ["Drafted", "Initial Review", "In Progress", "Final Approval", "Publication"],

  // Documents per stage across 2026 (aggregate; the table below lists recent ones).
  stageCounts: [3, 2, 4, 2, 6],

  // Average days from first draft to publication, by month (lower is better).
  timeToClose: [
    { month: "Jul", days: 34 },
    { month: "Aug", days: 31 },
    { month: "Sep", days: 29 },
    { month: "Oct", days: 25 },
    { month: "Nov", days: 23 },
    { month: "Dec", days: 21 }
  ],

  policies: [
    { id: "PD-2026-017", type: "Policy", title: "Kebijakan Kerja Hybrid", fn: "HR", stage: 3, status: "Pending", pic: "Sri", updated: "2026-12-08" },
    { id: "PD-2026-016", type: "SOP", title: "SOP Lembur & Kompensasi", fn: "HR", stage: 3, status: "Pending", pic: "Sri", updated: "2026-12-08" },
    { id: "PD-2026-012", type: "SOP", title: "SOP Perjalanan Dinas", fn: "Finance", stage: 4, status: "Approved", pic: "Radit", updated: "2026-10-23" },
    { id: "PD-2026-004", type: "SOP", title: "SOP Pengajuan Cuti", fn: "HR", stage: 1, status: "Declined", pic: "", updated: "2026-03-03" },
    { id: "PD-2026-001", type: "SOP", title: "SOP Onboarding Karyawan", fn: "HR", stage: 4, status: "Approved", pic: "Pieter", updated: "2026-01-09" }
  ],

  /* B. External regulation ------------------------------------------------ */
  // group drives the filter chips: OJK · BI · Kementerian · Other
  regulations: [
    {
      id: "POJK-11-2022", institution: "OJK", group: "OJK",
      number: "POJK No. 11/POJK.03/2022",
      title: "Penyelenggaraan Teknologi Informasi oleh Bank Umum",
      effective: "2022-10-07",
      requirement: "Pusat data & DRC wajib di wilayah Indonesia",
      concern: "Kesiapan arsitektur cloud sekunder dan audit sistem berkala",
      fulfillment: "Sertifikasi ISO/IEC 27001 pusat data",
      status: "In progress"
    },
    {
      id: "PBI-23-6-2021", institution: "Bank Indonesia", group: "BI",
      number: "PBI No. 23/6/PBI/2021",
      title: "Penyedia Jasa Pembayaran",
      effective: "2021-07-01",
      requirement: "Implementasi standar nasional open API pembayaran (SNAP)",
      concern: "Kompatibilitas enkripsi dan latency API mitra pihak ketiga",
      fulfillment: "Uji modul sandbox SNAP",
      status: "In progress"
    },
    {
      id: "PMK-136-2023", institution: "Kemenkeu", group: "Kementerian",
      number: "PMK No. 136/PMK.03/2023",
      title: "NIK sebagai NPWP (format 16 digit)",
      effective: "2023-12-12",
      requirement: "Pemadanan NIK 16 digit untuk pemotongan pajak dan modul payroll",
      concern: "Data vendor dan karyawan lama belum sinkron dengan Dukcapil",
      fulfillment: "Pembaruan skema database payroll",
      status: "Fulfilled"
    },
    {
      id: "PP-35-2021", institution: "Pemerintah RI", group: "Other",
      number: "PP No. 35 Tahun 2021",
      title: "PKWT, Alih Daya, Waktu Kerja dan Waktu Istirahat, dan PHK",
      effective: "2021-02-02",
      requirement: "Batas PKWT maksimal 5 tahun dan uang kompensasi",
      concern: "Kontrak PKWT yang mendekati batas waktu",
      fulfillment: "Review kontrak kuartalan",
      status: "Monitoring"
    },
    {
      id: "UU-27-2022", institution: "DPR RI & Presiden", group: "Other",
      number: "UU No. 27 Tahun 2022",
      title: "Pelindungan Data Pribadi",
      effective: "2022-10-17",
      requirement: "Dasar pemrosesan data pribadi karyawan dan penunjukan DPO",
      concern: "Persetujuan data pelamar pada proses rekrutmen",
      fulfillment: "Kebijakan privasi karyawan",
      status: "Fulfilled"
    }
  ],

  /* C. Internal regulation ------------------------------------------------ */
  internal: [
    { id: "SOP/01/HRD", type: "SOP", title: "Prosedur Rekrutmen dan Seleksi Karyawan", dept: "HR", issued: "2026-10-20", status: "Approved", pic: "Joe" },
    { id: "WI/07/HRD", type: "WI", title: "Instruksi Kerja Pengajuan Klaim Medis", dept: "HR", issued: "2026-12-02", status: "Approved", pic: "Joe" },
    { id: "POL/02/IT", type: "Policy", title: "Kebijakan Keamanan Informasi dan Manajemen Akses", dept: "IT", issued: "2026-11-12", status: "Under review", pic: "Dean" },
    { id: "GL/03/GA", type: "Guideline", title: "Panduan Keselamatan dan Kesehatan Kerja (K3)", dept: "GA", issued: "2026-09-11", status: "Draft", pic: "Olivia" },
    { id: "SK/12/DIR", type: "SK", title: "SK Direksi tentang Struktur Organisasi HR 2026", dept: "HR", issued: "2026-08-05", status: "Approved", pic: "Sri" }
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
  pillars: [
    {
      key: "governance-strategy", name: "Governance & Strategy", progress: 68, icon: "landmark",
      workstreams: ["Policy Making", "External Reg Analysis", "Policy Analysis", "Existing Internal Reg"]
    },
    {
      key: "digitalization", name: "Digitalization", progress: 45, icon: "monitor",
      workstreams: ["E-Form Update", "Accessible Policy Library", "Policy Integrated Dashboard", "Policy Compliance Assessment"]
    },
    {
      key: "awareness-program", name: "Awareness Program", progress: 30, icon: "megaphone",
      workstreams: ["Policy Media Campaign", "Email for Regulation Release", "Policy Socialization", "Annual Corp Policy Community Forum"]
    }
  ]
};
