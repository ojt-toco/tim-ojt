import { statuses } from "../data/ojtData.js";

const TASK_DATES_KEY = "toco_ojt_task_dates";

export function toDateInputValue(rawDate) {
  if (!rawDate) return "";
  const str = String(rawDate).trim();
  if (!str) return "";
  if (/^\d{4}-\d{2}-\d{2}$/.test(str)) return str;
  const parsed = new Date(str);
  if (Number.isNaN(parsed.getTime())) return "";
  return parsed.toISOString().slice(0, 10);
}

export function formatShortDate(rawDate) {
  const iso = toDateInputValue(rawDate);
  if (!iso) return "";
  const [year, month, day] = iso.split("-").map(Number);
  const date = new Date(year, month - 1, day);
  return date.toLocaleDateString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function readTaskDatesMap() {
  try {
    const raw = window.localStorage.getItem(TASK_DATES_KEY);
    const parsed = raw ? JSON.parse(raw) : {};
    return parsed && typeof parsed === "object" && !Array.isArray(parsed)
      ? parsed
      : {};
  } catch {
    return {};
  }
}

export function saveTaskDates(taskId, { startDate, dueDate }) {
  if (taskId === undefined || taskId === null) return;
  try {
    const map = readTaskDatesMap();
    map[String(taskId)] = {
      startDate: toDateInputValue(startDate),
      dueDate: toDateInputValue(dueDate),
    };
    window.localStorage.setItem(TASK_DATES_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage errors
  }
}

export function getTaskDates(rawTask) {
  const id = rawTask?.id ?? rawTask?._id ?? rawTask?.task_id;
  const apiStart = toDateInputValue(
    rawTask?.startDate ??
      rawTask?.start_date ??
      rawTask?.createdDate ??
      rawTask?.created_date ??
      rawTask?.tanggalPembuatan ??
      rawTask?.tanggal_pembuatan ??
      rawTask?.createdAt ??
      rawTask?.created_at
  );
  const apiDue = toDateInputValue(
    rawTask?.dueDate ??
      rawTask?.due_date ??
      rawTask?.endDate ??
      rawTask?.end_date ??
      rawTask?.completedAt ??
      rawTask?.completed_at ??
      rawTask?.tanggalSelesai ??
      rawTask?.tanggal_selesai
  );

  const cached =
    id !== undefined && id !== null ? readTaskDatesMap()[String(id)] : null;

  return {
    startDate: cached?.startDate || apiStart || "",
    dueDate: cached?.dueDate || apiDue || "",
  };
}

/**
 * Normalize status values from API (number or string) into status index 0 | 1 | 2.
 */
export function normalizeTaskStatus(rawStatus) {
  if (typeof rawStatus === "number" && rawStatus >= 0 && rawStatus < statuses.length) {
    return rawStatus;
  }

  if (typeof rawStatus === "string") {
    const trimmed = rawStatus.trim().toLowerCase();
    if (trimmed === "0" || trimmed === "belum dimulai" || trimmed === "todo" || trimmed === "pending") {
      return 0;
    }
    if (trimmed === "1" || trimmed === "dikerjakan" || trimmed === "in_progress" || trimmed === "in progress") {
      return 1;
    }
    if (trimmed === "2" || trimmed === "selesai" || trimmed === "done" || trimmed === "completed") {
      return 2;
    }
  }

  return 0;
}

/**
 * Determine whether an API task belongs to Team Gemini ("g").
 * Tasks without an explicit team field default to Team Gemini since only Gemini uses the API.
 */
export function isGeminiTask(rawTask) {
  const rawTeam = (rawTask?.team ?? rawTask?.tim ?? "").toString().trim().toLowerCase();
  if (!rawTeam) return true;
  return rawTeam === "g" || rawTeam === "gemini" || rawTeam === "team gemini";
}

/**
 * Normalize a task record returned by the backend API into a consistent UI object.
 */
export function normalizeApiTask(rawTask, fallbackIndex = 0) {
  const id = rawTask?.id ?? rawTask?._id ?? rawTask?.task_id;
  const code =
    rawTask?.code ??
    rawTask?.task_code ??
    rawTask?.kode ??
    `GM-${String(fallbackIndex + 1).padStart(2, "0")}`;

  const { startDate, dueDate } = getTaskDates(rawTask);

  return {
    id,
    code,
    team: "g",
    title: rawTask?.title ?? rawTask?.judul ?? rawTask?.name ?? "",
    description: rawTask?.description ?? rawTask?.deskripsi ?? "",
    assignee:
      rawTask?.assignee ??
      rawTask?.pic ??
      rawTask?.penanggung_jawab ??
      rawTask?.student_name ??
      "-",
    status: normalizeTaskStatus(rawTask?.status),
    startDate,
    dueDate,
  };
}

/**
 * Extract an array of tasks from common API response shapes.
 */
export function extractTaskList(response) {
  if (Array.isArray(response)) return response;
  if (Array.isArray(response?.data)) return response.data;
  if (Array.isArray(response?.tasks)) return response.tasks;
  return [];
}

/**
 * Extract a single task object from common API detail response shapes.
 */
export function extractSingleTask(response) {
  if (response?.data && !Array.isArray(response.data)) return response.data;
  if (response?.task && !Array.isArray(response.task)) return response.task;
  return response;
}
