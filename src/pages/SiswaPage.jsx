import { useCallback, useEffect, useState } from "react";
import { FiEdit2, FiPlus, FiRefreshCw, FiTrash2 } from "react-icons/fi";
import { Link } from "react-router-dom";
import FilterChips from "../components/FilterChips.jsx";
import { studentsApi } from "../services/api.js";
import {
  extractStudentList,
  isStudentOwner,
  normalizeApiStudent,
  removeOwnedStudentRecord,
} from "../utils/studentMapper.js";

const formatCount = (count) => String(count).padStart(2, "0");

export default function SiswaPage({ currentUser, onShowToast }) {
  const [teamFilter, setTeamFilter] = useState("all");
  const [students, setStudents] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [deletingId, setDeletingId] = useState(null);

  const loadStudents = useCallback(async () => {
    setIsLoading(true);
    setError("");
    try {
      const res = await studentsApi.list();
      const rawList = extractStudentList(res);
      setStudents(rawList.map(normalizeApiStudent));
    } catch (err) {
      setError(
        err.response?.data?.error ||
          err.response?.data?.message ||
          "Gagal memuat daftar siswa dari server.",
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadStudents();
  }, [loadStudents]);

  const handleDeleteStudent = async (student) => {
    if (!isStudentOwner(student, currentUser)) {
      onShowToast?.(
        "Anda hanya dapat menghapus profil siswa milik akun Anda sendiri."
      );
      setConfirmDeleteId(null);
      return;
    }

    if (student.id === undefined || student.id === null || deletingId === student.id) {
      return;
    }
    setDeletingId(student.id);

    try {
      await studentsApi.remove(student.id);
      removeOwnedStudentRecord(student.id);
      setStudents((current) => current.filter((item) => item.id !== student.id));
      setConfirmDeleteId(null);
      onShowToast?.(`Siswa "${student.name}" berhasil dihapus`);
    } catch (err) {
      const message =
        err.response?.status === 403
          ? "Anda tidak memiliki izin untuk menghapus profil siswa ini."
          : err.response?.data?.error ||
            err.response?.data?.message ||
            "Gagal menghapus data siswa.";
      onShowToast?.(message);
    } finally {
      setDeletingId(null);
    }
  };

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
              <Link className="btn-add-task" to="/siswa/tambah">
                <FiPlus size={14} /> Tambah Siswa
              </Link>
            </div>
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
                  ? 'Belum ada data siswa. Klik "Tambah Siswa" untuk menambahkan siswa baru.'
                  : "Tidak ada siswa pada tim yang dipilih."}
              </p>
            </div>
          ) : (
            <div className="grid g3">
              {filteredStudents.map(({ student, index }) => {
                const isOwner = isStudentOwner(student, currentUser);
                const isConfirmingDelete = confirmDeleteId === student.id;
                const isDeleting = deletingId === student.id;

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

                      {isOwner && (
                        <div className="task-actions">
                          {isConfirmingDelete ? (
                            <>
                              <button
                                type="button"
                                className="btn-icon danger"
                                disabled={isDeleting}
                                onClick={() => handleDeleteStudent(student)}
                              >
                                {isDeleting ? "Hapus..." : "Ya, Hapus"}
                              </button>
                              <button
                                type="button"
                                className="btn-icon"
                                disabled={isDeleting}
                                onClick={() => setConfirmDeleteId(null)}
                              >
                                Batal
                              </button>
                            </>
                          ) : (
                            <>
                              <Link
                                to={`/siswa/edit/${student.id}`}
                                state={{ student }}
                                className="btn-icon"
                                title="Edit siswa"
                              >
                                <FiEdit2 size={12} />
                              </Link>
                              <button
                                type="button"
                                className="btn-icon danger"
                                title="Hapus siswa"
                                onClick={() => setConfirmDeleteId(student.id)}
                              >
                                <FiTrash2 size={12} />
                              </button>
                            </>
                          )}
                        </div>
                      )}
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
