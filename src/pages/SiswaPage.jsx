import { useCallback, useEffect, useState } from "react";
import { FiRefreshCw } from "react-icons/fi";
import FilterChips from "../components/FilterChips.jsx";
import { students as publicStudents } from "../data/ojtData.js";
import { studentsApi } from "../services/api.js";
import {
  extractStudentList,
  normalizeApiStudent,
} from "../utils/studentMapper.js";

const formatCount = (count) => String(count).padStart(2, "0");
const PUBLIC_STUDENTS_CACHE_KEY = "toco_ojt_public_students_cache";

const toPublicStudentShape = (student) => ({
  id: student.id,
  team: student.team,
  name: student.name,
  role: student.role,
  bio: student.bio,
  skills: student.skills,
  cvUrl: student.cvUrl,
});

const readCachedStudents = () => {
  try {
    const raw = window.localStorage.getItem(PUBLIC_STUDENTS_CACHE_KEY);
    const parsed = raw ? JSON.parse(raw) : null;
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : null;
  } catch {
    return null;
  }
};

const writeCachedStudents = (list) => {
  try {
    window.localStorage.setItem(
      PUBLIC_STUDENTS_CACHE_KEY,
      JSON.stringify(list.map(toPublicStudentShape)),
    );
  } catch {
    // Ignore storage errors
  }
};

const mapPublicStudents = () =>
  publicStudents.map(([team, name, role, bio, skills, cvUrl], index) => ({
    id: `public-${index + 1}`,
    team,
    name,
    role,
    bio,
    skills,
    cvUrl,
  }));

const normalizeStudentName = (name) => String(name ?? "").trim().toLowerCase();

const mergeWithPublicStudents = (apiStudents) => {
  const existingNames = new Set(
    apiStudents.map((student) => normalizeStudentName(student.name)).filter(Boolean),
  );
  const missingPublicStudents = mapPublicStudents().filter(
    (student) => !existingNames.has(normalizeStudentName(student.name)),
  );
  return [...apiStudents, ...missingPublicStudents];
};

export default function SiswaPage({ currentUser, onShowToast }) {
  const [teamFilter, setTeamFilter] = useState("all");
  const [students, setStudents] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  const loadStudents = useCallback(async () => {
    setIsLoading(true);
    setError("");
    try {
      const res = await studentsApi.list();
      const normalized = extractStudentList(res).map(normalizeApiStudent);
      const merged = mergeWithPublicStudents(normalized);
      writeCachedStudents(merged);
      setStudents(currentUser ? merged : merged.map(toPublicStudentShape));
    } catch (err) {
      if (err.response?.status === 401) {
        setStudents(mergeWithPublicStudents(readCachedStudents() || []));
      } else {
        setError(
          err.response?.data?.error ||
            err.response?.data?.message ||
            "Gagal memuat daftar siswa dari server.",
        );
      }
    } finally {
      setIsLoading(false);
    }
  }, [currentUser]);

  useEffect(() => {
    loadStudents();
  }, [loadStudents]);

  const filteredStudents = students
    .map((student, index) => ({ student, index }))
    .filter(({ student }) => teamFilter === "all" || student.team === teamFilter);

  return (
    <section className="page on" id="p-siswa">
      <div className="hero">
        <div className="w">
          <div className="eyebrow">ORANG DI BALIK KARYA / DAFTAR SISWA</div>
          <h1>
            Daftar siswa.
            <br />
            Satu perjalanan.
          </h1>
          <p className="lead">
            Kenali siswa yang belajar dan berkolaborasi dalam program OJT. Kelola profil, keahlian, dan tautan CV online mereka di sini.
          </p>
        </div>
      </div>

      <div className="sec" style={{ paddingTop: 28 }}>
        <div className="w">
          <div
            className="col-head-row"
            style={{ alignItems: "center", marginBottom: 18 }}
          >
            <FilterChips
              label="Filter tim"
              options={[
                ["all", "Semua tim"],
                ["a", "Antigravity"],
                ["g", "Gemini"],
              ]}
              value={teamFilter}
              onChange={setTeamFilter}
            />
            {currentUser ? (
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={loadStudents}
                  disabled={isLoading}
                  title="Muat ulang daftar siswa"
                >
                  <FiRefreshCw size={14} /> Muat Ulang
                </button>
              </div>
            ) : null}
          </div>

          {isLoading ? (
            <div className="card">
              <p className="mut sm">Memuat daftar siswa...</p>
            </div>
          ) : error ? (
            <div className="card">
              <p className="login-err">{error}</p>
              <button
                type="button"
                className="btn btn-sm"
                style={{ marginTop: 10 }}
                onClick={loadStudents}
              >
                Coba Lagi
              </button>
            </div>
          ) : filteredStudents.length === 0 ? (
            <div className="card">
              <p className="mut sm">
                {students.length === 0
                  ? "Belum ada data siswa. Buat atau ubah kartu siswa melalui halaman Profile."
                  : "Tidak ada siswa pada tim yang dipilih."}
              </p>
            </div>
          ) : (
            <div className="grid g3">
              {filteredStudents.map(({ student, index }) => {
                return (
                  <div
                    className={`card stu ${student.team}`}
                    key={student.id ?? `${student.name}-${index}`}
                  >
                    <div
                      className="top"
                      style={{ justifyContent: "space-between", width: "100%" }}
                    >
                      <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
                        <span className={`badge ${student.team}`}>
                          {student.team === "a" ? "Antigravity" : "Gemini"}
                        </span>
                        / {formatCount(index + 1)}
                      </div>
                    </div>

                    <h3>{student.name}</h3>
                    <div className="role">{student.role || "Anggota Tim"}</div>
                    <p className="mut sm">
                      {student.bio || "Belum ada deskripsi singkat."}
                    </p>

                    {student.skills.length > 0 && (
                      <div
                        style={{
                          display: "flex",
                          gap: 6,
                          flexWrap: "wrap",
                          marginTop: 4,
                        }}
                      >
                        {student.skills.map((skill) => (
                          <span className="k" key={skill}>
                            {skill}
                          </span>
                        ))}
                      </div>
                    )}

                    {student.cvUrl ? (
                      <>
                        <a
                          className="btn"
                          href={student.cvUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          Lihat CV online ↗
                        </a>
                        <p
                          className="sm mut"
                          style={{ textAlign: "center", fontSize: 11 }}
                        >
                          Portofolio CV online tersedia
                        </p>
                      </>
                    ) : (
                      <>
                        <button
                          className="btn"
                          type="button"
                          onClick={() =>
                            onShowToast?.(`${student.name}: tautan CV belum diatur`)
                          }
                        >
                          Lihat CV online ↗
                        </button>
                        <p
                          className="sm mut"
                          style={{ textAlign: "center", fontSize: 11 }}
                        >
                          Tautan CV belum ditambahkan
                        </p>
                      </>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      <div className="dark">
        <div className="w">
          <div>
            <h3 style={{ fontSize: 20 }}>Potensi tumbuh lewat kesempatan.</h3>
            <p className="sm" style={{ opacity: 0.7 }}>
              Setiap pengalaman, tantangan, dan kolaborasi adalah bagian dari perjalanan kami.
            </p>
          </div>
          <div className="r">
            <b>{formatCount(students.length)} siswa / 02 tim</b>
            <span className="sm" style={{ opacity: 0.7 }}>
              Satu semangat untuk terus belajar.
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
