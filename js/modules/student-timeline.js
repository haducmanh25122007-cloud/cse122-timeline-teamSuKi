// Student Dashboard & Interactive Timeline + Museum Photo Gallery + AI-1

import { bootPage } from '../main.js';
import { loadAllData, resolveAsset, getBasePath } from '../api.js';
import { enforceRole, markEventRead, getPreferences } from '../auth.js';
import {
  esc,
  formatDateVi,
  openLightbox,
  showToast,
  renderLoadingState,
  renderEmptyState,
  renderErrorState
} from '../ui.js';
import { renderHorizontalBarChart, renderTrendLineChart } from './charts.js';
import { runAiEventSummarizer } from './ai-engine.js';
import { icon } from '../icons.js';

function scopeChip(scope) {
  if (scope === 'world') return '<span class="chip chip-indigo">Lịch sử Thế giới</span>';
  if (scope === 'both') return '<span class="chip chip-bronze">Thế giới & Việt Nam</span>';
  return '<span class="chip chip-vermilion">Lịch sử Việt Nam</span>';
}

export async function initStudentDashboard() {
  const user = enforceRole(['student', 'admin']);
  if (!user) return;
  bootPage({ activeKey: 'student-dashboard', role: 'student', hasSidebar: true });

  const kpiEl = document.getElementById('student-kpi-grid');
  const barChartEl = document.getElementById('student-period-chart');
  const trendChartEl = document.getElementById('student-score-chart');
  const tasksEl = document.getElementById('student-upcoming-tasks');
  const recentEl = document.getElementById('student-recommended-events');

  if (kpiEl) renderLoadingState(kpiEl, 'Đang tổng hợp tiến độ học tập...');

  try {
    const db = await loadAllData();
    const events = (db.events || []).filter((e) => e.status !== 'archived');
    const periods = (db.periods || []).filter((p) => p.status !== 'archived');
    const myResults = (db.quizResults || []).filter((r) => r.userId === user.id);
    const assignments = (db.assignments || []).filter((a) => a.status !== 'archived');
    const mySubs = (db.submissions || []).filter((s) => s.userId === user.id);

    const readSet = new Set(Array.isArray(user.readEventIds) ? user.readEventIds : []);
    const readCount = events.filter((e) => readSet.has(e.id)).length;
    const readPct = events.length ? Math.round((readCount / events.length) * 100) : 0;
    const avgScore = myResults.length
      ? (myResults.reduce((sum, r) => sum + Number(r.score || 0), 0) / myResults.length).toFixed(2)
      : '—';
    const gradedCount = mySubs.filter((s) => s.status === 'graded').length;

    if (kpiEl) {
      kpiEl.innerHTML = `
        <article class="surface-panel kpi-card">
          <div class="kpi-header"><span>Mốc lịch sử đã học</span>${icon('timeline')}</div>
          <span class="kpi-number tabular-nums">${readCount} / ${events.length}</span>
          <div class="progress-bar-track"><div class="progress-bar-fill" style="width:${readPct}%;"></div></div>
          <span class="kpi-trend">Hoàn thành ${readPct}% khung GDPT 2018</span>
        </article>
        <article class="surface-panel kpi-card">
          <div class="kpi-header"><span>Điểm trung bình TN THPT</span>${icon('quiz')}</div>
          <span class="kpi-number tabular-nums">${avgScore}</span>
          <span class="kpi-trend">${myResults.length} lượt luyện tập & thi thử</span>
        </article>
        <article class="surface-panel kpi-card">
          <div class="kpi-header"><span>Bài tự luận đã chấm</span>${icon('submission')}</div>
          <span class="kpi-number tabular-nums">${gradedCount} / ${assignments.length}</span>
          <span class="kpi-trend">${mySubs.filter((s) => s.status === 'pending').length} bài chờ giáo viên phản hồi</span>
        </article>
        <article class="surface-panel kpi-card">
          <div class="kpi-header"><span>Liên kết nhân – quả</span>${icon('causality')}</div>
          <span class="kpi-number tabular-nums">${(db.causalityLinks || []).filter((c) => c.status !== 'archived').length}</span>
          <span class="kpi-trend">Sẵn sàng truy vết trên sơ đồ SVG</span>
        </article>
      `;
    }

    if (barChartEl) {
      const tones = ['indigo', 'bronze', 'vermilion', 'success', 'indigo', 'bronze'];
      const items = periods.map((p, idx) => {
        const total = events.filter((e) => e.periodId === p.id).length;
        const done = events.filter((e) => e.periodId === p.id && readSet.has(e.id)).length;
        const pct = total ? Math.round((done / total) * 100) : 0;
        return {
          label: `${p.code}: ${p.name.slice(0, 42)}${p.name.length > 42 ? '…' : ''}`,
          value: pct,
          displayValue: `${done}/${total} mốc (${pct}%)`,
          tone: tones[idx % tones.length]
        };
      });
      renderHorizontalBarChart(barChartEl, items, { title: 'Tiến độ đọc sử liệu theo 6 chủ đề SGK' });
    }

    if (trendChartEl) {
      const pts = [...myResults]
        .sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt))
        .map((r, i) => ({ label: `Lần ${i + 1}`, value: Number(r.score || 0) }));
      renderTrendLineChart(trendChartEl, pts, { title: 'Xu hướng điểm thi thử TN THPT' });
    }

    if (tasksEl) {
      tasksEl.innerHTML = assignments
        .slice(0, 4)
        .map((a) => {
          const sub = mySubs.find((s) => s.assignmentId === a.id);
          const statusMap = {
            graded: { cls: 'chip-success', text: `Đã chấm: ${sub?.score}/10` },
            pending: { cls: 'chip-warning', text: 'Đã nộp — chờ chấm' },
            draft: { cls: 'chip-indigo', text: 'Đang lưu nháp' },
            revision: { cls: 'chip-vermilion', text: 'Cần bổ sung' }
          };
          const st = sub ? statusMap[sub.status] || { cls: '', text: sub.status } : { cls: '', text: 'Chưa nộp' };
          return `
            <article style="padding:12px 0;border-bottom:1px solid var(--border-hairline);display:flex;flex-wrap:wrap;justify-content:space-between;gap:10px;align-items:center;">
              <div style="min-width:200px;flex:1;">
                <strong style="display:block;font-size:0.93rem;">${esc(a.title)}</strong>
                <span style="font-size:0.8rem;color:var(--ink-muted);" class="tabular-nums">Hạn nộp: ${formatDateVi(a.due)} — Tối thiểu ${a.minWords} từ</span>
              </div>
              <div class="toolbar-group">
                <span class="chip ${st.cls}">${esc(st.text)}</span>
                <a href="${getBasePath()}pages/student-submission.html?asg=${encodeURIComponent(a.id)}" class="btn-gallery btn-secondary-gallery btn-sm-gallery">Mở bài</a>
              </div>
            </article>
          `;
        })
        .join('');
    }

    if (recentEl) {
      const unread = events.filter((e) => !readSet.has(e.id));
      const picks = (unread.length ? unread : events).slice(0, 3);
      recentEl.innerHTML = picks
        .map(
          (ev) => `
        <article class="museum-plate">
          <div class="museum-plate-media">
            <img src="${esc(resolveAsset(ev.image))}" alt="${esc(ev.title)}" width="640" height="400" loading="lazy">
          </div>
          <div class="museum-plate-body">
            <div class="toolbar-group">
              <span class="museum-plate-year tabular-nums">${esc(ev.dateLabel)}</span>
              ${scopeChip(ev.scope)}
            </div>
            <h3 style="font-size:1.06rem;margin-bottom:4px;">${esc(ev.title)}</h3>
            <p style="font-size:0.86rem;margin-bottom:12px;">${esc(ev.summary)}</p>
            <a href="${getBasePath()}pages/student-timeline.html?event=${encodeURIComponent(ev.id)}" class="btn-gallery btn-primary-gallery btn-sm-gallery mt-auto">Học mốc này</a>
          </div>
        </article>
      `
        )
        .join('');
    }
  } catch (err) {
    if (kpiEl) renderErrorState(kpiEl, { message: err.message, onRetry: initStudentDashboard });
  }
}

export async function initStudentTimeline() {
  const user = enforceRole(['student', 'teacher', 'admin']);
  if (!user) return;
  bootPage({ activeKey: 'student-timeline', role: user.role === 'teacher' ? 'teacher' : 'student', hasSidebar: true });

  const stageEl = document.getElementById('student-timeline-stage');
  const inspectorEl = document.getElementById('student-timeline-inspector');
  const galleryEl = document.getElementById('student-gallery-grid');
  const timelineSelect = document.getElementById('tl-select-timeline');
  const scopeSelect = document.getElementById('tl-select-scope');
  const periodSelect = document.getElementById('tl-select-period');
  const bookSelect = document.getElementById('tl-select-book');
  const searchInput = document.getElementById('tl-search-input');
  const zoomRange = document.getElementById('tl-zoom-range');
  const modeBtns = document.querySelectorAll('[data-view-mode]');
  const galleryFilterBar = document.getElementById('gallery-filter-bar');

  if (stageEl) renderLoadingState(stageEl, 'Đang dựng trục thời gian và phòng tranh tư liệu...');

  try {
    const db = await loadAllData();
    const periods = (db.periods || []).filter((p) => p.status !== 'archived');
    const timelines = (db.timelines || []).filter((t) => t.status !== 'archived');
    const allEvents = (db.events || []).filter((e) => e.status !== 'archived').sort((a, b) => a.year - b.year);

    if (timelineSelect) {
      timelineSelect.innerHTML = `<option value="all">Toàn bộ 25 mốc lịch sử</option>` +
        timelines.map((t) => `<option value="${esc(t.id)}">${esc(t.title)}</option>`).join('');
    }
    if (periodSelect) {
      periodSelect.innerHTML = `<option value="all">Tất cả 6 chủ đề GDPT 2018</option>` +
        periods.map((p) => `<option value="${esc(p.id)}">${esc(p.code)}: ${esc(p.name)}</option>`).join('');
    }
    const prefs = getPreferences();
    if (bookSelect && ['all', 'kntt', 'ctst', 'cd'].includes(prefs.textbook)) {
      bookSelect.value = prefs.textbook;
    }

    const params = new URLSearchParams(window.location.search);
    let selectedId = params.get('event') || allEvents[0]?.id;
    let viewMode = 'horizontal';
    let readSet = new Set(Array.isArray(user.readEventIds) ? user.readEventIds : []);
    let activeBookTab = prefs.textbook === 'all' ? 'kntt' : prefs.textbook;
    let galleryPeriod = 'all';

    // AI-1 State per selected event
    let aiState = { status: 'idle', data: null, error: '', simulateError: false, noteSaved: false };

    const getFiltered = () => {
      const tlId = timelineSelect ? timelineSelect.value : 'all';
      const sc = scopeSelect ? scopeSelect.value : 'all';
      const pr = periodSelect ? periodSelect.value : 'all';
      const q = (searchInput ? searchInput.value : '').trim().toLowerCase();

      let baseList = allEvents;
      if (tlId !== 'all') {
        const tl = timelines.find((t) => t.id === tlId);
        if (tl) {
          const map = new Map(allEvents.map((e) => [e.id, e]));
          baseList = tl.eventIds.map((id) => map.get(id)).filter(Boolean);
        }
      }
      return baseList.filter((ev) => {
        if (sc !== 'all' && ev.scope !== sc && ev.scope !== 'both') return false;
        if (pr !== 'all' && ev.periodId !== pr) return false;
        if (q && !`${ev.title} ${ev.year} ${ev.location} ${ev.summary} ${(ev.figures || []).join(' ')}`.toLowerCase().includes(q)) {
          return false;
        }
        return true;
      });
    };

    const renderAiBox = (ev) => {
      const steps = ['Nhập', 'Kiểm tra', 'Phân tích', 'Kết quả', 'Giải thích', 'Duyệt', 'Lưu'];
      const activeIdx =
        aiState.status === 'idle' ? 0
          : aiState.status === 'processing' ? 2
            : aiState.status === 'error' ? 3
              : aiState.noteSaved ? 6 : 5;

      return `
        <div class="ai-panel mt-4">
          <div class="toolbar-group" style="justify-content:space-between;">
            <strong style="display:inline-flex;align-items:center;gap:6px;font-size:0.95rem;">
              ${icon('spark')} AI-1: Trợ lý tóm tắt & định vị sự kiện
            </strong>
            <label style="display:inline-flex;align-items:center;gap:6px;font-size:0.78rem;color:var(--ink-muted);cursor:pointer;">
              <input type="checkbox" id="ai1-sim-error" ${aiState.simulateError ? 'checked' : ''}>
              Mô phỏng lỗi AI
            </label>
          </div>
          <div class="ai-steps" aria-label="Tiến trình 7 bước AI">
            ${steps
              .map((st, idx) => {
                let cls = 'ai-step-pill';
                if (aiState.status === 'error' && idx === 3) cls += ' is-error';
                else if (idx < activeIdx) cls += ' is-done';
                else if (idx === activeIdx && aiState.status !== 'idle') cls += ' is-active';
                return `<span class="${cls}">${st}</span>`;
              })
              .join('')}
          </div>

          ${
            aiState.status === 'idle'
              ? `<p style="font-size:0.86rem;margin-bottom:12px;">Nhấn phân tích để AI mô phỏng tóm tắt 3 ý trọng tâm ôn thi TN THPT và đối chiếu chủ đề cho "${esc(ev.title)}".</p>
                 <button type="button" class="btn-gallery btn-primary-gallery btn-sm-gallery" id="ai1-run-btn">${icon('spark')} Chạy AI-1 tóm tắt</button>`
              : aiState.status === 'processing'
                ? `<p style="font-size:0.86rem;" aria-live="polite">Đang kiểm tra đầu vào và đối chiếu khung 6 chủ đề GDPT 2018...</p><div class="skeleton-line"></div>`
                : aiState.status === 'error'
                  ? `<div role="alert" style="background:var(--status-danger-soft);color:var(--status-danger);padding:12px;border-radius:6px;font-size:0.86rem;margin-bottom:12px;">
                       <strong>Không chắc chắn / Lỗi mô phỏng:</strong> ${esc(aiState.error)}
                     </div>
                     <div class="toolbar-group">
                       <button type="button" class="btn-gallery btn-primary-gallery btn-sm-gallery" id="ai1-retry-btn">Thử lại</button>
                       <button type="button" class="btn-gallery btn-secondary-gallery btn-sm-gallery" id="ai1-manual-btn">Dùng ghi chú thủ công</button>
                       <button type="button" class="btn-gallery btn-ghost-gallery btn-sm-gallery" id="ai1-skip-btn">Bỏ qua</button>
                     </div>`
                  : `<div class="field-group mb-2">
                       <label class="field-label" for="ai1-editable-summary">Gợi ý tóm tắt (có thể chỉnh sửa trước khi lưu)</label>
                       <textarea class="field-control" id="ai1-editable-summary" rows="3">${esc(aiState.data.summaryText)}</textarea>
                     </div>
                     <p style="font-size:0.82rem;color:var(--ink-muted);margin-bottom:10px;">
                       <strong>Giải thích căn cứ (độ tin cậy ${Math.round(aiState.data.confidence * 100)}%):</strong> ${esc(aiState.data.explanation)}
                     </p>
                     <div class="toolbar-group">
                       <button type="button" class="btn-gallery btn-primary-gallery btn-sm-gallery" id="ai1-accept-btn">${icon('check')} Chấp nhận & Lưu ghi chú</button>
                       <button type="button" class="btn-gallery btn-ghost-gallery btn-sm-gallery" id="ai1-skip-btn">Từ chối</button>
                     </div>`
          }
        </div>
      `;
    };

    const renderInspector = (ev) => {
      if (!inspectorEl) return;
      if (!ev) {
        renderEmptyState(inspectorEl, { title: 'Chưa chọn mốc sự kiện', description: 'Chọn một mốc trên trục thời gian để xem hồ sơ tư liệu đầy đủ.' });
        return;
      }
      const period = periods.find((p) => p.id === ev.periodId);
      const isRead = readSet.has(ev.id);
      const savedNote = localStorage.getItem(`suki_note_${user.id}_${ev.id}`) || '';
      const bookFilter = bookSelect ? bookSelect.value : 'all';
      const effectiveTab = bookFilter !== 'all' ? bookFilter : activeBookTab;
      const books = {
        kntt: { name: 'Kết nối tri thức', ref: ev.textbookRefs?.kntt },
        ctst: { name: 'Chân trời sáng tạo', ref: ev.textbookRefs?.ctst },
        cd: { name: 'Cánh diều', ref: ev.textbookRefs?.cd }
      };

      inspectorEl.innerHTML = `
        <div class="surface-panel panel-pad">
          <figure class="mb-3" style="margin:0;">
            <div class="museum-plate-media" style="border-radius:6px;">
              <img src="${esc(resolveAsset(ev.image))}" alt="${esc(ev.title)}" width="1280" height="800">
            </div>
            <figcaption style="font-size:0.78rem;color:var(--ink-muted);margin-top:6px;">
              ${esc(ev.imageCaption)} (${esc(ev.imageSource)} — ${esc(ev.imageLicense)})
            </figcaption>
          </figure>

          <div class="toolbar-group mb-2" style="justify-content:space-between;">
            <div class="toolbar-group">
              <span class="chip chip-vermilion tabular-nums">${esc(ev.dateLabel)}</span>
              ${scopeChip(ev.scope)}
            </div>
            ${isRead ? '<span class="chip chip-success">Đã học</span>' : '<span class="chip">Chưa đánh dấu</span>'}
          </div>

          <h2 style="font-size:1.38rem;margin-bottom:6px;">${esc(ev.title)}</h2>
          <p style="font-size:0.84rem;color:var(--ink-muted);margin-bottom:12px;">
            Địa điểm: ${esc(ev.location)} — ${esc(period ? `${period.code}: ${period.name}` : '')}
          </p>

          <p class="mb-3">${esc(ev.detail)}</p>

          <div class="mb-3">
            <strong style="font-size:0.86rem;">Nhân vật / Lực lượng tiêu biểu:</strong>
            <div class="toolbar-group mt-1">
              ${(ev.figures || []).map((f) => `<span class="chip">${esc(f)}</span>`).join('')}
            </div>
          </div>

          <div class="mb-3">
            <strong style="font-size:0.86rem;">Ý nghĩa lịch sử:</strong>
            <p class="mt-1 mb-0" style="font-size:0.9rem;">${esc(ev.significance)}</p>
          </div>

          <blockquote class="source-quote">${esc(ev.primarySource)}</blockquote>

          <div class="tab-strip" role="tablist" aria-label="Đối chiếu 3 bộ sách giáo khoa">
            ${Object.entries(books)
              .map(
                ([k, v]) => `
              <button type="button" role="tab" aria-selected="${effectiveTab === k}" class="tab-btn${effectiveTab === k ? ' is-active' : ''}" data-sgk-tab="${k}">${esc(v.name)}</button>
            `
              )
              .join('')}
          </div>
          <p style="font-size:0.86rem;background:var(--bg-subtle);padding:10px 12px;border-radius:6px;margin-bottom:14px;">
            <strong>${esc(books[effectiveTab].name)}:</strong> ${esc(books[effectiveTab].ref || '')}
          </p>

          ${savedNote ? `<div style="background:var(--status-success-soft);padding:10px 12px;border-radius:6px;font-size:0.85rem;margin-bottom:14px;"><strong>Ghi chú ôn tập đã lưu:</strong> ${esc(savedNote)}</div>` : ''}

          <div class="toolbar-group">
            <button type="button" class="btn-gallery btn-primary-gallery btn-sm-gallery" id="tl-mark-read-btn" ${isRead ? 'disabled' : ''}>
              ${icon('check')} ${isRead ? 'Đã lưu tiến độ' : 'Đánh dấu đã học'}
            </button>
            <button type="button" class="btn-gallery btn-secondary-gallery btn-sm-gallery" id="tl-zoom-img-btn">
              ${icon('zoomIn')} Lightbox
            </button>
            <a href="${getBasePath()}pages/student-causality.html?event=${encodeURIComponent(ev.id)}" class="btn-gallery btn-secondary-gallery btn-sm-gallery">
              ${icon('causality')} Sơ đồ nhân quả
            </a>
          </div>

          ${renderAiBox(ev)}
        </div>
      `;

      inspectorEl.querySelectorAll('[data-sgk-tab]').forEach((btn) => {
        btn.addEventListener('click', () => {
          activeBookTab = btn.dataset.sgkTab;
          if (bookSelect && bookSelect.value !== 'all') bookSelect.value = 'all';
          renderInspector(ev);
        });
      });

      const markBtn = inspectorEl.querySelector('#tl-mark-read-btn');
      if (markBtn && !isRead) {
        markBtn.addEventListener('click', async () => {
          await markEventRead(ev.id);
          readSet.add(ev.id);
          showToast(`Đã ghi nhận hoàn thành mốc "${ev.title}".`, 'success');
          renderTimeline();
        });
      }

      inspectorEl.querySelector('#tl-zoom-img-btn').addEventListener('click', () => {
        openLightbox({
          src: ev.image,
          title: ev.title,
          caption: ev.imageCaption,
          year: ev.dateLabel,
          source: ev.imageSource,
          license: ev.imageLicense
        });
      });

      // AI-1 bindings
      const simCheck = inspectorEl.querySelector('#ai1-sim-error');
      if (simCheck) {
        simCheck.addEventListener('change', () => {
          aiState.simulateError = simCheck.checked;
        });
      }
      const runAi = async () => {
        aiState = { ...aiState, status: 'processing', error: '', noteSaved: false };
        renderInspector(ev);
        const res = await runAiEventSummarizer({
          title: ev.title,
          year: ev.year,
          detail: ev.detail,
          periods,
          simulateError: aiState.simulateError
        });
        if (!res.ok) {
          aiState = { ...aiState, status: 'error', error: res.error };
        } else {
          aiState = { ...aiState, status: 'result', data: res };
        }
        renderInspector(ev);
      };
      inspectorEl.querySelector('#ai1-run-btn')?.addEventListener('click', runAi);
      inspectorEl.querySelector('#ai1-retry-btn')?.addEventListener('click', () => {
        aiState.simulateError = false;
        runAi();
      });
      inspectorEl.querySelector('#ai1-manual-btn')?.addEventListener('click', () => {
        aiState = {
          ...aiState,
          status: 'result',
          simulateError: false,
          data: {
            confidence: 1,
            summaryText: `Ghi chú thủ công (${ev.year}): ${ev.significance}`,
            explanation: 'Chuyển sang chế độ soạn ghi chú thủ công theo yêu cầu người học.'
          }
        };
        renderInspector(ev);
      });
      inspectorEl.querySelector('#ai1-skip-btn')?.addEventListener('click', () => {
        aiState = { status: 'idle', data: null, error: '', simulateError: false, noteSaved: false };
        renderInspector(ev);
      });
      inspectorEl.querySelector('#ai1-accept-btn')?.addEventListener('click', () => {
        const text = inspectorEl.querySelector('#ai1-editable-summary')?.value.trim();
        if (text) {
          localStorage.setItem(`suki_note_${user.id}_${ev.id}`, text);
          aiState.noteSaved = true;
          showToast('Đã lưu ghi chú tóm tắt vào hồ sơ sự kiện.', 'success');
          renderInspector(ev);
        }
      });
    };

    const renderTimeline = () => {
      const list = getFiltered();
      const countEl = document.getElementById('tl-count-chip');
      if (countEl) countEl.textContent = `${list.length} mốc`;

      if (!list.length) {
        renderEmptyState(stageEl, {
          title: 'Không có mốc lịch sử khớp bộ lọc',
          description: 'Hãy thử đổi từ khóa hoặc chọn lại "Toàn bộ 25 mốc lịch sử".',
          actionLabel: 'Xóa bộ lọc',
          onAction: () => {
            if (timelineSelect) timelineSelect.value = 'all';
            if (scopeSelect) scopeSelect.value = 'all';
            if (periodSelect) periodSelect.value = 'all';
            if (searchInput) searchInput.value = '';
            renderTimeline();
          }
        });
        renderInspector(null);
        return;
      }

      if (!list.some((e) => e.id === selectedId)) selectedId = list[0].id;
      const curIdx = list.findIndex((e) => e.id === selectedId);
      const selectedEv = list[curIdx] || list[0];

      if (viewMode === 'vertical') {
        stageEl.innerHTML = `
          <div class="timeline-corridor-wrap">
            <div class="timeline-corridor-head">
              <strong style="font-size:0.88rem;">Chế độ Biên niên Dọc (${list[0].year} – ${list[list.length - 1].year})</strong>
              <span style="font-size:0.82rem;color:var(--ink-muted);">Mốc ${curIdx + 1}/${list.length}</span>
            </div>
            <div class="timeline-vertical">
              ${list
                .map(
                  (ev) => `
                <button type="button" class="timeline-vertical-item${ev.id === selectedEv.id ? ' is-selected' : ''}" data-select-ev="${esc(ev.id)}">
                  <div>
                    <span class="chip chip-vermilion tabular-nums">${esc(ev.year)}</span>
                    ${readSet.has(ev.id) ? '<span class="chip chip-success mt-1">Đã học</span>' : ''}
                  </div>
                  <div class="timeline-vertical-thumb">
                    <img src="${esc(resolveAsset(ev.image))}" alt="${esc(ev.title)}" width="320" height="200" loading="lazy">
                  </div>
                  <div>
                    <div class="toolbar-group mb-1">${scopeChip(ev.scope)}<span style="font-size:0.8rem;color:var(--ink-muted);">${esc(ev.location)}</span></div>
                    <h3 style="font-size:1.08rem;margin-bottom:4px;">${esc(ev.title)}</h3>
                    <p style="font-size:0.86rem;margin:0;">${esc(ev.summary)}</p>
                  </div>
                </button>
              `
                )
                .join('')}
            </div>
          </div>
        `;
      } else {
        stageEl.innerHTML = `
          <div class="timeline-corridor-wrap">
            <div class="timeline-corridor-head">
              <div class="toolbar-group">
                <button type="button" class="btn-gallery btn-secondary-gallery btn-sm-gallery" id="tl-prev-btn" ${curIdx <= 0 ? 'disabled' : ''}>${icon('chevronLeft')} Mốc trước</button>
                <button type="button" class="btn-gallery btn-secondary-gallery btn-sm-gallery" id="tl-next-btn" ${curIdx >= list.length - 1 ? 'disabled' : ''}>Mốc sau ${icon('chevronRight')}</button>
              </div>
              <span class="tabular-nums" style="font-size:0.84rem;color:var(--ink-muted);">Mốc ${curIdx + 1}/${list.length} (${list[0].year} – ${list[list.length - 1].year})</span>
            </div>
            <div class="timeline-rail" id="student-tl-rail">
              <div class="timeline-track">
                <div class="timeline-axis-line" aria-hidden="true"></div>
                ${list
                  .map(
                    (ev) => `
                  <button type="button" class="timeline-card${ev.id === selectedEv.id ? ' is-selected' : ''}" data-select-ev="${esc(ev.id)}">
                    <div class="timeline-card-thumb">
                      <img src="${esc(resolveAsset(ev.image))}" alt="${esc(ev.title)}" width="400" height="250" loading="lazy">
                      <span class="timeline-card-year-badge tabular-nums">${esc(ev.year)}</span>
                    </div>
                    <div class="timeline-card-body">
                      <div class="toolbar-group" style="justify-content:space-between;">
                        ${scopeChip(ev.scope)}
                        ${readSet.has(ev.id) ? '<span class="chip chip-success">Đã học</span>' : ''}
                      </div>
                      <h3 class="timeline-card-title">${esc(ev.title)}</h3>
                      <p class="timeline-card-summary">${esc(ev.summary)}</p>
                    </div>
                  </button>
                `
                  )
                  .join('')}
              </div>
            </div>
          </div>
        `;

        const rail = stageEl.querySelector('#student-tl-rail');
        if (zoomRange && rail) rail.style.setProperty('--timeline-zoom', zoomRange.value);

        stageEl.querySelector('#tl-prev-btn')?.addEventListener('click', () => {
          if (curIdx > 0) {
            selectedId = list[curIdx - 1].id;
            aiState = { status: 'idle', data: null, error: '', simulateError: false, noteSaved: false };
            renderTimeline();
          }
        });
        stageEl.querySelector('#tl-next-btn')?.addEventListener('click', () => {
          if (curIdx < list.length - 1) {
            selectedId = list[curIdx + 1].id;
            aiState = { status: 'idle', data: null, error: '', simulateError: false, noteSaved: false };
            renderTimeline();
          }
        });
      }

      stageEl.querySelectorAll('[data-select-ev]').forEach((btn) => {
        btn.addEventListener('click', () => {
          selectedId = btn.dataset.selectEv;
          aiState = { status: 'idle', data: null, error: '', simulateError: false, noteSaved: false };
          renderTimeline();
        });
      });

      renderInspector(selectedEv);
    };

    // Museum Photo Gallery (BTL-09 Way 4)
    const renderGallery = () => {
      if (!galleryEl) return;
      const items = galleryPeriod === 'all' ? allEvents : allEvents.filter((e) => e.periodId === galleryPeriod);
      galleryEl.innerHTML = items
        .map(
          (ev) => `
        <figure class="gallery-card">
          <button type="button" class="gallery-card-btn" data-gallery-open="${esc(ev.id)}" aria-label="Phóng to tư liệu: ${esc(ev.title)}">
            <img src="${esc(resolveAsset(ev.image))}" alt="${esc(ev.title)}" width="480" height="300" loading="lazy">
          </button>
          <figcaption class="gallery-card-meta">
            <div class="toolbar-group" style="justify-content:space-between;">
              <span class="museum-plate-year tabular-nums">${esc(ev.dateLabel)}</span>
              ${scopeChip(ev.scope)}
            </div>
            <strong style="font-size:0.93rem;color:var(--ink-primary);">${esc(ev.title)}</strong>
            <span style="font-size:0.8rem;color:var(--ink-muted);">${esc(ev.imageCaption)}</span>
            <span style="font-size:0.75rem;color:var(--ink-muted);">Nguồn: ${esc(ev.imageSource)} (${esc(ev.imageLicense)})</span>
          </figcaption>
        </figure>
      `
        )
        .join('');

      galleryEl.querySelectorAll('[data-gallery-open]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const ev = allEvents.find((e) => e.id === btn.dataset.galleryOpen);
          if (ev) {
            openLightbox({
              src: ev.image,
              title: ev.title,
              caption: ev.imageCaption,
              year: ev.dateLabel,
              source: ev.imageSource,
              license: ev.imageLicense
            });
          }
        });
      });
    };

    if (galleryFilterBar) {
      galleryFilterBar.innerHTML =
        `<button type="button" class="filter-chip is-active" data-gp="all">Tất cả 25 ảnh tư liệu</button>` +
        periods.map((p) => `<button type="button" class="filter-chip" data-gp="${esc(p.id)}">${esc(p.code)}</button>`).join('');
      galleryFilterBar.querySelectorAll('[data-gp]').forEach((btn) => {
        btn.addEventListener('click', () => {
          galleryPeriod = btn.dataset.gp;
          galleryFilterBar.querySelectorAll('[data-gp]').forEach((b) => b.classList.toggle('is-active', b === btn));
          renderGallery();
        });
      });
    }

    [timelineSelect, scopeSelect, periodSelect, bookSelect].forEach((el) => el && el.addEventListener('change', renderTimeline));
    if (searchInput) searchInput.addEventListener('input', renderTimeline);
    if (zoomRange) {
      zoomRange.addEventListener('input', () => {
        const rail = document.getElementById('student-tl-rail');
        if (rail) rail.style.setProperty('--timeline-zoom', zoomRange.value);
      });
    }
    modeBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        viewMode = btn.dataset.viewMode;
        modeBtns.forEach((b) => b.classList.toggle('is-active', b === btn));
        renderTimeline();
      });
    });

    renderTimeline();
    renderGallery();
  } catch (err) {
    if (stageEl) renderErrorState(stageEl, { message: err.message, onRetry: initStudentTimeline });
  }
}
