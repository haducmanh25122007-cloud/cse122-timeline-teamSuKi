// Dual-Mode Mock API Layer (JSON Server / MockAPI + LocalStorage fallback from assets/data/db.json)

const DB_STORAGE_KEY = 'suki_timeline_db_v1';
const CONFIG_STORAGE_KEY = 'suki_timeline_api_config_v1';

const DEFAULT_CONFIG = {
  mode: 'local', // 'local' | 'remote'
  remoteUrl: 'http://localhost:3001',
  simulateState: 'normal', // 'normal' | 'loading' | 'empty' | 'error'
  activeTextbooks: ['kntt', 'ctst', 'cd']
};

export const ENTITIES = [
  'users',
  'periods',
  'events',
  'timelines',
  'causalityLinks',
  'quizQuestions',
  'quizResults',
  'assignments',
  'submissions',
  'notifications'
];

export function getBasePath() {
  const path = window.location.pathname.replace(/\\/g, '/');
  return path.includes('/pages/') ? '../' : './';
}

export function resolveAsset(relPath) {
  if (!relPath) return '';
  if (/^https?:\/\//i.test(relPath) || relPath.startsWith('data:')) return relPath;
  const cleaned = relPath.replace(/^\.\//, '').replace(/^\.\.\//, '');
  return `${getBasePath()}${cleaned}`;
}

export function getApiConfig() {
  try {
    const raw = localStorage.getItem(CONFIG_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_CONFIG };
    return { ...DEFAULT_CONFIG, ...JSON.parse(raw) };
  } catch {
    return { ...DEFAULT_CONFIG };
  }
}

export function saveApiConfig(partial) {
  const next = { ...getApiConfig(), ...partial };
  localStorage.setItem(CONFIG_STORAGE_KEY, JSON.stringify(next));
  return next;
}

export function getSimulatedMode() {
  const params = new URLSearchParams(window.location.search);
  const q = params.get('sim');
  if (q && ['normal', 'loading', 'empty', 'error'].includes(q)) return q;
  return getApiConfig().simulateState || 'normal';
}

async function fetchSeedDb() {
  const url = `${getBasePath()}assets/data/db.json`;
  const resp = await fetch(url, { cache: 'no-store' });
  if (!resp.ok) {
    throw new Error(`Không tải được tệp dữ liệu gốc (${resp.status})`);
  }
  return resp.json();
}

export async function ensureDbLoaded() {
  const cached = localStorage.getItem(DB_STORAGE_KEY);
  if (cached) {
    try {
      const parsed = JSON.parse(cached);
      if (parsed && Array.isArray(parsed.events) && parsed.events.length > 0) {
        return parsed;
      }
    } catch {
      // fall through to reload seed
    }
  }
  const seed = await fetchSeedDb();
  localStorage.setItem(DB_STORAGE_KEY, JSON.stringify(seed));
  return seed;
}

function writeLocalDb(db) {
  localStorage.setItem(DB_STORAGE_KEY, JSON.stringify(db));
}

export async function resetDbToSeed() {
  const seed = await fetchSeedDb();
  localStorage.setItem(DB_STORAGE_KEY, JSON.stringify(seed));
  return seed;
}

async function tryRemote(method, entity, id = null, payload = null) {
  const cfg = getApiConfig();
  if (cfg.mode !== 'remote' || !cfg.remoteUrl) return null;
  const base = cfg.remoteUrl.replace(/\/+$/, '');
  const endpoint = id ? `${base}/${entity}/${encodeURIComponent(id)}` : `${base}/${entity}`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 2500);
  try {
    const opts = {
      method,
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal
    };
    if (payload !== null) opts.body = JSON.stringify(payload);
    const res = await fetch(endpoint, opts);
    if (!res.ok) return null;
    if (method === 'DELETE') return { ok: true };
    return await res.json();
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export async function loadAllData(options = {}) {
  const sim = options.ignoreSim ? 'normal' : getSimulatedMode();
  if (sim === 'loading') {
    await new Promise((r) => setTimeout(r, 900));
  }
  if (sim === 'error') {
    throw new Error('Mô phỏng lỗi kết nối Mock API. Nhấn "Thử lại" hoặc chuyển về chế độ bình thường trong Cấu hình.');
  }
  const db = await ensureDbLoaded();
  if (sim === 'empty') {
    const emptyCopy = { ...db };
    for (const key of ENTITIES) {
      if (key !== 'users') emptyCopy[key] = [];
    }
    return emptyCopy;
  }
  return db;
}

export async function listRecords(entity, options = {}) {
  const sim = options.ignoreSim ? 'normal' : getSimulatedMode();
  if (sim === 'error') {
    throw new Error(`Không thể đọc tập dữ liệu "${entity}" (chế độ mô phỏng lỗi).`);
  }
  if (sim === 'empty') return [];

  const remote = await tryRemote('GET', entity);
  if (Array.isArray(remote)) return remote;

  const db = await ensureDbLoaded();
  const rows = Array.isArray(db[entity]) ? [...db[entity]] : [];
  if (options.includeArchived) return rows;
  return rows;
}

export async function getRecord(entity, id) {
  const rows = await listRecords(entity, { ignoreSim: true, includeArchived: true });
  return rows.find((item) => String(item.id) === String(id)) || null;
}

export async function createRecord(entity, data) {
  const db = await ensureDbLoaded();
  if (!Array.isArray(db[entity])) db[entity] = [];
  const prefix = entity.slice(0, 3).toLowerCase();
  const id = data.id || `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
  const record = {
    ...data,
    id: String(id),
    status: data.status || 'active',
    createdAt: data.createdAt || new Date().toISOString()
  };

  await tryRemote('POST', entity, null, record);
  db[entity].unshift(record);
  writeLocalDb(db);
  return record;
}

export async function updateRecord(entity, id, patch) {
  const db = await ensureDbLoaded();
  if (!Array.isArray(db[entity])) return null;
  const idx = db[entity].findIndex((item) => String(item.id) === String(id));
  if (idx === -1) return null;
  const updated = {
    ...db[entity][idx],
    ...patch,
    id: String(db[entity][idx].id),
    updatedAt: new Date().toISOString()
  };
  await tryRemote('PUT', entity, id, updated);
  db[entity][idx] = updated;
  writeLocalDb(db);
  return updated;
}

export async function archiveRecord(entity, id, archivedStatus = 'archived') {
  return updateRecord(entity, id, { status: archivedStatus });
}

export async function restoreRecord(entity, id, activeStatus = 'active') {
  return updateRecord(entity, id, { status: activeStatus });
}

export async function deleteRecord(entity, id) {
  const db = await ensureDbLoaded();
  if (!Array.isArray(db[entity])) return false;
  const before = db[entity].length;
  db[entity] = db[entity].filter((item) => String(item.id) !== String(id));
  await tryRemote('DELETE', entity, id);
  writeLocalDb(db);
  return db[entity].length < before;
}

export async function testRemoteConnection(url) {
  const clean = (url || '').replace(/\/+$/, '');
  if (!clean) return { ok: false, message: 'Chưa nhập địa chỉ API.' };
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 2500);
  try {
    const res = await fetch(`${clean}/periods`, { signal: controller.signal });
    if (!res.ok) return { ok: false, message: `Máy chủ phản hồi mã ${res.status}.` };
    const data = await res.json();
    return { ok: true, message: `Kết nối thành công (${Array.isArray(data) ? data.length : 0} chuyên đề).` };
  } catch {
    return { ok: false, message: 'Không kết nối được máy chủ JSON Server. Hệ thống sẽ dùng dữ liệu cục bộ.' };
  } finally {
    clearTimeout(timer);
  }
}
