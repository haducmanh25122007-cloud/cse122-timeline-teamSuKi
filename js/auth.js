// Authentication, Role Guard, and Theme/Preference Manager

import { ensureDbLoaded, createRecord, updateRecord, getBasePath } from './api.js';

const SESSION_KEY = 'suki_timeline_session_v1';
const PREF_KEY = 'suki_timeline_prefs_v1';

export const ROLE_LABELS = {
  guest: 'Khách tham quan',
  student: 'Học sinh THPT',
  teacher: 'Giáo viên Lịch sử',
  admin: 'Quản trị viên'
};

export const DEMO_ACCOUNTS = {
  guest: {
    id: 'guest-0',
    name: 'Khách tham quan',
    email: 'khach@sukyngaynay.edu.vn',
    role: 'guest',
    className: 'Công khai',
    status: 'active'
  },
  student: {
    id: 'usr-sv1',
    name: 'Hà Đức Mạnh',
    email: 'manh.hd@thpt-suky.edu.vn',
    role: 'student',
    className: '12A1',
    status: 'active'
  },
  teacher: {
    id: 'usr-gv1',
    name: 'Trần Anh Tài',
    email: 'tai.ta@thpt-suky.edu.vn',
    role: 'teacher',
    className: 'Tổ Lịch sử 12',
    status: 'active'
  },
  admin: {
    id: 'usr-ad1',
    name: 'Phan Tất Quân',
    email: 'quan.pt@thpt-suky.edu.vn',
    role: 'admin',
    className: 'Quản trị hệ thống',
    status: 'active'
  }
};

export function getPreferences() {
  try {
    const raw = localStorage.getItem(PREF_KEY);
    const parsed = raw ? JSON.parse(raw) : {};
    return {
      theme: parsed.theme || 'light',
      textbook: parsed.textbook || 'all',
      fontScale: parsed.fontScale || 'normal',
      motion: parsed.motion || 'normal'
    };
  } catch {
    return { theme: 'light', textbook: 'all', fontScale: 'normal', motion: 'normal' };
  }
}

export function applyPreferences(prefs = getPreferences()) {
  const root = document.documentElement;
  root.setAttribute('data-theme', prefs.theme === 'dark' ? 'dark' : 'light');
  root.setAttribute('data-font-scale', prefs.fontScale === 'large' ? 'large' : 'normal');
  root.setAttribute('data-motion', prefs.motion === 'reduced' ? 'reduced' : 'normal');
}

export function savePreferences(partial) {
  const next = { ...getPreferences(), ...partial };
  localStorage.setItem(PREF_KEY, JSON.stringify(next));
  applyPreferences(next);
  return next;
}

export function toggleTheme() {
  const current = getPreferences();
  const nextTheme = current.theme === 'dark' ? 'light' : 'dark';
  return savePreferences({ theme: nextTheme });
}

export function getCurrentUser() {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export function setCurrentUser(user) {
  if (!user) {
    localStorage.removeItem(SESSION_KEY);
    return;
  }
  localStorage.setItem(SESSION_KEY, JSON.stringify(user));
}

export function logout() {
  localStorage.removeItem(SESSION_KEY);
  window.location.href = `${getBasePath()}index.html`;
}

export function getHomeForRole(role) {
  const base = getBasePath();
  if (role === 'student') return `${base}pages/student-dashboard.html`;
  if (role === 'teacher') return `${base}pages/teacher-dashboard.html`;
  if (role === 'admin') return `${base}pages/admin-dashboard.html`;
  return `${base}pages/visitor-preview.html`;
}

export async function loginWithCredentials(email, password) {
  const cleanEmail = (email || '').trim().toLowerCase();
  if (!cleanEmail || !password || password.length < 4) {
    return { ok: false, message: 'Vui lòng nhập email hợp lệ và mật khẩu từ 4 ký tự trở lên.' };
  }
  const db = await ensureDbLoaded();
  const found = (db.users || []).find((u) => u.email.toLowerCase() === cleanEmail);
  if (!found) {
    return { ok: false, message: 'Không tìm thấy tài khoản với email này. Bạn có thể dùng 4 nút đăng nhập nhanh bên dưới.' };
  }
  if (found.status === 'disabled') {
    return { ok: false, message: 'Tài khoản này đang bị vô hiệu hóa. Liên hệ Quản trị viên để kích hoạt lại.' };
  }
  setCurrentUser(found);
  return { ok: true, user: found };
}

export async function quickLogin(role) {
  if (role === 'guest') {
    setCurrentUser(DEMO_ACCOUNTS.guest);
    return DEMO_ACCOUNTS.guest;
  }
  const db = await ensureDbLoaded();
  const demo = DEMO_ACCOUNTS[role];
  const matched = (db.users || []).find((u) => u.id === demo.id || (u.role === role && u.status === 'active'));
  const sessionUser = matched || demo;
  setCurrentUser(sessionUser);
  return sessionUser;
}

export async function registerAccount({ name, email, password, role, className }) {
  const cleanEmail = (email || '').trim().toLowerCase();
  const db = await ensureDbLoaded();
  const exists = (db.users || []).some((u) => u.email.toLowerCase() === cleanEmail);
  if (exists) {
    return { ok: false, message: 'Email này đã tồn tại trong hệ thống. Vui lòng chọn email khác hoặc đăng nhập.' };
  }
  const created = await createRecord('users', {
    name: name.trim(),
    email: cleanEmail,
    role: role === 'teacher' ? 'teacher' : 'student',
    className: (className || (role === 'teacher' ? 'Tổ Lịch sử' : '12A1')).trim(),
    status: 'active',
    avgScore: 0,
    readEventIds: [],
    passwordHint: `${password.length} ký tự`
  });
  setCurrentUser(created);
  return { ok: true, user: created };
}

export async function markEventRead(eventId) {
  const user = getCurrentUser();
  if (!user || user.role === 'guest') return null;
  const readSet = new Set(Array.isArray(user.readEventIds) ? user.readEventIds : []);
  if (readSet.has(eventId)) return user;
  readSet.add(eventId);
  const nextRead = Array.from(readSet);
  const updated = await updateRecord('users', user.id, { readEventIds: nextRead });
  const merged = updated || { ...user, readEventIds: nextRead };
  setCurrentUser(merged);
  return merged;
}

export function enforceRole(allowedRoles) {
  const user = getCurrentUser();
  if (!allowedRoles || allowedRoles.length === 0) return user;
  if (!user) {
    // Auto-allow demo preview? No — enforce genuine RBAC with clear 403/login path
    const next = encodeURIComponent(window.location.pathname.split('/').pop() || 'index.html');
    const req = encodeURIComponent(allowedRoles.join(','));
    window.location.href = `${getBasePath()}pages/403.html?required=${req}&from=${next}`;
    return null;
  }
  if (!allowedRoles.includes(user.role)) {
    const next = encodeURIComponent(window.location.pathname.split('/').pop() || 'index.html');
    const req = encodeURIComponent(allowedRoles.join(','));
    window.location.href = `${getBasePath()}pages/403.html?required=${req}&from=${next}`;
    return null;
  }
  return user;
}

// Immediately apply persisted theme & typography scale on script import
applyPreferences();
