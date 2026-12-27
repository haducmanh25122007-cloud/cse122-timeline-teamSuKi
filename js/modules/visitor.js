// Visitor Pages Logic: index.html (Interactive Chronicle Stage) & visitor-preview.html

import { bootPage } from '../main.js';
import { loadAllData, resolveAsset, getBasePath } from '../api.js';
import { quickLogin, getHomeForRole, getPreferences } from '../auth.js';
import { esc, openLightbox, renderLoadingState, renderErrorState, renderEmptyState, showToast } from '../ui.js';
import { icon } from '../icons.js';

const HERO_EVENT_IDS = ['ev-01', 'ev-14', 'ev-17', 'ev-04', 'ev-21', 'ev-06'];

function scopeBadge(scope) {
  if (scope === 'world') return '<span class="chip chip-indigo">Lịch sử Thế giới</span>';
  if (scope === 'both') return '<span class="chip chip-bronze">Thế giới & Việt Nam</span>';
  return '<span class="chip chip-vermilion">Lịch sử Việt Nam</span>';
}

export async function initHomePage() {
  bootPage({ activeKey: 'home', hasSidebar: false });

  const stageEl = document.getElementById('hero-chronicle-stage');
  const periodsEl = document.getElementById('home-periods-grid');
  const galleryPreviewEl = document.getElementById('home-gallery-spread');
  const scopeFilterBar = document.getElementById('home-scope-filters');

  if (stageEl) renderLoadingState(stageEl, 'Đang mở phòng trưng bày niên biểu...');

  try {
    const db = await loadAllData();
    const events = (db.events || []).filter((e) => e.status !== 'archived');
    const periods = (db.periods || []).filter((p) => p.status !== 'archived');
    const questions = (db.quizQuestions || []).filter((q) => q.status !== 'archived');

    // Update live counts
    const cEvents = document.getElementById('stat-events-count');
    const cPeriods = document.getElementById('stat-periods-count');
    const cQuiz = document.getElementById('stat-quiz-count');
    if (cEvents) cEvents.textContent = String(events.length);
    if (cPeriods) cPeriods.textContent = String(periods.length);
    if (cQuiz) cQuiz.textContent = String(questions.length);

    // 1. Hero Interactive Chronicle Vitrine
    const featured = HERO_EVENT_IDS.map((id) => events.find((e) => e.id === id)).filter(Boolean);
    const slides = featured.length ? featured : events.slice(0, 6);
    let activeIdx = 0;
    let paused = getPreferences().motion === 'reduced' || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let timer = null;

    const renderStage = () => {
      if (!stageEl || !slides.length) return;
      const ev = slides[activeIdx];
      stageEl.innerHTML = `
        <div class="chronicle-stage">
          <div class="chronicle-viewport">
            <img src="${esc(resolveAsset(ev.image))}" alt="${esc(ev.title)}" width="1280" height="800">
            <div class="chronicle-scrim">
              <div class="chronicle-top-bar">
                <span class="chronicle-year-plaque tabular-nums">${esc(ev.dateLabel)}</span>
                <div class="toolbar-group">
                  <span class="chronicle-scope-tag">${ev.scope === 'world' ? 'Lịch sử Thế giới' : ev.scope === 'both' ? 'Thế giới & Việt Nam' : 'Lịch sử Việt Nam'}</span>
                  <button type="button" class="btn-icon" id="hero-zoom-btn" aria-label="Phóng to ảnh tư liệu" style="background:rgba(11,19,32,0.72);color:#fff;border-color:rgba(255,255,255,0.28);">
                    ${icon('zoomIn')}
                  </button>
                  <button type="button" class="btn-icon" id="hero-pause-btn" aria-label="${paused ? 'Tiếp tục trình chiếu' : 'Tạm dừng trình chiếu'}" aria-pressed="${paused}" style="background:rgba(11,19,32,0.72);color:#fff;border-color:rgba(255,255,255,0.28);">
                    ${paused ? icon('play') : icon('clock')}
                  </button>
                </div>
              </div>
              <div class="chronicle-caption-block">
                <h2 class="chronicle-caption-title">${esc(ev.title)}</h2>
                <p class="chronicle-caption-desc">${esc(ev.summary)}</p>
                <div class="toolbar-group">
                  <a href="${getBasePath()}pages/visitor-preview.html?event=${encodeURIComponent(ev.id)}" class="btn-gallery btn-vermilion btn-sm-gallery">
                    Xem mốc này trên Trục mẫu
                  </a>
                  <span style="font-size:0.78rem;color:rgba(241,245,249,0.78);">Nguồn: ${esc(ev.imageSource)}</span>
                </div>
              </div>
            </div>
          </div>
          <div class="chronicle-dial" role="tablist" aria-label="Chọn mốc lịch sử nổi bật">
            ${slides
              .map(
                (item, idx) => `
              <button type="button" role="tab" aria-selected="${idx === activeIdx}" class="chronicle-dial-btn${idx === activeIdx ? ' is-active' : ''}" data-slide="${idx}">
                <span class="chronicle-dial-year tabular-nums">${esc(item.year)}</span>
                <span class="chronicle-dial-label">${esc(item.location)}</span>
              </button>
            `
              )
              .join('')}
          </div>
        </div>
      `;

      stageEl.querySelectorAll('[data-slide]').forEach((btn) => {
        btn.addEventListener('click', () => {
          activeIdx = Number(btn.dataset.slide);
          paused = true;
          clearInterval(timer);
          renderStage();
        });
      });

      stageEl.querySelector('#hero-zoom-btn').addEventListener('click', () => {
        openLightbox({
          src: ev.image,
          title: ev.title,
          caption: ev.imageCaption,
          year: ev.dateLabel,
          source: ev.imageSource,
          license: ev.imageLicense
        });
      });

      stageEl.querySelector('#hero-pause-btn').addEventListener('click', () => {
        paused = !paused;
        if (paused) clearInterval(timer);
        else startAuto();
        renderStage();
      });
    };

    const startAuto = () => {
      clearInterval(timer);
      if (paused || slides.length < 2) return;
      timer = setInterval(() => {
        activeIdx = (activeIdx + 1) % slides.length;
        renderStage();
      }, 6500);
    };

    renderStage();
    startAuto();

    // 2. Curatorial Spread (World + Vietnam highlight plates)
    if (galleryPreviewEl) {
      const featureEv = events.find((e) => e.id === 'ev-13') || events[0];
      const sideEvs = ['ev-02', 'ev-19', 'ev-24'].map((id) => events.find((e) => e.id === id)).filter(Boolean);
      if (featureEv) {
        galleryPreviewEl.innerHTML = `
          <article class="spread-feature museum-plate">
            <div class="museum-plate-media">
              <img src="${esc(resolveAsset(featureEv.image))}" alt="${esc(featureEv.title)}" width="1280" height="778" loading="lazy">
            </div>
            <div class="museum-plate-body">
              <div class="toolbar-group">
                <span class="museum-plate-year tabular-nums">${esc(featureEv.dateLabel)}</span>
                ${scopeBadge(featureEv.scope)}
              </div>
              <h3 class="mb-2">${esc(featureEv.title)}</h3>
              <p class="prose-measure mb-3">${esc(featureEv.detail)}</p>
              <blockquote class="source-quote">${esc(featureEv.primarySource)}</blockquote>
              <div class="toolbar-group mt-auto">
                <a href="${getBasePath()}pages/visitor-preview.html?event=${encodeURIComponent(featureEv.id)}" class="btn-gallery btn-primary-gallery btn-sm-gallery">Mở hồ sơ sự kiện</a>
                <button type="button" class="btn-gallery btn-secondary-gallery btn-sm-gallery" data-lb-id="${esc(featureEv.id)}">${icon('zoomIn')} Xem ảnh gốc</button>
              </div>
            </div>
          </article>
          <div class="spread-rail">
            ${sideEvs
              .map(
                (ev) => `
              <article class="surface-panel panel-pad" style="display:grid;grid-template-columns:136px minmax(0,1fr);gap:16px;align-items:center;">
                <div style="aspect-ratio:4/3;border-radius:6px;overflow:hidden;background:var(--bg-subtle);">
                  <img src="${esc(resolveAsset(ev.image))}" alt="${esc(ev.title)}" width="400" height="300" loading="lazy" style="width:100%;height:100%;object-fit:cover;">
                </div>
                <div>
                  <div class="toolbar-group mb-1">
                    <span class="museum-plate-year tabular-nums">${esc(ev.year)}</span>
                    ${scopeBadge(ev.scope)}
                  </div>
                  <h3 style="font-size:1.02rem;margin-bottom:6px;">${esc(ev.title)}</h3>
                  <p style="font-size:0.86rem;margin-bottom:8px;">${esc(ev.summary)}</p>
                  <a href="${getBasePath()}pages/visitor-preview.html?event=${encodeURIComponent(ev.id)}" style="font-size:0.84rem;font-weight:600;">Xem trên trục thời gian</a>
                </div>
              </article>
            `
              )
              .join('')}
          </div>
        `;
        const lbBtn = galleryPreviewEl.querySelector('[data-lb-id]');
        if (lbBtn) {
          lbBtn.addEventListener('click', () => {
            openLightbox({
              src: featureEv.image,
              title: featureEv.title,
              caption: featureEv.imageCaption,
              year: featureEv.dateLabel,
              source: featureEv.imageSource,
              license: featureEv.imageLicense
            });
          });
        }
      }
    }

    // 3. 6 GDPT 2018 Periods x 3 Textbooks Matrix
    let activeScope = 'all';
    const renderPeriods = () => {
      if (!periodsEl) return;
      const filtered = activeScope === 'all' ? periods : periods.filter((p) => p.scope === activeScope || (activeScope === 'world' && p.scope === 'both') || (activeScope === 'vietnam' && p.scope === 'both'));
      if (!filtered.length) {
        renderEmptyState(periodsEl, { title: 'Không có chủ đề phù hợp', description: 'Chọn lại phạm vi để xem toàn bộ 6 chủ đề.' });
        return;
      }
      periodsEl.innerHTML = filtered
        .map((p) => {
          const evCount = events.filter((e) => e.periodId === p.id).length;
          const qCount = questions.filter((q) => q.periodId === p.id).length;
          return `
            <article class="surface-panel panel-pad" style="display:flex;flex-direction:column;gap:12px;">
              <div class="toolbar-group" style="justify-content:space-between;">
                <span class="chip chip-bronze tabular-nums">${esc(p.code)} (${p.startYear}–${p.endYear})</span>
                ${scopeBadge(p.scope)}
              </div>
              <h3 class="mb-0">${esc(p.name)}</h3>
              <p class="mb-2" style="font-size:0.9rem;">${esc(p.description)}</p>
              <div style="font-size:0.82rem;background:var(--bg-subtle);padding:10px 12px;border-radius:6px;display:grid;gap:4px;">
                <div><strong>KNTT:</strong> ${esc(p.textbooks?.kntt || '')}</div>
                <div><strong>CTST:</strong> ${esc(p.textbooks?.ctst || '')}</div>
                <div><strong>Cánh diều:</strong> ${esc(p.textbooks?.cd || '')}</div>
              </div>
              <div class="toolbar-group mt-auto" style="justify-content:space-between;padding-top:8px;border-top:1px solid var(--border-hairline);font-size:0.84rem;color:var(--ink-muted);">
                <span class="tabular-nums">${evCount} sự kiện / ${qCount} câu hỏi</span>
                <a href="${getBasePath()}pages/visitor-preview.html?period=${encodeURIComponent(p.id)}" style="font-weight:600;">Khám phá chủ đề</a>
              </div>
            </article>
          `;
        })
        .join('');
    };

    if (scopeFilterBar) {
      scopeFilterBar.querySelectorAll('[data-scope]').forEach((btn) => {
        btn.addEventListener('click', () => {
          activeScope = btn.dataset.scope;
          scopeFilterBar.querySelectorAll('[data-scope]').forEach((b) => b.classList.toggle('is-active', b === btn));
          renderPeriods();
        });
      });
    }
    renderPeriods();

    // 4. Quick role portal buttons on landing page
    document.querySelectorAll('[data-quick-role]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const role = btn.dataset.quickRole;
        await quickLogin(role);
        window.location.href = getHomeForRole(role);
      });
    });
  } catch (err) {
    if (stageEl) renderErrorState(stageEl, { message: err.message, onRetry: () => initHomePage() });
  }
}

export async function initVisitorPreviewPage() {
  bootPage({ activeKey: 'visitor-preview', hasSidebar: false });

  const trackWrap = document.getElementById('preview-timeline-container');
  const inspectorEl = document.getElementById('preview-inspector');
  const scopeSelect = document.getElementById('preview-scope-filter');
  const periodSelect = document.getElementById('preview-period-filter');
  const searchInput = document.getElementById('preview-search');
  const zoomRange = document.getElementById('preview-zoom');
  const miniQuizEl = document.getElementById('preview-mini-quiz');

  if (trackWrap) renderLoadingState(trackWrap, 'Đang tải trục thời gian công khai...');

  try {
    const db = await loadAllData();
    const periods = (db.periods || []).filter((p) => p.status !== 'archived');
    const allEvents = (db.events || []).filter((e) => e.status !== 'archived').sort((a, b) => a.year - b.year);
    const questions = (db.quizQuestions || []).filter((q) => q.part === 'I' && q.status !== 'archived');

    // Fill period dropdown
    if (periodSelect) {
      periodSelect.innerHTML = `<option value="all">Tất cả 6 chủ đề GDPT 2018</option>` +
        periods.map((p) => `<option value="${esc(p.id)}">${esc(p.code)}: ${esc(p.name)}</option>`).join('');
    }

    const params = new URLSearchParams(window.location.search);
    if (params.get('period') && periodSelect) periodSelect.value = params.get('period');

    let selectedId = params.get('event') || (allEvents[3]?.id || allEvents[0]?.id);
    let activeBookTab = 'kntt';

    const getFilteredEvents = () => {
      const sc = scopeSelect ? scopeSelect.value : 'all';
      const pr = periodSelect ? periodSelect.value : 'all';
      const q = (searchInput ? searchInput.value : '').trim().toLowerCase();
      return allEvents.filter((ev) => {
        if (sc !== 'all' && ev.scope !== sc && ev.scope !== 'both') return false;
        if (pr !== 'all' && ev.periodId !== pr) return false;
        if (q && !`${ev.title} ${ev.year} ${ev.location} ${ev.summary}`.toLowerCase().includes(q)) return false;
        return true;
      });
    };

    const renderInspector = (ev) => {
      if (!inspectorEl) return;
      if (!ev) {
        renderEmptyState(inspectorEl, { title: 'Chọn một mốc sự kiện', description: 'Nhấn vào bất kỳ thẻ niên đại nào trên trục để đọc hồ sơ chi tiết và đối chiếu 3 bộ SGK.' });
        return;
      }
      const period = periods.find((p) => p.id === ev.periodId);
      const bookMap = {
        kntt: { label: 'Kết nối tri thức', text: ev.textbookRefs?.kntt },
        ctst: { label: 'Chân trời sáng tạo', text: ev.textbookRefs?.ctst },
        cd: { label: 'Cánh diều', text: ev.textbookRefs?.cd }
      };

      inspectorEl.innerHTML = `
        <div class="surface-panel panel-pad">
          <div class="museum-plate-media mb-4" style="border-radius:6px;">
            <img src="${esc(resolveAsset(ev.image))}" alt="${esc(ev.title)}" width="1280" height="800">
          </div>
          <div class="toolbar-group mb-2">
            <span class="chip chip-vermilion tabular-nums">${esc(ev.dateLabel)}</span>
            ${scopeBadge(ev.scope)}
          </div>
          <h2 style="font-size:1.4rem;margin-bottom:8px;">${esc(ev.title)}</h2>
          <p style="font-size:0.86rem;color:var(--ink-muted);margin-bottom:12px;">Địa điểm: ${esc(ev.location)} — ${esc(period ? period.name : '')}</p>
          <p class="mb-3">${esc(ev.detail)}</p>
          <div class="mb-3">
            <strong style="font-size:0.86rem;">Ý nghĩa lịch sử:</strong>
            <p class="mb-0 mt-1" style="font-size:0.9rem;">${esc(ev.significance)}</p>
          </div>
          <blockquote class="source-quote">${esc(ev.primarySource)}</blockquote>

          <div class="tab-strip" role="tablist" aria-label="Đối chiếu 3 bộ sách giáo khoa">
            ${Object.entries(bookMap)
              .map(
                ([k, v]) => `
              <button type="button" role="tab" aria-selected="${activeBookTab === k}" class="tab-btn${activeBookTab === k ? ' is-active' : ''}" data-book-tab="${k}">${esc(v.label)}</button>
            `
              )
              .join('')}
          </div>
          <p style="font-size:0.88rem;background:var(--bg-subtle);padding:10px 12px;border-radius:6px;margin-bottom:16px;">
            <strong>Vị trí bài học (${esc(bookMap[activeBookTab].label)}):</strong> ${esc(bookMap[activeBookTab].text || 'Đang cập nhật')}
          </p>

          <div class="toolbar-group">
            <button type="button" class="btn-gallery btn-secondary-gallery btn-sm-gallery" id="preview-open-lb">${icon('zoomIn')} Phóng to tư liệu</button>
            <a href="${getBasePath()}pages/register.html" class="btn-gallery btn-primary-gallery btn-sm-gallery">Đăng ký học đầy đủ</a>
          </div>
        </div>
      `;

      inspectorEl.querySelectorAll('[data-book-tab]').forEach((btn) => {
        btn.addEventListener('click', () => {
          activeBookTab = btn.dataset.bookTab;
          renderInspector(ev);
        });
      });
      inspectorEl.querySelector('#preview-open-lb').addEventListener('click', () => {
        openLightbox({
          src: ev.image,
          title: ev.title,
          caption: ev.imageCaption,
          year: ev.dateLabel,
          source: ev.imageSource,
          license: ev.imageLicense
        });
      });
    };

    const renderTimeline = () => {
      const list = getFilteredEvents();
      const countBadge = document.getElementById('preview-result-count');
      if (countBadge) countBadge.textContent = `${list.length} mốc hiển thị`;

      if (!list.length) {
        renderEmptyState(trackWrap, {
          title: 'Không tìm thấy mốc sự kiện nào',
          description: 'Hãy xóa bớt từ khóa hoặc chọn "Tất cả" để xem đầy đủ trục thời gian công khai.',
          actionLabel: 'Đặt lại bộ lọc',
          onAction: () => {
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
      const selectedEv = list.find((e) => e.id === selectedId) || list[0];

      trackWrap.innerHTML = `
        <div class="timeline-corridor-wrap">
          <div class="timeline-corridor-head">
            <span style="font-size:0.86rem;font-weight:600;">Kéo ngang hoặc nhấn vào từng thẻ mốc để đọc hồ sơ chi tiết</span>
            <span class="tabular-nums" style="font-size:0.82rem;color:var(--ink-muted);">${list[0].year} – ${list[list.length - 1].year}</span>
          </div>
          <div class="timeline-rail" id="preview-rail">
            <div class="timeline-track">
              <div class="timeline-axis-line" aria-hidden="true"></div>
              ${list
                .map(
                  (ev) => `
                <button type="button" class="timeline-card${ev.id === selectedEv.id ? ' is-selected' : ''}" data-ev-id="${esc(ev.id)}">
                  <div class="timeline-card-thumb">
                    <img src="${esc(resolveAsset(ev.image))}" alt="${esc(ev.title)}" width="400" height="250" loading="lazy">
                    <span class="timeline-card-year-badge tabular-nums">${esc(ev.year)}</span>
                  </div>
                  <div class="timeline-card-body">
                    ${scopeBadge(ev.scope)}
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

      const rail = trackWrap.querySelector('#preview-rail');
      if (zoomRange) {
        rail.style.setProperty('--timeline-zoom', zoomRange.value);
      }
      // Drag-to-scroll support
      let dragging = false;
      let startX = 0;
      let scrollStart = 0;
      rail.addEventListener('mousedown', (e) => {
        dragging = true;
        startX = e.pageX - rail.offsetLeft;
        scrollStart = rail.scrollLeft;
      });
      window.addEventListener('mouseup', () => { dragging = false; });
      rail.addEventListener('mousemove', (e) => {
        if (!dragging) return;
        e.preventDefault();
        const x = e.pageX - rail.offsetLeft;
        rail.scrollLeft = scrollStart - (x - startX);
      });

      trackWrap.querySelectorAll('[data-ev-id]').forEach((card) => {
        card.addEventListener('click', () => {
          selectedId = card.dataset.evId;
          trackWrap.querySelectorAll('[data-ev-id]').forEach((c) => c.classList.toggle('is-selected', c.dataset.evId === selectedId));
          const ev = list.find((item) => item.id === selectedId);
          renderInspector(ev);
        });
      });

      renderInspector(selectedEv);
    };

    [scopeSelect, periodSelect].forEach((el) => el && el.addEventListener('change', renderTimeline));
    if (searchInput) searchInput.addEventListener('input', renderTimeline);
    if (zoomRange) {
      zoomRange.addEventListener('input', () => {
        const rail = document.getElementById('preview-rail');
        if (rail) rail.style.setProperty('--timeline-zoom', zoomRange.value);
      });
    }
    renderTimeline();

    // 5-Question Public THPT Mini-Quiz Sampler
    if (miniQuizEl && questions.length) {
      const sample = questions.slice(0, 5);
      const answers = {};
      let submitted = false;

      const renderMiniQuiz = () => {
        const letters = ['A', 'B', 'C', 'D'];
        let correctCount = 0;
        if (submitted) {
          sample.forEach((q) => {
            if (answers[q.id] === q.answer) correctCount += 1;
          });
        }
        miniQuizEl.innerHTML = `
          <div style="display:grid;gap:16px;">
            ${sample
              .map(
                (q, idx) => `
              <article class="surface-panel panel-pad">
                <div class="toolbar-group mb-2" style="justify-content:space-between;">
                  <span class="chip chip-indigo">Câu ${idx + 1} / ${sample.length}</span>
                  <span style="font-size:0.8rem;color:var(--ink-muted);">${esc(q.source)}</span>
                </div>
                <p style="font-weight:600;color:var(--ink-primary);margin-bottom:10px;">${esc(q.question)}</p>
                <div class="quiz-option-list" style="margin-top:0;">
                  ${q.options
                    .map((opt, oi) => {
                      let cls = 'quiz-option';
                      if (submitted) {
                        if (oi === q.answer) cls += ' is-correct';
                        else if (answers[q.id] === oi) cls += ' is-wrong';
                      } else if (answers[q.id] === oi) {
                        cls += ' is-selected';
                      }
                      return `
                        <button type="button" class="${cls}" data-mq="${esc(q.id)}" data-oi="${oi}" ${submitted ? 'disabled' : ''}>
                          <span class="quiz-option-letter">${letters[oi]}</span>
                          <span>${esc(opt)}</span>
                        </button>
                      `;
                    })
                    .join('')}
                </div>
                ${
                  submitted
                    ? `<p class="mt-3 mb-0" style="font-size:0.88rem;background:var(--bg-subtle);padding:10px 12px;border-radius:6px;"><strong>Giải thích:</strong> ${esc(q.explanation)}</p>`
                    : ''
                }
              </article>
            `
              )
              .join('')}
          </div>
          <div class="toolbar-group mt-4" style="justify-content:space-between;">
            ${
              submitted
                ? `<div class="toolbar-group"><span class="chip chip-success tabular-nums">Kết quả thử sức: ${correctCount} / ${sample.length} câu đúng</span><button type="button" class="btn-gallery btn-secondary-gallery btn-sm-gallery" id="mq-reset">Làm lại</button><a href="${getBasePath()}pages/login.html" class="btn-gallery btn-primary-gallery btn-sm-gallery">Đăng nhập để thi đủ 60 câu TN THPT</a></div>`
                : `<button type="button" class="btn-gallery btn-primary-gallery" id="mq-submit">${icon('check')} Chấm điểm 5 câu thử sức</button>`
            }
          </div>
        `;

        miniQuizEl.querySelectorAll('[data-mq]').forEach((btn) => {
          btn.addEventListener('click', () => {
            answers[btn.dataset.mq] = Number(btn.dataset.oi);
            renderMiniQuiz();
          });
        });
        const subBtn = miniQuizEl.querySelector('#mq-submit');
        if (subBtn) {
          subBtn.addEventListener('click', () => {
            submitted = true;
            renderMiniQuiz();
            showToast('Đã chấm điểm 5 câu đề thi thử THPT.', 'success');
          });
        }
        const resetBtn = miniQuizEl.querySelector('#mq-reset');
        if (resetBtn) {
          resetBtn.addEventListener('click', () => {
            Object.keys(answers).forEach((k) => delete answers[k]);
            submitted = false;
            renderMiniQuiz();
          });
        }
      };
      renderMiniQuiz();
    }
  } catch (err) {
    const countBadge = document.getElementById('preview-result-count');
    if (countBadge) countBadge.textContent = 'Lỗi tải dữ liệu';
    if (inspectorEl) inspectorEl.innerHTML = '';
    if (trackWrap) {
      trackWrap.style.gridColumn = '1 / -1';
      renderErrorState(trackWrap, { message: err.message, onRetry: () => { trackWrap.style.gridColumn = ''; initVisitorPreviewPage(); } });
    }
  }
}
