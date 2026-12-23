import { useCallback, useEffect, useMemo, useState } from "react";
import {
  FiArrowLeft,
  FiArrowRight,
  FiCalendar,
  FiCheckCircle,
  FiClock,
  FiExternalLink,
  FiLogOut,
  FiMessageSquare,
  FiRefreshCw,
  FiSend,
  FiUsers,
} from "react-icons/fi";
import { useNavigate } from "react-router-dom";
import { dailyTasksApi, studentsApi, usersApi } from "../services/api.js";
import { extractStudentList, normalizeApiStudent } from "../utils/studentMapper.js";

const formatDateLabel = (rawDate) => {
  if (!rawDate) return "-";
  const [year, month, day] = String(rawDate).split("-").map(Number);
  if (!year || !month || !day) return rawDate;
  return new Date(year, month - 1, day).toLocaleDateString("id-ID", {
    weekday: "short",
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const getInitial = (name) =>
  String(name || "M").trim().charAt(0).toUpperCase() || "M";

const normalizeNameKey = (name) =>
  String(name || "").trim().replace(/\s+/g, " ").toLowerCase();

export default function PembimbingDashboardPage({
  currentUser,
  onLogout,
  onShowToast,
}) {
  const navigate = useNavigate();
  const [members, setMembers] = useState([]);
  const [reports, setReports] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedMemberId, setSelectedMemberId] = useState(null);
  const [dateFilter, setDateFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [feedbackDrafts, setFeedbackDrafts] = useState({});
  const [savingId, setSavingId] = useState(null);

  const displayName =
    currentUser?.nama ||
    currentUser?.name ||
    currentUser?.username ||
    currentUser?.email ||
    "Pembimbing";

  const loadData = useCallback(async () => {
    setIsLoading(true);
    setError("");
    try {
      const [studentsData, membersData, reportsData] = await Promise.all([
        studentsApi.list(),
        usersApi.listMembers().catch(() => []),
        dailyTasksApi.list(),
      ]);
      const listReports = Array.isArray(reportsData) ? reportsData : [];
      setReports(listReports);

      const membersByName = new Map();
      (Array.isArray(membersData) ? membersData : []).forEach((m) => {
        const key = normalizeNameKey(m?.name);
        if (key && !membersByName.has(key)) {
          membersByName.set(key, m);
        }
      });

      const studentList = extractStudentList(studentsData).map(normalizeApiStudent);
      const mappedStudents = studentList.map((student) => {
        const nameKey = normalizeNameKey(student.name);
        const matchedMember = membersByName.get(nameKey);
        return {
          id: String(student.id),
          name: student.name,
          team: student.team,
          role: student.role,
          email: matchedMember?.email || student.ownerEmail || "",
          matchedUserId: matchedMember?.id ? String(matchedMember.id) : "",
          nameKey,
        };
      });
      setMembers(mappedStudents);

      const initialDrafts = {};
      listReports.forEach((r) => {
        initialDrafts[r.id] = r.feedback || "";
      });
      setFeedbackDrafts(initialDrafts);
    } catch (err) {
      setError(
        err.response?.data?.error ||
          err.message ||
          "Gagal memuat data monitoring Daily Task."
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const reportBelongsToStudent = useCallback((report, student) => {
    if (!report || !student) return false;
    if (student.matchedUserId && String(report.userId) === student.matchedUserId) {
      return true;
    }
    if (
      student.email &&
      report.userEmail &&
      report.userEmail.trim().toLowerCase() === student.email.trim().toLowerCase()
    ) {
      return true;
    }
    const reportNameKey = normalizeNameKey(report.userName);
    return Boolean(student.nameKey && reportNameKey && reportNameKey === student.nameKey);
  }, []);

  const memberCards = useMemo(() => {
    return members.map((member) => {
      const memberReports = reports.filter((r) =>
        reportBelongsToStudent(r, member)
      );
      const reviewedCount = memberReports.filter(
        (r) => r.feedbackStatus === "reviewed"
      ).length;
      return {
        ...member,
        totalReports: memberReports.length,
        reviewedCount,
        pendingCount: memberReports.length - reviewedCount,
        latestDate: memberReports[0]?.date || "",
      };
    });
  }, [members, reports, reportBelongsToStudent]);

  const selectedMember = useMemo(
    () => memberCards.find((m) => m.id === selectedMemberId) || null,
    [memberCards, selectedMemberId]
  );

  const studentReports = useMemo(
    () =>
      reports.filter((item) =>
        members.some((student) => reportBelongsToStudent(item, student))
      ),
    [reports, members, reportBelongsToStudent]
  );

  const stats = useMemo(() => {
    const reviewed = studentReports.filter(
      (item) => item.feedbackStatus === "reviewed"
    ).length;
    return {
      members: members.length,
      total: studentReports.length,
      reviewed,
      pending: studentReports.length - reviewed,
    };
  }, [members, studentReports]);

  const filteredReports = useMemo(() => {
    if (!selectedMember) return [];
    return reports.filter((item) => {
      if (!reportBelongsToStudent(item, selectedMember)) {
        return false;
      }
      if (dateFilter && item.date !== dateFilter) return false;
      if (statusFilter !== "all" && item.feedbackStatus !== statusFilter) {
        return false;
      }
      return true;
    });
  }, [reports, selectedMember, reportBelongsToStudent, dateFilter, statusFilter]);

  const handleOpenMember = (memberId) => {
    setSelectedMemberId(memberId);
    setDateFilter("");
    setStatusFilter("all");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleFeedbackSubmit = async (event, reportId) => {
    event.preventDefault();
    const feedbackText = String(feedbackDrafts[reportId] || "").trim();
    if (!feedbackText) {
      onShowToast?.("Kolom feedback tidak boleh kosong.");
      return;
    }

    setSavingId(reportId);
    try {
      const updated = await dailyTasksApi.submitFeedback(reportId, feedbackText);
      setReports((prev) =>
        prev.map((item) => (item.id === reportId ? updated : item))
      );
      setFeedbackDrafts((prev) => ({
        ...prev,
        [reportId]: updated.feedback || feedbackText,
      }));
      onShowToast?.("Feedback dan evaluasi berhasil disimpan.");
    } catch (err) {
      onShowToast?.(
        err.response?.data?.error || "Gagal menyimpan feedback."
      );
    } finally {
      setSavingId(null);
    }
  };

  const handleLogoutClick = () => {
    onLogout?.();
    onShowToast?.("Anda telah keluar.");
    navigate("/login");
  };

  return (
    <section className="page on" id="p-pembimbing-dashboard">
      <div className="hero">
        <div className="w">
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "flex-start",
              gap: 16,
              flexWrap: "wrap",
            }}
          >
            <div>
              <div className="eyebrow">DASHBOARD PEMBIMBING / MONITORING OJT</div>
              <h1>
                {selectedMember
                  ? `Daily Task: ${selectedMember.name}`
                  : `Monitoring, ${displayName}.`}
              </h1>
              <p className="lead">
                {selectedMember
                  ? "Tinjau laporan aktivitas harian peserta ini dan berikan komentar, evaluasi, atau arahan. Laporan peserta bersifat baca-saja."
                  : "Pilih kartu peserta di bawah untuk melihat Daily Task harian dan memberikan komentar, evaluasi, serta arahan."}
              </p>
            </div>
            <button
              type="button"
              className="btn"
              onClick={handleLogoutClick}
              style={{ color: "#d93848" }}
            >
              <FiLogOut size={16} /> Keluar
            </button>
          </div>

          <div className="grid g4" style={{ marginTop: 24 }}>
            <div className="card stat">
              <b>{String(stats.members).padStart(2, "0")}</b>
              <span className="mut sm">Peserta OJT</span>
            </div>
            <div className="card stat">
              <b>{String(stats.total).padStart(2, "0")}</b>
              <span className="mut sm">Total Laporan</span>
            </div>
            <div className="card stat">
              <b style={{ color: "var(--grn)" }}>
                {String(stats.reviewed).padStart(2, "0")}
              </b>
              <span className="mut sm">Sudah dievaluasi</span>
            </div>
            <div className="card stat">
              <b style={{ color: "var(--pri)" }}>
                {String(stats.pending).padStart(2, "0")}
              </b>
              <span className="mut sm">Menunggu evaluasi</span>
            </div>
          </div>
        </div>
      </div>

      <div className="sec" style={{ paddingTop: 28 }}>
        <div className="w">
          {isLoading ? (
            <div className="card">
              <p className="mut sm">Memuat data monitoring Daily Task...</p>
            </div>
          ) : error ? (
            <div className="card">
              <p className="login-err">{error}</p>
              <button
                type="button"
                className="btn btn-sm"
                style={{ marginTop: 10 }}
                onClick={loadData}
              >
                <FiRefreshCw size={14} /> Coba Lagi
              </button>
            </div>
          ) : !selectedMember ? (
            /* Tampilan 1: Kartu Masing-Masing Peserta */
            <div>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  gap: 12,
                  flexWrap: "wrap",
                  marginBottom: 18,
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <FiUsers size={18} />
                  <h2 style={{ fontSize: 22, margin: 0 }}>
                    Daftar Peserta OJT ({memberCards.length})
                  </h2>
                </div>
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={loadData}
                  disabled={isLoading}
                >
                  <FiRefreshCw size={14} /> Muat Ulang
                </button>
              </div>

              {memberCards.length === 0 ? (
                <div className="card">
                  <p className="mut sm">
                    Belum ada peserta OJT (Member) yang terdaftar.
                  </p>
                </div>
              ) : (
                <div className="grid g3">
                  {memberCards.map((member) => (
                    <button
                      key={member.id}
                      type="button"
                      className="card"
                      onClick={() => handleOpenMember(member.id)}
                      style={{
                        textAlign: "left",
                        display: "flex",
                        flexDirection: "column",
                        gap: 12,
                        cursor: "pointer",
                        transition: "transform .15s, border-color .15s",
                      }}
                    >
                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: 12,
                          width: "100%",
                        }}
                      >
                        <div
                          aria-hidden="true"
                          style={{
                            width: 44,
                            height: 44,
                            minWidth: 44,
                            borderRadius: "50%",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            fontWeight: 700,
                            fontSize: 17,
                            background: "var(--pri-s)",
                            color: "var(--pri)",
                          }}
                        >
                          {getInitial(member.name)}
                        </div>
                        <div style={{ minWidth: 0 }}>
                          <h3
                            style={{
                              fontSize: 17,
                              margin: 0,
                              overflow: "hidden",
                              textOverflow: "ellipsis",
                              whiteSpace: "nowrap",
                            }}
                          >
                            {member.name}
                          </h3>
                          <p
                            className="sm mut"
                            style={{
                              fontSize: 12,
                              overflow: "hidden",
                              textOverflow: "ellipsis",
                              whiteSpace: "nowrap",
                            }}
                          >
                            {member.role || member.email || "Peserta OJT"}
                          </p>
                        </div>
                      </div>

                      <div
                        style={{
                          display: "flex",
                          gap: 8,
                          flexWrap: "wrap",
                        }}
                      >
                        <span className={`badge ${member.team}`}>
                          {member.team === "g" ? "Gemini" : "Antigravity"}
                        </span>
                        <span className="k">
                          {member.totalReports} Laporan
                        </span>
                        <span className="badge g">
                          {member.reviewedCount} Dievaluasi
                        </span>
                        {member.pendingCount > 0 ? (
                          <span className="badge a">
                            {member.pendingCount} Menunggu
                          </span>
                        ) : null}
                      </div>

                      {member.latestDate ? (
                        <p className="sm mut" style={{ fontSize: 12 }}>
                          Laporan terakhir: {formatDateLabel(member.latestDate)}
                        </p>
                      ) : (
                        <p className="sm mut" style={{ fontSize: 12 }}>
                          Belum ada laporan dikirim
                        </p>
                      )}

                      <div
                        style={{
                          marginTop: "auto",
                          paddingTop: 10,
                          borderTop: "1px solid var(--line)",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "space-between",
                          color: "var(--pri)",
                          fontWeight: 600,
                          fontSize: 13,
                          width: "100%",
                        }}
                      >
                        <span>Lihat Daily Task</span>
                        <FiArrowRight size={15} />
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          ) : (
            /* Tampilan 2: Daily Task Peserta Terpilih (Baca-Saja + Feedback Pembimbing) */
            <div>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  gap: 12,
                  flexWrap: "wrap",
                  marginBottom: 16,
                }}
              >
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={() => setSelectedMemberId(null)}
                >
                  <FiArrowLeft size={14} /> Kembali ke Daftar Peserta
                </button>
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={loadData}
                  disabled={isLoading}
                >
                  <FiRefreshCw size={14} /> Muat Ulang
                </button>
              </div>

              <div
                className="card"
                style={{
                  padding: 16,
                  marginBottom: 20,
                  display: "flex",
                  gap: 12,
                  flexWrap: "wrap",
                  alignItems: "center",
                  justifyContent: "space-between",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    gap: 10,
                    flexWrap: "wrap",
                    alignItems: "center",
                  }}
                >
                  <input
                    type="date"
                    className="input"
                    value={dateFilter}
                    onChange={(e) => setDateFilter(e.target.value)}
                    aria-label="Filter berdasarkan tanggal"
                    style={{ width: "auto", padding: "7px 10px" }}
                  />

                  <select
                    className="input"
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                    aria-label="Filter status evaluasi"
                    style={{ width: "auto", padding: "7px 10px" }}
                  >
                    <option value="all">Semua Status</option>
                    <option value="pending">Menunggu evaluasi</option>
                    <option value="reviewed">Sudah dievaluasi</option>
                  </select>

                  {dateFilter || statusFilter !== "all" ? (
                    <button
                      type="button"
                      className="btn btn-sm"
                      onClick={() => {
                        setDateFilter("");
                        setStatusFilter("all");
                      }}
                    >
                      Reset Filter
                    </button>
                  ) : null}
                </div>

                <span className="sm mut">
                  Menampilkan {filteredReports.length} dari{" "}
                  {selectedMember.totalReports} laporan
                </span>
              </div>

              {filteredReports.length === 0 ? (
                <div className="card">
                  <p className="mut sm">
                    {selectedMember.totalReports === 0
                      ? `${selectedMember.name} belum mengirimkan laporan Daily Task.`
                      : "Tidak ada laporan Daily Task yang sesuai dengan filter tanggal/status."}
                  </p>
                </div>
              ) : (
                <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                  {filteredReports.map((report) => {
                    const isReviewed = report.feedbackStatus === "reviewed";
                    const isSaving = savingId === report.id;

                    return (
                      <div
                        className="card"
                        key={report.id}
                        style={{ padding: 22 }}
                      >
                        <div
                          style={{
                            display: "flex",
                            justifyContent: "space-between",
                            alignItems: "flex-start",
                            gap: 12,
                            flexWrap: "wrap",
                            marginBottom: 12,
                          }}
                        >
                          <div
                            className="sm mut"
                            style={{
                              display: "inline-flex",
                              alignItems: "center",
                              gap: 6,
                              fontWeight: 600,
                            }}
                          >
                            <FiCalendar size={14} />{" "}
                            {formatDateLabel(report.date)}
                          </div>

                          <span
                            className={`badge ${isReviewed ? "g" : "a"}`}
                            style={{
                              display: "inline-flex",
                              alignItems: "center",
                              gap: 5,
                            }}
                          >
                            {isReviewed ? (
                              <>
                                <FiCheckCircle size={12} /> Sudah dievaluasi
                              </>
                            ) : (
                              <>
                                <FiClock size={12} /> Menunggu evaluasi
                              </>
                            )}
                          </span>
                        </div>

                        {report.title ? (
                          <h3 style={{ fontSize: 17, marginBottom: 6 }}>
                            {report.title}
                          </h3>
                        ) : null}

                        <p
                          className="sm"
                          style={{ whiteSpace: "pre-line", marginBottom: 12 }}
                        >
                          {report.description}
                        </p>

                        {report.obstacles ? (
                          <div
                            style={{
                              padding: "10px 12px",
                              borderRadius: 10,
                              background: "var(--alt)",
                              border: "1px solid var(--line)",
                              marginBottom: 12,
                            }}
                          >
                            <div
                              className="sm"
                              style={{ fontWeight: 600, fontSize: 12 }}
                            >
                              Kendala yang dihadapi:
                            </div>
                            <p
                              className="sm mut"
                              style={{ whiteSpace: "pre-line", marginTop: 2 }}
                            >
                              {report.obstacles}
                            </p>
                          </div>
                        ) : null}

                        {report.documentationUrl ? (
                          <div style={{ marginBottom: 14 }}>
                            <a
                              href={report.documentationUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="btn btn-sm"
                            >
                              <FiExternalLink size={13} /> Buka Dokumentasi Hasil
                              Kerja
                            </a>
                          </div>
                        ) : null}

                        {/* Kolom Feedback Khusus Pembimbing (Tanpa Edit/Hapus Laporan Member) */}
                        <form
                          onSubmit={(e) => handleFeedbackSubmit(e, report.id)}
                          style={{
                            padding: 14,
                            borderRadius: 12,
                            background: isReviewed
                              ? "var(--grn-s)"
                              : "var(--alt)",
                            border: "1px solid var(--line)",
                            display: "flex",
                            flexDirection: "column",
                            gap: 10,
                          }}
                        >
                          <div
                            style={{
                              display: "flex",
                              justifyContent: "space-between",
                              alignItems: "center",
                              gap: 8,
                              flexWrap: "wrap",
                            }}
                          >
                            <label
                              htmlFor={`feedback-${report.id}`}
                              style={{
                                display: "inline-flex",
                                alignItems: "center",
                                gap: 6,
                                fontSize: 13,
                                fontWeight: 600,
                                color: isReviewed ? "var(--grn)" : "var(--ink)",
                              }}
                            >
                              <FiMessageSquare size={14} /> Komentar, Evaluasi
                              &amp; Arahan Pembimbing
                            </label>
                            {report.feedbackAt ? (
                              <span className="sm mut" style={{ fontSize: 11 }}>
                                Terakhir diperbarui:{" "}
                                {new Date(report.feedbackAt).toLocaleString(
                                  "id-ID"
                                )}
                              </span>
                            ) : null}
                          </div>

                          <textarea
                            id={`feedback-${report.id}`}
                            rows={2}
                            className="input"
                            placeholder="Tuliskan komentar, evaluasi, atau arahan untuk Member..."
                            value={feedbackDrafts[report.id] ?? ""}
                            onChange={(e) =>
                              setFeedbackDrafts((prev) => ({
                                ...prev,
                                [report.id]: e.target.value,
                              }))
                            }
                            required
                          />

                          <div
                            style={{
                              display: "flex",
                              justifyContent: "flex-end",
                            }}
                          >
                            <button
                              type="submit"
                              className="btn p btn-sm"
                              disabled={isSaving}
                            >
                              <FiSend size={13} />
                              {isSaving
                                ? "Menyimpan..."
                                : isReviewed
                                  ? "Perbarui Feedback"
                                  : "Kirim Feedback"}
                            </button>
                          </div>
                        </form>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
