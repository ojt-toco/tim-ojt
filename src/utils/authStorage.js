const USER_STORAGE_KEY = "toco_ojt_user";
const REGISTERED_USERS_KEY = "toco_ojt_registered_users";

function safeParse(json, fallback) {
  try {
    return json ? JSON.parse(json) : fallback;
  } catch {
    return fallback;
  }
}

export function getStoredUser() {
  try {
    return safeParse(window.localStorage.getItem(USER_STORAGE_KEY), null);
  } catch {
    return null;
  }
}

export function saveStoredUser(user) {
  const payload = {
    email: user.email,
    ...(user.nama ? { nama: user.nama } : {}),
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
  } catch {
    // Ignore storage errors
  }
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
