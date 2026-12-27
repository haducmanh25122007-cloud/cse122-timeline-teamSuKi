// Teacher Portal Modules: Dashboard, Event CRUD + AI-1, Timeline Builder, Causality DAG Builder + AI-2, Assignment Grading + AI-3

import { bootPage } from '../main.js';
import {
  loadAllData,
  createRecord,
  updateRecord,
  archiveRecord,
  restoreRecord,
  resolveAsset
} from '../api.js';
import { enforceRole } from '../auth.js';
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
import { runAiEventSummarizer, runAiCausalityTracer, runAiQuizGenerator } from './ai-engine.js';
import { icon } from '../icons.js';

const IMAGE_CHOICES = [
  ['assets/images/ianta-1945.jpg', 'Hội nghị Ianta (1945)'],
  ['assets/images/un-assembly.jpg', 'Đại hội đồng Liên hợp quốc'],
  ['assets/images/un-hq.jpg', 'Trụ sở Liên hợp quốc New York'],
  ['assets/images/geneva-1954.jpg', 'Hội nghị Giơnevơ (1954)'],
  ['assets/images/asean-secretariat.jpg', 'Trụ sở Ban Thư ký ASEAN'],
  ['assets/images/asean-flags.jpg', 'Quốc kỳ các nước ASEAN'],
  ['assets/images/reagan-gorbachev-1985.jpg', 'Thượng đỉnh Giơnevơ (1985)'],
  ['assets/images/berlin-wall-1989.jpg', 'Bức tường Berlin (1989)'],
  ['assets/images/ben-nha-rong.jpg', 'Bến Nhà Rồng (1911)'],
  ['assets/images/bac-ho-viet-bac-1945.jpg', 'Việt Bắc (1945)'],
  ['assets/images/nha-hat-lon-1945.jpg', 'Nhà hát Lớn Hà Nội (17/8/1945)'],
  ['assets/images/ba-dinh-1945.jpg', 'Quảng trường Ba Đình (2/9/1945)'],
  ['assets/images/bac-ho-phap-1946.jpg', 'Chủ tịch Hồ Chí Minh tại Pháp (1946)'],
  ['assets/images/phao-dien-bien-1954.jpg', 'Pháo 105mm Điện Biên Phủ'],
  ['assets/images/dien-bien-phu-1954.jpg', 'Chiến thắng Điện Biên Phủ (1954)'],
  ['assets/images/b52-ha-noi-1972.jpg', 'Xác máy bay B-52 Hà Nội (1972)'],
  ['assets/images/hiep-dinh-paris-1973.jpg', 'Ký kết Hiệp định Paris (1973)'],
  ['assets/images/xe-tang-1975.jpg', 'Xe tăng Chiến dịch Hồ Chí Minh'],
  ['assets/images/dinh-doc-lap-1975.jpg', 'Dinh Độc Lập (30/4/1975)'],
  ['assets/images/truong-sa.jpg', 'Chủ quyền quần đảo Trường Sa'],
  ['assets/images/sai-gon-doi-moi.jpg', 'Đô thị hiện đại thời kỳ Đổi mới'],
  ['assets/images/apec-vietnam-2017.jpg', 'Hội nghị APEC Việt Nam 2017'],
  ['assets/images/lang-chu-tich-hcm.jpg', 'Lăng Chủ tịch Hồ Chí Minh'],
  ['assets/images/hoang-thanh-thang-long.jpg', 'Hoàng thành Thăng Long'],
  ['assets/images/van-mieu-quoc-tu-giam.jpg', 'Văn Miếu – Quốc Tử Giám']
];

// ============================================================================
// 1. TEACHER DASHBOARD
// ============================================================================
export async function initTeacherDashboard() {
  const user = enforceRole(['teacher', 'admin']);
  if (!user) return;
  bootPage({ activeKey: 'teacher-dashboard', role: 'teacher', hasSidebar: true });

  const kpiEl = document.getElementById('teacher-kpi-grid');
  const barEl = document.getElementById('teacher-class-chart');
  const donutEl = document.getElementById('teacher-sub-donut');
  const tableEl = document.getElementById('teacher-student-table');

  if (kpiEl) renderLoadingState(kpiEl, 'Đang tổng hợp dữ liệu lớp giảng dạy...');

  try {
    const db = await loadAllData();
    const students = (db.users || []).filter((u) => u.role === 'student');
    const activeEvents = (db.events || []).filter((e) => e.status !== 'archived');
    const activeLinks = (db.causalityLinks || []).filter((l) => l.status !== 'archived');
    const subs = db.submissions || [];
    const pendingSubs = subs.filter((s) => s.status === 'pending');
    const avgAll = students.length
      ? (students.reduce((s, st) => s + Number(st.avgScore || 0), 0) / students.length).toFixed(2)
      : '0.00';

    if (kpiEl) {
      kpiEl.innerHTML = `
        <article class="surface-panel kpi-card">
          <div class="kpi-header"><span>Học sinh phụ trách</span>${icon('users')}</div>
          <span class="kpi-number tabular-nums">${students.length}</span>
          <span class="kpi-trend">${students.filter((s) => s.status === 'active').length} đang hoạt động</span>
        </article>
        <article class="surface-panel kpi-card">
          <div class="kpi-header"><span>Điểm TB thi thử lớp</span>${icon('quiz')}</div>
          <span class="kpi-number tabular-nums">${avgAll}</span>
          <span class="kpi-trend">Thang 10,0 chuẩn TN THPT 2025</span>
        </article>
        <article class="surface-panel kpi-card">
          <div class="kpi-header"><span>Bài tự luận chờ chấm</span>${icon('submission')}</div>
          <span class="kpi-number tabular-nums">${pendingSubs.length}</span>
          <span class="kpi-trend">Trên tổng ${subs.length} bài nộp</span>
        </article>
        <article class="surface-panel kpi-card">
          <div class="kpi-header"><span>Kho học liệu hoạt động</span>${icon('layers')}</div>
          <span class="kpi-number tabular-nums">${activeEvents.length} / ${activeLinks.length}</span>
          <span class="kpi-trend">Sự kiện / Liên kết nhân – quả</span>
        </article>
      `;
    }

    if (barEl) {
      renderHorizontalBarChart(
        barEl,
        students.map((s) => ({
          label: `${s.name} (${s.className})`,
          value: Math.round((Number(s.avgScore || 0) / 10) * 100),
          displayValue: `${Number(s.avgScore || 0).toFixed(2)} / 10`,
          tone: s.avgScore >= 8.5 ? 'success' : s.avgScore >= 7.5 ? 'indigo' : 'vermilion'
        })),
        { title: 'Điểm trung bình ôn thi của học sinh' }
      );
    }

    if (donutEl) {
      renderDonutChart(
        donutEl,
        [
          { label: 'Đã chấm điểm', value: subs.filter((s) => s.status === 'graded').length, tone: 'success' },
          { label: 'Chờ giáo viên chấm', value: pendingSubs.length, tone: 'warning' },
          { label: 'Yêu cầu bổ sung', value: subs.filter((s) => s.status === 'revision').length, tone: 'vermilion' },
          { label: 'Bản nháp học sinh', value: subs.filter((s) => s.status === 'draft').length, tone: 'indigo' }
        ],
        { title: 'Phân bổ trạng thái bài tự luận', centerLabel: 'Bài nộp' }
      );
    }

    if (tableEl) {
      tableEl.innerHTML = `
        <table class="data-table">
          <thead>
            <tr><th>Học sinh</th><th>Lớp</th><th>Mốc đã học</th><th>Điểm TB THPT</th><th>Trạng thái</th></tr>
          </thead>
          <tbody>
            ${students
              .map(
                (st) => `
              <tr>
                <td><strong>${esc(st.name)}</strong><div style="font-size:0.78rem;color:var(--ink-muted);">${esc(st.email)}</div></td>
                <td>${esc(st.className)}</td>
                <td class="tabular-nums">${(st.readEventIds || []).length} / ${activeEvents.length}</td>
                <td class="tabular-nums"><strong>${Number(st.avgScore || 0).toFixed(2)}</strong></td>
                <td><span class="chip ${st.status === 'active' ? 'chip-success' : 'chip-danger'}">${st.status === 'active' ? 'Hoạt động' : 'Vô hiệu'}</span></td>
              </tr>
            `
              )
              .join('')}
          </tbody>
        </table>
      `;
    }
  } catch (err) {
    if (kpiEl) renderErrorState(kpiEl, { message: err.message, onRetry: initTeacherDashboard });
  }
}

// ============================================================================
// 2. TEACHER EVENT MANAGEMENT (CRUD + ARCHIVE/RESTORE + AI-1)
// ============================================================================
export async function initTeacherEventManage() {
  const user = enforceRole(['teacher', 'admin']);
  if (!user) return;
  bootPage({ activeKey: 'teacher-event-manage', role: 'teacher', hasSidebar: true });

  const tableHost = document.getElementById('ev-table-host');
  const form = document.getElementById('ev-form');
  const periodSel = document.getElementById('ev-period');
  const imageSel = document.getElementById('ev-image');
  const filterPeriod = document.getElementById('ev-filter-period');
  const filterStatus = document.getElementById('ev-filter-status');
  const searchInput = document.getElementById('ev-search');
  const aiResultBox = document.getElementById('ev-ai1-result');
  const aiRunBtn = document.getElementById('ev-ai1-run');
  const aiSimErr = document.getElementById('ev-ai1-sim-err');
  const formHeading = document.getElementById('ev-form-heading');
  const cancelEditBtn = document.getElementById('ev-cancel-edit');

  let db = null;
  let editingId = null;

  if (imageSel) {
    imageSel.innerHTML = IMAGE_CHOICES.map(([path, lbl]) => `<option value="${path}">${esc(lbl)}</option>`).join('');
  }

  const refresh = async () => {
    try {
      db = await loadAllData();
      const periods = db.periods || [];
      if (periodSel && !periodSel.options.length) {
        periodSel.innerHTML = periods.map((p) => `<option value="${esc(p.id)}">${esc(p.code)}: ${esc(p.name)}</option>`).join('');
      }
      if (filterPeriod && filterPeriod.options.length <= 1) {
        filterPeriod.innerHTML = `<option value="all">Tất cả 6 chủ đề</option>` +
          periods.map((p) => `<option value="${esc(p.id)}">${esc(p.code)}: ${esc(p.name)}</option>`).join('');
      }
      renderTable();
    } catch (err) {
      if (tableHost) renderErrorState(tableHost, { message: err.message, onRetry: refresh });
    }
  };

  const renderTable = () => {
    if (!db || !tableHost) return;
    const pr = filterPeriod ? filterPeriod.value : 'all';
    const st = filterStatus ? filterStatus.value : 'active';
    const q = (searchInput ? searchInput.value : '').trim().toLowerCase();
    const pMap = new Map((db.periods || []).map((p) => [p.id, p]));

    const rows = (db.events || [])
      .filter((e) => {
        if (st !== 'all' && (e.status || 'active') !== st) return false;
        if (pr !== 'all' && e.periodId !== pr) return false;
        if (q && !`${e.title} ${e.year} ${e.location}`.toLowerCase().includes(q)) return false;
        return true;
      })
      .sort((a, b) => a.year - b.year);

    if (!rows.length) {
      renderEmptyState(tableHost, { title: 'Không có sự kiện nào trong mục này', description: 'Thay đổi bộ lọc hoặc tạo sự kiện mới ở biểu mẫu bên cạnh.' });
      return;
    }

    tableHost.innerHTML = `
      <div class="table-scroll">
        <table class="data-table">
          <thead>
            <tr><th>Ảnh</th><th>Năm / Sự kiện</th><th>Chủ đề</th><th>Trạng thái</th><th>Thao tác</th></tr>
          </thead>
          <tbody>
            ${rows
              .map((ev) => {
                const p = pMap.get(ev.periodId);
                const isArch = ev.status === 'archived';
                return `
                  <tr>
                    <td><img src="${esc(resolveAsset(ev.image))}" alt="${esc(ev.title)}" width="72" height="46" style="width:72px;height:46px;object-fit:cover;border-radius:4px;"></td>
                    <td>
                      <strong class="tabular-nums" style="color:var(--accent-vermilion);">${esc(ev.dateLabel)}</strong>
                      <div style="font-weight:600;color:var(--ink-primary);">${esc(ev.title)}</div>
                      <div style="font-size:0.78rem;color:var(--ink-muted);">${esc(ev.location)}</div>
                    </td>
                    <td><span class="chip chip-bronze">${esc(p?.code || '')}</span></td>
                    <td><span class="chip ${isArch ? 'chip-warning' : 'chip-success'}">${isArch ? 'Đã lưu trữ' : 'Hoạt động'}</span></td>
                    <td>
                      <div class="toolbar-group">
                        <button type="button" class="btn-gallery btn-secondary-gallery btn-sm-gallery" data-edit-ev="${esc(ev.id)}">Sửa</button>
                        <button type="button" class="btn-gallery ${isArch ? 'btn-primary-gallery' : 'btn-ghost-gallery'} btn-sm-gallery" data-arch-ev="${esc(ev.id)}" data-cur="${isArch ? 'archived' : 'active'}">
                          ${isArch ? 'Khôi phục' : 'Lưu trữ'}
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

    tableHost.querySelectorAll('[data-edit-ev]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const ev = db.events.find((x) => x.id === btn.dataset.editEv);
        if (!ev) return;
        editingId = ev.id;
        if (formHeading) formHeading.textContent = `Chỉnh sửa sự kiện: ${ev.title}`;
        if (cancelEditBtn) cancelEditBtn.hidden = false;
        document.getElementById('ev-title').value = ev.title;
        document.getElementById('ev-year').value = ev.year;
        document.getElementById('ev-date-label').value = ev.dateLabel;
        document.getElementById('ev-location').value = ev.location;
        document.getElementById('ev-scope').value = ev.scope;
        periodSel.value = ev.periodId;
        imageSel.value = ev.image;
        document.getElementById('ev-summary').value = ev.summary;
        document.getElementById('ev-significance').value = ev.significance || '';
        document.getElementById('ev-kntt').value = ev.textbookRefs?.kntt || '';
        document.getElementById('ev-ctst').value = ev.textbookRefs?.ctst || '';
        document.getElementById('ev-cd').value = ev.textbookRefs?.cd || '';
        document.getElementById('ev-title').focus();
      });
    });

    tableHost.querySelectorAll('[data-arch-ev]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const id = btn.dataset.archEv;
        if (btn.dataset.cur === 'archived') {
          await restoreRecord('events', id);
          showToast('Đã khôi phục sự kiện về trạng thái hoạt động.', 'success');
        } else {
          await archiveRecord('events', id);
          showToast('Đã chuyển sự kiện vào kho lưu trữ (không xóa mất dữ liệu).', 'info');
        }
        await refresh();
      });
    });
  };

  const resetForm = () => {
    editingId = null;
    form.reset();
    clearFormErrors(form);
    if (formHeading) formHeading.textContent = 'Thêm mốc sự kiện lịch sử mới';
    if (cancelEditBtn) cancelEditBtn.hidden = true;
    if (aiResultBox) aiResultBox.innerHTML = '';
  };

  cancelEditBtn?.addEventListener('click', resetForm);

  // AI-1 inside Teacher Event Editor
  aiRunBtn?.addEventListener('click', async () => {
    if (!db) return;
    aiResultBox.innerHTML = '<div class="skeleton-line"></div>';
    const res = await runAiEventSummarizer({
      title: document.getElementById('ev-title').value,
      year: document.getElementById('ev-year').value,
      detail: document.getElementById('ev-summary').value,
      periods: db.periods || [],
      simulateError: Boolean(aiSimErr?.checked)
    });
    if (!res.ok) {
      aiResultBox.innerHTML = `
        <div role="alert" style="background:var(--status-danger-soft);color:var(--status-danger);padding:12px;border-radius:6px;font-size:0.85rem;">
          <strong>AI-1 báo lỗi / không chắc chắn:</strong> ${esc(res.error)}
          <div class="toolbar-group mt-2">
            <button type="button" class="btn-gallery btn-secondary-gallery btn-sm-gallery" id="ev-ai1-retry">Thử lại không lỗi</button>
            <button type="button" class="btn-gallery btn-ghost-gallery btn-sm-gallery" id="ev-ai1-dismiss">Tự nhập thủ công</button>
          </div>
        </div>
      `;
      aiResultBox.querySelector('#ev-ai1-retry')?.addEventListener('click', () => {
        if (aiSimErr) aiSimErr.checked = false;
        aiRunBtn.click();
      });
      aiResultBox.querySelector('#ev-ai1-dismiss')?.addEventListener('click', () => { aiResultBox.innerHTML = ''; });
      return;
    }

    aiResultBox.innerHTML = `
      <div style="background:var(--brand-indigo-soft);padding:12px;border-radius:6px;font-size:0.86rem;">
        <p class="mb-1"><strong>Đề xuất chủ đề (${Math.round(res.confidence * 100)}%):</strong> ${esc(res.suggestedPeriodName)}</p>
        <p class="mb-1"><strong>Tóm tắt gợi ý:</strong> ${esc(res.summaryText)}</p>
        <p class="mb-2" style="font-size:0.8rem;color:var(--ink-muted);">Giải thích: ${esc(res.explanation)}</p>
        <div class="toolbar-group">
          <button type="button" class="btn-gallery btn-primary-gallery btn-sm-gallery" id="ev-ai1-apply">Chấp nhận điền vào biểu mẫu</button>
          <button type="button" class="btn-gallery btn-ghost-gallery btn-sm-gallery" id="ev-ai1-dismiss">Từ chối</button>
        </div>
      </div>
    `;
    aiResultBox.querySelector('#ev-ai1-apply').addEventListener('click', () => {
      if (res.suggestedPeriodId) periodSel.value = res.suggestedPeriodId;
      document.getElementById('ev-significance').value = res.summaryText;
      showToast('Đã áp dụng gợi ý AI-1. Giáo viên có thể chỉnh sửa trước khi lưu.', 'success');
    });
    aiResultBox.querySelector('#ev-ai1-dismiss').addEventListener('click', () => { aiResultBox.innerHTML = ''; });
  });

  form?.addEventListener('submit', async (e) => {
    e.preventDefault();
    clearFormErrors(form);
    const titleEl = document.getElementById('ev-title');
    const yearEl = document.getElementById('ev-year');
    const summaryEl = document.getElementById('ev-summary');
    let ok = true;

    if (titleEl.value.trim().length < 5) {
      setFieldError(titleEl, 'Tên sự kiện cần tối thiểu 5 ký tự.');
      ok = false;
    }
    const yr = Number(yearEl.value);
    if (!Number.isInteger(yr) || yr < 900 || yr > 2030) {
      setFieldError(yearEl, 'Nhập năm lịch sử hợp lệ (900–2030).');
      ok = false;
    }
    if (summaryEl.value.trim().length < 15) {
      setFieldError(summaryEl, 'Tóm tắt diễn biến cần ít nhất 15 ký tự.');
      ok = false;
    }
    if (!ok) {
      form.querySelector('[aria-invalid="true"]')?.focus();
      return;
    }

    const payload = {
      periodId: periodSel.value,
      scope: document.getElementById('ev-scope').value,
      year: yr,
      dateLabel: document.getElementById('ev-date-label').value.trim() || String(yr),
      title: titleEl.value.trim(),
      location: document.getElementById('ev-location').value.trim() || 'Việt Nam',
      summary: summaryEl.value.trim(),
      detail: summaryEl.value.trim(),
      significance: document.getElementById('ev-significance').value.trim() || summaryEl.value.trim(),
      figures: ['Nhân vật / Lực lượng lịch sử tiêu biểu'],
      primarySource: `Tư liệu tổng hợp giảng dạy cho mốc "${titleEl.value.trim()}" (${yr}).`,
      image: imageSel.value,
      imageCaption: `Ảnh tư liệu minh họa cho ${titleEl.value.trim()}.`,
      imageSource: 'Wikimedia Commons (Thư viện dự án)',
      imageLicense: 'Public Domain / CC',
      textbookRefs: {
        kntt: document.getElementById('ev-kntt').value.trim() || 'Lịch sử 12 KNTT',
        ctst: document.getElementById('ev-ctst').value.trim() || 'Lịch sử 12 CTST',
        cd: document.getElementById('ev-cd').value.trim() || 'Lịch sử 12 Cánh diều'
      }
    };

    if (editingId) {
      await updateRecord('events', editingId, payload);
      showToast('Đã cập nhật sự kiện lịch sử.', 'success');
    } else {
      await createRecord('events', payload);
      showToast('Đã tạo mới sự kiện lịch sử và đồng bộ Mock API.', 'success');
    }
    resetForm();
    await refresh();
  });

  [filterPeriod, filterStatus].forEach((el) => el?.addEventListener('change', renderTable));
  searchInput?.addEventListener('input', renderTable);
  await refresh();
}

// ============================================================================
// 3. TEACHER TIMELINE BUILDER (CRUD + ORDERING + LIVE PREVIEW)
// ============================================================================
export async function initTeacherTimelineBuild() {
  const user = enforceRole(['teacher', 'admin']);
  if (!user) return;
  bootPage({ activeKey: 'teacher-timeline-build', role: 'teacher', hasSidebar: true });

  const listHost = document.getElementById('tlb-list');
  const previewHost = document.getElementById('tlb-live-preview');
  const poolHost = document.getElementById('tlb-event-pool');
  const selectedHost = document.getElementById('tlb-selected-list');
  const form = document.getElementById('tlb-form');
  const periodSel = document.getElementById('tlb-period');

  let db = null;
  let editingId = null;
  let chosenIds = [];

  const renderSelectedAndPreview = () => {
    if (!db) return;
    const evMap = new Map(db.events.map((e) => [e.id, e]));
    const chosenEvs = chosenIds.map((id) => evMap.get(id)).filter(Boolean);

    if (!chosenEvs.length) {
      selectedHost.innerHTML = '<p style="font-size:0.86rem;color:var(--ink-muted);margin:0;">Chưa gắn mốc nào. Chọn sự kiện ở danh sách bên trái để thêm vào trục.</p>';
      previewHost.innerHTML = '<p style="font-size:0.88rem;color:var(--ink-muted);margin:0;">Xem trước trực tiếp sẽ hiển thị khi bạn chọn ít nhất 1 sự kiện.</p>';
    } else {
      selectedHost.innerHTML = chosenEvs
        .map(
          (ev, idx) => `
        <div class="surface-panel" style="padding:8px 12px;display:flex;align-items:center;justify-content:space-between;gap:8px;">
          <span style="font-size:0.86rem;"><strong class="tabular-nums">${idx + 1}. [${ev.year}]</strong> ${esc(ev.title)}</span>
          <div class="toolbar-group">
            <button type="button" class="btn-gallery btn-ghost-gallery btn-sm-gallery" data-move-up="${idx}" ${idx === 0 ? 'disabled' : ''}>Lên</button>
            <button type="button" class="btn-gallery btn-ghost-gallery btn-sm-gallery" data-move-down="${idx}" ${idx === chosenEvs.length - 1 ? 'disabled' : ''}>Xuống</button>
            <button type="button" class="btn-gallery btn-danger-gallery btn-sm-gallery" data-rm-id="${esc(ev.id)}">Gỡ</button>
          </div>
        </div>
      `
        )
        .join('');

      selectedHost.querySelectorAll('[data-move-up]').forEach((b) => {
        b.addEventListener('click', () => {
          const i = Number(b.dataset.moveUp);
          [chosenIds[i - 1], chosenIds[i]] = [chosenIds[i], chosenIds[i - 1]];
          renderSelectedAndPreview();
        });
      });
      selectedHost.querySelectorAll('[data-move-down]').forEach((b) => {
        b.addEventListener('click', () => {
          const i = Number(b.dataset.moveDown);
          [chosenIds[i + 1], chosenIds[i]] = [chosenIds[i], chosenIds[i + 1]];
          renderSelectedAndPreview();
        });
      });
      selectedHost.querySelectorAll('[data-rm-id]').forEach((b) => {
        b.addEventListener('click', () => {
          chosenIds = chosenIds.filter((id) => id !== b.dataset.rmId);
          renderPool();
          renderSelectedAndPreview();
        });
      });

      previewHost.innerHTML = `
        <div class="timeline-rail" style="padding:28px 12px 12px;">
          <div class="timeline-track">
            <div class="timeline-axis-line" aria-hidden="true"></div>
            ${chosenEvs
              .map(
                (ev) => `
              <div class="timeline-card" style="width:220px;min-width:200px;cursor:default;">
                <div class="timeline-card-thumb">
                  <img src="${esc(resolveAsset(ev.image))}" alt="${esc(ev.title)}" width="320" height="200">
                  <span class="timeline-card-year-badge tabular-nums">${esc(ev.year)}</span>
                </div>
                <div class="timeline-card-body">
                  <strong style="font-size:0.9rem;">${esc(ev.title)}</strong>
                </div>
              </div>
            `
              )
              .join('')}
          </div>
        </div>
      `;
    }
  };

  const renderPool = () => {
    const activeEvs = (db.events || []).filter((e) => e.status !== 'archived').sort((a, b) => a.year - b.year);
    poolHost.innerHTML = activeEvs
      .map((ev) => {
        const picked = chosenIds.includes(ev.id);
        return `
          <label style="display:flex;align-items:center;gap:8px;padding:6px 8px;border-bottom:1px solid var(--border-hairline);font-size:0.86rem;cursor:pointer;">
            <input type="checkbox" data-pool-ev="${esc(ev.id)}" ${picked ? 'checked' : ''}>
            <span class="tabular-nums" style="font-weight:700;color:var(--accent-vermilion);">${ev.year}</span>
            <span>${esc(ev.title)}</span>
          </label>
        `;
      })
      .join('');

    poolHost.querySelectorAll('[data-pool-ev]').forEach((cb) => {
      cb.addEventListener('change', () => {
        const id = cb.dataset.poolEv;
        if (cb.checked && !chosenIds.includes(id)) chosenIds.push(id);
        if (!cb.checked) chosenIds = chosenIds.filter((x) => x !== id);
        renderSelectedAndPreview();
      });
    });
  };

  const renderTimelines = () => {
    const rows = db.timelines || [];
    listHost.innerHTML = rows
      .map(
        (tl) => `
      <article class="surface-panel panel-pad" style="display:flex;flex-wrap:wrap;justify-content:space-between;gap:12px;align-items:center;">
        <div style="flex:1;min-width:220px;">
          <div class="toolbar-group mb-1">
            <span class="chip ${tl.status === 'archived' ? 'chip-warning' : 'chip-success'}">${tl.status === 'archived' ? 'Đã lưu trữ' : 'Hoạt động'}</span>
            ${tl.isPublicPreview ? '<span class="chip chip-indigo">Công khai cho Khách</span>' : ''}
            <span class="chip tabular-nums">${(tl.eventIds || []).length} mốc</span>
          </div>
          <strong style="display:block;font-size:0.98rem;">${esc(tl.title)}</strong>
          <span style="font-size:0.82rem;color:var(--ink-muted);">${esc(tl.subtitle || '')}</span>
        </div>
        <div class="toolbar-group">
          <button type="button" class="btn-gallery btn-secondary-gallery btn-sm-gallery" data-edit-tl="${esc(tl.id)}">Chỉnh sửa</button>
          <button type="button" class="btn-gallery btn-ghost-gallery btn-sm-gallery" data-arch-tl="${esc(tl.id)}" data-cur="${tl.status || 'active'}">
            ${tl.status === 'archived' ? 'Khôi phục' : 'Lưu trữ'}
          </button>
        </div>
      </article>
    `
      )
      .join('');

    listHost.querySelectorAll('[data-edit-tl]').forEach((b) => {
      b.addEventListener('click', () => {
        const tl = db.timelines.find((t) => t.id === b.dataset.editTl);
        if (!tl) return;
        editingId = tl.id;
        document.getElementById('tlb-title').value = tl.title;
        document.getElementById('tlb-subtitle').value = tl.subtitle || '';
        periodSel.value = tl.periodId;
        document.getElementById('tlb-public').checked = Boolean(tl.isPublicPreview);
        chosenIds = [...(tl.eventIds || [])];
        renderPool();
        renderSelectedAndPreview();
        document.getElementById('tlb-title').focus();
      });
    });

    listHost.querySelectorAll('[data-arch-tl]').forEach((b) => {
      b.addEventListener('click', async () => {
        if (b.dataset.cur === 'archived') await restoreRecord('timelines', b.dataset.archTl);
        else await archiveRecord('timelines', b.dataset.archTl);
        showToast('Đã cập nhật trạng thái trục thời gian.', 'info');
        await refresh();
      });
    });
  };

  const refresh = async () => {
    db = await loadAllData();
    if (periodSel && !periodSel.options.length) {
      periodSel.innerHTML = db.periods.map((p) => `<option value="${esc(p.id)}">${esc(p.code)}: ${esc(p.name)}</option>`).join('');
    }
    renderTimelines();
    renderPool();
    renderSelectedAndPreview();
  };

  form?.addEventListener('submit', async (e) => {
    e.preventDefault();
    clearFormErrors(form);
    const titleEl = document.getElementById('tlb-title');
    if (titleEl.value.trim().length < 5) {
      setFieldError(titleEl, 'Tiêu đề trục thời gian cần tối thiểu 5 ký tự.');
      titleEl.focus();
      return;
    }
    if (chosenIds.length < 2) {
      showToast('Hãy chọn tối thiểu 2 mốc sự kiện cho trục thời gian.', 'warning');
      return;
    }
    const payload = {
      title: titleEl.value.trim(),
      subtitle: document.getElementById('tlb-subtitle').value.trim(),
      periodId: periodSel.value,
      scope: 'both',
      isPublicPreview: document.getElementById('tlb-public').checked,
      eventIds: [...chosenIds]
    };
    if (editingId) {
      await updateRecord('timelines', editingId, payload);
      showToast('Đã lưu cập nhật trục thời gian.', 'success');
    } else {
      await createRecord('timelines', payload);
      showToast('Đã dựng trục thời gian mới.', 'success');
    }
    editingId = null;
    chosenIds = [];
    form.reset();
    await refresh();
  });

  await refresh();
}

// ============================================================================
// 4. TEACHER CAUSALITY BUILDER (DAG CYCLE CHECK + LIVE SVG + AI-2)
// ============================================================================
function createsCycle(links, fromId, toId) {
  if (fromId === toId) return true;
  // Check if fromId is reachable starting from toId
  const adj = new Map();
  for (const l of links) {
    if (l.status === 'archived') continue;
    if (!adj.has(l.fromEventId)) adj.set(l.fromEventId, []);
    adj.get(l.fromEventId).push(l.toEventId);
  }
  const visited = new Set([toId]);
  const stack = [toId];
  while (stack.length) {
    const cur = stack.pop();
    if (cur === fromId) return true;
    for (const nxt of adj.get(cur) || []) {
      if (!visited.has(nxt)) {
        visited.add(nxt);
        stack.push(nxt);
      }
    }
  }
  return false;
}

export async function initTeacherCausalityBuild() {
  const user = enforceRole(['teacher', 'admin']);
  if (!user) return;
  bootPage({ activeKey: 'teacher-causality-build', role: 'teacher', hasSidebar: true });

  const fromSel = document.getElementById('cb-from');
  const toSel = document.getElementById('cb-to');
  const form = document.getElementById('cb-form');
  const listHost = document.getElementById('cb-links-table');
  const svgPreview = document.getElementById('cb-live-svg');
  const cycleAlert = document.getElementById('cb-cycle-alert');
  const ai2Btn = document.getElementById('cb-ai2-btn');
  const ai2SimErr = document.getElementById('cb-ai2-sim-err');
  const ai2Out = document.getElementById('cb-ai2-out');

  let db = null;

  const renderLinks = () => {
    const evMap = new Map(db.events.map((e) => [e.id, e]));
    const activeLinks = db.causalityLinks.filter((l) => l.status !== 'archived');

    // Live SVG mini preview of latest 6 active links
    const sample = activeLinks.slice(0, 6);
    if (svgPreview) {
      svgPreview.innerHTML = `
        <svg class="chart-svg" viewBox="0 0 640 ${Math.max(160, sample.length * 46 + 24)}" role="img" aria-label="Xem trước các liên kết nhân quả">
          ${sample
            .map((l, i) => {
              const a = evMap.get(l.fromEventId);
              const b = evMap.get(l.toEventId);
              const y = 26 + i * 44;
              return `
                <g transform="translate(0, ${y})">
                  <rect x="8" y="-14" width="210" height="30" rx="5" fill="var(--bg-subtle)" stroke="var(--brand-indigo)" />
                  <text x="16" y="5" fill="var(--ink-primary)" font-size="11" font-weight="600">${esc(`${a?.year || ''} ${(a?.title || '').slice(0, 22)}`)}</text>
                  <line x1="218" y1="1" x2="404" y2="1" stroke="var(--accent-vermilion)" stroke-width="2" />
                  <text x="311" y="-5" text-anchor="middle" fill="var(--accent-vermilion)" font-size="10.5" font-weight="600">${esc(l.label)}</text>
                  <rect x="408" y="-14" width="222" height="30" rx="5" fill="var(--bg-subtle)" stroke="var(--accent-vermilion)" />
                  <text x="416" y="5" fill="var(--ink-primary)" font-size="11" font-weight="600">${esc(`${b?.year || ''} ${(b?.title || '').slice(0, 24)}`)}</text>
                </g>
              `;
            })
            .join('')}
        </svg>
      `;
    }

    listHost.innerHTML = `
      <div class="table-scroll">
        <table class="data-table">
          <thead><tr><th>Nguyên nhân (A)</th><th>Nhãn quan hệ</th><th>Hệ quả (B)</th><th>Trạng thái</th><th>Thao tác</th></tr></thead>
          <tbody>
            ${db.causalityLinks
              .map((l) => {
                const a = evMap.get(l.fromEventId);
                const b = evMap.get(l.toEventId);
                const arch = l.status === 'archived';
                return `
                  <tr>
                    <td><strong>${a?.year}</strong> — ${esc(a?.title || l.fromEventId)}</td>
                    <td><span class="chip chip-vermilion">${esc(l.label)}</span></td>
                    <td><strong>${b?.year}</strong> — ${esc(b?.title || l.toEventId)}</td>
                    <td><span class="chip ${arch ? 'chip-warning' : 'chip-success'}">${arch ? 'Lưu trữ' : 'Hoạt động'}</span></td>
                    <td>
                      <button type="button" class="btn-gallery btn-ghost-gallery btn-sm-gallery" data-toggle-cl="${esc(l.id)}" data-cur="${arch ? 'archived' : 'active'}">
                        ${arch ? 'Khôi phục' : 'Lưu trữ'}
                      </button>
                    </td>
                  </tr>
                `;
              })
              .join('')}
          </tbody>
        </table>
      </div>
    `;

    listHost.querySelectorAll('[data-toggle-cl]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        if (btn.dataset.cur === 'archived') await restoreRecord('causalityLinks', btn.dataset.toggleCl);
        else await archiveRecord('causalityLinks', btn.dataset.toggleCl);
        showToast('Đã cập nhật trạng thái liên kết nhân quả.', 'info');
        await refresh();
      });
    });
  };

  const refresh = async () => {
    db = await loadAllData();
    const evs = db.events.filter((e) => e.status !== 'archived').sort((a, b) => a.year - b.year);
    const opts = evs.map((e) => `<option value="${esc(e.id)}">${e.year} — ${esc(e.title)}</option>`).join('');
    if (fromSel && !fromSel.options.length) fromSel.innerHTML = opts;
    if (toSel && !toSel.options.length) {
      toSel.innerHTML = opts;
      if (toSel.options.length > 1) toSel.selectedIndex = 1;
    }
    renderLinks();
  };

  form?.addEventListener('submit', async (e) => {
    e.preventDefault();
    clearFormErrors(form);
    if (cycleAlert) cycleAlert.hidden = true;

    const fromId = fromSel.value;
    const toId = toSel.value;
    const labelEl = document.getElementById('cb-label');
    const expEl = document.getElementById('cb-explanation');

    if (createsCycle(db.causalityLinks, fromId, toId)) {
      if (cycleAlert) {
        cycleAlert.hidden = false;
        cycleAlert.textContent = 'Phát hiện vòng lặp nhân quả (A → ... → A) hoặc nối cùng một sự kiện! Hệ thống tự động chặn để bảo toàn đồ thị lịch sử DAG.';
      }
      return;
    }
    if (labelEl.value.trim().length < 3) {
      setFieldError(labelEl, 'Nhập nhãn quan hệ (ví dụ: trực tiếp dẫn tới).');
      labelEl.focus();
      return;
    }
    if (expEl.value.trim().length < 10) {
      setFieldError(expEl, 'Giải thích căn cứ nhân quả cần ít nhất 10 ký tự.');
      expEl.focus();
      return;
    }

    await createRecord('causalityLinks', {
      fromEventId: fromId,
      toEventId: toId,
      type: document.getElementById('cb-type').value,
      label: labelEl.value.trim(),
      explanation: expEl.value.trim(),
      scope: 'both'
    });
    showToast('Đã thêm liên kết nhân – quả hợp lệ (0 vòng lặp).', 'success');
    labelEl.value = '';
    expEl.value = '';
    await refresh();
  });

  ai2Btn?.addEventListener('click', async () => {
    if (!db) return;
    ai2Out.innerHTML = '<div class="skeleton-line"></div>';
    const res = await runAiCausalityTracer({
      eventId: fromSel.value,
      events: db.events,
      links: db.causalityLinks,
      simulateError: Boolean(ai2SimErr?.checked)
    });
    if (!res.ok) {
      ai2Out.innerHTML = `<div role="alert" style="background:var(--status-danger-soft);color:var(--status-danger);padding:10px;border-radius:6px;font-size:0.85rem;">${esc(res.error)}</div>`;
      return;
    }
    if (!res.suggestions.length) {
      ai2Out.innerHTML = `<p style="font-size:0.85rem;margin:0;">${esc(res.explanation)} Chưa có gợi ý nối mới trong cửa sổ 25 năm.</p>`;
      return;
    }
    ai2Out.innerHTML = `
      <div style="background:var(--brand-indigo-soft);padding:12px;border-radius:6px;font-size:0.86rem;">
        <p class="mb-2"><strong>AI-2 đề xuất liên kết mới (${Math.round(res.confidence * 100)}%):</strong></p>
        ${res.suggestions
          .map(
            (s, i) => `
          <div style="margin-bottom:8px;">
            <strong>${esc(res.target.year)} → ${s.toYear}:</strong> <em>${esc(s.suggestedLabel)}</em> "${esc(s.toTitle)}"
            <button type="button" class="btn-gallery btn-primary-gallery btn-sm-gallery mt-1" data-use-sg="${i}">Điền vào biểu mẫu</button>
          </div>
        `
          )
          .join('')}
      </div>
    `;
    ai2Out.querySelectorAll('[data-use-sg]').forEach((b) => {
      b.addEventListener('click', () => {
        const sg = res.suggestions[Number(b.dataset.useSg)];
        fromSel.value = sg.fromEventId;
        toSel.value = sg.toEventId;
        document.getElementById('cb-label').value = sg.suggestedLabel;
        document.getElementById('cb-explanation').value = sg.reason;
        showToast('Đã điền gợi ý AI-2 vào biểu mẫu nối liên kết.', 'success');
      });
    });
  });

  await refresh();
}

// ============================================================================
// 5. TEACHER ASSIGNMENTS, GRADING & AI-3 QUIZ GENERATOR
// ============================================================================
export async function initTeacherAssignment() {
  const user = enforceRole(['teacher', 'admin']);
  if (!user) return;
  bootPage({ activeKey: 'teacher-assignment', role: 'teacher', hasSidebar: true });

  const gradeListEl = document.getElementById('ta-submissions-host');
  const asgForm = document.getElementById('ta-asg-form');
  const asgPeriodSel = document.getElementById('ta-asg-period');
  const asgListEl = document.getElementById('ta-asg-list');
  const ai3EventSel = document.getElementById('ai3-event-select');
  const ai3PartSel = document.getElementById('ai3-part-select');
  const ai3SimErr = document.getElementById('ai3-sim-err');
  const ai3RunBtn = document.getElementById('ai3-run-btn');
  const ai3Stage = document.getElementById('ai3-stage');

  let db = null;

  const renderGrading = () => {
    const uMap = new Map(db.users.map((u) => [u.id, u]));
    const aMap = new Map(db.assignments.map((a) => [a.id, a]));
    const subs = (db.submissions || []).filter((s) => s.status !== 'draft');

    if (!subs.length) {
      renderEmptyState(gradeListEl, { title: 'Chưa có bài nộp nào', description: 'Bài tự luận học sinh nộp sẽ xuất hiện tại đây để chấm điểm.' });
      return;
    }

    gradeListEl.innerHTML = subs
      .map((s) => {
        const st = uMap.get(s.userId);
        const asg = aMap.get(s.assignmentId);
        return `
          <article class="surface-panel panel-pad">
            <div class="toolbar-group mb-2" style="justify-content:space-between;">
              <div>
                <strong>${esc(st?.name || s.userId)} (${esc(st?.className || '')})</strong>
                <span style="font-size:0.82rem;color:var(--ink-muted);"> — ${esc(asg?.title || '')}</span>
              </div>
              <span class="chip ${s.status === 'graded' ? 'chip-success' : s.status === 'revision' ? 'chip-vermilion' : 'chip-warning'}">
                ${s.status === 'graded' ? `Đã chấm: ${s.score}/10` : s.status === 'revision' ? 'Cần bổ sung' : 'Chờ chấm'}
              </span>
            </div>
            <p style="font-size:0.9rem;background:var(--bg-subtle);padding:12px;border-radius:6px;margin-bottom:12px;">${esc(s.text)}</p>
            <form class="grade-sub-form" data-sub-id="${esc(s.id)}" style="display:grid;grid-template-columns:130px minmax(0,1fr) auto;gap:10px;align-items:end;">
              <div class="field-group mb-0">
                <label class="field-label" for="sc-${esc(s.id)}">Điểm (0–10)</label>
                <input class="field-control tabular-nums" id="sc-${esc(s.id)}" type="number" min="0" max="10" step="0.1" value="${s.score ?? ''}" required>
              </div>
              <div class="field-group mb-0">
                <label class="field-label" for="fb-${esc(s.id)}">Nhận xét chi tiết</label>
                <input class="field-control" id="fb-${esc(s.id)}" type="text" value="${esc(s.feedback || '')}" placeholder="Nhận xét về mốc sự kiện, lập luận nhân quả..." required>
              </div>
              <div class="toolbar-group">
                <button type="submit" class="btn-gallery btn-primary-gallery btn-sm-gallery" data-mode="graded">Lưu điểm</button>
                <button type="button" class="btn-gallery btn-secondary-gallery btn-sm-gallery" data-revise="${esc(s.id)}">Yêu cầu bổ sung</button>
              </div>
            </form>
          </article>
        `;
      })
      .join('');

    gradeListEl.querySelectorAll('.grade-sub-form').forEach((f) => {
      const id = f.dataset.subId;
      f.addEventListener('submit', async (e) => {
        e.preventDefault();
        const scoreVal = Number(document.getElementById(`sc-${id}`).value);
        const fbVal = document.getElementById(`fb-${id}`).value.trim();
        if (!Number.isFinite(scoreVal) || scoreVal < 0 || scoreVal > 10) {
          showToast('Điểm chấm phải nằm trong thang 0 đến 10.', 'danger');
          return;
        }
        await updateRecord('submissions', id, { score: scoreVal, feedback: fbVal, status: 'graded' });
        showToast(`Đã lưu điểm ${scoreVal}/10 và phản hồi cho học sinh.`, 'success');
        await refresh();
      });
      f.querySelector('[data-revise]')?.addEventListener('click', async () => {
        const fbVal = document.getElementById(`fb-${id}`).value.trim() || 'Cần bổ sung dẫn chứng mốc sự kiện và phân tích sâu hơn.';
        await updateRecord('submissions', id, { feedback: fbVal, status: 'revision' });
        showToast('Đã gửi yêu cầu bổ sung bài nộp cho học sinh.', 'info');
        await refresh();
      });
    });
  };

  const renderAssignments = () => {
    asgListEl.innerHTML = db.assignments
      .map(
        (a) => `
      <div class="surface-panel panel-pad" style="display:flex;flex-wrap:wrap;justify-content:space-between;gap:10px;align-items:center;">
        <div>
          <strong>${esc(a.title)}</strong>
          <div style="font-size:0.82rem;color:var(--ink-muted);" class="tabular-nums">Lớp ${esc(a.className)} — Hạn: ${formatDateVi(a.due)} — Tối thiểu ${a.minWords} từ</div>
        </div>
        <span class="chip ${a.status === 'archived' ? 'chip-warning' : 'chip-success'}">${a.status === 'archived' ? 'Lưu trữ' : 'Đang mở'}</span>
      </div>
    `
      )
      .join('');
  };

  const refresh = async () => {
    db = await loadAllData();
    if (asgPeriodSel && !asgPeriodSel.options.length) {
      asgPeriodSel.innerHTML = db.periods.map((p) => `<option value="${esc(p.id)}">${esc(p.code)}: ${esc(p.name)}</option>`).join('');
    }
    if (ai3EventSel && !ai3EventSel.options.length) {
      ai3EventSel.innerHTML = db.events
        .filter((e) => e.status !== 'archived')
        .sort((a, b) => a.year - b.year)
        .map((e) => `<option value="${esc(e.id)}">${e.year} — ${esc(e.title)}</option>`)
        .join('');
    }
    renderGrading();
    renderAssignments();
  };

  asgForm?.addEventListener('submit', async (e) => {
    e.preventDefault();
    clearFormErrors(asgForm);
    const titleEl = document.getElementById('ta-asg-title');
    const dueEl = document.getElementById('ta-asg-due');
    const instEl = document.getElementById('ta-asg-inst');
    if (titleEl.value.trim().length < 8) {
      setFieldError(titleEl, 'Tiêu đề bài tập cần tối thiểu 8 ký tự.');
      titleEl.focus();
      return;
    }
    if (!dueEl.value) {
      setFieldError(dueEl, 'Chọn hạn nộp bài.');
      dueEl.focus();
      return;
    }
    await createRecord('assignments', {
      teacherId: user.id,
      periodId: asgPeriodSel.value,
      className: document.getElementById('ta-asg-class').value,
      title: titleEl.value.trim(),
      due: dueEl.value,
      minWords: Number(document.getElementById('ta-asg-words').value) || 150,
      instructions: instEl.value.trim() || 'Vận dụng Trục thời gian và Sơ đồ nhân quả để phân tích sự kiện.'
    });
    showToast('Đã giao bài tập tự luận mới cho lớp.', 'success');
    asgForm.reset();
    await refresh();
  });

  // AI-3 Quiz Question Generator with Teacher Review / Edit / Approve
  ai3RunBtn?.addEventListener('click', async () => {
    if (!db) return;
    ai3Stage.innerHTML = '<div class="skeleton-line"></div>';
    const ev = db.events.find((x) => x.id === ai3EventSel.value);
    const pr = db.periods.find((x) => x.id === ev?.periodId);
    const res = await runAiQuizGenerator({
      event: ev,
      period: pr,
      part: ai3PartSel.value,
      simulateError: Boolean(ai3SimErr?.checked)
    });

    if (!res.ok) {
      ai3Stage.innerHTML = `
        <div role="alert" style="background:var(--status-danger-soft);color:var(--status-danger);padding:12px;border-radius:6px;font-size:0.86rem;">
          <strong>AI-3 chưa đạt ngưỡng duyệt đề:</strong> ${esc(res.error)}
          <div class="toolbar-group mt-2">
            <button type="button" class="btn-gallery btn-primary-gallery btn-sm-gallery" id="ai3-retry">Thử lại không lỗi</button>
            <button type="button" class="btn-gallery btn-ghost-gallery btn-sm-gallery" id="ai3-clear">Đóng</button>
          </div>
        </div>
      `;
      ai3Stage.querySelector('#ai3-retry')?.addEventListener('click', () => {
        if (ai3SimErr) ai3SimErr.checked = false;
        ai3RunBtn.click();
      });
      ai3Stage.querySelector('#ai3-clear')?.addEventListener('click', () => { ai3Stage.innerHTML = ''; });
      return;
    }

    const d = res.draft;
    ai3Stage.innerHTML = `
      <div class="surface-panel panel-pad" style="border-left:4px solid var(--brand-indigo);">
        <div class="toolbar-group mb-2" style="justify-content:space-between;">
          <span class="chip chip-indigo">Bản thảo AI-3 (Độ tin cậy ${Math.round(res.confidence * 100)}%)</span>
          <span class="chip chip-vermilion">Phần ${esc(d.part)}</span>
        </div>
        <p style="font-size:0.82rem;color:var(--ink-muted);margin-bottom:10px;"><strong>Giải thích căn cứ:</strong> ${esc(res.explanation)}</p>
        <div class="field-group">
          <label class="field-label" for="ai3-edit-q">Câu dẫn (Giáo viên có thể chỉnh sửa trước khi duyệt)</label>
          <textarea class="field-control" id="ai3-edit-q" rows="2">${esc(d.question)}</textarea>
        </div>
        ${
          d.part === 'I'
            ? `<ul style="margin:0 0 12px 18px;font-size:0.88rem;">
                 ${d.options.map((o, i) => `<li>${i === d.answer ? '<strong>[Đúng] </strong>' : ''}${esc(o)}</li>`).join('')}
               </ul>`
            : `<blockquote class="source-quote">${esc(d.passage)}</blockquote>
               <ul style="margin:0 0 12px 18px;font-size:0.86rem;">
                 ${d.statements.map((st) => `<li><strong>${st.key}) [${st.isTrue ? 'Đúng' : 'Sai'}]</strong> ${esc(st.text)}</li>`).join('')}
               </ul>`
        }
        <div class="toolbar-group">
          <button type="button" class="btn-gallery btn-primary-gallery btn-sm-gallery" id="ai3-approve">${icon('check')} Duyệt & Lưu vào ngân hàng đề</button>
          <button type="button" class="btn-gallery btn-ghost-gallery btn-sm-gallery" id="ai3-reject">Từ chối bản thảo</button>
        </div>
      </div>
    `;

    ai3Stage.querySelector('#ai3-approve').addEventListener('click', async () => {
      const editedQ = document.getElementById('ai3-edit-q').value.trim();
      await createRecord('quizQuestions', { ...d, question: editedQ || d.question, source: `Đề GV duyệt (AI-3) — ${user.name}` });
      showToast('Đã duyệt và thêm câu hỏi mới vào ngân hàng đề thi THPT.', 'success');
      ai3Stage.innerHTML = '<p class="mb-0" style="color:var(--status-success);font-weight:600;">Câu hỏi đã được lưu vào ngân hàng đề (quizQuestions).</p>';
    });
    ai3Stage.querySelector('#ai3-reject').addEventListener('click', () => {
      ai3Stage.innerHTML = '';
      showToast('Đã từ chối bản thảo AI-3.', 'info');
    });
  });

  await refresh();
}
