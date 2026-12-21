import { getUserId } from "./authStorage.js";

const OWNED_STUDENTS_KEY = "toco_ojt_student_owners";

/**
 * Normalize team values from API ("antigravity" | "gemini" | "a" | "g") into "a" | "g".
 */
export function normalizeStudentTeam(rawTeam) {
  const normalized = String(rawTeam ?? "").trim().toLowerCase();
  if (normalized === "g" || normalized === "gemini" || normalized === "team gemini") {
    return "g";
  }
  return "a";
}

/**
 * Convert short team code ("a" | "g") into API team value.
 */
export function toApiStudentTeam(team) {
  return normalizeStudentTeam(team) === "g" ? "gemini" : "antigravity";
}

/**
 * Normalize skills into an array of trimmed non-empty strings.
 */
export function normalizeSkills(rawSkills) {
  if (Array.isArray(rawSkills)) {
    return rawSkills.map((item) => String(item).trim()).filter(Boolean);
  }
  if (typeof rawSkills === "string") {
    return rawSkills
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean);
  }
  return [];
}

/**
 * Normalize a student record returned by the backend API into a consistent UI object.
 */
export function normalizeApiStudent(rawStudent) {
  const createdByValue = rawStudent?.createdBy ?? rawStudent?.created_by;
  const createdByIsEmail =
    typeof createdByValue === "string" && createdByValue.includes("@");

  const userId =
    rawStudent?.userId ??
    rawStudent?.user_id ??
    rawStudent?.ownerId ??
    rawStudent?.owner_id ??
    rawStudent?.createdById ??
    rawStudent?.created_by_id ??
    rawStudent?.authorId ??
    rawStudent?.accountId ??
    rawStudent?.user?.id ??
    rawStudent?.user?._id ??
    (!createdByIsEmail ? createdByValue : null) ??
    null;

  const ownerEmail =
    rawStudent?.userEmail ??
    rawStudent?.user_email ??
    rawStudent?.ownerEmail ??
    rawStudent?.owner_email ??
    rawStudent?.email ??
    rawStudent?.createdByEmail ??
    rawStudent?.created_by_email ??
    rawStudent?.user?.email ??
    (createdByIsEmail ? createdByValue : "") ??
    "";

  return {
    id: rawStudent?.id ?? rawStudent?._id ?? rawStudent?.student_id,
    userId,
    ownerEmail: typeof ownerEmail === "string" ? ownerEmail.trim() : "",
    team: normalizeStudentTeam(rawStudent?.team ?? rawStudent?.tim),
    name: rawStudent?.name ?? rawStudent?.nama ?? rawStudent?.full_name ?? "",
    role: rawStudent?.role ?? rawStudent?.peran ?? rawStudent?.posisi ?? "",
    bio: rawStudent?.bio ?? rawStudent?.description ?? rawStudent?.deskripsi ?? "",
    skills: normalizeSkills(rawStudent?.skills ?? rawStudent?.keahlian),
    cvUrl:
      rawStudent?.portfolioUrl ??
      rawStudent?.cv_url ??
      rawStudent?.cvUrl ??
      rawStudent?.cv ??
      rawStudent?.portfolio_url ??
      "",
  };
}

function readOwnedStudentMap() {
  try {
    const raw = window.localStorage.getItem(OWNED_STUDENTS_KEY);
    const parsed = raw ? JSON.parse(raw) : {};
    return parsed && typeof parsed === "object" && !Array.isArray(parsed)
      ? parsed
      : {};
  } catch {
    return {};
  }
}

export function saveOwnedStudentRecord(studentId, currentUser) {
  if (studentId === undefined || studentId === null || !currentUser) return;

  const userId = getUserId(currentUser);
  const email = currentUser.email ? currentUser.email.trim().toLowerCase() : "";
  if ((userId === null || userId === undefined) && !email) return;

  try {
    const map = readOwnedStudentMap();
    map[String(studentId)] = {
      ...(userId !== null && userId !== undefined ? { userId: String(userId) } : {}),
      ...(email ? { email } : {}),
    };
    window.localStorage.setItem(OWNED_STUDENTS_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage errors
  }
}

export function removeOwnedStudentRecord(studentId) {
  if (studentId === undefined || studentId === null) return;
  try {
    const map = readOwnedStudentMap();
    delete map[String(studentId)];
    window.localStorage.setItem(OWNED_STUDENTS_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage errors
  }
}

/**
 * Determine whether the currently logged-in account owns the given student profile.
 */
export function isStudentOwner(student, currentUser) {
  if (!student || !currentUser) return false;

  const currentUserId = getUserId(currentUser);
  const currentEmail = currentUser.email
    ? currentUser.email.trim().toLowerCase()
    : "";
  const currentStudentId = currentUser.studentId ?? currentUser.student_id;

  if (
    currentStudentId !== undefined &&
    currentStudentId !== null &&
    student.id !== undefined &&
    student.id !== null &&
    String(currentStudentId) === String(student.id)
  ) {
    return true;
  }

  if (
    student.userId !== undefined &&
    student.userId !== null &&
    student.userId !== "" &&
    currentUserId !== undefined &&
    currentUserId !== null
  ) {
    return String(student.userId) === String(currentUserId);
  }

  if (student.ownerEmail && currentEmail) {
    return student.ownerEmail.trim().toLowerCase() === currentEmail;
  }

  if (student.id !== undefined && student.id !== null) {
    const localOwner = readOwnedStudentMap()[String(student.id)];
    if (localOwner) {
      if (
        localOwner.userId &&
        currentUserId !== undefined &&
        currentUserId !== null
      ) {
        return String(localOwner.userId) === String(currentUserId);
      }
      if (localOwner.email && currentEmail) {
        return localOwner.email === currentEmail;
      }
    }
  }

  // Fallback for student cards created before ownership tracking (when API has no userId/email)
  const hasExplicitOwner = Boolean(
    (student.userId !== undefined &&
      student.userId !== null &&
      student.userId !== "") ||
      student.ownerEmail
  );
  if (!hasExplicitOwner) {
    const accountName = (
      currentUser.nama ||
      currentUser.name ||
      currentUser.username ||
      ""
    )
      .trim()
      .toLowerCase();
    const studentName = (student.name || "").trim().toLowerCase();
    if (accountName && studentName && studentName === accountName) {
      return true;
    }
  }

  return false;
}

/**
 * Extract an array of students from common API response shapes.
 */
export function extractStudentList(response) {
  if (Array.isArray(response)) return response;
  if (Array.isArray(response?.data)) return response.data;
  if (Array.isArray(response?.students)) return response.students;
  return [];
}

/**
 * Extract a single student object from common API detail response shapes.
 */
export function extractSingleStudent(response) {
  if (response?.data && !Array.isArray(response.data)) return response.data;
  if (response?.student && !Array.isArray(response.student)) return response.student;
  return response;
}
