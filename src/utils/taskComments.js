const TASK_COMMENTS_KEY = "toco_ojt_task_comments";

function readCommentsMap() {
  try {
    const raw = window.localStorage.getItem(TASK_COMMENTS_KEY);
    const parsed = raw ? JSON.parse(raw) : {};
    return parsed && typeof parsed === "object" && !Array.isArray(parsed)
      ? parsed
      : {};
  } catch {
    return {};
  }
}

function writeCommentsMap(map) {
  try {
    window.localStorage.setItem(TASK_COMMENTS_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage errors
  }
}

export function getAllTaskComments() {
  return readCommentsMap();
}

export function addTaskComment(taskId, { name, description, rating }) {
  if (taskId === undefined || taskId === null) return [];
  const key = String(taskId);
  const map = readCommentsMap();
  const existing = Array.isArray(map[key]) ? map[key] : [];

  const newComment = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    name: String(name || "").trim(),
    description: String(description || "").trim(),
    rating: Math.min(5, Math.max(1, Number(rating) || 5)),
    createdAt: new Date().toISOString(),
  };

  const nextList = [newComment, ...existing];
  map[key] = nextList;
  writeCommentsMap(map);
  return nextList;
}

export function removeTaskComment(taskId, commentId) {
  if (taskId === undefined || taskId === null) return [];
  const key = String(taskId);
  const map = readCommentsMap();
  const existing = Array.isArray(map[key]) ? map[key] : [];
  const nextList = existing.filter((item) => item.id !== commentId);
  map[key] = nextList;
  writeCommentsMap(map);
  return nextList;
}

/**
 * Check whether the currently logged-in user is the rated task's assignee.
 * Only the user who was given the rating (the task's assignee) may delete comments.
 */
export function isRatedTaskOwner(rawAssignee, currentUser) {
  if (!currentUser) return false;
  const assigneeText = String(rawAssignee ?? "").trim();
  if (!assigneeText || assigneeText === "-") return false;

  const userCandidates = [
    currentUser.nama,
    currentUser.name,
    currentUser.username,
  ]
    .map((val) => String(val ?? "").trim().toLowerCase())
    .filter(Boolean);

  if (userCandidates.length === 0) return false;

  const assigneeParts = assigneeText
    .split(/[,/&]+/)
    .map((part) => part.trim().toLowerCase())
    .filter(Boolean);

  return assigneeParts.some((assignee) => {
    const assigneeFirst = assignee.split(/\s+/)[0];
    return userCandidates.some((candidate) => {
      if (assignee === candidate) return true;
      const candidateFirst = candidate.split(/\s+/)[0];
      const isSingleWordCandidate = !candidate.includes(" ");
      const isSingleWordAssignee = !assignee.includes(" ");
      if (isSingleWordCandidate && assigneeFirst === candidate) return true;
      if (isSingleWordAssignee && candidateFirst === assignee) return true;
      return false;
    });
  });
}
