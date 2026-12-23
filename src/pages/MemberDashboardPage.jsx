import { useCallback, useEffect, useMemo, useState } from "react";
import {
  FiCalendar,
  FiCheckCircle,
  FiClock,
  FiEdit2,
  FiExternalLink,
  FiLogOut,
  FiMessageSquare,
  FiPlus,
  FiRefreshCw,
  FiTrash2,
} from "react-icons/fi";
import { useNavigate } from "react-router-dom";
import { dailyTasksApi, tasksApi } from "../services/api.js";
import { extractTaskList, getTaskDates } from "../utils/taskMapper.js";

const getTodayIso = () => new Date().toISOString().slice(0, 10);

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

const emptyForm = () => ({
  date: getTodayIso(),
  title: "",
  description: "",
  obstacles: "",
  documentationUrl: "",
});

const normalizePersonName = (value) =>
  String(value || "").trim().replace(/\s+/g, " ").toLowerCase();

const isTaskAssignedToUser = (task, user) => {
  const rawAssignee =
    task?.assignee || task?.pic || task?.penanggung_jawab || "";
  const userName = normalizePersonName(
    user?.nama || user?.name || user?.username || ""
  );
  if (!rawAssignee || !userName) return false;

  const userFirst = userName.split(" ")[0];
  const parts = String(rawAssignee)
    .split(/[,/&]+/)
    .map((p) => normalizePersonName(p))
    .filter(Boolean);

  return parts.some(
    (part) =>
      part === userName ||
      (userFirst &&
        userFirst.length >= 3 &&
        (part === userFirst ||
          part.startsWith(`${userFirst} `) ||
          userName.startsWith(`${part} `)))
  );
};

export default function MemberDashboardPage({
  currentUser,
  onLogout,
  onShowToast,
}) {
  const navigate = useNavigate();
  const [reports, setReports] = useState([]);
  const [myTeamTasks, setMyTeamTasks] = useState([]);
  const [selectedTeamTaskId, setSelectedTeamTaskId] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [formData, setFormData] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [dateFilter, setDateFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  const displayName =
    currentUser?.nama ||
    currentUser?.name ||
    currentUser?.username ||
    currentUser?.email ||
    "Peserta OJT";

  const applyTeamTaskToForm = useCallback((task) => {
    if (!task) return;
    const { startDate, dueDate } = getTaskDates(task);
    setFormData((prev) => ({
      ...prev,
      date: startDate || dueDate || getTodayIso(),
      title: task.title || task.name || "",
      description: task.description || task.desc || "",
    }));
  }, []);

  const loadReports = useCallback(async () => {
    setIsLoading(true);
    setError("");
    try {
      const [reportsData, tasksRes] = await Promise.all([
        dailyTasksApi.list(),
        tasksApi.list().catch(() => []),
      ]);
      setReports(Array.isArray(reportsData) ? reportsData : []);

      const allTasks = extractTaskList(tasksRes);
      const ownedTasks = allTasks.filter((task) =>
        isTaskAssignedToUser(task, currentUser)
      );
      setMyTeamTasks(ownedTasks);

      if (ownedTasks.length > 0) {
        const firstTask = ownedTasks[0];
        const firstId = String(firstTask.id ?? firstTask.code ?? "0");
        setSelectedTeamTaskId((prev) => prev || firstId);
        setFormData((prev) => {
          if (prev.title || prev.description) return prev;
          const { startDate, dueDate } = getTaskDates(firstTask);
          return {
            ...prev,
            date: startDate || dueDate || getTodayIso(),
            title: firstTask.title || firstTask.name || "",
            description: firstTask.description || firstTask.desc || "",
          };
        });
      }
    } catch (err) {
      setError(
        err.response?.data?.error ||
          err.message ||
          "Gagal memuat riwayat Daily Task."
      );
    } finally {
      setIsLoading(false);
    }
  }, [currentUser]);

  useEffect(() => {
    loadReports();
  }, [loadReports]);

  const stats = useMemo(() => {
    const reviewed = reports.filter(
      (item) => item.feedbackStatus === "reviewed"
    ).length;
    return {
      total: reports.length,
      reviewed,
      pending: reports.length - reviewed,
    };
  }, [reports]);

  const filteredReports = useMemo(() => {
    return reports.filter((item) => {
      if (dateFilter && item.date !== dateFilter) return false;
      if (statusFilter !== "all" && item.feedbackStatus !== statusFilter) {
        return false;
      }
      return true;
    });
  }, [reports, dateFilter, statusFilter]);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSelectTeamTask = (event) => {
    const taskId = event.target.value;
    setSelectedTeamTaskId(taskId);
    if (!taskId) {
      setFormData(emptyForm());
      return;
    }
    const matched = myTeamTasks.find(
      (task, idx) => String(task.id ?? task.code ?? idx) === taskId
    );
    if (matched) {
      applyTeamTaskToForm(matched);
    }
  };

  const handleStartEdit = (report) => {
    setEditingId(report.id);
    setFormData({
      date: report.date || getTodayIso(),
      title: report.title || "",
      description: report.description || "",
      obstacles: report.obstacles || "",
      documentationUrl: report.documentationUrl || "",
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleCancelEdit = () => {
    setEditingId(null);
    setFormData(emptyForm());
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!formData.date) {
      onShowToast?.("Tanggal kegiatan wajib diisi.");
      return;
    }
    if (!formData.description.trim()) {
      onShowToast?.("Deskripsi pekerjaan wajib diisi.");
      return;
    }

    const rawDocUrl = formData.documentationUrl.trim();
    const normalizedDocUrl =
      rawDocUrl && !/^https?:\/\//i.test(rawDocUrl)
        ? `https://${rawDocUrl}`
        : rawDocUrl;

    const payload = {
      date: formData.date,
      title: formData.title.trim(),
      description: formData.description.trim(),
      obstacles: formData.obstacles.trim(),
      documentationUrl: normalizedDocUrl,
    };

    setIsSubmitting(true);
    try {
      if (editingId) {
        const updated = await dailyTasksApi.update(editingId, payload);
        setReports((prev) =>
          prev.map((item) => (item.id === editingId ? updated : item))
        );
        onShowToast?.("Laporan Daily Task berhasil diperbarui.");
        setEditingId(null);
        setFormData(emptyForm());
      } else {
        const created = await dailyTasksApi.create(payload);
        setReports((prev) => [created, ...prev]);
        onShowToast?.("Laporan Daily Task berhasil dikirim.");
        setSelectedTeamTaskId("");
        setFormData(emptyForm());
      }
    } catch (err) {
      onShowToast?.(
        err.response?.data?.error || "Gagal menyimpan laporan Daily Task."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Yakin ingin menghapus laporan Daily Task ini?")) return;
    setDeletingId(id);
    try {
      await dailyTasksApi.remove(id);
      setReports((prev) => prev.filter((item) => item.id !== id));
      if (editingId === id) {
        handleCancelEdit();
      }
      onShowToast?.("Laporan Daily Task berhasil dihapus.");
    } catch (err) {
      onShowToast?.(
        err.response?.data?.error || "Gagal menghapus laporan Daily Task."
      );
    } finally {
      setDeletingId(null);
    }
  };

  const handleLogoutClick = () => {
    onLogout?.();
    onShowToast?.("Anda telah keluar.");
    navigate("/login");
  };

  return (
    <section className="page on" id="p-member-dashboard">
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
              <div className="eyebrow">DASHBOARD MEMBER / PESERTA OJT</div>
              <h1>Halo, {displayName}.</h1>
              <p className="lead">
                Catat aktivitas harian, kendala, dan tautan dokumentasi
                pekerjaan Anda. Pantau juga evaluasi serta arahan dari
                Pembimbing di sini.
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

          <div className="grid g3" style={{ marginTop: 24 }}>
            <div className="card stat">
              <b>{String(stats.total).padStart(2, "0")}</b>
              <span className="mut sm">Total Daily Task</span>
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
          <div className="cols" style={{ alignItems: "start" }}>
            {/* Form Pengisian Daily Task */}
            <div className="card" style={{ padding: 24 }}>
              <div className="eyebrow" style={{ marginBottom: 8 }}>
                {editingId ? "PERBARUI LAPORAN" : "ISI DAILY TASK BARU"}
              </div>
              <h2 style={{ fontSize: 22, marginBottom: 16 }}>
                {editingId
                  ? "Edit Aktivitas Harian"
                  : "Laporan Aktivitas Harian"}
              </h2>

              <form
                onSubmit={handleSubmit}
                style={{ display: "flex", flexDirection: "column", gap: 14 }}
              >
                {!editingId && myTeamTasks.length > 0 ? (
                  <div
                    className="field"
                    style={{
                      padding: 12,
                      borderRadius: 10,
                      background: "var(--alt)",
                      border: "1px solid var(--line)",
                    }}
                  >
                    <label htmlFor="dt-team-task">
                      Isi Otomatis dari Tugas Tim Saya ({myTeamTasks.length})
                    </label>
                    <select
                      id="dt-team-task"
                      className="input"
                      value={selectedTeamTaskId}
                      onChange={handleSelectTeamTask}
                    >
                      <option value="">— Isi manual —</option>
                      {myTeamTasks.map((task, idx) => {
                        const optionId = String(task.id ?? task.code ?? idx);
                        const labelCode = task.code ? `[${task.code}] ` : "";
                        return (
                          <option key={optionId} value={optionId}>
                            {labelCode}
                            {task.title || task.name}
                          </option>
                        );
                      })}
                    </select>
                    <span className="sm mut" style={{ fontSize: 11 }}>
                      Otomatis mengisi tanggal, judul, dan deskripsi dari tugas
                      tim Anda.
                    </span>
                  </div>
                ) : null}

                <div className="form-grid">
                  <div className="field">
                    <label htmlFor="dt-date">Tanggal Kegiatan *</label>
                    <input
                      id="dt-date"
                      name="date"
                      type="date"
                      className="input"
                      value={formData.date}
                      onChange={handleChange}
                      required
                    />
                  </div>
                  <div className="field">
                    <label htmlFor="dt-title">Judul Aktivitas (Opsional)</label>
                    <input
                      id="dt-title"
                      name="title"
                      type="text"
                      className="input"
                      placeholder="Contoh: Desain halaman profil"
                      value={formData.title}
                      onChange={handleChange}
                    />
                  </div>
                </div>

                <div className="field">
                  <label htmlFor="dt-desc">
                    Deskripsi Pekerjaan / Aktivitas *
                  </label>
                  <textarea
                    id="dt-desc"
                    name="description"
                    rows={4}
                    className="input"
                    placeholder="Jelaskan aktivitas atau pekerjaan yang dilakukan hari ini..."
                    value={formData.description}
                    onChange={handleChange}
                    required
                  />
                </div>

                <div className="field">
                  <label htmlFor="dt-obstacles">Kendala (Jika Ada)</label>
                  <textarea
                    id="dt-obstacles"
                    name="obstacles"
                    rows={2}
                    className="input"
                    placeholder="Tuliskan hambatan atau kendala yang dihadapi..."
                    value={formData.obstacles}
                    onChange={handleChange}
                  />
                </div>

                <div className="field">
                  <label htmlFor="dt-doc">
                    Tautan Dokumentasi / Hasil Pekerjaan (Jika Tersedia)
                  </label>
                  <input
                    id="dt-doc"
                    name="documentationUrl"
                    type="url"
                    className="input"
                    placeholder="https://github.com/... atau https://drive.google.com/..."
                    value={formData.documentationUrl}
                    onChange={handleChange}
                  />
                </div>

                <div className="form-actions">
                  {editingId ? (
                    <button
                      type="button"
                      className="btn"
                      onClick={handleCancelEdit}
                    >
                      Batal Edit
                    </button>
                  ) : null}
                  <button
                    type="submit"
                    className="btn p"
                    disabled={isSubmitting}
                  >
                    <FiPlus size={16} />
                    {isSubmitting
                      ? "Menyimpan..."
                      : editingId
                        ? "Simpan Perubahan"
                        : "Kirim Daily Task"}
                  </button>
                </div>
              </form>
            </div>

            {/* Riwayat Daily Task & Feedback Pembimbing */}
            <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              <div
                className="card"
                style={{
                  padding: 18,
                  display: "flex",
                  flexDirection: "column",
                  gap: 12,
                }}
              >
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    gap: 10,
                    flexWrap: "wrap",
                  }}
                >
                  <div>
                    <div className="eyebrow" style={{ marginBottom: 4 }}>
                      RIWAYAT LAPORAN
                    </div>
                    <h2 style={{ fontSize: 20, margin: 0 }}>
                      Daily Task &amp; Evaluasi
                    </h2>
                  </div>
                  <button
                    type="button"
                    className="btn btn-sm"
                    onClick={loadReports}
                    disabled={isLoading}
                  >
                    <FiRefreshCw size={14} /> Muat Ulang
                  </button>
                </div>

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
                    aria-label="Filter riwayat berdasarkan tanggal"
                    style={{ width: "auto", padding: "6px 10px" }}
                  />
                  <select
                    className="input"
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                    aria-label="Filter status evaluasi"
                    style={{ width: "auto", padding: "6px 10px" }}
                  >
                    <option value="all">Semua Status</option>
                    <option value="reviewed">Sudah dievaluasi</option>
                    <option value="pending">Menunggu evaluasi</option>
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
                      Reset
                    </button>
                  ) : null}
                </div>
              </div>

              {isLoading ? (
                <div className="card">
                  <p className="mut sm">Memuat riwayat Daily Task...</p>
                </div>
              ) : error ? (
                <div className="card">
                  <p className="login-err">{error}</p>
                </div>
              ) : filteredReports.length === 0 ? (
                <div className="card">
                  <p className="mut sm">
                    {reports.length === 0
                      ? "Belum ada laporan Daily Task. Isi form di samping untuk mulai mencatat aktivitas harian."
                      : "Tidak ada laporan yang sesuai dengan filter."}
                  </p>
                </div>
              ) : (
                filteredReports.map((report) => {
                  const isReviewed = report.feedbackStatus === "reviewed";
                  return (
                    <div className="card" key={report.id} style={{ padding: 20 }}>
                      <div
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                          gap: 8,
                          flexWrap: "wrap",
                          marginBottom: 10,
                        }}
                      >
                        <span
                          className="sm mut"
                          style={{
                            display: "inline-flex",
                            alignItems: "center",
                            gap: 6,
                            fontWeight: 600,
                          }}
                        >
                          <FiCalendar size={14} /> {formatDateLabel(report.date)}
                        </span>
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
                        style={{ whiteSpace: "pre-line", marginBottom: 10 }}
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
                            marginBottom: 10,
                          }}
                        >
                          <div
                            className="sm"
                            style={{ fontWeight: 600, fontSize: 12 }}
                          >
                            Kendala:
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
                        <div style={{ marginBottom: 12 }}>
                          <a
                            href={report.documentationUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="btn btn-sm"
                          >
                            <FiExternalLink size={13} /> Lihat Dokumentasi
                          </a>
                        </div>
                      ) : null}

                      {/* Kolom Feedback Pembimbing (Read-Only untuk Member) */}
                      <div
                        style={{
                          padding: 12,
                          borderRadius: 10,
                          background: isReviewed ? "var(--grn-s)" : "var(--alt)",
                          border: "1px solid var(--line)",
                          marginBottom: 12,
                        }}
                      >
                        <div
                          style={{
                            display: "flex",
                            alignItems: "center",
                            gap: 6,
                            fontSize: 12,
                            fontWeight: 600,
                            color: isReviewed ? "var(--grn)" : "var(--mut)",
                            marginBottom: 4,
                          }}
                        >
                          <FiMessageSquare size={13} /> Feedback Pembimbing
                        </div>
                        {isReviewed ? (
                          <>
                            <p
                              className="sm"
                              style={{ whiteSpace: "pre-line", margin: 0 }}
                            >
                              {report.feedback}
                            </p>
                            <div
                              className="sm mut"
                              style={{ fontSize: 11, marginTop: 6 }}
                            >
                              Oleh {report.feedbackBy || "Pembimbing"}
                              {report.feedbackAt
                                ? ` • ${new Date(
                                    report.feedbackAt
                                  ).toLocaleString("id-ID")}`
                                : ""}
                            </div>
                          </>
                        ) : (
                          <p className="sm mut" style={{ margin: 0 }}>
                            Belum ada feedback dari Pembimbing.
                          </p>
                        )}
                      </div>

                      <div className="task-actions">
                        <button
                          type="button"
                          className="btn-icon"
                          onClick={() => handleStartEdit(report)}
                        >
                          <FiEdit2 size={13} /> Edit
                        </button>
                        <button
                          type="button"
                          className="btn-icon danger"
                          disabled={deletingId === report.id}
                          onClick={() => handleDelete(report.id)}
                        >
                          <FiTrash2 size={13} />{" "}
                          {deletingId === report.id ? "Menghapus..." : "Hapus"}
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
