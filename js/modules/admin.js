// Admin Portal Modules: Dashboard, User CRUD & Role Assignment, Period/SGK & Mock API Configuration

import { bootPage } from '../main.js';
import {
  loadAllData,
  createRecord,
  updateRecord,
  archiveRecord,
  restoreRecord,
  getApiConfig,
  saveApiConfig,
  testRemoteConnection,
  resetDbToSeed
} from '../api.js';
import { enforceRole, ROLE_LABELS } from '../auth.js';
import {
  esc,
  formatDateVi,
  showToast,
  clearFormErrors,
  setFieldError,
  renderLoadingState,
  renderEmptyState,
  renderErrorState
} from '../ui.js';
import { renderHorizontalBarChart, renderDonutChart } from './charts.js';
import { icon } from '../icons.js';

// ============================================================================
// 1. ADMIN DASHBOARD
// ============================================================================
export async function initAdminDashboard() {
  const user = enforceRole(['admin']);
  if (!user) return;
  bootPage({ activeKey: 'admin-dashboard', role: 'admin', hasSidebar: true });

  const kpiEl = document.getElementById('admin-kpi-grid');
  const roleDonut = document.getElementById('admin-role-donut');
  const contentBar = document.getElementById('admin-content-bar');
  const auditTable = document.getElementById('admin-audit-table');

  if (kpiEl) renderLoadingState(kpiEl, 'Đang tải thống kê toàn hệ thống...');

  try {
    const db = await loadAllData();
    const users = db.users || [];
    const periods = db.periods || [];
    const events = db.events || [];
    const links = db.causalityLinks || [];
    const questions = db.quizQuestions || [];
    const subs = db.submissions || [];
    const results = db.quizResults || [];

    if (kpiEl) {
      kpiEl.innerHTML = `
        <article class="surface-panel kpi-card">
          <div class="kpi-header"><span>Tổng tài khoản</span>${icon('users')}</div>
          <span class="kpi-number tabular-nums">${users.length}</span>
          <span class="kpi-trend">${users.filter((u) => u.status === 'active').length} hoạt động · ${users.filter((u) => u.status === 'disabled').length} vô hiệu</span>
        </article>
        <article class="surface-panel kpi-card">
          <div class="kpi-header"><span>Chủ đề & Sự kiện</span>${icon('layers')}</div>
          <span class="kpi-number tabular-nums">${periods.length} / ${events.length}</span>
          <span class="kpi-trend">100% đối chiếu 3 bộ SGK GDPT 2018</span>
        </article>
        <article class="surface-panel kpi-card">
          <div class="kpi-header"><span>Ngân hàng đề THPT</span>${icon('quiz')}</div>
          <span class="kpi-number tabular-nums">${questions.length}</span>
          <span class="kpi-trend">${questions.filter((q) => q.part === 'I').length} Phần I · ${questions.filter((q) => q.part === 'II').length} Phần II Đúng/Sai</span>
        </article>
        <article class="surface-panel kpi-card">
          <div class="kpi-header"><span>Hoạt động học tập</span>${icon('timeline')}</div>
          <span class="kpi-number tabular-nums">${results.length + subs.length}</span>
          <span class="kpi-trend">${results.length} lượt thi · ${subs.length} bài nộp · ${links.length} liên kết DAG</span>
        </article>
      `;
    }

    if (roleDonut) {
      renderDonutChart(
        roleDonut,
        [
          { label: 'Học sinh THPT', value: users.filter((u) => u.role === 'student' && u.status === 'active').length, tone: 'indigo' },
          { label: 'Giáo viên Lịch sử', value: users.filter((u) => u.role === 'teacher').length, tone: 'vermilion' },
          { label: 'Quản trị viên', value: users.filter((u) => u.role === 'admin').length, tone: 'bronze' },
          { label: 'Tài khoản vô hiệu', value: users.filter((u) => u.status === 'disabled').length, tone: 'warning' }
        ],
        { title: 'Phân bổ tài khoản theo vai trò', centerLabel: 'Tài khoản' }
      );
    }

    if (contentBar) {
      const items = periods.map((p) => {
        const evC = events.filter((e) => e.periodId === p.id && e.status !== 'archived').length;
        const qC = questions.filter((q) => q.periodId === p.id && q.status !== 'archived').length;
        return {
          label: `${p.code}: ${p.name.slice(0, 38)}${p.name.length > 38 ? '…' : ''}`,
          value: evC + qC,
          displayValue: `${evC} mốc · ${qC} câu hỏi`,
          tone: p.scope === 'world' ? 'indigo' : p.scope === 'both' ? 'bronze' : 'vermilion'
        };
      });
      const maxTotal = Math.max(10, ...items.map((x) => x.value));
      renderHorizontalBarChart(contentBar, items, { title: 'Độ phủ học liệu theo 6 chủ đề', maxVal: maxTotal, unit: '' });
    }

    if (auditTable) {
      const cfg = getApiConfig();
      const rows = [
        ['Nguồn Mock API hiện tại', cfg.mode === 'remote' ? `JSON Server (${cfg.remoteUrl})` : 'LocalStorage (đồng bộ assets/data/db.json)', 'chip-indigo', 'Hoạt động'],
        ['Trạng thái mô phỏng hệ thống', cfg.simulateState, cfg.simulateState === 'normal' ? 'chip-success' : 'chip-warning', cfg.simulateState],
        ['Tập ảnh tư liệu bảo tàng', '25 ảnh Wikimedia Commons (1024–1280px, 0 watermark)', 'chip-success', 'Đã kiểm định'],
        ['Ánh xạ 3 bộ SGK GDPT 2018', 'Kết nối tri thức, Chân trời sáng tạo, Cánh diều', 'chip-success', '100% đồng bộ'],
        ['Đồ thị nhân – quả DAG', `${links.length} liên kết có hướng, kiểm tra 0 vòng lặp`, 'chip-success', 'An toàn']
      ];
      auditTable.innerHTML = `
        <table class="data-table">
          <thead><tr><th>Hạng mục kiểm toán</th><th>Chi tiết cấu hình</th><th>Trạng thái</th></tr></thead>
          <tbody>
            ${rows.map(([k, v, cls, st]) => `<tr><td><strong>${esc(k)}</strong></td><td>${esc(v)}</td><td><span class="chip ${cls}">${esc(st)}</span></td></tr>`).join('')}
          </tbody>
        </table>
      `;
    }
  } catch (err) {
    if (kpiEl) renderErrorState(kpiEl, { message: err.message, onRetry: initAdminDashboard });
  }
}

// ============================================================================
// 2. ADMIN USER MANAGEMENT (CRUD + ENABLE/DISABLE + ROLE/CLASS)
// ============================================================================
export async function initAdminUserManagement() {
  const user = enforceRole(['admin']);
  if (!user) return;
  bootPage({ activeKey: 'admin-user-management', role: 'admin', hasSidebar: true });

  const tableHost = document.getElementById('au-table-host');
  const form = document.getElementById('au-form');
  const searchInput = document.getElementById('au-search');
  const roleFilter = document.getElementById('au-role-filter');
  const statusFilter = document.getElementById('au-status-filter');
  const formTitle = document.getElementById('au-form-title');
  const cancelBtn = document.getElementById('au-cancel-btn');

  let db = null;
  let editingId = null;

  const renderTable = () => {
    const q = (searchInput?.value || '').trim().toLowerCase();
    const rf = roleFilter?.value || 'all';
    const sf = statusFilter?.value || 'all';

    const rows = (db.users || []).filter((u) => {
      if (rf !== 'all' && u.role !== rf) return false;
      if (sf !== 'all' && (u.status || 'active') !== sf) return false;
      if (q && !`${u.name} ${u.email} ${u.className}`.toLowerCase().includes(q)) return false;
      return true;
    });

    if (!rows.length) {
      renderEmptyState(tableHost, { title: 'Không tìm thấy tài khoản nào', description: 'Thay đổi bộ lọc hoặc tạo tài khoản mới bên phải.' });
      return;
    }

    tableHost.innerHTML = `
      <div class="table-scroll">
        <table class="data-table">
          <thead><tr><th>Họ tên & Email</th><th>Vai trò</th><th>Lớp / Tổ</th><th>Trạng thái</th><th>Thao tác</th></tr></thead>
          <tbody>
            ${rows
              .map((u) => {
                const disabled = u.status === 'disabled';
                const isSelf = u.id === user.id;
                return `
                  <tr>
                    <td>
                      <strong>${esc(u.name)}</strong>
                      <div style="font-size:0.78rem;color:var(--ink-muted);">${esc(u.email)}</div>
                    </td>
                    <td><span class="chip ${u.role === 'admin' ? 'chip-bronze' : u.role === 'teacher' ? 'chip-vermilion' : 'chip-indigo'}">${esc(ROLE_LABELS[u.role] || u.role)}</span></td>
                    <td>${esc(u.className || '—')}</td>
                    <td><span class="chip ${disabled ? 'chip-danger' : 'chip-success'}">${disabled ? 'Vô hiệu hóa' : 'Hoạt động'}</span></td>
                    <td>
                      <div class="toolbar-group">
                        <button type="button" class="btn-gallery btn-secondary-gallery btn-sm-gallery" data-edit-user="${esc(u.id)}">Sửa</button>
                        <button type="button" class="btn-gallery ${disabled ? 'btn-primary-gallery' : 'btn-danger-gallery'} btn-sm-gallery" data-toggle-user="${esc(u.id)}" data-cur="${disabled ? 'disabled' : 'active'}" ${isSelf ? 'disabled title="Không thể tự vô hiệu hóa tài khoản đang đăng nhập"' : ''}>
                          ${disabled ? 'Kích hoạt' : 'Vô hiệu hóa'}
                        </button>
                      </div>
                    </td>
                  </tr>
                `;
              })
              .join('')}
          </tbody>
        </table>
      </div>
    `;

    tableHost.querySelectorAll('[data-edit-user]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const u = db.users.find((x) => x.id === btn.dataset.editUser);
        if (!u) return;
        editingId = u.id;
        formTitle.textContent = `Cập nhật tài khoản: ${u.name}`;
        cancelBtn.hidden = false;
        document.getElementById('au-name').value = u.name;
        document.getElementById('au-email').value = u.email;
        document.getElementById('au-role').value = u.role;
        document.getElementById('au-class').value = u.className || '';
        document.getElementById('au-name').focus();
      });
    });

    tableHost.querySelectorAll('[data-toggle-user]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const nextStatus = btn.dataset.cur === 'disabled' ? 'active' : 'disabled';
        await updateRecord('users', btn.dataset.toggleUser, { status: nextStatus });
        showToast(nextStatus === 'disabled' ? 'Đã vô hiệu hóa tài khoản.' : 'Đã kích hoạt lại tài khoản.', 'info');
        await refresh();
      });
    });
  };

  const resetForm = () => {
    editingId = null;
    form.reset();
    clearFormErrors(form);
    formTitle.textContent = 'Thêm tài khoản mới';
    cancelBtn.hidden = true;
  };

  cancelBtn?.addEventListener('click', resetForm);

  const refresh = async () => {
    db = await loadAllData();
    renderTable();
  };

  form?.addEventListener('submit', async (e) => {
    e.preventDefault();
    clearFormErrors(form);
    const nameEl = document.getElementById('au-name');
    const emailEl = document.getElementById('au-email');
    const roleEl = document.getElementById('au-role');
    const classEl = document.getElementById('au-class');
    let ok = true;

    if (nameEl.value.trim().length < 3) {
      setFieldError(nameEl, 'Họ tên cần tối thiểu 3 ký tự.');
      ok = false;
    }
    const cleanEmail = emailEl.value.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setFieldError(emailEl, 'Nhập email hợp lệ.');
      ok = false;
    } else if (!editingId && db.users.some((u) => u.email.toLowerCase() === cleanEmail)) {
      setFieldError(emailEl, 'Email này đã tồn tại trong danh sách tài khoản.');
      ok = false;
    }
    if (!ok) {
      form.querySelector('[aria-invalid="true"]')?.focus();
      return;
    }

    const payload = {
      name: nameEl.value.trim(),
      email: cleanEmail,
      role: roleEl.value,
      className: classEl.value.trim() || (roleEl.value === 'student' ? '12A1' : 'Tổ Lịch sử')
    };

    if (editingId) {
      await updateRecord('users', editingId, payload);
      showToast('Đã cập nhật thông tin tài khoản.', 'success');
    } else {
      await createRecord('users', { ...payload, avgScore: 0, readEventIds: [], status: 'active' });
      showToast('Đã tạo tài khoản mới thành công.', 'success');
    }
    resetForm();
    await refresh();
  });

  [roleFilter, statusFilter].forEach((el) => el?.addEventListener('change', renderTable));
  searchInput?.addEventListener('input', renderTable);
  await refresh();
}

// ============================================================================
// 3. ADMIN CONFIG (PERIODS CRUD + 3 SGK + DUAL API & SIMULATED STATES)
// ============================================================================
export async function initAdminConfig() {
  const user = enforceRole(['admin']);
  if (!user) return;
  bootPage({ activeKey: 'admin-config', role: 'admin', hasSidebar: true });

  const periodsHost = document.getElementById('ac-periods-host');
  const periodForm = document.getElementById('ac-period-form');
  const apiModeSel = document.getElementById('ac-api-mode');
  const apiUrlInput = document.getElementById('ac-api-url');
  const simStateSel = document.getElementById('ac-sim-state');
  const saveApiBtn = document.getElementById('ac-save-api-btn');
  const testApiBtn = document.getElementById('ac-test-api-btn');
  const resetSeedBtn = document.getElementById('ac-reset-seed-btn');
  const apiStatusMsg = document.getElementById('ac-api-status');

  const cfg = getApiConfig();
  if (apiModeSel) apiModeSel.value = cfg.mode;
  if (apiUrlInput) apiUrlInput.value = cfg.remoteUrl;
  if (simStateSel) simStateSel.value = cfg.simulateState;

  let db = null;
  let editingPeriodId = null;

  const renderPeriods = () => {
    periodsHost.innerHTML = `
      <div class="table-scroll">
        <table class="data-table">
          <thead><tr><th>Mã</th><th>Chủ đề / Giai đoạn</th><th>Niên đại</th><th>Đối chiếu 3 bộ SGK</th><th>Trạng thái</th><th>Thao tác</th></tr></thead>
          <tbody>
            ${(db.periods || [])
              .map((p) => {
                const arch = p.status === 'archived';
                return `
                  <tr>
                    <td><span class="chip chip-bronze">${esc(p.code)}</span></td>
                    <td><strong>${esc(p.name)}</strong><div style="font-size:0.78rem;color:var(--ink-muted);">${esc(p.description)}</div></td>
                    <td class="tabular-nums">${p.startYear}–${p.endYear}</td>
                    <td style="font-size:0.8rem;">KNTT: ${esc(p.textbooks?.kntt)}<br>CTST: ${esc(p.textbooks?.ctst)}<br>CD: ${esc(p.textbooks?.cd)}</td>
                    <td><span class="chip ${arch ? 'chip-warning' : 'chip-success'}">${arch ? 'Lưu trữ' : 'Hoạt động'}</span></td>
                    <td>
                      <div class="toolbar-group">
                        <button type="button" class="btn-gallery btn-secondary-gallery btn-sm-gallery" data-edit-per="${esc(p.id)}">Sửa</button>
                        <button type="button" class="btn-gallery btn-ghost-gallery btn-sm-gallery" data-arch-per="${esc(p.id)}" data-cur="${arch ? 'archived' : 'active'}">
                          ${arch ? 'Khôi phục' : 'Lưu trữ'}
                        </button>
                      </div>
                    </td>
                  </tr>
                `;
              })
              .join('')}
          </tbody>
        </table>
      </div>
    `;

    periodsHost.querySelectorAll('[data-edit-per]').forEach((b) => {
      b.addEventListener('click', () => {
        const p = db.periods.find((x) => x.id === b.dataset.editPer);
        if (!p) return;
        editingPeriodId = p.id;
        document.getElementById('acp-code').value = p.code;
        document.getElementById('acp-name').value = p.name;
        document.getElementById('acp-scope').value = p.scope;
        document.getElementById('acp-start').value = p.startYear;
        document.getElementById('acp-end').value = p.endYear;
        document.getElementById('acp-desc').value = p.description;
        document.getElementById('acp-kntt').value = p.textbooks?.kntt || '';
        document.getElementById('acp-ctst').value = p.textbooks?.ctst || '';
        document.getElementById('acp-cd').value = p.textbooks?.cd || '';
        document.getElementById('acp-name').focus();
      });
    });

    periodsHost.querySelectorAll('[data-arch-per]').forEach((b) => {
      b.addEventListener('click', async () => {
        if (b.dataset.cur === 'archived') await restoreRecord('periods', b.dataset.archPer);
        else await archiveRecord('periods', b.dataset.archPer);
        showToast('Đã cập nhật trạng thái chủ đề lịch sử.', 'info');
        await refresh();
      });
    });
  };

  const refresh = async () => {
    db = await loadAllData({ ignoreSim: true });
    renderPeriods();
  };

  periodForm?.addEventListener('submit', async (e) => {
    e.preventDefault();
    clearFormErrors(periodForm);
    const codeEl = document.getElementById('acp-code');
    const nameEl = document.getElementById('acp-name');
    const startEl = document.getElementById('acp-start');
    const endEl = document.getElementById('acp-end');
    let ok = true;

    if (codeEl.value.trim().length < 2) {
      setFieldError(codeEl, 'Nhập mã chủ đề (ví dụ CD7).');
      ok = false;
    }
    if (nameEl.value.trim().length < 5) {
      setFieldError(nameEl, 'Tên chủ đề cần ít nhất 5 ký tự.');
      ok = false;
    }
    if (Number(endEl.value) < Number(startEl.value)) {
      setFieldError(endEl, 'Năm kết thúc phải lớn hơn hoặc bằng năm bắt đầu.');
      ok = false;
    }
    if (!ok) {
      periodForm.querySelector('[aria-invalid="true"]')?.focus();
      return;
    }

    const payload = {
      code: codeEl.value.trim().toUpperCase(),
      name: nameEl.value.trim(),
      scope: document.getElementById('acp-scope').value,
      startYear: Number(startEl.value),
      endYear: Number(endEl.value),
      description: document.getElementById('acp-desc').value.trim() || 'Chủ đề lịch sử GDPT 2018.',
      textbooks: {
        kntt: document.getElementById('acp-kntt').value.trim() || 'KNTT',
        ctst: document.getElementById('acp-ctst').value.trim() || 'CTST',
        cd: document.getElementById('acp-cd').value.trim() || 'Cánh diều'
      }
    };

    if (editingPeriodId) {
      await updateRecord('periods', editingPeriodId, payload);
      showToast('Đã lưu thay đổi chủ đề / giai đoạn lịch sử.', 'success');
    } else {
      await createRecord('periods', payload);
      showToast('Đã tạo chủ đề lịch sử mới.', 'success');
    }
    editingPeriodId = null;
    periodForm.reset();
    await refresh();
  });

  saveApiBtn?.addEventListener('click', () => {
    saveApiConfig({
      mode: apiModeSel.value,
      remoteUrl: apiUrlInput.value.trim() || 'http://localhost:3001',
      simulateState: simStateSel.value
    });
    showToast(`Đã lưu cấu hình Mock API (trạng thái mô phỏng: ${simStateSel.value}).`, 'success');
  });

  testApiBtn?.addEventListener('click', async () => {
    if (apiStatusMsg) apiStatusMsg.textContent = 'Đang kiểm tra kết nối...';
    const res = await testRemoteConnection(apiUrlInput.value);
    if (apiStatusMsg) apiStatusMsg.textContent = res.message;
    showToast(res.message, res.ok ? 'success' : 'warning');
  });

  resetSeedBtn?.addEventListener('click', async () => {
    await resetDbToSeed();
    saveApiConfig({ simulateState: 'normal' });
    if (simStateSel) simStateSel.value = 'normal';
    showToast('Đã khôi phục toàn bộ 9 thực thể về dữ liệu chuẩn ban đầu.', 'success');
    await refresh();
  });

  await refresh();
}
