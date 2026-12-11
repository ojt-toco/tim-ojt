import { useCallback, useEffect, useRef, useState } from "react";
import { FiEdit2, FiPlus, FiRefreshCw, FiTrash2 } from "react-icons/fi";
import { Link, useNavigate } from "react-router-dom";
import FilterChips from "../components/FilterChips.jsx";
import { statuses } from "../data/ojtData.js";
import { tasksApi } from "../services/api.js";
import {
  extractSingleTask,
  extractTaskList,
  isGeminiTask,
  normalizeApiTask,
} from "../utils/taskMapper.js";

const formatStatCount = (count) => String(count).padStart(2, "0");

const STATUS_API_VALUES = ["todo", "in_progress", "done"];

const toStatusIndex = (status) => {
  if (status === "done" || status === 2 || status === "2") return 2;
  if (status === "in_progress" || status === 1 || status === "1") return 1;
  return 0;
};

export default function TugasPage({
  taskFilter,
  onFilterChange,
  onShowToast,
}) {
  const navigate = useNavigate();
  const showToastRef = useRef(onShowToast);
  showToastRef.current = onShowToast;

  // State Team Antigravity
  const [antigravityTasks, setAntigravityTasks] = useState([]);
  const [loadingAg, setLoadingAg] = useState(true);

  // State Team Gemini
  const [geminiTasks, setGeminiTasks] = useState([]);
  const [isLoadingGemini, setIsLoadingGemini] = useState(true);
  const [geminiError, setGeminiError] = useState("");
  const [updatingId, setUpdatingId] = useState(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [deletingId, setDeletingId] = useState(null);

  const loadAntigravityTasks = useCallback(async () => {
    try {
      setLoadingAg(true);
      const res = await tasksApi.list();
      const rawList = extractTaskList(res);
      const filtered = rawList.filter((item) => {
        const t = String(item.team || "").toLowerCase();
        return t === "a" || t === "antigravity" || t === "team antigravity";
      });
      setAntigravityTasks(filtered);
    } catch (err) {
      console.error("Gagal mengambil tugas Team Antigravity:", err);
      showToastRef.current?.("Gagal memuat data Team Antigravity dari server.");
    } finally {
      setLoadingAg(false);
    }
  }, []);

  const loadGeminiTasks = useCallback(async () => {
    setIsLoadingGemini(true);
    setGeminiError("");
    try {
      const res = await tasksApi.list();
      const rawList = extractTaskList(res).filter(isGeminiTask);
      setGeminiTasks(rawList.map((item, idx) => normalizeApiTask(item, idx)));
    } catch (err) {
      setGeminiError(
        err.response?.data?.error ||
          err.response?.data?.message ||
          "Gagal memuat tugas Team Gemini dari server.",
      );
    } finally {
      setIsLoadingGemini(false);
    }
  }, []);

  useEffect(() => {
    loadAntigravityTasks();
    loadGeminiTasks();
  }, [loadAntigravityTasks, loadGeminiTasks]);

  const handleToggleAgStatus = async (task, displayCode) => {
    const currentStatus = toStatusIndex(task.status);
    const nextStatus = (currentStatus + 1) % statuses.length;
    const nextApiStatus = STATUS_API_VALUES[nextStatus];

    try {
      await tasksApi.patch(task.id, { status: nextApiStatus });
      setAntigravityTasks((prev) =>
        prev.map((item) =>
          item.id === task.id ? { ...item, status: nextApiStatus } : item,
        ),
      );
      onShowToast?.(`${displayCode} diubah menjadi ${statuses[nextStatus]}`);
    } catch (err) {
      console.error("Gagal mengubah status:", err);
      onShowToast?.(
        err.response?.data?.error || "Gagal mengubah status tugas.",
      );
    }
  };

  const handleDeleteAgTask = async (task) => {
    const confirmed = window.confirm(
      `Yakin ingin menghapus tugas "${task.title || task.code}"?`,
    );
    if (!confirmed) return;

    try {
      await tasksApi.remove(task.id);
      setAntigravityTasks((prev) => prev.filter((item) => item.id !== task.id));
      onShowToast?.("Tugas berhasil dihapus.");
    } catch (err) {
      console.error("Gagal menghapus tugas:", err);
      onShowToast?.("Gagal menghapus tugas.");
    }
  };

  const handleCycleGeminiStatus = async (task) => {
    if (task.id === undefined || task.id === null || updatingId === task.id) return;
    const nextStatus = (task.status + 1) % statuses.length;
    setUpdatingId(task.id);

    try {
      const res = await tasksApi.patch(task.id, { status: nextStatus });
      const updated = res ? normalizeApiTask(extractSingleTask(res)) : null;
      setGeminiTasks((current) =>
        current.map((item) =>
          item.id === task.id
            ? { ...item, status: updated?.title ? updated.status : nextStatus }
            : item,
        ),
      );
      onShowToast?.(`${task.code} diubah menjadi ${statuses[nextStatus]}`);
    } catch (err) {
      const message =
        err.response?.data?.error ||
        err.response?.data?.message ||
        "Gagal mengubah status tugas.";
      onShowToast?.(message);
    } finally {
      setUpdatingId(null);
    }
  };

  const handleDeleteGeminiTask = async (task) => {
    if (task.id === undefined || task.id === null || deletingId === task.id) return;
    setDeletingId(task.id);

    try {
      await tasksApi.remove(task.id);
      setGeminiTasks((current) => current.filter((item) => item.id !== task.id));
      setConfirmDeleteId(null);
      onShowToast?.(`Tugas ${task.code} berhasil dihapus`);
    } catch (err) {
      const message =
        err.response?.data?.error ||
        err.response?.data?.message ||
        "Gagal menghapus tugas.";
      onShowToast?.(message);
    } finally {
      setDeletingId(null);
    }
  };

  const filteredGemini = geminiTasks.filter(
    (task) => taskFilter === "all" || task.status === Number(taskFilter),
  );

  const allStatuses = [
    ...antigravityTasks.map((task) => toStatusIndex(task.status)),
    ...geminiTasks.map((task) => task.status),
  ];

  const counts = statuses.map(
    (_, statusIndex) => allStatuses.filter((status) => status === statusIndex).length,
  );

  const antigravityDoneCount = antigravityTasks.filter(
    (task) => toStatusIndex(task.status) === 2,
  ).length;
  const geminiDoneCount = geminiTasks.filter((task) => task.status === 2).length;

  const renderAntigravityTasks = () => {
    if (loadingAg) {
      return (
        <p className="mut sm" style={{ padding: 12 }}>
          Memuat tugas Team Antigravity...
        </p>
      );
    }

    const filteredTasks = antigravityTasks
      .map((task, idx) => ({
        task,
        displayCode:
          task.code || task.task_code || `AG-${String(idx + 1).padStart(2, "0")}`,
      }))
      .filter(
        ({ task }) =>
          taskFilter === "all" || toStatusIndex(task.status) === Number(taskFilter),
      );

    if (!filteredTasks.length) {
      return (
        <p className="mut sm" style={{ padding: 12 }}>
          Belum ada tugas atau tidak ada tugas dengan status ini.
        </p>
      );
    }

    return filteredTasks.map(({ task, displayCode }) => {
      const statusIdx = toStatusIndex(task.status);
      return (
        <div className="task" key={task.id}>
          <div className="t">
            <span>{displayCode}</span>
            <button
              className={`st s${statusIdx}`}
              type="button"
              title="Klik untuk ubah status"
              onClick={() => handleToggleAgStatus(task, displayCode)}
            >
              {statuses[statusIdx]}
            </button>
          </div>
          <h4>{task.title || task.name}</h4>
          <p className="mut sm">{task.description || task.desc}</p>
          <p className="sm mut" style={{ marginTop: 8, fontSize: 11 }}>
            Penanggung jawab /{" "}
            {task.assignee || task.pic || task.penanggung_jawab || "-"}
          </p>

          <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
            <button
              type="button"
              className="btn sm"
              style={{ padding: "6px 12px" }}
              onClick={() => navigate(`/tugas/antigravity/edit/${task.id}`)}
            >
              Edit
            </button>
            <button
              type="button"
              className="btn sm"
              style={{ padding: "6px 12px", color: "#ef4444" }}
              onClick={() => handleDeleteAgTask(task)}
            >
              Hapus
            </button>
          </div>
        </div>
      );
    });
  };

  const renderGeminiTasks = () => {
    if (isLoadingGemini) {
      return (
        <p className="mut sm" style={{ padding: 12 }}>
          Memuat tugas Team Gemini...
        </p>
      );
    }

    if (geminiError) {
      return (
        <div className="task" style={{ textAlign: "center" }}>
          <p className="login-err" style={{ marginBottom: 10 }}>
            {geminiError}
          </p>
          <button type="button" className="btn btn-sm" onClick={loadGeminiTasks}>
            <FiRefreshCw size={14} /> Coba lagi
          </button>
        </div>
      );
    }

    if (!geminiTasks.length) {
      return (
        <p className="mut sm" style={{ padding: 12 }}>
          Belum ada tugas Team Gemini. Klik &ldquo;Tambah Tugas&rdquo; untuk membuat tugas baru.
        </p>
      );
    }

    if (!filteredGemini.length) {
      return (
        <p className="mut sm" style={{ padding: 12 }}>
          Tidak ada tugas dengan status ini. Pilih filter lain.
        </p>
      );
    }

    return filteredGemini.map((task) => {
      const isConfirmingDelete = confirmDeleteId === task.id;
      const isDeleting = deletingId === task.id;
      const isUpdating = updatingId === task.id;

      return (
        <div className="task" key={task.id ?? task.code}>
          <div className="t">
            <span>{task.code}</span>
            <button
              className={`st s${task.status}`}
              type="button"
              disabled={isUpdating}
              title="Klik untuk ubah status"
              aria-label={`Ubah status ${task.code}, status saat ini ${statuses[task.status]}`}
              onClick={() => handleCycleGeminiStatus(task)}
            >
              {isUpdating ? "Menyimpan..." : statuses[task.status]}
            </button>
          </div>
          <h4>{task.title}</h4>
          {task.description ? <p className="mut sm">{task.description}</p> : null}
          <div className="task-foot">
            <p className="sm mut" style={{ fontSize: 11 }}>
              Penanggung jawab / {task.assignee}
            </p>
            <div className="task-actions">
              <Link
                className="btn-icon"
                to={`/tugas/edit/${task.id}`}
                state={{ task }}
                title={`Edit ${task.code}`}
              >
                <FiEdit2 size={13} /> Edit
              </Link>
              {isConfirmingDelete ? (
                <>
                  <button
                    type="button"
                    className="btn-icon danger"
                    disabled={isDeleting}
                    onClick={() => handleDeleteGeminiTask(task)}
                  >
                    {isDeleting ? "Menghapus..." : "Ya, hapus"}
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
                <button
                  type="button"
                  className="btn-icon danger"
                  title={`Hapus ${task.code}`}
                  onClick={() => setConfirmDeleteId(task.id)}
                >
                  <FiTrash2 size={13} /> Hapus
                </button>
              )}
            </div>
          </div>
        </div>
      );
    });
  };

  return (
    <section className="page on" id="p-tugas">
      <div className="hero">
        <div className="w">
          <div className="eyebrow">KOLABORASI / TUGAS TIM</div>
          <h1>Dua tim. Satu langkah maju.</h1>
          <p className="lead">
            Lihat pembagian pekerjaan dan progres Team Antigravity serta Team
            Gemini. Setiap kontribusi membawa proyek lebih dekat ke tujuan.
          </p>
          <p className="sm" style={{ color: "var(--pri)", marginTop: 14 }}>
            Klik status pada kartu tugas untuk mengubahnya. Kedua tim terhubung langsung ke server.
          </p>
          <div className="grid g4" style={{ marginTop: 24 }}>
            <div className="card stat">
              <b>{formatStatCount(allStatuses.length)}</b>
              <span className="mut sm">Total tugas</span>
            </div>
            <div className="card stat">
              <b style={{ color: "var(--grn)" }}>{formatStatCount(counts[2])}</b>
              <span className="mut sm">Selesai</span>
            </div>
            <div className="card stat">
              <b style={{ color: "var(--pri)" }}>{formatStatCount(counts[1])}</b>
              <span className="mut sm">Dikerjakan</span>
            </div>
            <div className="card stat">
              <b className="mut">{formatStatCount(counts[0])}</b>
              <span className="mut sm">Belum dimulai</span>
            </div>
          </div>
        </div>
      </div>

      <div className="sec" style={{ paddingTop: 28 }}>
        <div className="w">
          <FilterChips
            label="Filter status"
            options={[
              ["all", "Semua"],
              ["2", "Selesai"],
              ["1", "Dikerjakan"],
              ["0", "Belum dimulai"],
            ]}
            value={taskFilter}
            onChange={onFilterChange}
          />
          <div className="cols">
            <div className="col a">
              <div className="hd col-head-row">
                <div>
                  <small>DESAIN &amp; PENGALAMAN</small>
                  <h3>Team Antigravity</h3>
                  <small>
                    3 siswa / {antigravityTasks.length} tugas / {antigravityDoneCount} selesai
                  </small>
                </div>
                <Link
                  to="/tugas/antigravity/tambah?team=antigravity"
                  className="btn p sm"
                  style={{ padding: "6px 12px" }}
                >
                  + Tugas
                </Link>
              </div>
              {renderAntigravityTasks()}
            </div>

            <div className="col g">
              <div className="hd col-head-row">
                <div>
                  <small>PENGEMBANGAN &amp; PENGUJIAN</small>
                  <h3>Team Gemini</h3>
                  <small>
                    3 siswa / {geminiTasks.length} tugas / {geminiDoneCount} selesai
                  </small>
                </div>
                <Link className="btn-add-task" to="/tugas/tambah">
                  <FiPlus size={14} /> Tambah Tugas
                </Link>
              </div>
              {renderGeminiTasks()}
            </div>
          </div>
        </div>
      </div>

      <div className="band">
        <div className="w">
          <h3>Kolaborasi yang baik dimulai dari komunikasi.</h3>
          <p className="mut sm">
            Sepakati prioritas bersama, perbarui status setelah review, dan
            dokumentasikan hasil setiap tugas. Kedua tim saling mendukung hingga
            proyek selesai.
          </p>
        </div>
      </div>
    </section>
  );
}
