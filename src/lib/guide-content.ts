// ─────────────────────────────────────────────────────────────────────────────
// Cultivation Guide content — 6 stages of oyster mushroom production
// (PRD Appendix A). Bilingual (en/id) so the /guide page renders in either
// locale without bloating the i18n message files.
// ─────────────────────────────────────────────────────────────────────────────

export type Bi = { en: string; id: string }
export type GuideSeverity = 'critical' | 'warning' | 'info'

export type GuideProblem = {
  title: Bi
  severity: GuideSeverity
  cause: Bi
  steps: { en: string[]; id: string[] }
}

export type GuideAction = {
  label: Bi
  /** Dashboard path appended after the locale prefix, e.g. '/alerts'. */
  href: string
}

export type GuideStage = {
  key: string
  /** Maps to the batch stage where relevant (for cross-linking). */
  batchStage?: string
  title: Bi
  summary: Bi
  conditions: { label: Bi; value: string }[]
  problems: GuideProblem[]
  actions: GuideAction[]
}

export const GUIDE_STAGES: GuideStage[] = [
  {
    key: 'preparation',
    batchStage: 'preparation',
    title: { en: '1. Substrate Preparation', id: '1. Persiapan Substrat' },
    summary: {
      en: 'Mix and pack sawdust-based substrate (baglog) with the right moisture and nutrition before sterilization.',
      id: 'Campur dan kemas substrat serbuk gergaji (baglog) dengan kadar air dan nutrisi yang tepat sebelum sterilisasi.',
    },
    conditions: [
      { label: { en: 'Moisture', id: 'Kadar air' }, value: '60–65%' },
      { label: { en: 'pH', id: 'pH' }, value: '5.5–7.0' },
      { label: { en: 'Bran ratio', id: 'Rasio bekatul' }, value: '10–15%' },
    ],
    problems: [
      {
        title: { en: 'Substrate too wet', id: 'Substrat terlalu basah' },
        severity: 'warning',
        cause: {
          en: 'Excess water added during mixing, causing anaerobic conditions and bacterial growth.',
          id: 'Terlalu banyak air saat pencampuran, menyebabkan kondisi anaerob dan pertumbuhan bakteri.',
        },
        steps: {
          en: [
            'Squeeze test: only 1–2 drops should release from a fistful.',
            'Add dry sawdust to absorb excess moisture.',
            'Re-mix thoroughly and re-test before packing.',
          ],
          id: [
            'Uji kepal: hanya 1–2 tetes yang keluar dari segenggam.',
            'Tambahkan serbuk gergaji kering untuk menyerap kelebihan air.',
            'Aduk ulang merata dan uji lagi sebelum dikemas.',
          ],
        },
      },
      {
        title: { en: 'Loose packing', id: 'Pengemasan kurang padat' },
        severity: 'info',
        cause: {
          en: 'Baglog packed too loosely, leaving air pockets that slow colonization.',
          id: 'Baglog dikemas terlalu longgar, menyisakan rongga udara yang memperlambat kolonisasi.',
        },
        steps: {
          en: ['Compress substrate firmly to ~1.2 kg per baglog.', 'Ensure no large air gaps remain.', 'Cap the neck tightly with the ring and cotton plug.'],
          id: ['Padatkan substrat hingga ~1,2 kg per baglog.', 'Pastikan tidak ada rongga udara besar.', 'Tutup leher rapat dengan ring dan kapas.'],
        },
      },
    ],
    actions: [{ label: { en: 'Start a new batch', id: 'Mulai batch baru' }, href: '/batches/new' }],
  },
  {
    key: 'sterilization',
    batchStage: 'sterilization',
    title: { en: '2. Sterilization', id: '2. Sterilisasi' },
    summary: {
      en: 'Steam baglog to kill competing organisms. The single most important step for contamination control.',
      id: 'Kukus baglog untuk membunuh organisme pesaing. Langkah paling penting untuk pengendalian kontaminasi.',
    },
    conditions: [
      { label: { en: 'Temperature', id: 'Suhu' }, value: '95–100°C' },
      { label: { en: 'Duration', id: 'Durasi' }, value: '4–8 hours' },
      { label: { en: 'Cooling', id: 'Pendinginan' }, value: '< 30°C' },
    ],
    problems: [
      {
        title: { en: 'Incomplete sterilization', id: 'Sterilisasi tidak sempurna' },
        severity: 'critical',
        cause: {
          en: 'Temperature or duration too low, leaving spores alive — the leading cause of contamination later.',
          id: 'Suhu atau durasi terlalu rendah, sehingga spora bertahan — penyebab utama kontaminasi di tahap berikutnya.',
        },
        steps: {
          en: [
            'Verify the steamer holds 95–100°C for the full duration.',
            'Do not overload — allow steam to circulate around every baglog.',
            'Log start temperature, peak, and end time for each batch.',
            'Complete the sterilization checklist before advancing.',
          ],
          id: [
            'Pastikan pengukus menahan 95–100°C selama durasi penuh.',
            'Jangan terlalu penuh — biarkan uap bersirkulasi ke setiap baglog.',
            'Catat suhu awal, puncak, dan waktu selesai tiap batch.',
            'Selesaikan checklist sterilisasi sebelum melanjutkan.',
          ],
        },
      },
    ],
    actions: [{ label: { en: 'Open batch checklist', id: 'Buka checklist batch' }, href: '/batches' }],
  },
  {
    key: 'inoculation',
    batchStage: 'inoculation',
    title: { en: '3. Inoculation', id: '3. Inokulasi' },
    summary: {
      en: 'Introduce spawn into cooled baglog under sterile conditions. Hygiene determines success.',
      id: 'Masukkan bibit (spawn) ke baglog yang sudah dingin dalam kondisi steril. Higienitas menentukan keberhasilan.',
    },
    conditions: [
      { label: { en: 'Baglog temp', id: 'Suhu baglog' }, value: '< 30°C' },
      { label: { en: 'Spawn rate', id: 'Takaran bibit' }, value: '5–10%' },
      { label: { en: 'Room', id: 'Ruangan' }, value: 'Sterile, sealed' },
    ],
    problems: [
      {
        title: { en: 'Green mold (Trichoderma)', id: 'Jamur hijau (Trichoderma)' },
        severity: 'critical',
        cause: {
          en: 'Contamination from unsterile hands, tools, or air during inoculation.',
          id: 'Kontaminasi dari tangan, alat, atau udara yang tidak steril saat inokulasi.',
        },
        steps: {
          en: [
            'Isolate and remove affected baglog immediately to prevent spread.',
            'Sterilize hands and tools with 70% alcohol before each baglog.',
            'Inoculate in a closed, disinfected room with minimal air movement.',
            'Complete the inoculation sanitation checklist (mandatory).',
          ],
          id: [
            'Segera isolasi dan buang baglog terkontaminasi agar tidak menyebar.',
            'Sterilkan tangan dan alat dengan alkohol 70% sebelum tiap baglog.',
            'Inokulasi di ruang tertutup dan terdisinfeksi dengan minim aliran udara.',
            'Selesaikan checklist sanitasi inokulasi (wajib).',
          ],
        },
      },
    ],
    actions: [{ label: { en: 'Use Camera AI to detect contamination', id: 'Gunakan Kamera AI deteksi kontaminasi' }, href: '/camera' }],
  },
  {
    key: 'incubation',
    batchStage: 'incubation',
    title: { en: '4. Incubation', id: '4. Inkubasi' },
    summary: {
      en: 'Mycelium colonizes the substrate in the dark. Keep conditions stable and watch for contamination.',
      id: 'Miselium mengoloni substrat dalam gelap. Jaga kondisi stabil dan pantau kontaminasi.',
    },
    conditions: [
      { label: { en: 'Temperature', id: 'Suhu' }, value: '22–28°C' },
      { label: { en: 'Humidity', id: 'Kelembapan' }, value: '70–85%' },
      { label: { en: 'CO₂', id: 'CO₂' }, value: '< 3000 ppm' },
      { label: { en: 'Light', id: 'Cahaya' }, value: 'Dark' },
    ],
    problems: [
      {
        title: { en: 'Slow / patchy colonization', id: 'Kolonisasi lambat / tidak merata' },
        severity: 'warning',
        cause: {
          en: 'Temperature too low or unstable, or weak spawn vigor.',
          id: 'Suhu terlalu rendah atau tidak stabil, atau vigor bibit lemah.',
        },
        steps: {
          en: ['Hold incubation at 22–28°C steadily.', 'Check the live dashboard for temperature drift and act on alerts.', 'Discard baglog showing no growth after 14 days.'],
          id: ['Tahan inkubasi stabil di 22–28°C.', 'Cek dasbor live untuk pergeseran suhu dan tindak lanjuti peringatan.', 'Buang baglog tanpa pertumbuhan setelah 14 hari.'],
        },
      },
      {
        title: { en: 'High temperature', id: 'Suhu terlalu tinggi' },
        severity: 'critical',
        cause: {
          en: 'Poor ventilation or crowding raises chamber temperature, stressing mycelium.',
          id: 'Ventilasi buruk atau terlalu padat menaikkan suhu ruang, menekan miselium.',
        },
        steps: {
          en: ['Turn on the exhaust fan and open vents from the dashboard.', 'Reduce baglog density per rack.', 'Resolve the temperature alert once readings normalize.'],
          id: ['Nyalakan kipas exhaust dan buka ventilasi dari dasbor.', 'Kurangi kepadatan baglog per rak.', 'Selesaikan peringatan suhu setelah pembacaan normal.'],
        },
      },
    ],
    actions: [{ label: { en: 'View live sensors & alerts', id: 'Lihat sensor live & peringatan' }, href: '/alerts' }],
  },
  {
    key: 'fruiting',
    batchStage: 'fruiting',
    title: { en: '5. Fruiting', id: '5. Pembuahan (Fruiting)' },
    summary: {
      en: 'Trigger pinning and grow fruit bodies with high humidity, fresh air, and indirect light.',
      id: 'Picu pinning dan tumbuhkan tubuh buah dengan kelembapan tinggi, udara segar, dan cahaya tak langsung.',
    },
    conditions: [
      { label: { en: 'Temperature', id: 'Suhu' }, value: '24–28°C' },
      { label: { en: 'Humidity', id: 'Kelembapan' }, value: '80–95%' },
      { label: { en: 'CO₂', id: 'CO₂' }, value: '< 1200 ppm' },
      { label: { en: 'Light', id: 'Cahaya' }, value: 'Indirect' },
    ],
    problems: [
      {
        title: { en: 'Long stems, small caps', id: 'Batang panjang, tudung kecil' },
        severity: 'warning',
        cause: {
          en: 'CO₂ too high from insufficient fresh-air exchange.',
          id: 'CO₂ terlalu tinggi akibat pertukaran udara segar yang kurang.',
        },
        steps: {
          en: ['Increase fresh-air exchange — run the exhaust fan more often.', 'Verify CO₂ on the dashboard stays below 1200 ppm.', 'Ensure vents are not blocked.'],
          id: ['Tingkatkan pertukaran udara segar — jalankan kipas exhaust lebih sering.', 'Pastikan CO₂ di dasbor tetap di bawah 1200 ppm.', 'Pastikan ventilasi tidak tersumbat.'],
        },
      },
      {
        title: { en: 'Drying / cracked caps', id: 'Tudung kering / pecah' },
        severity: 'warning',
        cause: {
          en: 'Humidity too low; fruit bodies dehydrate and crack.',
          id: 'Kelembapan terlalu rendah; tubuh buah mengering dan pecah.',
        },
        steps: {
          en: ['Activate the fogger to raise humidity toward 85–95%.', 'Check the water reservoir level.', 'Avoid direct airflow onto the fruiting blocks.'],
          id: ['Aktifkan fogger untuk menaikkan kelembapan ke 85–95%.', 'Periksa level reservoir air.', 'Hindari aliran udara langsung ke blok pembuahan.'],
        },
      },
    ],
    actions: [{ label: { en: 'Control actuators', id: 'Kendalikan aktuator' }, href: '/kumbung' }],
  },
  {
    key: 'harvest',
    title: { en: '6. Harvest & Post-Harvest', id: '6. Panen & Pascapanen' },
    summary: {
      en: 'Harvest at the right maturity, then rest the baglog for the next flush. Track yield and waste.',
      id: 'Panen pada kematangan tepat, lalu istirahatkan baglog untuk flush berikutnya. Catat hasil dan limbah.',
    },
    conditions: [
      { label: { en: 'Timing', id: 'Waktu' }, value: 'Caps still curled' },
      { label: { en: 'Flush rest', id: 'Jeda flush' }, value: '7–14 days' },
      { label: { en: 'Flushes', id: 'Jumlah flush' }, value: '3–5 per baglog' },
    ],
    problems: [
      {
        title: { en: 'Late harvest, spores released', id: 'Panen terlambat, spora keluar' },
        severity: 'info',
        cause: {
          en: 'Harvested after caps flattened/upturned, reducing quality and shelf life.',
          id: 'Dipanen setelah tudung memipih/terbalik, menurunkan kualitas dan daya simpan.',
        },
        steps: {
          en: ['Harvest while cap edges are still curled under.', 'Twist the whole cluster off at the base — don’t leave stubs.', 'Record weight and grade right after harvesting.'],
          id: ['Panen saat tepi tudung masih melengkung ke bawah.', 'Putar seluruh rumpun dari pangkal — jangan sisakan potongan.', 'Catat berat dan grade segera setelah panen.'],
        },
      },
      {
        title: { en: 'Spent baglog piling up', id: 'Baglog afkir menumpuk' },
        severity: 'info',
        cause: {
          en: 'Exhausted baglog left unmanaged becomes a contamination and odor source.',
          id: 'Baglog habis yang dibiarkan menjadi sumber kontaminasi dan bau.',
        },
        steps: {
          en: ['Remove baglog after the final flush.', 'Route waste to compost, animal feed, or biomass.', 'Log it in the Waste module to capture circular-economy revenue.'],
          id: ['Keluarkan baglog setelah flush terakhir.', 'Arahkan limbah ke kompos, pakan ternak, atau biomassa.', 'Catat di modul Limbah untuk menangkap pendapatan ekonomi sirkular.'],
        },
      },
    ],
    actions: [
      { label: { en: 'Record harvest', id: 'Catat panen' }, href: '/harvest' },
      { label: { en: 'Log waste', id: 'Catat limbah' }, href: '/waste' },
    ],
  },
]
