// Common & Auth Pages Logic: login, register, forgot-password, profile, settings, notifications, 403, 404

import { bootPage } from '../main.js';
import {
  loadAllData,
  updateRecord,
  resetDbToSeed,
  getBasePath
} from '../api.js';
import {
  getCurrentUser,
  setCurrentUser,
  loginWithCredentials,
  quickLogin,
  registerAccount,
  getHomeForRole,
  getPreferences,
  savePreferences,
  ROLE_LABELS
} from '../auth.js';
import {
  esc,
  formatDateVi,
  showToast,
  clearFormErrors,
  setFieldError,
  renderEmptyState,
  renderErrorState
} from '../ui.js';
import { icon } from '../icons.js';

export function initLoginPage() {
  bootPage({ activeKey: 'login', hasSidebar: false });

  const form = document.getElementById('login-form');
  const togglePwd = document.getElementById('toggle-password-btn');
  const pwdInput = document.getElementById('login-password');
  const alertBox = document.getElementById('login-alert');

  if (togglePwd && pwdInput) {
    togglePwd.addEventListener('click', () => {
      const nextType = pwdInput.type === 'password' ? 'text' : 'password';
      pwdInput.type = nextType;
      togglePwd.textContent = nextType === 'password' ? 'Hiện' : 'Ẩn';
    });
  }

  document.querySelectorAll('[data-demo-role]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const role = btn.dataset.demoRole;
      const user = await quickLogin(role);
      showToast(`Đã đăng nhập vai trò ${ROLE_LABELS[user.role]} (${user.name}).`, 'success');
      window.location.href = getHomeForRole(user.role);
    });
  });

  if (form) {
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      clearFormErrors(form);
      if (alertBox) {
        alertBox.hidden = true;
        alertBox.textContent = '';
      }

      const emailEl = document.getElementById('login-email');
      const passEl = document.getElementById('login-password');
      let valid = true;

      if (!emailEl.value.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailEl.value.trim())) {
        setFieldError(emailEl, 'Nhập địa chỉ email hợp lệ (ví dụ: manh.hd@thpt-suky.edu.vn).');
        valid = false;
      }
      if (!passEl.value || passEl.value.length < 4) {
        setFieldError(passEl, 'Mật khẩu cần tối thiểu 4 ký tự.');
        valid = false;
      }
      if (!valid) {
        form.querySelector('[aria-invalid="true"]')?.focus();
        return;
      }

      const res = await loginWithCredentials(emailEl.value, passEl.value);
      if (!res.ok) {
        if (alertBox) {
          alertBox.hidden = false;
          alertBox.textContent = res.message;
        }
        return;
      }
      showToast(`Chào mừng ${res.user.name} quay lại TimeLine.`, 'success');
      window.location.href = getHomeForRole(res.user.role);
    });
  }
}

export function initRegisterPage() {
  bootPage({ activeKey: 'register', hasSidebar: false });

  const form = document.getElementById('register-form');
  const alertBox = document.getElementById('register-alert');
  if (!form) return;

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    clearFormErrors(form);
    if (alertBox) {
      alertBox.hidden = true;
      alertBox.textContent = '';
    }

    const nameEl = document.getElementById('reg-name');
    const emailEl = document.getElementById('reg-email');
    const roleEl = document.getElementById('reg-role');
    const classEl = document.getElementById('reg-class');
    const passEl = document.getElementById('reg-password');
    const confirmEl = document.getElementById('reg-confirm');

    let ok = true;
    if (nameEl.value.trim().length < 3) {
      setFieldError(nameEl, 'Họ và tên cần tối thiểu 3 ký tự.');
      ok = false;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailEl.value.trim())) {
      setFieldError(emailEl, 'Địa chỉ email không đúng định dạng.');
      ok = false;
    }
    if (passEl.value.length < 6) {
      setFieldError(passEl, 'Mật khẩu cần ít nhất 6 ký tự.');
      ok = false;
    }
    if (confirmEl.value !== passEl.value) {
      setFieldError(confirmEl, 'Mật khẩu xác nhận không khớp.');
      ok = false;
    }
    if (!ok) {
      form.querySelector('[aria-invalid="true"]')?.focus();
      return;
    }

    const res = await registerAccount({
      name: nameEl.value,
      email: emailEl.value,
      password: passEl.value,
      role: roleEl.value,
      className: classEl.value
    });

    if (!res.ok) {
      if (alertBox) {
        alertBox.hidden = false;
        alertBox.textContent = res.message;
      }
      return;
    }
    showToast('Tạo tài khoản thành công. Đang chuyển vào không gian học tập.', 'success');
    window.location.href = getHomeForRole(res.user.role);
  });
}

export function initForgotPasswordPage() {
  bootPage({ activeKey: 'forgot', hasSidebar: false });

  const form = document.getElementById('forgot-form');
  const stepTwo = document.getElementById('forgot-step-two');
  const resetForm = document.getElementById('reset-form');
  const statusEl = document.getElementById('forgot-status');

  if (form) {
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      clearFormErrors(form);
      const emailEl = document.getElementById('forgot-email');
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailEl.value.trim())) {
        setFieldError(emailEl, 'Vui lòng nhập email đã đăng ký.');
        emailEl.focus();
        return;
      }
      if (statusEl) {
        statusEl.hidden = false;
        statusEl.textContent = `Đã gửi mã xác nhận mẫu (240945) đến ${emailEl.value.trim()}. Nhập mã bên dưới để đặt mật khẩu mới.`;
      }
      if (stepTwo) stepTwo.hidden = false;
      showToast('Mã khôi phục mô phỏng là 240945.', 'info');
    });
  }

  if (resetForm) {
    resetForm.addEventListener('submit', (e) => {
      e.preventDefault();
      clearFormErrors(resetForm);
      const codeEl = document.getElementById('reset-code');
      const newPassEl = document.getElementById('reset-new-password');
      let ok = true;
      if (codeEl.value.trim() !== '240945') {
        setFieldError(codeEl, 'Mã xác nhận không đúng (mã thử nghiệm là 240945).');
        ok = false;
      }
      if (newPassEl.value.length < 6) {
        setFieldError(newPassEl, 'Mật khẩu mới cần tối thiểu 6 ký tự.');
        ok = false;
      }
      if (!ok) {
        resetForm.querySelector('[aria-invalid="true"]')?.focus();
        return;
      }
      showToast('Đã đặt lại mật khẩu thành công. Bạn có thể đăng nhập lại.', 'success');
      setTimeout(() => {
        window.location.href = `${getBasePath()}pages/login.html`;
      }, 900);
    });
  }
}

export async function initProfilePage() {
  const user = getCurrentUser();
  const hasSidebar = Boolean(user && user.role !== 'guest');
  bootPage({ activeKey: 'profile', role: user?.role, hasSidebar });

  const container = document.getElementById('profile-content');
  if (!container) return;

  if (!user) {
    renderEmptyState(container, {
      title: 'Bạn chưa đăng nhập',
      description: 'Đăng nhập bằng một trong 4 vai trò thử nghiệm để xem và cập nhật hồ sơ cá nhân.',
      actionLabel: 'Đi tới trang Đăng nhập',
      onAction: () => { window.location.href = `${getBasePath()}pages/login.html`; }
    });
    return;
  }

  const db = await loadAllData({ ignoreSim: true });
  const myResults = (db.quizResults || []).filter((r) => r.userId === user.id);
  const mySubs = (db.submissions || []).filter((s) => s.userId === user.id);

  container.innerHTML = `
    <div class="dashboard-split">
      <section class="surface-panel panel-pad">
        <h2 class="mb-3" style="font-size:1.35rem;">Thông tin tài khoản</h2>
        <form id="profile-form" novalidate>
          <div class="field-group">
            <label class="field-label" for="prof-name">Họ và tên <span class="field-required">*</span></label>
            <input class="field-control" id="prof-name" type="text" value="${esc(user.name)}" required aria-describedby="prof-name-err">
            <span class="field-error" id="prof-name-err"></span>
          </div>
          <div class="field-group">
            <label class="field-label" for="prof-email">Email</label>
            <input class="field-control" id="prof-email" type="email" value="${esc(user.email)}" readonly>
            <span class="field-hint">Email tài khoản được quản lý bởi Quản trị viên.</span>
          </div>
          <div class="field-group">
            <label class="field-label" for="prof-class">Lớp / Đơn vị công tác</label>
            <input class="field-control" id="prof-class" type="text" value="${esc(user.className || '')}">
          </div>
          <button type="submit" class="btn-gallery btn-primary-gallery">${icon('check')} Lưu thay đổi hồ sơ</button>
        </form>
      </section>

      <aside class="surface-panel panel-pad">
        <span class="chip chip-indigo mb-3">${esc(ROLE_LABELS[user.role] || user.role)}</span>
        <h2 class="mb-2" style="font-size:1.3rem;">${esc(user.name)}</h2>
        <p style="font-size:0.9rem;">Tình trạng tài khoản: <strong>${user.status === 'disabled' ? 'Đang vô hiệu' : 'Đang hoạt động'}</strong></p>
        <div class="hero-metrics" style="grid-template-columns:repeat(2,1fr);padding-top:16px;">
          <div>
            <span class="metric-value tabular-nums">${(user.readEventIds || []).length}</span>
            <span class="metric-label">Mốc đã đọc</span>
          </div>
          <div>
            <span class="metric-value tabular-nums">${myResults.length}</span>
            <span class="metric-label">Lượt thi thử THPT</span>
          </div>
          <div>
            <span class="metric-value tabular-nums">${mySubs.length}</span>
            <span class="metric-label">Bài tự luận</span>
          </div>
          <div>
            <span class="metric-value tabular-nums">${user.avgScore ? Number(user.avgScore).toFixed(2) : '—'}</span>
            <span class="metric-label">Điểm trung bình</span>
          </div>
        </div>
        <div class="mt-4">
          <a href="${getHomeForRole(user.role)}" class="btn-gallery btn-secondary-gallery" style="width:100%;">Về không gian chính</a>
        </div>
      </aside>
    </div>
  `;

  const form = document.getElementById('profile-form');
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    clearFormErrors(form);
    const nameEl = document.getElementById('prof-name');
    const classEl = document.getElementById('prof-class');
    if (nameEl.value.trim().length < 3) {
      setFieldError(nameEl, 'Họ tên phải có ít nhất 3 ký tự.');
      nameEl.focus();
      return;
    }
    const updated = user.role === 'guest'
      ? { ...user, name: nameEl.value.trim(), className: classEl.value.trim() }
      : await updateRecord('users', user.id, { name: nameEl.value.trim(), className: classEl.value.trim() });
    setCurrentUser(updated || { ...user, name: nameEl.value.trim(), className: classEl.value.trim() });
    showToast('Đã lưu thay đổi hồ sơ cá nhân.', 'success');
    initProfilePage();
  });
}

export function initSettingsPage() {
  const user = getCurrentUser();
  const hasSidebar = Boolean(user && user.role !== 'guest');
  bootPage({ activeKey: 'settings', role: user?.role, hasSidebar });

  const prefs = getPreferences();
  const themeSel = document.getElementById('set-theme');
  const bookSel = document.getElementById('set-textbook');
  const fontSel = document.getElementById('set-font');
  const motionSel = document.getElementById('set-motion');
  const saveBtn = document.getElementById('settings-save-btn');
  const resetDbBtn = document.getElementById('settings-reset-db-btn');

  if (themeSel) themeSel.value = prefs.theme;
  if (bookSel) bookSel.value = prefs.textbook;
  if (fontSel) fontSel.value = prefs.fontScale;
  if (motionSel) motionSel.value = prefs.motion;

  if (saveBtn) {
    saveBtn.addEventListener('click', () => {
      savePreferences({
        theme: themeSel.value,
        textbook: bookSel.value,
        fontScale: fontSel.value,
        motion: motionSel.value
      });
      bootPage({ activeKey: 'settings', role: user?.role, hasSidebar });
      showToast('Đã lưu tùy chọn hiển thị và bộ sách giáo khoa mặc định.', 'success');
    });
  }

  if (resetDbBtn) {
    resetDbBtn.addEventListener('click', async () => {
      await resetDbToSeed();
      showToast('Đã khôi phục toàn bộ dữ liệu mẫu gốc từ assets/data/db.json.', 'success');
    });
  }
}

export async function initNotificationsPage() {
  const user = getCurrentUser();
  const hasSidebar = Boolean(user && user.role !== 'guest');
  bootPage({ activeKey: 'notifications', role: user?.role, hasSidebar });

  const listEl = document.getElementById('notifications-list');
  const filterBtns = document.querySelectorAll('[data-ntf-filter]');
  const markAllBtn = document.getElementById('mark-all-read-btn');
  let filter = 'all';

  const loadAndRender = async () => {
    try {
      const db = await loadAllData();
      let items = (db.notifications || []).filter((n) => {
        if (!user || user.role === 'admin') return true;
        return n.role === 'all' || n.role === user.role;
      });
      if (filter === 'unread') items = items.filter((n) => !n.read);
      if (filter === 'read') items = items.filter((n) => n.read);

      if (!items.length) {
        renderEmptyState(listEl, {
          title: 'Không có thông báo trong mục này',
          description: 'Mọi cập nhật học tập, hạn nộp bài và chấm điểm sẽ hiển thị tại đây.'
        });
        return;
      }

      listEl.innerHTML = items
        .map(
          (n) => `
        <article class="surface-panel panel-pad" style="display:flex;flex-wrap:wrap;justify-content:space-between;gap:16px;align-items:flex-start;border-left:4px solid ${n.read ? 'var(--border-hairline)' : 'var(--accent-vermilion)'};">
          <div style="flex:1;min-width:240px;">
            <div class="toolbar-group mb-2">
              <span class="chip ${n.read ? '' : 'chip-vermilion'}">${n.read ? 'Đã đọc' : 'Chưa đọc'}</span>
              <span style="font-size:0.8rem;color:var(--ink-muted);" class="tabular-nums">${formatDateVi(n.createdAt)}</span>
            </div>
            <h3 style="font-size:1.08rem;margin-bottom:6px;">${esc(n.title)}</h3>
            <p class="mb-0" style="font-size:0.9rem;">${esc(n.body)}</p>
          </div>
          <div class="toolbar-group">
            ${n.link ? `<a href="${getBasePath()}${esc(n.link)}" class="btn-gallery btn-secondary-gallery btn-sm-gallery">Mở mục liên quan</a>` : ''}
            <button type="button" class="btn-gallery btn-ghost-gallery btn-sm-gallery" data-toggle-read="${esc(n.id)}" data-cur="${n.read ? '1' : '0'}">
              ${n.read ? 'Đánh dấu chưa đọc' : 'Đánh dấu đã đọc'}
            </button>
          </div>
        </article>
      `
        )
        .join('');

      listEl.querySelectorAll('[data-toggle-read]').forEach((btn) => {
        btn.addEventListener('click', async () => {
          await updateRecord('notifications', btn.dataset.toggleRead, { read: btn.dataset.cur !== '1' });
          loadAndRender();
        });
      });
    } catch (err) {
      renderErrorState(listEl, { message: err.message, onRetry: loadAndRender });
    }
  };

  filterBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      filter = btn.dataset.ntfFilter;
      filterBtns.forEach((b) => b.classList.toggle('is-active', b === btn));
      loadAndRender();
    });
  });

  if (markAllBtn) {
    markAllBtn.addEventListener('click', async () => {
      const db = await loadAllData({ ignoreSim: true });
      for (const n of db.notifications || []) {
        if (!n.read) await updateRecord('notifications', n.id, { read: true });
      }
      showToast('Đã đánh dấu toàn bộ thông báo là đã đọc.', 'success');
      loadAndRender();
    });
  }

  loadAndRender();
}

export function initError403Page() {
  bootPage({ activeKey: '403', hasSidebar: false });
  const params = new URLSearchParams(window.location.search);
  const req = params.get('required');
  const from = params.get('from');
  const noteEl = document.getElementById('error-403-detail');
  if (noteEl && req) {
    const names = req.split(',').map((r) => ROLE_LABELS[r] || r).join(' hoặc ');
    noteEl.textContent = `Trang "${from || 'đang yêu cầu'}" chỉ dành cho vai trò ${names}. Hãy chuyển nhanh sang vai trò tương ứng bên dưới để tiếp tục kiểm thử.`;
  }
  document.querySelectorAll('[data-switch-role]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const r = btn.dataset.switchRole;
      await quickLogin(r);
      window.location.href = getHomeForRole(r);
    });
  });
}

export function initError404Page() {
  bootPage({ activeKey: '404', hasSidebar: false });
}
