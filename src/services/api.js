import axios from 'axios';
import { API_URL } from '../config/config';
import { getAccessToken, getAdminToken, clearAuthSession, clearAdminSession } from '../utils/tokenStorage';

const LOCALHOST_ORIGIN_REGEX = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?/i;
const PUBLIC_AUTH_PATHS = ['/auth/login', '/auth/admin/login', '/auth/register', '/auth/forgot-password'];
const PUBLIC_APP_PATHS = ['/', '/login', '/register', '/forgot-password', '/about', '/contact', '/terms', '/privacy', '/explore', '/catalog'];
const PROTECTED_USER_PATHS = [
  '/api/courses',
  '/api/enrollments',
  '/api/user',
  '/api/video-progress',
  '/api/notes',
  '/api/comments',
  '/api/quizzes',
  '/api/lessons',
  '/api/learning',
  '/api/progress',
  '/api/reports'
];

function rewriteLocalhostAbsoluteUrlToApiPath(url) {
  if (typeof url !== 'string') return url;

  const trimmed = url.trim();
  if (!LOCALHOST_ORIGIN_REGEX.test(trimmed)) return trimmed;

  try {
    const parsed = new URL(trimmed);
    return `${parsed.pathname}${parsed.search}${parsed.hash}`;
  } catch {
    return trimmed;
  }
}

function getRequestPath(config) {
  if (typeof config?.url !== 'string') return '';
  return config.url.trim();
}

function isPublicAuthEndpoint(path) {
  return PUBLIC_AUTH_PATHS.some((endpoint) => path.includes(endpoint));
}

function isPublicAppPath(pathname) {
  if (typeof pathname !== 'string' || !pathname) return false;

  return PUBLIC_APP_PATHS.some((path) => {
    if (path === '/') return pathname === '/';
    return pathname === path || pathname.startsWith(`${path}/`);
  });
}

function isProtectedUserEndpoint(path, method = 'get') {
  const normalizedMethod = String(method || 'get').toLowerCase();

  // Allow public course browsing on read-only requests.
  if (path.startsWith('/api/courses')) {
    const isReadOnly = normalizedMethod === 'get' || normalizedMethod === 'head' || normalizedMethod === 'options';
    if (isReadOnly) {
      return false;
    }
  }

  // Allow public access to lesson/curriculum metadata for published courses (read-only)
  if (path.includes('/lessons') || path.includes('/curriculum') || path.includes('/lectures')) {
    const isReadOnly = normalizedMethod === 'get' || normalizedMethod === 'head' || normalizedMethod === 'options';
    if (isReadOnly && (path.startsWith('/api/courses/') || path.startsWith('/api/lessons'))) {
      return false;
    }
  }

  // Allow public access to course comments read (public reviews are public metadata)
  if (path.includes('/comments') && normalizedMethod === 'get') {
    if (path.startsWith('/api/courses/')) {
      return false;
    }
  }

  return PROTECTED_USER_PATHS.some((endpoint) => path.startsWith(endpoint));
}

function safeRedirect(path) {
  if (typeof window === 'undefined') return;

  if (window.location.pathname !== path) {
    window.location.href = path;
  }
}

function isPlaceholderToken() {
  return false;
}

/**
 * Get token from both localStorage and sessionStorage
 * Reads localStorage first (persistent), then falls back to sessionStorage
 * This ensures token persists on mobile after refresh
 */
function getTokenFromAllStorages() {
  try {
    // Check localStorage first (persistent across sessions)
    const localToken = localStorage.getItem('token');
    if (localToken) {
      console.debug('📱 TOKEN: Found in localStorage');
      return localToken;
    }

    // Fall back to sessionStorage (current session)
    const sessionToken = sessionStorage.getItem('token');
    if (sessionToken) {
      console.debug('📱 TOKEN: Found in sessionStorage');
      return sessionToken;
    }

    console.debug('📱 TOKEN: Not found in any storage');
    return null;
  } catch (error) {
    console.error('❌ Error reading token from storage:', error);
    return null;
  }
}

const apiClient = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json'
  },
  withCredentials: true
});

/**
 * REQUEST INTERCEPTOR: Attach token and validate baseURL
 * Ensures every request has proper Authorization header
 */
apiClient.interceptors.request.use(
  (config) => {
    const shouldSkipAuth = config.skipAuth === true;

    // Fix localhost URLs
    if (typeof config.baseURL === 'string' && LOCALHOST_ORIGIN_REGEX.test(config.baseURL)) {
      console.warn('⚠️ Rewriting localhost baseURL to API_URL:', config.baseURL);
      config.baseURL = API_URL;
    }

    if (config.url && config.url !== config.url.trim()) {
      console.warn('⚠️ Trimming whitespace from request URL:', config.url);
      config.url = config.url.trim();
    }

    if (typeof config.url === 'string' && LOCALHOST_ORIGIN_REGEX.test(config.url.trim())) {
      console.warn('⚠️ Rewriting localhost request URL to API_URL:', config.url);
      config.url = rewriteLocalhostAbsoluteUrlToApiPath(config.url);
      config.baseURL = API_URL;
    }

    config.headers = config.headers || {};

    const requestPath = getRequestPath(config);
    const isAdminEndpoint = requestPath.includes('/admin/');
    const bypassAdminAuth = typeof window !== 'undefined' && localStorage.getItem('bypassAdminAuth') === 'true';

    // ═══════════════════════════════════════════════════════════════════════════
    // ADMIN TOKEN HANDLING
    // ═══════════════════════════════════════════════════════════════════════════
    if (isAdminEndpoint && !bypassAdminAuth) {
      const adminToken = getAdminToken();

      if (adminToken && !isPlaceholderToken(adminToken)) {
        config.headers.Authorization = `Bearer ${adminToken}`;
        console.debug('🔐 Admin Token Attached:', {
          method: config.method?.toUpperCase(),
          path: requestPath,
          tokenLength: adminToken.length
        });
        return config;
      }

      console.error('🚨 Missing admin token for protected request:', requestPath);
      clearAdminSession();
      safeRedirect('/admin-login');
      return Promise.reject(new Error('Not authorized, no token'));
    }

    // ═══════════════════════════════════════════════════════════════════════════
    // USER TOKEN HANDLING - CRITICAL FIX FOR MOBILE
    // ═══════════════════════════════════════════════════════════════════════════
    if (shouldSkipAuth) {
      if (config.headers && config.headers.Authorization) {
        delete config.headers.Authorization;
      }

      return config;
    }

    // Get token from both localStorage AND sessionStorage for mobile persistence
    const accessToken = getTokenFromAllStorages() || getAccessToken();
    console.debug('🔍 Token Check:', {
      endpoint: requestPath,
      hasToken: !!accessToken,
      tokenExists: !!accessToken,
      isPlaceholderToken: accessToken ? isPlaceholderToken(accessToken) : false,
      needsAuth: isProtectedUserEndpoint(requestPath, config.method),
      cookiesEnabled: true
    });

    if (accessToken && !isPlaceholderToken(accessToken)) {
      config.headers.Authorization = `Bearer ${accessToken}`;
      console.debug('🔑 User Token Attached:', {
        method: config.method?.toUpperCase(),
        path: requestPath,
        tokenLength: accessToken.length,
        source: 'localStorage/sessionStorage'
      });
      return config;
    }

    if (accessToken && isPlaceholderToken(accessToken)) {
      console.warn('🧪 Demo token detected, skipping Authorization header for this request:', requestPath);
      return config;
    }

    if (isProtectedUserEndpoint(requestPath, config.method)) {
      console.debug('🍪 Protected request will rely on Authorization header or browser cookies:', requestPath);
    }

    if (isPublicAuthEndpoint(requestPath) && config.headers.Authorization) {
      delete config.headers.Authorization;
    }

    return config;
  },
  (error) => Promise.reject(error)
);

/**
 * RESPONSE INTERCEPTOR: Handle 401 errors and clear invalid tokens
 */
apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    console.error('🚨 API ERROR:', {
      status: error?.response?.status,
      endpoint: error?.config?.url,
      message: error?.response?.data?.message || error?.message,
      timestamp: new Date().toISOString()
    });

    if (error?.response?.status === 401) {
      const requestPath = getRequestPath(error.config);
      if (error.config?.skipAuth === true) {
        return Promise.reject(error);
      }
      const isAdminEndpoint = requestPath.includes('/admin/');
      const isAuthEndpoint = isPublicAuthEndpoint(requestPath);
      const hasPlaceholderUserToken = isPlaceholderToken(getAccessToken());
      const hasPlaceholderAdminToken = isPlaceholderToken(getAdminToken());
      console.error('🚨 Unauthorized API response:', {
        method: error.config?.method?.toUpperCase(),
        url: requestPath,
        message: error.response?.data?.message || error.message
      });

      const currentPath = typeof window !== 'undefined' ? window.location.pathname : '';
      const onPublicAppPage = isPublicAppPath(currentPath);

        // If this was a read-only courses request, do not force a redirect to login.
        try {
          const method = (error.config?.method || '').toLowerCase();
          if (method === 'get' && requestPath.startsWith('/api/courses')) {
            console.warn('⚠️ Read-only courses request returned 401 — skipping automatic redirect');
            return Promise.reject(error);
          }
        } catch (e) {
          // ignore and continue with normal flow
        }

      if (!isAuthEndpoint && !hasPlaceholderUserToken && !hasPlaceholderAdminToken) {
        if (onPublicAppPage && !requestPath.startsWith('/api/auth')) {
          console.warn('⚠️ Public app page received 401 — skipping login redirect', {
            currentPath,
            requestPath
          });
          return Promise.reject(error);
        }

        if (isAdminEndpoint) {
          clearAdminSession();
          safeRedirect('/admin-login');
        } else {
          clearAuthSession();
          safeRedirect('/login');
        }
      }
    }

    return Promise.reject(error);
  }
);

export default apiClient;
