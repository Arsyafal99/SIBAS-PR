import Image from "next/image";

const categories = [
  {
    name: "Plastik",
    image: "/images/kategori/sibas-kat-plastik.png",
    description:
      "Material berbahan plastik yang dapat dikumpulkan dan dikelola kembali.",
    examples: ["Botol plastik", "Gelas plastik", "Kemasan plastik", "Plastik keras"],
  },
  {
    name: "Kertas",
    image: "/images/kategori/sibas-kat-kertas.png",
    description:
      "Material kertas dan karton yang dapat dikumpulkan untuk proses pengelolaan selanjutnya.",
    examples: ["Kardus", "Koran", "Kertas bekas", "Buku dan majalah"],
  },
  {
    name: "Logam",
    image: "/images/kategori/sibas-kat-logam.png",
    description:
      "Material berbahan logam yang dapat dipilah untuk proses pengelolaan berikutnya.",
    examples: ["Kaleng", "Aluminium", "Besi", "Logam bekas"],
  },
  {
    name: "Kaca",
    image: "/images/kategori/sibas-kat-kaca.png",
    description:
      "Material kaca yang dikumpulkan secara hati-hati agar aman saat penanganan.",
    examples: ["Botol kaca", "Kemasan kaca", "Wadah kaca"],
  },
  {
    name: "Residu",
    image: "/images/kategori/sibas-kat-residu.png",
    description:
      "Material sisa pemilahan atau di luar kategori utama yang penerimaannya mengikuti ketentuan masing-masing lapak.",
    examples: [
      "Mainan tertentu",
      "Material campuran",
      "Material sisa pemilahan",
      "Material yang tidak masuk kategori utama",
    ],
  },
  {
    name: "Lainnya",
    image: "/images/kategori/sibas-kat-lainnya.png",
    description:
      "Material di luar kategori utama yang penerimaannya mengikuti ketentuan masing-masing lapak",
    examples: [
      "Akrilik",
      "Material khusus yang telah dikonfirmasi",
      "Barang lain di luar kategori utama",
    ],
  },
];

const WARNA_UI = "#E8F3EC";

export default function KategoriSampah() {
  return (
    <main className="min-h-screen bg-[#F7FAF7] px-4 py-8 sm:px-6 lg:px-10">
      <div className="mx-auto max-w-7xl">
        {/* TOMBOL KEMBALI */}
        <div className="mb-4">
          <a
            href="/"
            className="inline-flex items-center gap-2 rounded-xl border border-[#b8d4c3] bg-white/90 px-4 py-2.5 text-sm font-semibold text-[#145c3b] shadow-sm backdrop-blur-sm transition hover:bg-white hover:shadow-md"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="19"
              height="19"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M19 12H5" />
              <path d="m12 19-7-7 7-7" />
            </svg>
            Kembali ke Beranda
          </a>
        </div>

        {/* HERO */}
        <section className="rounded-3xl bg-[#E8F3EC] p-6 sm:p-10">
          <div className="flex flex-col-reverse items-center gap-6 md:flex-row md:justify-between">
            {/* INFORMASI HERO */}
            <div className="max-w-3xl">
              <p className="mb-3 text-xs font-semibold tracking-[0.15em] text-[#1F2937]">
                SIBAS PR · PANDUAN PEMILAHAN
              </p>

              <h1 className="text-2xl font-bold leading-tight text-[#1F2937] sm:text-3xl lg:text-4xl">
                Kenali Kategori Sampah Anorganik
              </h1>

              <p className="mt-4 max-w-2xl text-sm leading-7 text-[#1F2937] sm:text-base">
                Kenali berbagai jenis sampah anorganik yang dapat dikumpulkan
                melalui bank sampah. Pemilahan yang tepat membantu memudahkan
                proses pengelolaan dan pendataan sampah.
              </p>
            </div>

            {/* MASKOT HERO */}
            <div className="relative h-36 w-36 shrink-0 sm:h-48 sm:w-48">
              <Image
                src="/images/sibas/sibas-search.png"
                alt="Maskot SIBAS PR"
                fill
                className="object-contain"
                priority
              />
            </div>
          </div>
        </section>

        {/* KATEGORI */}
        <section className="mt-12">
          <div className="mb-7">
            <h2 className="text-2xl font-bold tracking-tight text-[#172B23] sm:text-3xl">
              6 Kategori Utama
            </h2>

            <p className="mt-3 text-base leading-7 text-[#263A30]">
              Berikut jenis material yang dikelompokkan berdasarkan kategorinya.
            </p>
          </div>

          {/* GRID KATEGORI */}
          <div className="grid grid-cols-1 items-stretch gap-5 md:grid-cols-2 xl:grid-cols-3">
            {categories.map((category, index) => (
              <article
                key={category.name}
                className="flex h-full flex-col overflow-hidden rounded-2xl border border-[#DDE8DF] bg-white transition duration-300 hover:-translate-y-1 hover:shadow-lg"
              >
                {/* INFORMASI KATEGORI: tinggi seragam agar area contoh material sejajar */}
                <div className="h-[260px] shrink-0 p-5 sm:p-6">
                  <div className="flex items-start gap-4">
                    {/* ICON KATEGORI */}
                    <div className="relative flex h-28 w-28 shrink-0 items-center justify-center sm:h-36 sm:w-36">
                      <Image
                        src={category.image}
                        alt={`Ilustrasi kategori ${category.name}`}
                        fill
                        sizes="(max-width: 640px) 112px, 144px"
                        className="object-contain"
                      />
                    </div>

                    {/* INFORMASI */}
                    <div className="min-w-0 flex-1">
                      <span className="mb-2 inline-block text-xs font-medium text-[#263A30]">
                        Kategori {String(index + 1).padStart(2, "0")}
                      </span>

                      <h3 className="text-lg font-bold text-[#172B23] sm:text-xl">
                        {category.name}
                      </h3>

                      <p className="mt-2 text-sm leading-6 text-[#263A30]">
                        {category.description}
                      </p>
                    </div>
                  </div>
                </div>

                {/* CONTOH MATERIAL */}
                <div className="flex flex-1 flex-col px-5 pb-5 sm:px-6 sm:pb-6">
                  <div
                    className="mb-4 rounded-lg px-4 py-3"
                    style={{ backgroundColor: WARNA_UI }}
                  >
                    <p className="text-sm font-semibold text-[#172B23]">
                      Contoh Material
                    </p>
                  </div>

                  <ul className="space-y-3">
                    {category.examples.map((example) => (
                      <li
                        key={example}
                        className="flex items-center gap-3 text-sm text-[#263A30]"
                      >
                        <span
                          aria-hidden="true"
                          className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-semibold text-[#172B23]"
                          style={{ backgroundColor: WARNA_UI }}
                        >
                          {category.examples.indexOf(example) + 1}
                        </span>

                        <span className="leading-6">{example}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </article>
            ))}
          </div>

          <p className="mt-5 text-xs leading-6 text-[#65786D]">
            Contoh material merupakan panduan umum. Jenis dan kondisi material
            yang diterima dapat berbeda pada setiap lapak; konfirmasikan kepada
            pengelola lapak sebelum menyetorkan material.
          </p>
        </section>

        {/* PENUTUP */}
        <section className="mt-12 overflow-hidden rounded-3xl border border-[#DDE8DF] bg-white p-6 sm:p-8">
          <div className="flex flex-col items-center gap-5 sm:flex-row sm:gap-8">
            {/* MASKOT PENUTUP */}
            <div className="relative h-32 w-32 shrink-0 sm:h-36 sm:w-36">
              <Image
                src="/images/sibas/sibas-itudia.png"
                alt="Maskot SIBAS PR"
                fill
                sizes="(max-width: 640px) 128px, 144px"
                className="object-contain"
              />
            </div>

            {/* INFORMASI PENUTUP */}
            <div>
              <h3 className="text-lg font-bold text-[#172B23] sm:text-xl">
                Yuk, Pilah Sampah dengan Tepat!
              </h3>

              <p className="mt-3 text-sm leading-7 text-[#263A30]">
                Mengenali kategori sampah merupakan langkah awal dalam
                pengelolaan sampah anorganik. Dengan memilah material sesuai
                jenisnya, proses pengumpulan dan pengelolaan sampah dapat
                menjadi lebih teratur.
              </p>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
