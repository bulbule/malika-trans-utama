export const official = 'https://www.garasibusmalika.com'
export const contact = {
  whatsapp: 'https://wa.me/6281211120080',
  phone: '0812 1112 0080',
  tel: '+6281211120080',
  email: 'malikawisatatrans@gmail.com',
  garage: 'Jl. Sangego Bayur, RT.002/RW.004, Koang Jaya, Kec. Karawaci, Kota Tangerang, Banten 15112',
  office: 'Jl. Sanggego Raya, Komplek PU Pengairan, RT.03/RW.004, Koang Jaya, Kec. Karawaci, Kota Tangerang, Banten 15112',
  maps: 'https://www.google.com/maps/search/?api=1&query=-6.16405%2C106.627708',
  socials: [
    ['Instagram', 'https://www.instagram.com/busmalikawisata/'],
    ['Facebook', 'https://id-id.facebook.com/busmalikawisata/'],
    ['TikTok', 'https://www.tiktok.com/@malikawisata.trans'],
  ],
  hours: [['Senin–Rabu', '09.00–18.00'], ['Kamis–Jumat', '09.00–20.00'], ['Sabtu', '09.00–18.00'], ['Minggu', 'Tutup']],
} as const

export const fleet = [
  { name: 'Big Bus', capacity: '45, 48, 50, atau 59 kursi', note: 'Toilet pada konfigurasi 48 kursi; toilet dan area merokok pada konfigurasi 45 kursi.' },
  { name: 'Big Bus Luxury', capacity: '32 kursi', note: 'Pilihan Big Bus VIP.' },
  { name: 'Medium Bus', capacity: '31, 35, 36, atau 39 kursi', note: 'Medium Long 39/36 kursi tercantum dengan toilet di brosur.' },
  { name: 'Hiace Premio', capacity: '14 kursi', note: 'Pilihan kendaraan untuk rombongan kecil.' },
  { name: 'Sprinter', capacity: '8 kursi', note: 'Pilihan terkecil dalam katalog armada.' },
]

export const busNames = [
  'Abu Bakar Asshiddiq', 'Umar Bin Khattab', 'Utsman Bin Affan', 'Ali Bin Abi Thalib', 'Salman Al Farisi',
  'Sa’ad Bin Abi Waqqas', 'Khalid Bin Walid', 'Bilal Bin Rabah', 'Hamzah Bin Abdul Muthalib', 'Abdurrahman Bin A’uf',
  'Thalhah Bin Ubaidillah', 'Ayyub Al Anshari', 'Zubair Bin Awwam', 'Amr Bin Ash', 'Abdullah Bin Abbas', 'Abu Dzar Al Ghifari', 'Abu Darda’',
]

export const rateTypes = ['Bus Besar · 48/59 kursi', 'Medium Long · 39/36 kursi', 'Medium Short · 31 kursi', 'Bus Besar VIP · 32 kursi']

// Figures transcribed from the brochure headed “2024 M”; values are in thousands of IDR.
export const rateGroups = [
  { title: 'Hingga 1 hari', rows: [
    ['Drop bandara/hotel dalam kota dan sekitarnya', '8 jam', [2400, 2000, 1800, 3000]],
    ['Tangerang, Jakarta, Bekasi', '1 hari', [2800, 2200, 2000, 4000]],
    ['Cibubur, Sentul, Depok, Bogor Kota, Cikarang', '1 hari', [3400, 2800, 2600, 4500]],
    ['Puncak, Sukabumi, Cipanas, Purwakarta, Sadang, Jatiluhur, Anyer/Carita, Citarik, Karawang, Salira/Florida, Karang Bolong', '1 hari', [4000, 3300, 3000, 5000]],
    ['Bandung, Lembang, Subang, Maribaya, Ciater, Cianjur, Ziarah Keliling Banten', '1 hari', [4600, 3800, 3300, 5500]],
    ['Cirebon, Kuningan, Masjid Aljabar, Ciwidey, Sumedang, Cicalengka', '1 hari', [5000, 4200, 3700, 6000]],
  ] },
  { title: 'Lebih dari 1 hari', rows: [
    ['Lampung / Tegal–Guci / Pelabuhan Ratu', '2 hari', [9000, 7000, 6200, 11000]],
    ['Tasik–Pamijahan / Garut', '2 hari', [9000, 7000, 6200, 11000]],
    ['Jawa Tengah–Yogyakarta', '3 hari', [13500, 10800, 9800, 16500]],
    ['Jawa Tengah–Yogyakarta', '4 hari', [17500, 15300, 14200, 21500]],
    ['Jawa Timur', '4 hari', [18500, 15500, 14500, 22000]],
    ['Ziarah Walisongo + Madura + Malang/Blitar', '5 hari', [22500, 18500, 17000, 27500]],
    ['Wisata Bali', '7 hari', [31500, 26000, 23500, 38000]],
    ['Ziarah Wali + Madura + Bali', '8 hari', [36000, 29500, 26500, 43000]],
    ['Ziarah Wali + Madura + Bali + Lombok', '9 hari', [40500, 33000, 29500, 48000]],
  ] },
] as const
