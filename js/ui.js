// Shared Exhibition Shell, Header, Sidebar, Footer, Lightbox, Toasts, Validation & States

import { icon } from './icons.js';
import { getBasePath, resolveAsset } from './api.js';
import {
  getCurrentUser,
  getPreferences,
  toggleTheme,
  logout,
  ROLE_LABELS,
  getHomeForRole
} from './auth.js';

export function esc(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function formatDateVi(iso) {
  if (!iso) return 'Chưa rõ';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return String(iso);
  return d.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' });
}

export function showToast(message, tone = 'info') {
  let stack = document.getElementById('toast-stack');
  if (!stack) {
    stack = document.createElement('div');
    stack.id = 'toast-stack';
    stack.className = 'toast-stack';
    stack.setAttribute('aria-live', 'polite');
    stack.setAttribute('aria-atomic', 'false');
    document.body.appendChild(stack);
  }
  const item = document.createElement('div');
  item.className = `toast-item is-${tone}`;
  item.setAttribute('role', 'status');
  item.innerHTML = `
    <span>${esc(message)}</span>
    <button type="button" class="btn-ghost-gallery btn-sm-gallery" aria-label="Đóng thông báo">${icon('close')}</button>
  `;
  const closeBtn = item.querySelector('button');
  const dismiss = () => {
    if (item.parentNode) item.remove();
  };
  closeBtn.addEventListener('click', dismiss);
  stack.appendChild(item);
  setTimeout(dismiss, 4200);
}

const ROLE_MENUS = {
  student: [
    { href: 'pages/student-dashboard.html', key: 'student-dashboard', label: 'Tổng quan học tập', ic: 'dashboard' },
    { href: 'pages/student-timeline.html', key: 'student-timeline', label: 'Trục thời gian & Gallery', ic: 'timeline' },
    { href: 'pages/student-causality.html', key: 'student-causality', label: 'Sơ đồ nhân quả', ic: 'causality' },
    { href: 'pages/student-quiz.html', key: 'student-quiz', label: 'Ôn thi Tốt nghiệp THPT', ic: 'quiz' },
    { href: 'pages/student-submission.html', key: 'student-submission', label: 'Bài tập & Nộp bài', ic: 'submission' }
  ],
  teacher: [
    { href: 'pages/teacher-dashboard.html', key: 'teacher-dashboard', label: 'Tổng quan giảng dạy', ic: 'dashboard' },
    { href: 'pages/teacher-event-manage.html', key: 'teacher-event-manage', label: 'Quản lý thời kỳ & sự kiện', ic: 'layers' },
    { href: 'pages/teacher-timeline-build.html', key: 'teacher-timeline-build', label: 'Dựng trục thời gian', ic: 'timeline' },
    { href: 'pages/teacher-causality-build.html', key: 'teacher-causality-build', label: 'Dựng sơ đồ nhân quả', ic: 'causality' },
    { href: 'pages/teacher-assignment.html', key: 'teacher-assignment', label: 'Giao bài, chấm & ngân hàng đề', ic: 'submission' }
  ],
  admin: [
    { href: 'pages/admin-dashboard.html', key: 'admin-dashboard', label: 'Tổng quan hệ thống', ic: 'dashboard' },
    { href: 'pages/admin-user-management.html', key: 'admin-user-management', label: 'Quản lý tài khoản', ic: 'users' },
    { href: 'pages/admin-config.html', key: 'admin-config', label: 'Cấu hình giai đoạn & SGK', ic: 'settings' }
  ]
};

const COMMON_LINKS = [
  { href: 'pages/profile.html', key: 'profile', label: 'Hồ sơ cá nhân', ic: 'user' },
  { href: 'pages/notifications.html', key: 'notifications', label: 'Thông báo', ic: 'bell' },
  { href: 'pages/settings.html', key: 'settings', label: 'Cài đặt hiển thị', ic: 'settings' }
];

export function renderSiteHeader({ activeKey = '', hasSidebar = false } = {}) {
  const slot = document.getElementById('site-header');
  if (!slot) return;
  const base = getBasePath();
  const user = getCurrentUser();
  const prefs = getPreferences();
  const isDark = prefs.theme === 'dark';

  const topLinks = [
    { href: `${base}index.html`, key: 'home', label: 'Trang chủ' },
    { href: `${base}pages/visitor-preview.html`, key: 'visitor-preview', label: 'Trục mẫu' }
  ];

  if (user && user.role !== 'guest') {
    topLinks.push({ href: getHomeForRole(user.role), key: 'portal', label: `Cổng ${ROLE_LABELS[user.role]}` });
  } else {
    topLinks.push({ href: `${base}pages/student-timeline.html`, key: 'demo-student', label: 'Học liệu 12' });
  }

  slot.className = 'site-header';
  slot.innerHTML = `
    <div class="container-gallery site-header-inner">
      <div class="toolbar-group">
        ${hasSidebar ? `<button type="button" class="btn-icon mobile-only-btn" id="sidebar-toggle-btn" aria-label="Mở trình đơn chức năng" aria-expanded="false">${icon('menu')}</button>` : ''}
        <a href="${base}index.html" class="brand-mark">
          <span class="brand-seal" aria-hidden="true">${icon('seal', 'icon-svg-lg')}</span>
          <span>
            <span class="brand-title">TimeLine</span>
            <span class="brand-sub">Sử Ký Ngày Nay</span>
          </span>
        </a>
      </div>

      <nav class="nav-primary" id="top-nav-menu" aria-label="Điều hướng chính">
        ${topLinks
          .map(
            (link) =>
              `<a class="nav-link-item${activeKey === link.key ? ' is-active' : ''}" href="${link.href}">${esc(link.label)}</a>`
          )
          .join('')}
        <a class="nav-link-item${activeKey === 'notifications' ? ' is-active' : ''}" href="${base}pages/notifications.html">Thông báo</a>
        <a class="nav-link-item${activeKey === 'settings' ? ' is-active' : ''}" href="${base}pages/settings.html">Cài đặt</a>
      </nav>

      <div class="header-actions">
        <button type="button" class="btn-icon" id="theme-toggle-btn" aria-label="${isDark ? 'Chuyển sang giao diện Sáng' : 'Chuyển sang giao diện Tối'}" title="${isDark ? 'Giao diện Sáng' : 'Giao diện Tối'}">
          ${icon(isDark ? 'sun' : 'moon')}
        </button>
        ${
          user
            ? `
          <a href="${base}pages/profile.html" class="btn-gallery btn-secondary-gallery btn-sm-gallery" title="Hồ sơ ${esc(user.name)}">
            ${icon('user')}
            <span>${esc(user.name)}</span>
          </a>
          <button type="button" class="btn-icon" id="header-logout-btn" aria-label="Đăng xuất" title="Đăng xuất">
            ${icon('logout')}
          </button>
        `
            : `
          <a href="${base}pages/login.html" class="btn-gallery btn-primary-gallery btn-sm-gallery">
            ${icon('login')}
            <span>Đăng nhập</span>
          </a>
        `
        }
        ${!hasSidebar ? `<button type="button" class="btn-icon mobile-only-btn" id="topnav-toggle-btn" aria-label="Mở trình đơn" aria-expanded="false">${icon('menu')}</button>` : ''}
      </div>
    </div>
  `;

  const themeBtn = slot.querySelector('#theme-toggle-btn');
  themeBtn.addEventListener('click', () => {
    const updated = toggleTheme();
    const darkNow = updated.theme === 'dark';
    themeBtn.innerHTML = icon(darkNow ? 'sun' : 'moon');
    themeBtn.setAttribute('aria-label', darkNow ? 'Chuyển sang giao diện Sáng' : 'Chuyển sang giao diện Tối');
    showToast(darkNow ? 'Đã chuyển sang phòng trưng bày Tối.' : 'Đã chuyển sang phòng trưng bày Sáng.', 'info');
  });

  const logoutBtn = slot.querySelector('#header-logout-btn');
  if (logoutBtn) {
    logoutBtn.addEventListener('click', () => logout());
  }

  const topToggle = slot.querySelector('#topnav-toggle-btn');
  const topNav = slot.querySelector('#top-nav-menu');
  if (topToggle && topNav) {
    topToggle.addEventListener('click', () => {
      const open = topNav.classList.toggle('is-open');
      topToggle.setAttribute('aria-expanded', String(open));
    });
  }
}

export function renderAppSidebar({ role, activeKey }) {
  const aside = document.getElementById('app-sidebar');
  if (!aside) return;
  const base = getBasePath();
  const user = getCurrentUser();
  const menuRole = role || (user && ROLE_MENUS[user.role] ? user.role : 'student');
  const items = ROLE_MENUS[menuRole] || ROLE_MENUS.student;

  aside.className = 'app-sidebar';
  aside.setAttribute('aria-label', 'Trình đơn vai trò');
  aside.innerHTML = `
    <div class="sidebar-role-box">
      <span class="chip chip-indigo">${esc(ROLE_LABELS[menuRole] || 'Thành viên')}</span>
      <span class="sidebar-role-name mt-2">${esc(user ? user.name : 'Phiên xem thử')}</span>
      <span class="sidebar-role-meta">${esc(user ? user.className || user.email : 'Đăng nhập để lưu tiến độ')}</span>
    </div>

    <div class="sidebar-nav-group">
      <span class="sidebar-group-title">Không gian chính</span>
      ${items
        .map(
          (item) => `
        <a class="sidebar-link${activeKey === item.key ? ' is-active' : ''}" href="${base}${item.href}" ${activeKey === item.key ? 'aria-current="page"' : ''}>
          ${icon(item.ic)}
          <span>${esc(item.label)}</span>
        </a>
      `
        )
        .join('')}
    </div>

    <div class="sidebar-nav-group">
      <span class="sidebar-group-title">Tài khoản & Tiện ích</span>
      ${COMMON_LINKS.map(
        (item) => `
        <a class="sidebar-link${activeKey === item.key ? ' is-active' : ''}" href="${base}${item.href}" ${activeKey === item.key ? 'aria-current="page"' : ''}>
          ${icon(item.ic)}
          <span>${esc(item.label)}</span>
        </a>
      `
      ).join('')}
      <a class="sidebar-link" href="${base}pages/login.html">
        ${icon('users')}
        <span>Đổi vai trò thử nghiệm</span>
      </a>
    </div>
  `;

  let backdrop = document.getElementById('drawer-backdrop');
  if (!backdrop) {
    backdrop = document.createElement('div');
    backdrop.id = 'drawer-backdrop';
    backdrop.className = 'drawer-backdrop';
    document.body.appendChild(backdrop);
  }

  const toggleBtn = document.getElementById('sidebar-toggle-btn');
  const closeDrawer = () => {
    aside.classList.remove('is-open');
    backdrop.classList.remove('is-open');
    if (toggleBtn) toggleBtn.setAttribute('aria-expanded', 'false');
  };

  if (toggleBtn) {
    toggleBtn.addEventListener('click', () => {
      const open = aside.classList.toggle('is-open');
      backdrop.classList.toggle('is-open', open);
      toggleBtn.setAttribute('aria-expanded', String(open));
    });
  }
  backdrop.addEventListener('click', closeDrawer);
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && aside.classList.contains('is-open')) closeDrawer();
  });
}

export function renderSiteFooter() {
  const footer = document.getElementById('site-footer');
  if (!footer) return;
  const base = getBasePath();
  footer.className = 'site-footer';
  footer.innerHTML = `
    <div class="container-gallery">
      <div class="footer-grid">
        <div>
          <a href="${base}index.html" class="brand-mark mb-3">
            <span class="brand-seal" aria-hidden="true">${icon('seal', 'icon-svg-lg')}</span>
            <span>
              <span class="brand-title">TimeLine</span>
              <span class="brand-sub">Sử Ký Ngày Nay</span>
            </span>
          </a>
          <p class="mb-0" style="font-size:0.88rem;max-width:38ch;">
            Hệ thống hỗ trợ giảng dạy và học tập môn Lịch sử THPT chuẩn Chương trình GDPT 2018 — đối chiếu 3 bộ sách giáo khoa Kết nối tri thức, Chân trời sáng tạo và Cánh diều.
          </p>
        </div>

        <div>
          <h2 class="footer-heading">Không gian Học sinh</h2>
          <ul class="footer-links">
            <li><a href="${base}pages/visitor-preview.html">Trục thời gian công khai</a></li>
            <li><a href="${base}pages/student-timeline.html">Trục thời gian & Gallery</a></li>
            <li><a href="${base}pages/student-causality.html">Sơ đồ nhân quả SVG</a></li>
            <li><a href="${base}pages/student-quiz.html">Thi thử Tốt nghiệp THPT</a></li>
          </ul>
        </div>

        <div>
          <h2 class="footer-heading">Giảng dạy & Quản trị</h2>
          <ul class="footer-links">
            <li><a href="${base}pages/teacher-dashboard.html">Cổng Giáo viên</a></li>
            <li><a href="${base}pages/teacher-event-manage.html">Quản lý sự kiện</a></li>
            <li><a href="${base}pages/admin-dashboard.html">Cổng Quản trị viên</a></li>
            <li><a href="${base}pages/admin-config.html">Cấu hình giai đoạn & SGK</a></li>
          </ul>
        </div>

        <div>
          <h2 class="footer-heading">Nhóm Sử Ký Ngày Nay</h2>
          <ul class="footer-links">
            <li>Học phần: CSE122-67ANM01</li>
            <li>Đề tài: BTL-09 (Mã nhóm VJZUD4)</li>
            <li>Trần Anh Tài, Hà Đức Mạnh, Phan Tất Quân</li>
            <li><a href="${base}pages/login.html">Đăng nhập 4 vai trò thử nghiệm</a></li>
          </ul>
        </div>
      </div>

      <div class="footer-bottom">
        <span>© 2026 Nhóm Sử Ký Ngày Nay — BTL-09 CSE122. Ảnh tư liệu có giấy phép mở từ Wikimedia Commons.</span>
        <span>Chuẩn GDPT 2018 (KNTT / CTST / Cánh diều)</span>
      </div>
    </div>
  `;
}

// Rijksmuseum-inspired Deep-Zoom Archival Lightbox using native <dialog>
export function openLightbox({ src, title, caption, year, source, license }) {
  let dialog = document.getElementById('museum-lightbox');
  if (!dialog) {
    dialog = document.createElement('dialog');
    dialog.id = 'museum-lightbox';
    dialog.className = 'gallery-dialog';
    dialog.setAttribute('aria-labelledby', 'lightbox-title');
    document.body.appendChild(dialog);
  }
  const opener = document.activeElement;
  let zoom = 1;

  dialog.innerHTML = `
    <div class="dialog-head">
      <div>
        <span class="chip chip-vermilion">${esc(year || 'Tư liệu')}</span>
        <h2 id="lightbox-title" class="mt-2 mb-0" style="font-size:1.3rem;">${esc(title)}</h2>
      </div>
      <div class="toolbar-group">
        <button type="button" class="btn-icon" id="lb-zoom-out" aria-label="Thu nhỏ ảnh">${icon('zoomOut')}</button>
        <button type="button" class="btn-icon" id="lb-zoom-in" aria-label="Phóng to ảnh">${icon('zoomIn')}</button>
        <button type="button" class="btn-icon" id="lb-close" aria-label="Đóng hộp xem ảnh">${icon('close')}</button>
      </div>
    </div>
    <div class="dialog-body">
      <div class="lightbox-stage">
        <img id="lb-img" src="${esc(resolveAsset(src))}" alt="${esc(title)}">
      </div>
      <p class="mt-3 mb-2" style="color:var(--ink-primary);font-weight:500;">${esc(caption || '')}</p>
      <p class="mb-0" style="font-size:0.84rem;color:var(--ink-muted);">
        Nguồn lưu trữ: ${esc(source || 'Wikimedia Commons')} — Giấy phép: ${esc(license || 'Public Domain / Creative Commons')}
      </p>
    </div>
  `;

  const img = dialog.querySelector('#lb-img');
  dialog.querySelector('#lb-zoom-in').addEventListener('click', () => {
    zoom = Math.min(2.4, Number((zoom + 0.4).toFixed(1)));
    img.style.transform = `scale(${zoom})`;
  });
  dialog.querySelector('#lb-zoom-out').addEventListener('click', () => {
    zoom = Math.max(1, Number((zoom - 0.4).toFixed(1)));
    img.style.transform = `scale(${zoom})`;
  });
  dialog.querySelector('#lb-close').addEventListener('click', () => dialog.close());
  dialog.addEventListener(
    'close',
    () => {
      if (opener && typeof opener.focus === 'function') opener.focus();
    },
    { once: true }
  );
  dialog.addEventListener('click', (e) => {
    if (e.target === dialog) dialog.close();
  });
  dialog.showModal();
  dialog.querySelector('#lb-close').focus();
}

export function renderLoadingState(container, message = 'Đang tải dữ liệu lịch sử...') {
  container.innerHTML = `
    <div class="surface-panel panel-pad" aria-busy="true" aria-live="polite">
      <p class="mb-3" style="font-weight:600;color:var(--ink-primary);">${esc(message)}</p>
      <div class="skeleton-line mb-2" style="width:72%;"></div>
      <div class="skeleton-line mb-2" style="width:94%;"></div>
      <div class="skeleton-line" style="width:58%;"></div>
    </div>
  `;
}

export function renderEmptyState(container, { title, description, actionLabel, onAction }) {
  container.innerHTML = `
    <div class="state-box" role="status">
      <h3 class="mb-2">${esc(title || 'Chưa có dữ liệu phù hợp')}</h3>
      <p class="mb-4">${esc(description || 'Hãy điều chỉnh bộ lọc hoặc thêm mới bản ghi để bắt đầu.')}</p>
      ${actionLabel ? `<button type="button" class="btn-gallery btn-primary-gallery" id="empty-action-btn">${esc(actionLabel)}</button>` : ''}
    </div>
  `;
  if (actionLabel && typeof onAction === 'function') {
    container.querySelector('#empty-action-btn').addEventListener('click', onAction);
  }
}

export function renderErrorState(container, { message, onRetry }) {
  container.innerHTML = `
    <div class="state-box" role="alert">
      <span class="chip chip-danger mb-3">${icon('alert')} Lỗi tải dữ liệu</span>
      <h3 class="mb-2">Không thể hiển thị nội dung lúc này</h3>
      <p class="mb-4">${esc(message || 'Đã xảy ra sự cố khi đọc Mock API.')}</p>
      <div class="toolbar-group" style="justify-content:center;">
        <button type="button" class="btn-gallery btn-primary-gallery" id="error-retry-btn">${icon('restore')} Thử lại</button>
        <a href="${getBasePath()}pages/admin-config.html" class="btn-gallery btn-secondary-gallery">Kiểm tra cấu hình API</a>
      </div>
    </div>
  `;
  if (typeof onRetry === 'function') {
    container.querySelector('#error-retry-btn').addEventListener('click', onRetry);
  }
}

export function clearFormErrors(form) {
  form.querySelectorAll('[aria-invalid="true"]').forEach((el) => {
    el.removeAttribute('aria-invalid');
  });
  form.querySelectorAll('.field-error').forEach((el) => {
    el.textContent = '';
  });
}

export function setFieldError(input, message) {
  if (!input) return;
  input.setAttribute('aria-invalid', 'true');
  const errId = input.getAttribute('aria-describedby');
  const errEl = errId ? document.getElementById(errId) : input.parentElement.querySelector('.field-error');
  if (errEl) errEl.textContent = message;
}
