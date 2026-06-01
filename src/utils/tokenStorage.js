const ACCESS_TOKEN_KEY = 'token';
const USER_KEY = 'user';
const ADMIN_TOKEN_KEY = 'adminToken';
const ADMIN_DATA_KEY = 'adminData';

function safeParse(value) {
  try {
    return JSON.parse(value);
  } catch {
    return null;
  }
}

function readStorage(key) {
  const fromLocal = localStorage.getItem(key);
  if (fromLocal) return fromLocal;

  const fromSession = sessionStorage.getItem(key);
  if (fromSession) return fromSession;

  return null;
}

function removeFromAll(key) {
  sessionStorage.removeItem(key);
  localStorage.removeItem(key);
}

function normalizeUserId(rawId) {
  if (rawId === null || rawId === undefined) return null;

  if (typeof rawId === 'number') {
    return Number.isFinite(rawId) ? rawId : null;
  }

  if (typeof rawId === 'string') {
    const trimmed = rawId.trim();
    if (!trimmed || /^nan$/i.test(trimmed) || /^undefined$/i.test(trimmed) || /^null$/i.test(trimmed)) {
      return null;
    }

    if (/^-?\d+$/.test(trimmed)) {
      return Number.parseInt(trimmed, 10);
    }

    return trimmed;
  }

  return null;
}

export function normalizeAuthUser(user) {
  if (!user || typeof user !== 'object') return null;

  const normalizedId = normalizeUserId(user.id ?? user.user_id ?? user.ID ?? user._id);
  if (normalizedId === null) return null;

  return {
    ...user,
    id: normalizedId
  };
}

export function resolveNumericUserId(userOrId) {
  const candidate = typeof userOrId === 'object' && userOrId !== null
    ? (userOrId.id ?? userOrId.user_id ?? userOrId.ID ?? userOrId._id)
    : userOrId;

  const normalizedId = normalizeUserId(candidate);
  return typeof normalizedId === 'number' && Number.isFinite(normalizedId) ? normalizedId : null;
}

export function getAccessToken() {
  return readStorage(ACCESS_TOKEN_KEY);
}

export function getAuthUser() {
  return normalizeAuthUser(safeParse(readStorage(USER_KEY)));
}

export function setAuthSession({ token, user, remember = false }) {
  if (token) {
    localStorage.setItem(ACCESS_TOKEN_KEY, token);
    if (remember) {
      sessionStorage.removeItem(ACCESS_TOKEN_KEY);
    } else {
      sessionStorage.setItem(ACCESS_TOKEN_KEY, token);
    }
  }

  if (user) {
    const normalizedUser = normalizeAuthUser(user);
    if (!normalizedUser) {
      removeFromAll(USER_KEY);
      return;
    }

    const serializedUser = JSON.stringify(normalizedUser);

    if (remember) {
      localStorage.setItem(USER_KEY, serializedUser);
      sessionStorage.removeItem(USER_KEY);
    } else {
      sessionStorage.setItem(USER_KEY, serializedUser);
      localStorage.removeItem(USER_KEY);
    }
  }
}

export function clearAuthSession() {
  removeFromAll(ACCESS_TOKEN_KEY);
  removeFromAll(USER_KEY);
}

export function getAdminToken() {
  return readStorage(ADMIN_TOKEN_KEY);
}

export function setAdminSession({ token, admin, remember = false }) {
  const storage = remember ? localStorage : sessionStorage;
  const otherStorage = remember ? sessionStorage : localStorage;

  if (token) {
    storage.setItem(ADMIN_TOKEN_KEY, token);
    otherStorage.removeItem(ADMIN_TOKEN_KEY);
  }

  if (admin) {
    storage.setItem(ADMIN_DATA_KEY, JSON.stringify(admin));
    otherStorage.removeItem(ADMIN_DATA_KEY);
  }
}

export function clearAdminSession() {
  removeFromAll(ADMIN_TOKEN_KEY);
  removeFromAll(ADMIN_DATA_KEY);
}
