import { useEffect, useState } from "react";
import { FiEdit2, FiExternalLink, FiPlus, FiTrash2 } from "react-icons/fi";
import { Link, useNavigate } from "react-router-dom";
import { deleteAccount, studentsApi } from "../services/api.js";
import { getRoleHomePath } from "../utils/authStorage.js";
import {
  extractStudentList,
  isStudentOwner,
  normalizeApiStudent,
} from "../utils/studentMapper.js";

function getUserDisplayName(user) {
  return user?.nama || user?.username || user?.name || user?.email || "Pengguna";
}

function getUserInitial(user) {
  const name = getUserDisplayName(user);
  return name.trim().charAt(0).toUpperCase() || "U";
}

export default function ProfilePage({ currentUser, onLogout, onShowToast }) {
  const navigate = useNavigate();
  const [myStudent, setMyStudent] = useState(null);
  const [isLoadingStudent, setIsLoadingStudent] = useState(true);
  const [studentError, setStudentError] = useState("");
  const [confirmDeleteAccount, setConfirmDeleteAccount] = useState(false);
  const [isDeletingAccount, setIsDeletingAccount] = useState(false);
  const userRole = String(currentUser?.role || "member").toLowerCase();
  const isPembimbing = userRole === "pembimbing" || userRole === "admin";
  const roleLabel =
    userRole === "pembimbing"
      ? "Pembimbing (Supervisor/Mentor)"
      : userRole === "admin"
        ? "Admin"
        : "Member (Peserta OJT)";

  useEffect(() => {
    if (!currentUser || isPembimbing) {
      setMyStudent(null);
      setIsLoadingStudent(false);
      return undefined;
    }

    let ignore = false;
    const loadMyStudent = async () => {
      setIsLoadingStudent(true);
      setStudentError("");
      try {
        const res = await studentsApi.list();
        if (ignore) return;
        const students = extractStudentList(res).map(normalizeApiStudent);
        const owned =
          students.find((student) => isStudentOwner(student, currentUser)) ||
          null;
        setMyStudent(owned);
      } catch (err) {
        if (ignore) return;
        setStudentError(
          err.response?.data?.error ||
            err.response?.data?.message ||
            "Gagal memuat data kartu siswa."
        );
      } finally {
        if (!ignore) setIsLoadingStudent(false);
      }
    };

    loadMyStudent();
    return () => {
      ignore = true;
    };
  }, [currentUser, isPembimbing]);

  if (!currentUser) {
    return (
      <section className="page on" id="p-profile">
        <div className="sec alt">
          <div className="w" style={{ maxWidth: "520px" }}>
            <div className="card" style={{ padding: "28px", textAlign: "center" }}>
              <div className="eyebrow">PROFIL PESERTA</div>
              <h1 style={{ fontSize: "24px", marginBottom: "10px" }}>
                Anda belum masuk
              </h1>
              <p className="sm mut" style={{ marginBottom: "20px" }}>
                Silakan masuk terlebih dahulu untuk melihat halaman profil.
              </p>
              <Link className="btn p" to="/login">
                Masuk ke Akun
              </Link>
            </div>
          </div>
        </div>
      </section>
    );
  }

  const displayName = getUserDisplayName(currentUser);
  const initial = getUserInitial(currentUser);

  const handleLogoutClick = () => {
    onLogout?.();
    onShowToast?.("Anda telah keluar.");
    navigate("/login");
  };

  const handleDeleteAccount = async () => {
    if (isDeletingAccount) return;
    setIsDeletingAccount(true);
    try {
      await deleteAccount();
      onLogout?.();
      onShowToast?.("Akun Anda berhasil dihapus.");
      navigate("/login");
    } catch (err) {
      onShowToast?.(
        err.response?.data?.error || "Gagal menghapus akun."
      );
      setIsDeletingAccount(false);
    }
  };

  return (
    <section className="page on" id="p-profile">
      <div className="sec alt" style={{ minHeight: "70vh", display: "flex", alignItems: "center" }}>
        <div className="w" style={{ maxWidth: "540px", width: "100%" }}>
          <div className="card" style={{ padding: "32px" }}>
            <div className="eyebrow" style={{ marginBottom: "12px" }}>
              PROFIL SAYA
            </div>

            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "16px",
                marginBottom: "24px",
              }}
            >
              {/* Avatar Lingkaran Inisial Nama Depan */}
              <div
                aria-label={`Avatar ${displayName}`}
                style={{
                  width: "68px",
                  height: "68px",
                  minWidth: "68px",
                  borderRadius: "50%",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: "28px",
                  fontWeight: 700,
                  background: "var(--pri, #2563eb)",
                  color: "#fff",
                  userSelect: "none",
                }}
              >
                {initial}
              </div>

              <div>
                <h1 style={{ fontSize: "24px", margin: "0 0 4px 0" }}>
                  {displayName}
                </h1>
                <div className="sm mut">
                  {currentUser.email || "Peserta On the Job Training"}
                </div>
              </div>
            </div>

            <div
              style={{
                borderTop: "1px solid var(--line)",
                borderBottom: "1px solid var(--line)",
                padding: "16px 0",
                marginBottom: "24px",
                display: "flex",
                flexDirection: "column",
                gap: "12px",
              }}
            >
              <div>
                <div className="sm mut">Nama / Username</div>
                <div style={{ fontWeight: 600 }}>{displayName}</div>
              </div>

              {currentUser.email ? (
                <div>
                  <div className="sm mut">Email</div>
                  <div style={{ fontWeight: 600 }}>{currentUser.email}</div>
                </div>
              ) : null}

              <div>
                <div className="sm mut">Peran / Role</div>
                <div style={{ marginTop: "4px" }}>
                  <span className={`badge ${isPembimbing ? "g" : "a"}`}>
                    {roleLabel}
                  </span>
                </div>
              </div>
            </div>

            {isPembimbing ? (
              <div
                style={{
                  padding: "16px",
                  borderRadius: "10px",
                  border: "1px solid var(--line)",
                  background: "var(--alt)",
                  marginBottom: "24px",
                }}
              >
                <div className="eyebrow" style={{ marginBottom: "6px" }}>
                  PERAN PEMBIMBING
                </div>
                <p className="sm mut" style={{ margin: 0 }}>
                  Anda masuk sebagai Pembimbing. Anda dapat memantau laporan
                  Daily Task seluruh peserta OJT serta memberikan komentar,
                  evaluasi, dan arahan melalui Dashboard Pembimbing.
                </p>
              </div>
            ) : (
              <div style={{ marginBottom: "24px" }}>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: "12px",
                  marginBottom: "12px",
                  flexWrap: "wrap",
                }}
              >
                <div className="eyebrow" style={{ margin: 0 }}>
                  KARTU SISWA SAYA
                </div>
                {myStudent ? (
                  <Link
                    to={`/siswa/edit/${myStudent.id}`}
                    state={{ student: myStudent, returnTo: "/profile" }}
                    className="btn btn-sm p"
                  >
                    <FiEdit2 size={14} /> Edit Profil Siswa
                  </Link>
                ) : !isLoadingStudent && !studentError ? (
                  <Link
                    to="/siswa/tambah"
                    state={{ returnTo: "/profile" }}
                    className="btn btn-sm p"
                  >
                    <FiPlus size={14} /> Buat Kartu Siswa
                  </Link>
                ) : null}
              </div>

              {isLoadingStudent ? (
                <p className="sm mut">Memuat kartu siswa...</p>
              ) : studentError ? (
                <p className="login-err">{studentError}</p>
              ) : myStudent ? (
                <div
                  className={`card stu ${myStudent.team}`}
                  style={{ padding: "18px" }}
                >
                  <div
                    className="top"
                    style={{
                      justifyContent: "space-between",
                      width: "100%",
                      marginBottom: "8px",
                    }}
                  >
                    <span className={`badge ${myStudent.team}`}>
                      {myStudent.team === "a" ? "Antigravity" : "Gemini"}
                    </span>
                    <Link
                      to="/siswa"
                      className="sm mut"
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: "4px",
                      }}
                    >
                      Lihat di Daftar Siswa <FiExternalLink size={12} />
                    </Link>
                  </div>

                  <h3 style={{ margin: "0 0 2px 0" }}>{myStudent.name}</h3>
                  <div className="role">{myStudent.role || "Anggota Tim"}</div>
                  <p className="mut sm" style={{ marginTop: "6px" }}>
                    {myStudent.bio || "Belum ada deskripsi singkat."}
                  </p>

                  {myStudent.skills.length > 0 && (
                    <div
                      style={{
                        display: "flex",
                        gap: 6,
                        flexWrap: "wrap",
                        marginTop: 8,
                      }}
                    >
                      {myStudent.skills.map((skill) => (
                        <span className="k" key={skill}>
                          {skill}
                        </span>
                      ))}
                    </div>
                  )}

                  {myStudent.cvUrl ? (
                    <a
                      className="btn"
                      href={myStudent.cvUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{ marginTop: "12px" }}
                    >
                      Lihat CV online ↗
                    </a>
                  ) : null}
                </div>
              ) : (
                <div
                  style={{
                    padding: "16px",
                    borderRadius: "10px",
                    border: "1px dashed var(--line)",
                    background: "var(--alt)",
                  }}
                >
                  <p className="sm mut" style={{ margin: 0 }}>
                    Akun ini belum memiliki kartu siswa. Buat kartu siswa agar
                    profil Anda tampil di halaman Daftar siswa.
                  </p>
                </div>
              )}
              </div>
            )}

            <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
              <Link className="btn p" to={getRoleHomePath(currentUser)}>
                {isPembimbing ? "Dashboard Pembimbing" : "Daily Task Saya"}
              </Link>
              <Link className="btn" to="/">
                ← Kembali ke Beranda
              </Link>
              <button
                type="button"
                className="btn"
                style={{ color: "#d93848" }}
                onClick={handleLogoutClick}
              >
                Keluar
              </button>
            </div>

            {userRole !== "admin" ? (
              <div
                style={{
                  marginTop: "24px",
                  paddingTop: "18px",
                  borderTop: "1px solid var(--line)",
                }}
              >
                {!confirmDeleteAccount ? (
                  <button
                    type="button"
                    className="btn btn-sm"
                    style={{ color: "#d93848", borderColor: "#f3c5ca" }}
                    onClick={() => setConfirmDeleteAccount(true)}
                  >
                    <FiTrash2 size={14} /> Hapus Akun
                  </button>
                ) : (
                  <div
                    style={{
                      padding: "14px",
                      borderRadius: "10px",
                      border: "1px solid #f3c5ca",
                      background: "var(--alt)",
                      display: "flex",
                      flexDirection: "column",
                      gap: "10px",
                    }}
                  >
                    <p className="sm" style={{ margin: 0, fontWeight: 500 }}>
                      Yakin ingin menghapus akun Anda secara permanen? Tindakan ini tidak dapat dibatalkan.
                    </p>
                    <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                      <button
                        type="button"
                        className="btn btn-sm"
                        style={{
                          background: "#d93848",
                          color: "#fff",
                          borderColor: "#d93848",
                        }}
                        disabled={isDeletingAccount}
                        onClick={handleDeleteAccount}
                      >
                        {isDeletingAccount ? "Menghapus..." : "Ya, Hapus Akun"}
                      </button>
                      <button
                        type="button"
                        className="btn btn-sm"
                        disabled={isDeletingAccount}
                        onClick={() => setConfirmDeleteAccount(false)}
                      >
                        Batal
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </section>
  );
}