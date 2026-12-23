import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  FiEdit2,
  FiMessageSquare,
  FiPlus,
  FiRefreshCw,
  FiStar,
  FiTrash2,
} from "react-icons/fi";
import { Link, useNavigate } from "react-router-dom";
import FilterChips from "../components/FilterChips.jsx";
import { statuses, tasks as publicTasks } from "../data/ojtData.js";
import { tasksApi } from "../services/api.js";
import {
  addTaskComment,
  getAllTaskComments,
  isRatedTaskOwner,
  removeTaskComment,
} from "../utils/taskComments.js";
import {
  extractSingleTask,
  extractTaskList,
  formatShortDate,
  getTaskDates,
  isGeminiTask,
  normalizeApiTask,
} from "../utils/taskMapper.js";

const formatStatCount = (count) => String(count).padStart(2, "0");
const PUBLIC_AG_TASKS_CACHE_KEY = "toco_ojt_public_ag_tasks_cache";
const PUBLIC_GM_TASKS_CACHE_KEY = "toco_ojt_public_gm_tasks_cache";

const readCachedTasks = (key) => {
  try {
    const raw = window.localStorage.getItem(key);
    const parsed = raw ? JSON.parse(raw) : null;
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : null;
  } catch {
    return null;
  }
};

const writeCachedTasks = (key, list) => {
  try {
    window.localStorage.setItem(key, JSON.stringify(list));
  } catch {
    // Ignore storage errors
  }
};

const STATUS_API_VALUES = ["todo", "in_progress", "done"];

const mapPublicAntigravityTasks = () =>
  publicTasks
    .filter(([, team]) => team === "a")
    .map(([code, , title, description, assignee, status], index) => ({
      id: `public-ag-${index + 1}`,
      code,
      team: "antigravity",
      title,
      description,
      assignee,
      status,
    }));

const mapPublicGeminiTasks = () =>
  publicTasks
    .filter(([, team]) => team === "g")
    .map(([code, , title, description, assignee, status], index) => ({
      id: `public-gm-${index + 1}`,
      code,
      team: "g",
      title,
      description,
      assignee,
      status,
      startDate: "",
      dueDate: "",
    }));

const toStatusIndex = (status) => {
  if (status === "done" || status === 2 || status === "2") return 2;
  if (status === "in_progress" || status === 1 || status === "1") return 1;
  return 0;
};

const getAssigneeFirstNames = (rawAssignee) => {
  const text = String(rawAssignee ?? "").trim();
  if (!text || text === "-") return [];
  return text
    .split(/[,/&]+/)
    .map((part) => part.trim().split(/\s+/)[0]?.replace(/[^a-zA-Z0-9À-ÿ'-]/g, ""))
    .filter(Boolean);
};

export default function TugasPage({
  currentUser,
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
  const [agFilter, setAgFilter] = useState("all");
  const [geminiFilter, setGeminiFilter] = useState("all");
  const [dateFilter, setDateFilter] = useState("");
  const [commentsMap, setCommentsMap] = useState(() => getAllTaskComments());
  const [openCommentsTaskId, setOpenCommentsTaskId] = useState(null);
  const [commentDrafts, setCommentDrafts] = useState({});

  const defaultCommenterName =
    currentUser?.nama ||
    currentUser?.username ||
    currentUser?.name ||
    currentUser?.email ||
    "";

  const isPembimbing =
    String(currentUser?.role || "").toLowerCase() === "pembimbing";
  const canManageTeamTasks = Boolean(currentUser) && !isPembimbing;

  const getDraft = (taskKey) =>
    commentDrafts[taskKey] || {
      name: defaultCommenterName,
      description: "",
      rating: 5,
    };

  const updateDraft = (taskKey, patch) => {
    setCommentDrafts((prev) => ({
      ...prev,
      [taskKey]: {
        ...getDraft(taskKey),
        ...patch,
      },
    }));
  };

  const handleSubmitComment = (event, taskKey) => {
    event.preventDefault();
    const draft = getDraft(taskKey);
    const trimmedName = draft.name.trim();
    const trimmedDesc = draft.description.trim();

    if (!trimmedName) {
      onShowToast?.("Nama wajib diisi untuk mengirim komen.");
      return;
    }
    if (!trimmedDesc) {
      onShowToast?.("Deskripsi komen wajib diisi.");
      return;
    }

    const updatedList = addTaskComment(taskKey, {
      name: trimmedName,
      description: trimmedDesc,
      rating: draft.rating,
    });
    setCommentsMap((prev) => ({ ...prev, [taskKey]: updatedList }));
    setCommentDrafts((prev) => ({
      ...prev,
      [taskKey]: {
        name: trimmedName,
        description: "",
        rating: 5,
      },
    }));
    onShowToast?.("Komen berhasil ditambahkan.");
  };

  const handleDeleteComment = (taskKey, commentId, taskAssignee) => {
    if (!isRatedTaskOwner(taskAssignee, currentUser)) {
      onShowToast?.(
        "Komen hanya dapat dihapus oleh pengguna yang diberi rating pada tugas ini.",
      );
      return;
    }

    const updatedList = removeTaskComment(taskKey, commentId);
    setCommentsMap((prev) => ({ ...prev, [taskKey]: updatedList }));
    onShowToast?.("Komen berhasil dihapus.");
  };

  const renderTaskCommentsSection = (taskKey, taskAssignee) => {
    const key = String(taskKey);
    const comments = commentsMap[key] || [];
    const isOpen = openCommentsTaskId === key;
    const canDelete = isRatedTaskOwner(taskAssignee, currentUser);
    const draft = getDraft(key);

    return (
      <div
        style={{
          marginTop: 10,
          paddingTop: 10,
          borderTop: "1px solid var(--line)",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 8,
          }}
        >
          <button
            type="button"
            className="btn-icon"
            onClick={() => setOpenCommentsTaskId(isOpen ? null : key)}
          >
            <FiMessageSquare size={13} /> Komen ({comments.length})
          </button>
          {comments.length > 0 ? (
            <span className="sm mut" style={{ fontSize: 11 }}>
              ★{" "}
              {(
                comments.reduce((sum, item) => sum + Number(item.rating || 0), 0) /
                comments.length
              ).toFixed(1)}
            </span>
          ) : null}
        </div>

        {isOpen ? (
          <div style={{ marginTop: 10, display: "flex", flexDirection: "column", gap: 10 }}>
            {currentUser ? (
              <form
                onSubmit={(e) => handleSubmitComment(e, key)}
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: 8,
                  padding: 10,
                  borderRadius: 8,
                  background: "var(--alt)",
                  border: "1px solid var(--line)",
                }}
              >
                <input
                  type="text"
                  className="input"
                  placeholder="Nama"
                  value={draft.name}
                  onChange={(e) => updateDraft(key, { name: e.target.value })}
                  style={{ padding: "7px 10px", fontSize: 13 }}
                  required
                />
                <textarea
                  rows={2}
                  className="input"
                  placeholder="Tulis deskripsi komen..."
                  value={draft.description}
                  onChange={(e) =>
                    updateDraft(key, { description: e.target.value })
                  }
                  style={{ padding: "7px 10px", fontSize: 13 }}
                  required
                />
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: 8,
                    flexWrap: "wrap",
                  }}
                >
                  <div
                    style={{ display: "flex", alignItems: "center", gap: 4 }}
                    role="group"
                    aria-label="Rating bintang 1 sampai 5"
                  >
                    <span className="sm mut" style={{ fontSize: 12, marginRight: 4 }}>
                      Rating:
                    </span>
                    {[1, 2, 3, 4, 5].map((star) => {
                      const active = star <= draft.rating;
                      return (
                        <button
                          key={star}
                          type="button"
                          onClick={() => updateDraft(key, { rating: star })}
                          aria-label={`Beri ${star} bintang`}
                          style={{
                            background: "none",
                            border: "none",
                            padding: 2,
                            cursor: "pointer",
                            color: active ? "#f59e0b" : "var(--mut)",
                            display: "inline-flex",
                            alignItems: "center",
                          }}
                        >
                          <FiStar
                            size={15}
                            fill={active ? "#f59e0b" : "none"}
                          />
                        </button>
                      );
                    })}
                  </div>
                  <button
                    type="submit"
                    className="btn p sm"
                    style={{ padding: "6px 12px", fontSize: 12 }}
                  >
                    Kirim Komen
                  </button>
                </div>
              </form>
            ) : (
              <p className="sm mut" style={{ fontSize: 12, margin: 0 }}>
                Masuk untuk menambahkan komen dan rating.
              </p>
            )}

            {comments.length === 0 ? (
              <p className="sm mut" style={{ fontSize: 12, margin: 0 }}>
                Belum ada komen pada tugas ini.
              </p>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                {comments.map((comment) => (
                  <div
                    key={comment.id}
                    style={{
                      padding: 10,
                      borderRadius: 8,
                      border: "1px solid var(--line)",
                      background: "var(--bg)",
                    }}
                  >
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        gap: 8,
                      }}
                    >
                      <strong style={{ fontSize: 13 }}>{comment.name}</strong>
                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: 8,
                        }}
                      >
                        <span
                          style={{
                            color: "#f59e0b",
                            fontSize: 12,
                            letterSpacing: 1,
                          }}
                          aria-label={`Rating ${comment.rating} dari 5`}
                        >
                          {"★".repeat(comment.rating)}
                          {"☆".repeat(5 - comment.rating)}
                        </span>
                        {canDelete ? (
                          <button
                            type="button"
                            className="btn-icon danger"
                            title="Hapus komen"
                            onClick={() =>
                              handleDeleteComment(key, comment.id, taskAssignee)
                            }
                          >
                            <FiTrash2 size={12} />
                          </button>
                        ) : null}
                      </div>
                    </div>
                    <p
                      className="mut sm"
                      style={{ fontSize: 12, margin: "4px 0 0 0" }}
                    >
                      {comment.description}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        ) : null}
      </div>
    );
  };

  const loadAntigravityTasks = useCallback(async () => {
    try {
      setLoadingAg(true);
      const res = await tasksApi.list();
      const rawList = extractTaskList(res);
      const filtered = rawList.filter((item) => {
        const t = String(item.team || "").toLowerCase();
        return t === "a" || t === "antigravity" || t === "team antigravity";
      });
      writeCachedTasks(PUBLIC_AG_TASKS_CACHE_KEY, filtered);
      setAntigravityTasks(filtered);
    } catch (err) {
      if (err.response?.status === 401) {
        setAntigravityTasks(
          readCachedTasks(PUBLIC_AG_TASKS_CACHE_KEY) || mapPublicAntigravityTasks(),
        );
      } else {
        console.error("Gagal mengambil tugas Team Antigravity:", err);
        showToastRef.current?.("Gagal memuat data Team Antigravity dari server.");
      }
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
      const normalized = rawList.map((item, idx) => normalizeApiTask(item, idx));
      writeCachedTasks(PUBLIC_GM_TASKS_CACHE_KEY, normalized);
      setGeminiTasks(normalized);
    } catch (err) {
      if (err.response?.status === 401) {
        setGeminiTasks(
          readCachedTasks(PUBLIC_GM_TASKS_CACHE_KEY) || mapPublicGeminiTasks(),
        );
      } else {
        setGeminiError(
          err.response?.data?.error ||
            err.response?.data?.message ||
            "Gagal memuat tugas Team Gemini dari server.",
        );
      }
    } finally {
      setIsLoadingGemini(false);
    }
  }, []);

  useEffect(() => {
    loadAntigravityTasks();
    loadGeminiTasks();
  }, [loadAntigravityTasks, loadGeminiTasks]);

  const handleToggleAgStatus = async (task, displayCode) => {
    if (!currentUser) {
      onShowToast?.("Masuk terlebih dahulu untuk mengubah status tugas.");
      return;
    }
    if (!canManageTeamTasks) {
      onShowToast?.("Akun Pembimbing tidak dapat mengubah status tugas tim.");
      return;
    }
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
    if (!currentUser) {
      onShowToast?.("Masuk terlebih dahulu untuk mengubah status tugas.");
      return;
    }
    if (!canManageTeamTasks) {
      onShowToast?.("Akun Pembimbing tidak dapat mengubah status tugas tim.");
      return;
    }
    if (task.id === undefined || task.id === null || updatingId === task.id) return;
    const nextStatus = (task.status + 1) % statuses.length;
    setUpdatingId(task.id);

    try {
      const res = await tasksApi.patch(task.id, {
        status: STATUS_API_VALUES[nextStatus],
      });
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

  const agFirstNameOptions = useMemo(() => {
    const namesMap = new Map();
    antigravityTasks.forEach((task) => {
      for (const firstName of getAssigneeFirstNames(
        task.assignee || task.pic || task.penanggung_jawab,
      )) {
        const key = firstName.toLowerCase();
        if (!namesMap.has(key)) namesMap.set(key, firstName);
      }
    });
    return Array.from(namesMap.entries()).sort(([, a], [, b]) =>
      a.localeCompare(b, "id"),
    );
  }, [antigravityTasks]);

  const geminiFirstNameOptions = useMemo(() => {
    const namesMap = new Map();
    geminiTasks.forEach((task) => {
      for (const firstName of getAssigneeFirstNames(task.assignee)) {
        const key = firstName.toLowerCase();
        if (!namesMap.has(key)) namesMap.set(key, firstName);
      }
    });
    return Array.from(namesMap.entries()).sort(([, a], [, b]) =>
      a.localeCompare(b, "id"),
    );
  }, [geminiTasks]);

  const matchesFirstName = (rawAssignee, selectedFilter) => {
    if (selectedFilter === "all") return true;
    return getAssigneeFirstNames(rawAssignee).some(
      (name) => name.toLowerCase() === selectedFilter,
    );
  };

  const matchesDateFilter = ({ startDate, dueDate }, selectedDate) => {
    if (!selectedDate) return true;
    if (startDate && dueDate) {
      return startDate <= selectedDate && selectedDate <= dueDate;
    }
    if (startDate) return startDate === selectedDate;
    if (dueDate) return dueDate === selectedDate;
    return false;
  };

  const filteredGemini = geminiTasks.filter(
    (task) =>
      (taskFilter === "all" || task.status === Number(taskFilter)) &&
      matchesFirstName(task.assignee, geminiFilter) &&
      matchesDateFilter(task, dateFilter),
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
          (taskFilter === "all" ||
            toStatusIndex(task.status) === Number(taskFilter)) &&
          matchesFirstName(
            task.assignee || task.pic || task.penanggung_jawab,
            agFilter,
          ) &&
          matchesDateFilter(getTaskDates(task), dateFilter),
      );

    if (!filteredTasks.length) {
      return (
        <p className="mut sm" style={{ padding: 12 }}>
          Belum ada tugas atau tidak ada tugas yang sesuai filter.
        </p>
      );
    }

    return filteredTasks.map(({ task, displayCode }) => {
      const statusIdx = toStatusIndex(task.status);
      const { startDate, dueDate } = getTaskDates(task);
      const formattedStart = formatShortDate(startDate);
      const formattedDue = formatShortDate(dueDate);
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
          {(formattedStart || formattedDue) && (
            <p className="sm mut" style={{ marginTop: 4, fontSize: 11 }}>
              Tanggal / {formattedStart || "-"} - {formattedDue || "-"}
            </p>
          )}

          {canManageTeamTasks ? (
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
          ) : null}
          {renderTaskCommentsSection(
            task.id ?? displayCode,
            task.assignee || task.pic || task.penanggung_jawab,
          )}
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
          Tidak ada tugas yang sesuai filter. Pilih filter lain.
        </p>
      );
    }

    return filteredGemini.map((task) => {
      const isConfirmingDelete = confirmDeleteId === task.id;
      const isDeleting = deletingId === task.id;
      const isUpdating = updatingId === task.id;
      const formattedStart = formatShortDate(task.startDate);
      const formattedDue = formatShortDate(task.dueDate);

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
            <div>
              <p className="sm mut" style={{ fontSize: 11 }}>
                Penanggung jawab / {task.assignee}
              </p>
              {(formattedStart || formattedDue) && (
                <p className="sm mut" style={{ fontSize: 11, marginTop: 2 }}>
                  Tanggal / {formattedStart || "-"} - {formattedDue || "-"}
                </p>
              )}
            </div>
            {canManageTeamTasks ? (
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
            ) : null}
          </div>
          {renderTaskCommentsSection(task.id ?? task.code, task.assignee)}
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
            {canManageTeamTasks
              ? "Klik status pada kartu tugas untuk mengubahnya. Kedua tim terhubung langsung ke server."
              : isPembimbing
                ? "Mode Pembimbing: Anda dapat memantau progres tugas tim tanpa mengubah atau menghapus tugas."
                : "Tampilan publik bersifat baca-saja. Masuk untuk menambah atau mengubah tugas."}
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
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 12,
              flexWrap: "wrap",
              marginBottom: 16,
            }}
          >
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
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <label
                htmlFor="filter-task-date"
                className="sm mut"
                style={{ whiteSpace: "nowrap" }}
              >
                Tanggal
              </label>
              <input
                id="filter-task-date"
                type="date"
                className="input"
                value={dateFilter}
                onChange={(e) => setDateFilter(e.target.value)}
                aria-label="Filter tugas berdasarkan tanggal"
                style={{ width: "auto", padding: "6px 10px" }}
              />
              {dateFilter ? (
                <button
                  type="button"
                  className="btn sm"
                  onClick={() => setDateFilter("")}
                  style={{ padding: "6px 10px" }}
                >
                  Reset
                </button>
              ) : null}
            </div>
          </div>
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
                {canManageTeamTasks ? (
                  <Link
                    to="/tugas/antigravity/tambah?team=antigravity"
                    className="btn p sm"
                    style={{ padding: "6px 12px" }}
                  >
                    + Tugas
                  </Link>
                ) : null}
              </div>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "flex-end",
                  gap: 8,
                  padding: "0 12px 12px",
                }}
              >
                <label
                  htmlFor="filter-ag-assignee"
                  className="sm mut"
                  style={{ whiteSpace: "nowrap" }}
                >
                  Filter
                </label>
                <select
                  id="filter-ag-assignee"
                  className="input"
                  value={agFilter}
                  onChange={(e) => setAgFilter(e.target.value)}
                  aria-label="Filter tugas Team Antigravity"
                  style={{ width: "auto", minWidth: 160, padding: "6px 10px" }}
                >
                  <option value="all">Semua</option>
                  {agFirstNameOptions.map(([key, label]) => (
                    <option key={key} value={key}>
                      {label}
                    </option>
                  ))}
                </select>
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
                {canManageTeamTasks ? (
                  <Link className="btn-add-task" to="/tugas/tambah">
                    <FiPlus size={14} /> Tambah Tugas
                  </Link>
                ) : null}
              </div>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "flex-end",
                  gap: 8,
                  padding: "0 12px 12px",
                }}
              >
                <label
                  htmlFor="filter-gemini-assignee"
                  className="sm mut"
                  style={{ whiteSpace: "nowrap" }}
                >
                  Filter
                </label>
                <select
                  id="filter-gemini-assignee"
                  className="input"
                  value={geminiFilter}
                  onChange={(e) => setGeminiFilter(e.target.value)}
                  aria-label="Filter tugas Team Gemini"
                  style={{ width: "auto", minWidth: 160, padding: "6px 10px" }}
                >
                  <option value="all">Semua</option>
                  {geminiFirstNameOptions.map(([key, label]) => (
                    <option key={key} value={key}>
                      {label}
                    </option>
                  ))}
                </select>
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
