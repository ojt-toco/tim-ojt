import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import FilterChips from "../components/FilterChips.jsx";
import { statuses, tasks as staticTasks } from "../data/ojtData.js";
import { tasksApi } from "../services/api.js";

const STATUS_API_VALUES = ["todo", "in_progress", "done"];

const toStatusIndex = (status) => {
  if (status === "done" || status === 2 || status === "2") return 2;
  if (status === "in_progress" || status === 1 || status === "1") return 1;
  return 0;
};

export default function TugasPage({
  taskFilter,
  onFilterChange,
  taskStatuses,
  onChangeTaskStatus,
  onShowToast,
}) {
  const navigate = useNavigate();
  const [antigravityTasks, setAntigravityTasks] = useState([]);
  const [loadingAg, setLoadingAg] = useState(true);

  const loadAntigravityTasks = async () => {
    try {
      setLoadingAg(true);
      const res = await tasksApi.list();
      const rawList = Array.isArray(res) ? res : res?.data || [];
      const filtered = rawList.filter((item) => {
        const t = String(item.team || "").toLowerCase();
        return t === "a" || t === "antigravity" || t === "team antigravity";
      });
      setAntigravityTasks(filtered);
    } catch (err) {
      console.error("Gagal mengambil tugas Team Antigravity:", err);
      onShowToast?.("Gagal memuat data Team Antigravity dari server.");
    } finally {
      setLoadingAg(false);
    }
  };

  useEffect(() => {
    loadAntigravityTasks();
  }, []);

  const handleToggleAgStatus = async (task, displayCode) => {
    const currentStatus = toStatusIndex(task.status);
    const nextStatus = (currentStatus + 1) % statuses.length;
    const nextApiStatus = STATUS_API_VALUES[nextStatus];

    try {
      await tasksApi.patch(task.id, { status: nextApiStatus });
      setAntigravityTasks((prev) =>
        prev.map((item) =>
          item.id === task.id ? { ...item, status: nextApiStatus } : item
        )
      );
      onShowToast?.(
        `${displayCode} diubah menjadi ${statuses[nextStatus]}`
      );
    } catch (err) {
      console.error("Gagal mengubah status:", err);
      onShowToast?.(
        err.response?.data?.error || "Gagal mengubah status tugas."
      );
    }
  };

  const handleDeleteAgTask = async (task) => {
    const confirmed = window.confirm(
      `Yakin ingin menghapus tugas "${task.title || task.code}"?`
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

  const geminiStatic = staticTasks
    .map((task, index) => ({ task, index }))
    .filter(({ task }) => task[1] === "g");

  const totalTasks = antigravityTasks.length + geminiStatic.length;
  const countByStatus = (statusVal) => {
    const agCount = antigravityTasks.filter(
      (t) => toStatusIndex(t.status) === statusVal
    ).length;
    const gmCount = geminiStatic.filter(
      ({ index }) => taskStatuses[index] === statusVal
    ).length;
    return agCount + gmCount;
  };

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
          taskFilter === "all" || toStatusIndex(task.status) === Number(taskFilter)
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
              onClick={() => navigate(`/tugas/edit/${task.id}`)}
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
    const teamTasks = geminiStatic.filter(
      ({ index }) =>
        taskFilter === "all" || taskStatuses[index] === Number(taskFilter)
    );

    return teamTasks.length ? (
      teamTasks.map(({ task, index }) => (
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
            Klik status pada kartu tugas untuk mengubahnya.
          </p>
          <div className="grid g4" style={{ marginTop: 24 }}>
            <div className="card stat">
              <b>{String(totalTasks).padStart(2, "0")}</b>
              <span className="mut sm">Total tugas</span>
            </div>
            <div className="card stat">
              <b style={{ color: "var(--grn)" }}>
                {String(countByStatus(2)).padStart(2, "0")}
              </b>
              <span className="mut sm">Selesai</span>
            </div>
            <div className="card stat">
              <b style={{ color: "var(--pri)" }}>
                {String(countByStatus(1)).padStart(2, "0")}
              </b>
              <span className="mut sm">Dikerjakan</span>
            </div>
            <div className="card stat">
              <b className="mut">{String(countByStatus(0)).padStart(2, "0")}</b>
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
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: 8,
                  }}
                >
                  <h3 style={{ margin: 0 }}>Team Antigravity</h3>
                  <Link
                    to="/tugas/tambah?team=antigravity"
                    className="btn p sm"
                    style={{ padding: "6px 12px" }}
                  >
                    + Tugas
                  </Link>
                </div>
                <small>
                  3 siswa / {antigravityTasks.length} tugas /{" "}
                  {
                    antigravityTasks.filter((t) => toStatusIndex(t.status) === 2)
                      .length
                  }{" "}
                  selesai
                </small>
              </div>
              {renderAntigravityTasks()}
            </div>

            <div className="col g">
              <div className="hd">
                <small>PENGEMBANGAN &amp; PENGUJIAN</small>
                <h3>Team Gemini</h3>
                <small>
                  3 siswa / {geminiStatic.length} tugas /{" "}
                  {
                    geminiStatic.filter(({ index }) => taskStatuses[index] === 2)
                      .length
                  }{" "}
                  selesai
                </small>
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