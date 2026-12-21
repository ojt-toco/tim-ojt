import { useEffect, useRef, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { tasksApi } from "../services/api.js";
import {
  extractSingleTask,
  getTaskDates,
  saveTaskDates,
} from "../utils/taskMapper.js";

const STATUS_OPTIONS = [
  { value: "todo", label: "Belum dimulai" },
  { value: "in_progress", label: "Dikerjakan" },
  { value: "done", label: "Selesai" },
];

const normalizeTeam = (value) => {
  const normalized = String(value || "").trim().toLowerCase();
  if (normalized === "g" || normalized === "gemini" || normalized === "team gemini") {
    return "gemini";
  }
  return "antigravity";
};

const normalizeStatus = (value) => {
  if (value === 2 || value === "2" || value === "done") return "done";
  if (value === 1 || value === "1" || value === "in_progress") return "in_progress";
  return "todo";
};

export default function TaskFormPage({ onShowToast }) {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const isEdit = Boolean(id);
  const defaultTeam = normalizeTeam(searchParams.get("team"));
  const showToastRef = useRef(onShowToast);
  showToastRef.current = onShowToast;

  const [formData, setFormData] = useState({
    code: "",
    team: defaultTeam,
    title: "",
    description: "",
    assignee: "",
    status: "todo",
    startDate: "",
    dueDate: "",
  });
  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!isEdit) return;

    let cancelled = false;
    setLoading(true);
    setError("");

    const fetchTask = async () => {
      try {
        const res = await tasksApi.getById(id);
        if (cancelled) return;
        const item = res?.data || res;
        const { startDate, dueDate } = getTaskDates(item);
        setFormData({
          code: item.code || item.task_code || "",
          team: normalizeTeam(item.team || defaultTeam),
          title: item.title || item.name || "",
          description: item.description || item.desc || "",
          assignee: item.assignee || item.pic || item.penanggung_jawab || "",
          status: normalizeStatus(item.status),
          startDate,
          dueDate,
        });
      } catch (err) {
        if (cancelled) return;
        console.error("Gagal memuat tugas:", err);
        setError("Gagal memuat data tugas dari server.");
        showToastRef.current?.("Gagal memuat data tugas.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    fetchTask();
    return () => {
      cancelled = true;
    };
  }, [id, isEdit, defaultTeam]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (
      formData.startDate &&
      formData.dueDate &&
      formData.dueDate < formData.startDate
    ) {
      setError("Tanggal selesai tidak boleh lebih awal dari tanggal pembuatan.");
      return;
    }

    setError("");
    setSaving(true);

    try {
      const payload = {
        code: formData.code.trim(),
        team: normalizeTeam(formData.team),
        title: formData.title.trim(),
        status: normalizeStatus(formData.status),
        description: formData.description.trim(),
        assignee: formData.assignee.trim(),
      };

      if (isEdit) {
        await tasksApi.update(id, payload);
        saveTaskDates(id, {
          startDate: formData.startDate,
          dueDate: formData.dueDate,
        });
        showToastRef.current?.("Tugas berhasil diperbarui.");
      } else {
        const res = await tasksApi.create(payload);
        const created = extractSingleTask(res);
        const createdId = created?.id ?? created?._id ?? created?.task_id;
        if (createdId !== undefined && createdId !== null) {
          saveTaskDates(createdId, {
            startDate: formData.startDate,
            dueDate: formData.dueDate,
          });
        }
        showToastRef.current?.("Tugas baru berhasil ditambahkan.");
      }
      navigate("/tugas");
    } catch (err) {
      console.error("Gagal menyimpan tugas:", err);
      const message =
        err.response?.data?.error || "Gagal menyimpan tugas. Cek koneksi/API.";
      setError(message);
      showToastRef.current?.(message);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <section className="page on">
        <div className="w" style={{ padding: "60px 0" }}>
          <p className="mut">Memuat data tugas...</p>
        </div>
      </section>
    );
  }

  return (
    <section className="page on">
      <div className="hero">
        <div className="w">
          <div className="eyebrow">
            TEAM ANTIGRAVITY / {isEdit ? "EDIT TUGAS" : "TAMBAH TUGAS"}
          </div>
          <h1>{isEdit ? "Edit Tugas Tim" : "Tambah Tugas Baru"}</h1>
          <p className="lead">
            Perbarui detail kartu tugas agar progres Team Antigravity tetap sinkron.
          </p>
        </div>
      </div>

      <div className="sec" style={{ paddingTop: 28 }}>
        <div className="w" style={{ maxWidth: 640 }}>
          <form className="card login-form" onSubmit={handleSubmit} style={{ padding: 24 }}>
            <div className="field">
              <label htmlFor="task-code">Kode Tugas (contoh: AG-01)</label>
              <input
                id="task-code"
                type="text"
                name="code"
                className="input"
                value={formData.code}
                onChange={handleChange}
                placeholder="AG-01"
                required
              />
            </div>

            <div className="field">
              <label htmlFor="task-title">Judul Tugas</label>
              <input
                id="task-title"
                type="text"
                name="title"
                className="input"
                value={formData.title}
                onChange={handleChange}
                placeholder="Menyusun struktur website"
                required
              />
            </div>

            <div className="field">
              <label htmlFor="task-description">Deskripsi Tugas</label>
              <textarea
                id="task-description"
                name="description"
                rows={3}
                className="input"
                value={formData.description}
                onChange={handleChange}
                placeholder="Sitemap dan alur navigasi empat halaman."
                required
              />
            </div>

            <div className="field">
              <label htmlFor="task-assignee">Penanggung Jawab</label>
              <input
                id="task-assignee"
                type="text"
                name="assignee"
                className="input"
                value={formData.assignee}
                onChange={handleChange}
                placeholder="Radhin Arya Wijaya"
                required
              />
            </div>

            <div className="field">
              <label htmlFor="task-status">Status</label>
              <select
                id="task-status"
                name="status"
                className="input"
                value={formData.status}
                onChange={handleChange}
              >
                {STATUS_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-grid">
              <div className="field">
                <label htmlFor="ag-task-start-date">Tanggal Pembuatan</label>
                <input
                  id="ag-task-start-date"
                  type="date"
                  name="startDate"
                  className="input"
                  value={formData.startDate}
                  onChange={handleChange}
                />
              </div>

              <div className="field">
                <label htmlFor="ag-task-due-date">Tanggal Selesai</label>
                <input
                  id="ag-task-due-date"
                  type="date"
                  name="dueDate"
                  className="input"
                  min={formData.startDate || undefined}
                  value={formData.dueDate}
                  onChange={handleChange}
                />
              </div>
            </div>

            {error ? (
              <p className="login-err" role="alert">
                {error}
              </p>
            ) : null}

            <div style={{ display: "flex", gap: 12, marginTop: 4 }}>
              <button type="submit" className="btn p" disabled={saving}>
                {saving ? "Menyimpan..." : "Simpan Perubahan"}
              </button>
              <button
                type="button"
                className="btn"
                onClick={() => navigate("/tugas")}
                disabled={saving}
              >
                Batal
              </button>
            </div>
          </form>
        </div>
      </div>
    </section>
  );
}