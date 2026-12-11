import { useCallback, useEffect, useState } from "react";
import { FiEdit2, FiPlus, FiRefreshCw, FiTrash2 } from "react-icons/fi";
import { Link } from "react-router-dom";
import FilterChips from "../components/FilterChips.jsx";
import { statuses, tasks } from "../data/ojtData.js";
import { tasksApi } from "../services/api.js";
import {
  extractSingleTask,
  extractTaskList,
  isGeminiTask,
  normalizeApiTask,
} from "../utils/taskMapper.js";

const formatStatCount = (count) => String(count).padStart(2, "0");

export default function TugasPage({
  taskFilter,
  onFilterChange,
  taskStatuses,
  onChangeTaskStatus,
  onShowToast,
}) {
  const [geminiTasks, setGeminiTasks] = useState([]);
  const [isLoadingGemini, setIsLoadingGemini] = useState(true);
  const [geminiError, setGeminiError] = useState("");
  const [updatingId, setUpdatingId] = useState(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [deletingId, setDeletingId] = useState(null);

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
    loadGeminiTasks();
  }, [loadGeminiTasks]);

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

  // Team Antigravity tetap membaca data dari ojtData.js
  const antigravityEntries = tasks
    .map((task, index) => ({ task, index }))
    .filter(({ task }) => task[1] === "a");

  const filteredAntigravity = antigravityEntries.filter(
    ({ index }) => taskFilter === "all" || taskStatuses[index] === Number(taskFilter),
  );

  const filteredGemini = geminiTasks.filter(
    (task) => taskFilter === "all" || task.status === Number(taskFilter),
  );

  const allStatuses = [
    ...antigravityEntries.map(({ index }) => taskStatuses[index]),
    ...geminiTasks.map((task) => task.status),
  ];

  const counts = statuses.map(
    (_, statusIndex) => allStatuses.filter((status) => status === statusIndex).length,
  );

  const antigravityDoneCount = antigravityEntries.filter(
    ({ index }) => taskStatuses[index] === 2,
  ).length;
  const geminiDoneCount = geminiTasks.filter((task) => task.status === 2).length;

  const renderAntigravityTasks = () =>
    filteredAntigravity.length ? (
      filteredAntigravity.map(({ task, index }) => (
        <div className="task" key={task[0]}>
          <div className="t">
            <span>{task[0]}</span>
            <button
              className={`st s${taskStatuses[index]}`}
              type="button"
              title="Klik untuk ubah status"
              aria-label={`Ubah status ${task[0]}, status saat ini ${statuses[taskStatuses[index]]}`}
              onClick={() => onChangeTaskStatus(index)}
            >
              {statuses[taskStatuses[index]]}
            </button>
          </div>
          <h4>{task[2]}</h4>
          <p className="mut sm">{task[3]}</p>
          <p className="sm mut" style={{ marginTop: 8, fontSize: 11 }}>
            Penanggung jawab / {task[4]}
          </p>
        </div>
      ))
    ) : (
      <p className="mut sm" style={{ padding: 12 }}>
        Tidak ada tugas dengan status ini. Pilih filter lain.
      </p>
    );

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
            Lihat pembagian pekerjaan dan progres Team Antigravity serta Team Gemini. Setiap kontribusi membawa proyek lebih dekat ke tujuan.
          </p>
          <p className="sm" style={{ color: "var(--pri)", marginTop: 14 }}>
            Klik status pada kartu tugas untuk mengubahnya. Team Gemini terhubung langsung ke server.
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
              <div className="hd">
                <small>DESAIN &amp; PENGALAMAN</small>
                <h3>Team Antigravity</h3>
                <small>
                  3 siswa / {antigravityEntries.length} tugas / {antigravityDoneCount} selesai
                </small>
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
            Sepakati prioritas bersama, perbarui status setelah review, dan dokumentasikan hasil setiap tugas. Kedua tim saling mendukung hingga proyek selesai.
          </p>
        </div>
      </div>
    </section>
  );
}
