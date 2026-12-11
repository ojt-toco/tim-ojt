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
  return {
    id: rawStudent?.id ?? rawStudent?._id ?? rawStudent?.student_id,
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
