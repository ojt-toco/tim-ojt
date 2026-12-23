import homeImg from "../asset/antigravity/home.png";
import detailImg from "../asset/antigravity/detail.png";
import paketImg from "../asset/antigravity/paket.png";
import perbandinganImg from "../asset/antigravity/perbandingan.png";
import dropImg from "../asset/antigravity/drop price.png";
import riwayatImg from "../asset/antigravity/riwayat.png";
import papanImg from "../asset/antigravity/papan.png";

const project = {
  name: "TOCO",
  tagline: "Marketplace Prototype",
  summary:
    "TOCO adalah prototype marketplace yang dikembangkan tim Antigravity untuk menambahkan fitur baru di sisi pembeli, dengan data produk dummy dari FakeStore API.",
  goal: "Membantu pembeli mengambil keputusan belanja lebih cepat dan tepat lewat fitur perbandingan produk dan rekomendasi paket sesuai budget.",
  repoUrl: "https://github.com/ojt-toco/tim-antigravity",
  demoUrl: "https://frontend-ags.ojttracker.workers.dev/",
};

const background = {
  problem:
    "Pembeli sering kesulitan membandingkan produk dan menentukan pilihan yang pas dengan budget mereka.",
  concept:
    "Website dummy dibuat sebagai prototype karena tim tidak memakai kode utama Toco. Fokusnya pada fitur pembeli yang belum ada di website Toco.",
};

const features = [
  {
    title: "Perbandingan Produk",
    function:
      "Pembeli dapat memilih hingga 4 produk dan melihat perbandingannya dalam satu halaman.",
    benefit:
      "Pembeli tidak perlu bolak-balik membuka halaman produk. Perbedaan harga dan spesifikasi terlihat sekaligus.",
    image: perbandinganImg,
  },
  {
    title: "Paket Sesuai Budget",
    function:
      "Pembeli memasukkan budget, lalu sistem menyusun paket produk yang masih sesuai dengan anggaran tersebut.",
    benefit:
      "Pembeli mendapat rekomendasi belanja yang realistis tanpa menghitung manual.",
    image: paketImg,
  },
  {
    title: "Riwayat Aktivitas Belanja",
    function:
      "Pembeli dapat melihat barang yang terakhir dibeli dan barang yang terakhir dilihat.",
    benefit: "Mempermudah pembelian ulang.",
    image: riwayatImg,
  },
  {
    title: "Papan Dicari",
    function:
      "Pencarian kebutuhan barang berdasarkan kategori, lokasi, dan spesifikasi.",
    benefit:
      "Pembeli dapat memasang permintaan, penjual bisa memberi rekomendasi produk.",
    image: papanImg,
  },
  {
    title: "Price Drop Alert",
    function: "Menampilkan daftar produk yang sedang turun harga.",
    benefit:
      "Pembeli dapat melihat secara real time barang yang sedang turun harga.",
    image: dropImg,
  },
];

const techStack = [
  { group: "Frontend", items: ["React", "Tailwind CSS", "Axios"] },
  { group: "Backend", items: ["Node.js", "Express", "dotenv"] },
  { group: "Database", items: ["Supabase"] },
  { group: "AI & Data", items: ["Gemini API", "FakeStore API"] },
  { group: "Tools & Deploy", items: ["GitHub", "Cloudflare", "npm"] },
];

const team = [
  {
    name: "Dwi Wahyudi",
    role: "Developer",
    tasks: [
      "Menambahkan fitur perbandingan produk",
      "Membuat fitur paket budget",
      "Membuat website dummy dari FakeStore",
    ],
  },
  {
    name: "Elysia Rizqy Harahap",
    role: "Developer",
    tasks: [
      "Menambahkan fitur riwayat aktivitas belanja",
      "Menambahkan fitur papan dicari",
    ],
  },
  {
    name: "Radhin Arya Wijaya",
    role: "UI/UX Designer",
    tasks: [
      "Menambahkan fitur Price drop alert",
      "Perbaikan UI/UX",
      "Optimasi tampilan mobile",
    ],
  },
];

const gallery = [
  { src: homeImg, caption: "Halaman beranda" },
  { src: detailImg, caption: "Detail produk" },
];

function Shot({ src, alt }) {
  if (!src) {
    return (
      <div
        role="img"
        aria-label={`Screenshot: ${alt}`}
        style={{
          minHeight: 160,
          borderRadius: 10,
          border: "1px dashed var(--line)",
          background: "var(--alt)",
          display: "grid",
          placeItems: "center",
          padding: 16,
          textAlign: "center",
          color: "var(--mut)",
          fontSize: 13,
        }}
      >
        <span>{`Screenshot: ${alt}`}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      loading="lazy"
      style={{
        width: "100%",
        aspectRatio: "16 / 10",
        objectFit: "cover",
        borderRadius: 10,
        border: "1px solid var(--line)",
        display: "block",
        background: "var(--alt)",
      }}
    />
  );
}

export default function Antigravity() {
  return (
    <section className="page on" id="p-antigravity">
      {/* Hero */}
      <div className="hero">
        <div className="w">
          <div className="split">
            <div>
              <div className="eyebrow">PORTOFOLIO OJT / TEAM ANTIGRAVITY</div>
              <h1>
                {project.name}
                <br />
                {project.tagline}.
              </h1>
              <p className="lead">{project.summary}</p>
              <div
                style={{
                  display: "flex",
                  gap: 10,
                  flexWrap: "wrap",
                  marginTop: 22,
                }}
              >
                <a
                  className="btn p"
                  href={project.demoUrl}
                  target="_blank"
                  rel="noreferrer"
                >
                  Lihat Demo →
                </a>
                <a
                  className="btn"
                  href={project.repoUrl}
                  target="_blank"
                  rel="noreferrer"
                >
                  Repository GitHub
                </a>
              </div>
              <div className="stats">
                <div>
                  <b>{features.length}</b>
                  <span>Fitur utama</span>
                </div>
                <div>
                  <b>{team.length}</b>
                  <span>Anggota tim</span>
                </div>
                <div>
                  <b>{techStack.length}</b>
                  <span>Kategori teknologi</span>
                </div>
              </div>
            </div>

            <div className="panel">
              <div className="row">
                <span>NAVIGASI BAGIAN</span>
                <span>PROTOTYPE</span>
              </div>
              <h3>Fokus pengembangan fitur pembeli.</h3>
              <a href="#tentang">
                <small>01 / LATAR BELAKANG</small>
                <b>Tentang Project</b>
                <span>Tujuan, masalah, dan konsep aplikasi</span>
              </a>
              <a href="#fitur">
                <small>02 / FITUR UTAMA</small>
                <b>{features.length} Fitur Pembeli</b>
                <span>Perbandingan, paket budget, hingga price drop alert</span>
              </a>
            </div>
          </div>
        </div>
      </div>

      {/* Tentang */}
      <div className="sec" id="tentang" style={{ scrollMarginTop: 72 }}>
        <div className="w">
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              flexWrap: "wrap",
              gap: 10,
            }}
          >
            <h2>Tentang project</h2>
            <span className="pill">Ringkasan konsep</span>
          </div>
          <p className="mut sm">
            Gambaran singkat tujuan, masalah yang diselesaikan, dan pendekatan prototype tim Antigravity.
          </p>

          <div className="grid g2" style={{ marginTop: 20 }}>
            <div className="card">
              <div className="num">01</div>
              <h3>Tujuan Pengembangan</h3>
              <p className="mut sm">{project.goal}</p>
            </div>
            <div className="card">
              <div className="num">02</div>
              <h3>Latar Belakang</h3>
              <p className="mut sm">{background.problem}</p>
            </div>
            <div className="card" style={{ gridColumn: "1 / -1" }}>
              <div className="num">03</div>
              <h3>Konsep Aplikasi</h3>
              <p className="mut sm">{background.concept}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Fitur */}
      <div className="sec alt" id="fitur" style={{ scrollMarginTop: 72 }}>
        <div className="w">
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              flexWrap: "wrap",
              gap: 10,
            }}
          >
            <h2>Fitur utama</h2>
            <span className="pill">{features.length} fitur pembeli</span>
          </div>
          <p className="mut sm">
            Fitur tambahan di sisi pembeli untuk membantu membandingkan dan memilih produk.
          </p>

          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: 16,
              marginTop: 20,
            }}
          >
            {features.map((f, i) => (
              <article key={f.title} className="card">
                <div className="split" style={{ gap: 24 }}>
                  <Shot src={f.image} alt={f.title} />
                  <div>
                    <span className="badge a">Fitur 0{i + 1}</span>
                    <h3 style={{ fontSize: 20, margin: "10px 0 8px" }}>
                      {f.title}
                    </h3>
                    <p className="sm" style={{ marginBottom: 8 }}>
                      <strong>Fungsi:</strong>{" "}
                      <span className="mut">{f.function}</span>
                    </p>
                    <p className="sm">
                      <strong>Manfaat:</strong>{" "}
                      <span className="mut">{f.benefit}</span>
                    </p>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      </div>

      {/* Galeri */}
      <div className="sec" id="galeri" style={{ scrollMarginTop: 72 }}>
        <div className="w">
          <h2>Dokumentasi tampilan</h2>
          <p className="mut sm">Cuplikan antarmuka utama prototype TOCO.</p>
          <div className="grid g2" style={{ marginTop: 20 }}>
            {gallery.map((g) => (
              <figure
                key={g.caption}
                className="card"
                style={{ margin: 0, padding: 14 }}
              >
                <Shot src={g.src} alt={g.caption} />
                <figcaption
                  className="sm mut"
                  style={{ marginTop: 10, fontWeight: 500 }}
                >
                  {g.caption}
                </figcaption>
              </figure>
            ))}
          </div>
        </div>
      </div>

      {/* Teknologi */}
      <div className="sec alt" id="teknologi" style={{ scrollMarginTop: 72 }}>
        <div className="w">
          <h2>Teknologi &amp; tools</h2>
          <p className="mut sm">
            Stack yang digunakan untuk membangun dan men-deploy prototype.
          </p>
          <div className="grid g3" style={{ marginTop: 20 }}>
            {techStack.map((t) => (
              <article key={t.group} className="card">
                <h3>{t.group}</h3>
                <div
                  style={{
                    display: "flex",
                    flexWrap: "wrap",
                    gap: 6,
                    marginTop: 10,
                  }}
                >
                  {t.items.map((item) => (
                    <span key={item} className="k">
                      {item}
                    </span>
                  ))}
                </div>
              </article>
            ))}
          </div>
        </div>
      </div>

      {/* Tim */}
      <div className="sec" id="tim" style={{ scrollMarginTop: 72 }}>
        <div className="w">
          <h2>Kontribusi tim</h2>
          <p className="mut sm">
            Pembagian peran dan fitur yang dikerjakan oleh anggota Team Antigravity.
          </p>
          <div className="grid g3" style={{ marginTop: 20 }}>
            {team.map((m) => (
              <article key={m.name} className="card stu a">
                <div className="top">
                  <span className="badge a">Antigravity</span>
                </div>
                <h3>{m.name}</h3>
                <div className="role">{m.role}</div>
                <ul
                  className="sm mut"
                  style={{
                    margin: "8px 0 0",
                    paddingLeft: 18,
                    display: "flex",
                    flexDirection: "column",
                    gap: 4,
                  }}
                >
                  {m.tasks.map((t) => (
                    <li key={t}>{t}</li>
                  ))}
                </ul>
              </article>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}