const USER_STORAGE_KEY = "toco_ojt_user";
const REGISTERED_USERS_KEY = "toco_ojt_registered_users";

function safeParse(json, fallback) {
  try {
    return json ? JSON.parse(json) : fallback;
  } catch {
    return fallback;
  }
}

export function parseJwtPayload(token) {
  if (!token || typeof token !== "string") return null;
  const parts = token.split(".");
  if (parts.length < 2) return null;
  try {
    const base64 = parts[1].replace(/-/g, "+").replace(/_/g, "/");
    const padded = base64.padEnd(
      base64.length + ((4 - (base64.length % 4)) % 4),
      "="
    );
    const json = decodeURIComponent(
      atob(padded)
        .split("")
        .map((c) => `%${`00${c.charCodeAt(0).toString(16)}`.slice(-2)}`)
        .join("")
    );
    return safeParse(json, null);
  } catch {
    return null;
  }
}

export function getUserId(user) {
  if (!user) return null;
  const directId =
    user.id ?? user._id ?? user.userId ?? user.user_id ?? user.sub ?? null;
  if (directId !== null && directId !== undefined && directId !== "") {
    return directId;
  }
  try {
    const tokenPayload = parseJwtPayload(window.localStorage.getItem("token"));
    return (
      tokenPayload?.id ??
      tokenPayload?._id ??
      tokenPayload?.userId ??
      tokenPayload?.user_id ??
      tokenPayload?.sub ??
      null
    );
  } catch {
    return null;
  }
}

export function getStoredUser() {
  try {
    const stored = safeParse(
      window.localStorage.getItem(USER_STORAGE_KEY),
      null
    );
    const legacyUser = safeParse(window.localStorage.getItem("user"), null);
    const baseUser = stored || legacyUser;
    if (!baseUser) return null;

    const tokenPayload = parseJwtPayload(window.localStorage.getItem("token"));
    const resolvedId =
      baseUser.id ??
      baseUser._id ??
      baseUser.userId ??
      baseUser.user_id ??
      legacyUser?.id ??
      legacyUser?._id ??
      legacyUser?.userId ??
      tokenPayload?.id ??
      tokenPayload?.userId ??
      tokenPayload?.sub ??
      null;

    const resolvedEmail =
      baseUser.email || legacyUser?.email || tokenPayload?.email || "";

    const resolvedName =
      baseUser.nama ||
      baseUser.name ||
      baseUser.username ||
      legacyUser?.nama ||
      legacyUser?.name ||
      legacyUser?.username ||
      tokenPayload?.nama ||
      tokenPayload?.name ||
      tokenPayload?.username ||
      "";

    const resolvedRole =
      baseUser.role ||
      legacyUser?.role ||
      tokenPayload?.role ||
      "member";

    return {
      ...baseUser,
      ...(resolvedId !== null && resolvedId !== undefined
        ? { id: resolvedId }
        : {}),
      ...(resolvedEmail ? { email: resolvedEmail } : {}),
      ...(resolvedName && !baseUser.nama ? { nama: resolvedName } : {}),
      role: String(resolvedRole).toLowerCase(),
    };
  } catch {
    return null;
  }
}

export function saveStoredUser(user) {
  if (!user) return null;

  const userId =
    user.id ?? user._id ?? user.userId ?? user.user_id ?? user.sub ?? null;
  const studentId = user.studentId ?? user.student_id ?? null;

  const payload = {
    ...(userId !== null && userId !== undefined ? { id: userId } : {}),
    ...(studentId !== null && studentId !== undefined ? { studentId } : {}),
    email: user.email || "",
    ...(user.nama ? { nama: user.nama } : {}),
    ...(user.username ? { username: user.username } : {}),
    ...(user.role ? { role: user.role } : {}),
    loggedInAt: user.loggedInAt || new Date().toISOString(),
  };

  try {
    window.localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // Ignore storage quota or privacy-mode errors
  }

  return payload;
}

export function clearStoredUser() {
  try {
    window.localStorage.removeItem(USER_STORAGE_KEY);
    window.localStorage.removeItem("user");
  } catch {
    // Ignore storage errors
  }
}

export function getRoleHomePath(user) {
  const role = String(user?.role || "").toLowerCase();
  if (role === "pembimbing" || role === "admin") {
    return "/pembimbing";
  }
  return "/member";
}

export function getRegisteredUsers() {
  try {
    const parsed = safeParse(
      window.localStorage.getItem(REGISTERED_USERS_KEY),
      []
    );
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveRegisteredUser({ nama, email }) {
  const users = getRegisteredUsers();
  const normalizedEmail = email.trim().toLowerCase();
  const newUser = {
    nama: nama.trim(),
    email: email.trim(),
    registeredAt: new Date().toISOString(),
  };

  const nextUsers = [
    ...users.filter((u) => u.email?.toLowerCase() !== normalizedEmail),
    newUser,
  ];

  try {
    window.localStorage.setItem(REGISTERED_USERS_KEY, JSON.stringify(nextUsers));
  } catch {
    // Ignore storage errors
  }

  return newUser;
}

export function findRegisteredUser(email) {
  const normalizedEmail = email.trim().toLowerCase();
  return (
    getRegisteredUsers().find(
      (u) => u.email?.toLowerCase() === normalizedEmail
    ) || null
  );
}
