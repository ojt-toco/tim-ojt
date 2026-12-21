import { useEffect, useState } from "react";
import { FiArrowLeft, FiSave } from "react-icons/fi";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import { statuses, students } from "../data/ojtData.js";
import { tasksApi } from "../services/api.js";
import {
  extractSingleTask,
  getTaskDates,
  normalizeApiTask,
  saveTaskDates,
  toDateInputValue,
} from "../utils/taskMapper.js";

const geminiMembers = students
  .filter((student) => student[0] === "g")
  .map((student) => student[1]);

const statusKeApi = {
  "Belum dimulai": "todo",
  "Dikerjakan": "in_progress",
  "Selesai": "done",
};
export default function TugasFormPage({ onShowToast }) {
  const { id } = useParams();
  const isEditMode = Boolean(id);
  const navigate = useNavigate();
  const location = useLocation();
  const initialTaskFromState = location.state?.task;

  const [formData, setFormData] = useState(() => {
    const initialDates = initialTaskFromState
      ? getTaskDates(initialTaskFromState)
      : { startDate: "", dueDate: "" };

    return {
      code: initialTaskFromState?.code || "",
      title: initialTaskFromState?.title || "",
      description: initialTaskFromState?.description || "",
      assignee:
        initialTaskFromState?.assignee === "-"
          ? ""
          : initialTaskFromState?.assignee || "",
      status:
        typeof initialTaskFromState?.status === "number"
          ? statuses[initialTaskFromState.status] ?? "Belum dimulai"
          : initialTaskFromState?.status ?? "Belum dimulai",
      startDate: toDateInputValue(
        initialTaskFromState?.startDate || initialDates.startDate
      ),
      dueDate: toDateInputValue(
        initialTaskFromState?.dueDate || initialDates.dueDate
      ),
    };
  });
  const [isLoading, setIsLoading] = useState(isEditMode && !initialTaskFromState);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!isEditMode) return undefined;

    let ignore = false;
    const loadTask = async () => {
      if (!initialTaskFromState) setIsLoading(true);
      setError("");
      try {
        const res = await tasksApi.getById(id);
        if (ignore) return;
        const normalized = normalizeApiTask(extractSingleTask(res));
        setFormData({
          code: normalized.code,
          title: normalized.title,
          description: normalized.description,
          assignee: normalized.assignee === "-" ? "" : normalized.assignee,
          status: statuses[normalized.status] ?? "Belum dimulai",
          startDate: normalized.startDate || "",
          dueDate: normalized.dueDate || "",
        });
      } catch (err) {
        if (ignore) return;
        if (!initialTaskFromState) {
          setError(
            err.response?.data?.error ||
              err.response?.data?.message ||
              "Gagal memuat detail tugas dari server.",
          );
        }
      } finally {
        if (!ignore) setIsLoading(false);
      }
    };

    loadTask();
    return () => {
      ignore = true;
    };
  }, [id, isEditMode, initialTaskFromState]);

  const handleChange = (event) => {
    const { name, value } = event.target;

    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const trimmedTitle = formData.title.trim();
    const trimmedDescription = formData.description.trim();
    const trimmedAssignee = formData.assignee.trim();
    const trimmedCode = formData.code.trim();

    if (!trimmedTitle) {
      setError("Judul tugas wajib diisi.");
      return;
    }
    if (
      formData.startDate &&
      formData.dueDate &&
      formData.dueDate < formData.startDate
    ) {
      setError("Tanggal selesai tidak boleh lebih awal dari tanggal pembuatan.");
      return;
    }

    setError("");
    setIsSubmitting(true);

    const payload = {
      ...(trimmedCode ? { code: trimmedCode } : {}),
      team: "gemini",
      title: trimmedTitle,
      description: trimmedDescription,
      assignee: trimmedAssignee || "-",
      status: statusKeApi[formData.status] ?? formData.status,
    };

    try {
      if (isEditMode) {
        await tasksApi.update(id, payload);
        saveTaskDates(id, {
          startDate: formData.startDate,
          dueDate: formData.dueDate,
        });
        onShowToast?.(`Tugas "${trimmedTitle}" berhasil diperbarui`);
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
        onShowToast?.(`Tugas "${trimmedTitle}" berhasil ditambahkan`);
      }
      navigate("/tugas");
    } catch (err) {
      const message =
        err.response?.data?.error ||
        err.response?.data?.message ||
        (isEditMode ? "Gagal memperbarui tugas." : "Gagal menambahkan tugas.");
      setError(message);
      onShowToast?.(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section className="page on" id="p-tugas-form">
      <div className="hero">
        <div className="w">
          <div className="eyebrow">
            TEAM GEMINI / {isEditMode ? "UBAH TUGAS" : "TAMBAH TUGAS"}
          </div>
          <h1>{isEditMode ? "Edit tugas tim." : "Buat tugas baru."}</h1>
          <p className="lead">
            {isEditMode
              ? "Perbarui detail, penanggung jawab, atau status tugas Team Gemini."
              : "Tambahkan tugas baru untuk Team Gemini yang langsung tersimpan ke server."}
          </p>
          <div style={{ marginTop: 20 }}>
            <Link className="btn" to="/tugas">
              <FiArrowLeft size={16} /> Kembali ke Tugas tim
            </Link>
          </div>
        </div>
      </div>

      <div className="sec" style={{ paddingTop: 32 }}>
        <div className="w">
          <div className="card task-form-card">
            {isLoading ? (
              <p className="mut sm">Memuat data tugas...</p>
            ) : (
              <form className="login-form" onSubmit={handleSubmit}>
                <div className="form-grid">
                  <div className="field">
                    <label htmlFor="task-code">Kode Tugas</label>
                    <input
                      id="task-code"
                      name="code"
                      type="text"
                      className="input"
                      placeholder="Contoh: GM-05"
                      value={formData.code}
                      onChange={handleChange}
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
                      {statuses.map((label) => (
                        <option key={label} value={label}>
                          {label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="field">
                  <label htmlFor="task-title">Judul Tugas *</label>
                  <input
                    id="task-title"
                    name="title"
                    type="text"
                    className="input"
                    placeholder="Contoh: Integrasi API tugas Team Gemini"
                    value={formData.title}
                    onChange={handleChange}
                    required
                  />
                </div>

                <div className="field">
                  <label htmlFor="task-description">Deskripsi</label>
                  <textarea
                    id="task-description"
                    name="description"
                    rows={3}
                    className="input"
                    placeholder="Jelaskan ringkasan pekerjaan atau hasil yang diharapkan"
                    value={formData.description}
                    onChange={handleChange}
                  />
                </div>

                <div className="field">
                  <label htmlFor="task-assignee">Penanggung Jawab</label>
                  <input
                    id="task-assignee"
                    name="assignee"
                    type="text"
                    list="gemini-members"
                    className="input"
                    placeholder="Pilih atau ketik nama anggota Team Gemini"
                    value={formData.assignee}
                    onChange={handleChange}
                  />
                  <datalist id="gemini-members">
                    {geminiMembers.map((member) => (
                      <option key={member} value={member} />
                    ))}
                  </datalist>
                </div>

                <div className="form-grid">
                  <div className="field">
                    <label htmlFor="task-start-date">Tanggal Pembuatan</label>
                    <input
                      id="task-start-date"
                      name="startDate"
                      type="date"
                      className="input"
                      value={formData.startDate}
                      onChange={handleChange}
                    />
                  </div>

                  <div className="field">
                    <label htmlFor="task-due-date">Tanggal Selesai</label>
                    <input
                      id="task-due-date"
                      name="dueDate"
                      type="date"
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

                <div className="form-actions">
                  <Link className="btn" to="/tugas">
                    Batal
                  </Link>
                  <button type="submit" className="btn p" disabled={isSubmitting}>
                    <FiSave size={16} />
                    {isSubmitting
                      ? "Menyimpan..."
                      : isEditMode
                        ? "Simpan Perubahan"
                        : "Tambah Tugas"}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
