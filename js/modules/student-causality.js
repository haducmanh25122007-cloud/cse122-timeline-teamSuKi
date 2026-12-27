// Student Interactive SVG Causality Graph + Step-by-Step Chain Walkthrough + AI-2

import { bootPage } from '../main.js';
import { loadAllData, resolveAsset, getBasePath } from '../api.js';
import { enforceRole } from '../auth.js';
import { esc, renderLoadingState, renderEmptyState, renderErrorState, showToast } from '../ui.js';
import { runAiCausalityTracer } from './ai-engine.js';
import { icon } from '../icons.js';

const TYPE_META = {
  direct: { label: 'Nguyên nhân trực tiếp', stroke: 'var(--brand-indigo)', dash: '', width: 2.2 },
  turning: { label: 'Bước ngoặt quyết định', stroke: 'var(--accent-vermilion)', dash: '', width: 2.8 },
  context: { label: 'Bối cảnh / Tạo điều kiện', stroke: 'var(--brand-indigo)', dash: '7 4', width: 2 },
  longterm: { label: 'Hệ quả dài hạn', stroke: 'var(--accent-bronze)', dash: '2 4', width: 2.2 }
};

function computeLayout(events, links) {
  // Compute DAG depth layers via longest-path DP, tie-broken by chronological year
  const idSet = new Set(events.map((e) => e.id));
  const sorted = [...events].sort((a, b) => a.year - b.year || a.id.localeCompare(b.id));
  const depth = new Map(sorted.map((e) => [e.id, 0]));

  for (let iter = 0; iter < sorted.length; iter += 1) {
    let changed = false;
    for (const l of links) {
      if (!idSet.has(l.fromEventId) || !idSet.has(l.toEventId)) continue;
      const candidate = (depth.get(l.fromEventId) || 0) + 1;
      if (candidate > (depth.get(l.toEventId) || 0)) {
        depth.set(l.toEventId, candidate);
        changed = true;
      }
    }
    if (!changed) break;
  }

  const columns = new Map();
  for (const ev of sorted) {
    const col = depth.get(ev.id) || 0;
    if (!columns.has(col)) columns.set(col, []);
    columns.get(col).push(ev);
  }

  const nodeW = 204;
  const nodeH = 74;
  const colGap = 336;
  const rowGap = 104;
  const padX = 36;
  const padY = 40;

  const positions = new Map();
  const colKeys = [...columns.keys()].sort((a, b) => a - b);
  let maxRows = 1;
  colKeys.forEach((col, ci) => {
    const list = columns.get(col);
    maxRows = Math.max(maxRows, list.length);
    list.forEach((ev, ri) => {
      positions.set(ev.id, {
        x: padX + ci * colGap,
        y: padY + ri * rowGap,
        w: nodeW,
        h: nodeH
      });
    });
  });

  const width = Math.max(920, padX * 2 + colKeys.length * colGap);
  const height = Math.max(540, padY * 2 + maxRows * rowGap);
  return { positions, width, height };
}

function traceChain(targetId, links) {
  const upNodes = new Set();
  const downNodes = new Set();
  const activeEdges = new Set();

  const qUp = [targetId];
  while (qUp.length) {
    const cur = qUp.shift();
    for (const l of links) {
      if (l.toEventId === cur) {
        activeEdges.add(l.id);
        if (!upNodes.has(l.fromEventId)) {
          upNodes.add(l.fromEventId);
          qUp.push(l.fromEventId);
        }
      }
    }
  }

  const qDown = [targetId];
  while (qDown.length) {
    const cur = qDown.shift();
    for (const l of links) {
      if (l.fromEventId === cur) {
        activeEdges.add(l.id);
        if (!downNodes.has(l.toEventId)) {
          downNodes.add(l.toEventId);
          qDown.push(l.toEventId);
        }
      }
    }
  }

  const allNodes = new Set([targetId, ...upNodes, ...downNodes]);
  return { upNodes, downNodes, allNodes, activeEdges };
}

export async function initStudentCausality() {
  const user = enforceRole(['student', 'teacher', 'admin']);
  if (!user) return;
  bootPage({ activeKey: 'student-causality', role: user.role === 'teacher' ? 'teacher' : 'student', hasSidebar: true });

  const stageEl = document.getElementById('causality-canvas-wrap');
  const detailEl = document.getElementById('causality-inspector');
  const scopeSelect = document.getElementById('cs-scope-filter');
  const eventSelect = document.getElementById('cs-event-select');
  const zoomInBtn = document.getElementById('cs-zoom-in');
  const zoomOutBtn = document.getElementById('cs-zoom-out');
  const resetViewBtn = document.getElementById('cs-reset-view');
  const walkBtn = document.getElementById('cs-walkthrough-btn');

  if (stageEl) renderLoadingState(stageEl, 'Đang dựng đồ thị nhân quả SVG...');

  try {
    const db = await loadAllData();
    const allEvents = (db.events || []).filter((e) => e.status !== 'archived').sort((a, b) => a.year - b.year);
    const allLinks = (db.causalityLinks || []).filter((l) => l.status !== 'archived');

    const params = new URLSearchParams(window.location.search);
    let selectedId = params.get('event') || 'ev-17'; // Điện Biên Phủ 1954 default rich chain
    let zoom = 0.92;
    let panX = 0;
    let panY = 0;
    let walkTimer = null;
    let walkStepId = null;
    let aiState = { status: 'idle', data: null, error: '', simulateError: false, saved: false };

    const getVisibleGraph = () => {
      const sc = scopeSelect ? scopeSelect.value : 'all';
      const links = sc === 'all' ? allLinks : allLinks.filter((l) => l.scope === sc || l.scope === 'both');
      const usedIds = new Set();
      links.forEach((l) => {
        usedIds.add(l.fromEventId);
        usedIds.add(l.toEventId);
      });
      const events = allEvents.filter((e) => usedIds.has(e.id));
      return { events, links };
    };

    const stopWalkthrough = () => {
      if (walkTimer) {
        clearInterval(walkTimer);
        walkTimer = null;
      }
      walkStepId = null;
    };

    const renderAi2Box = (ev, events, links) => {
      const steps = ['Nhập', 'Kiểm tra', 'Phân tích', 'Kết quả', 'Giải thích', 'Duyệt', 'Lưu'];
      const idxNow =
        aiState.status === 'idle' ? 0
          : aiState.status === 'processing' ? 2
            : aiState.status === 'error' ? 3
              : aiState.saved ? 6 : 5;

      return `
        <div class="ai-panel mt-4">
          <div class="toolbar-group" style="justify-content:space-between;">
            <strong style="display:inline-flex;align-items:center;gap:6px;font-size:0.94rem;">
              ${icon('spark')} AI-2: Truy vết chuỗi nhân quả
            </strong>
            <label style="display:inline-flex;align-items:center;gap:6px;font-size:0.78rem;color:var(--ink-muted);cursor:pointer;">
              <input type="checkbox" id="ai2-sim-error" ${aiState.simulateError ? 'checked' : ''}>
              Mô phỏng lỗi AI
            </label>
          </div>
          <div class="ai-steps">
            ${steps
              .map((s, i) => {
                let c = 'ai-step-pill';
                if (aiState.status === 'error' && i === 3) c += ' is-error';
                else if (i < idxNow) c += ' is-done';
                else if (i === idxNow && aiState.status !== 'idle') c += ' is-active';
                return `<span class="${c}">${s}</span>`;
              })
              .join('')}
          </div>

          ${
            aiState.status === 'idle'
              ? `<p style="font-size:0.85rem;margin-bottom:12px;">Chạy AI-2 để phân tích toàn bộ nguyên nhân sâu xa, hệ quả nối tiếp và đề xuất liên kết lịch sử mở rộng quanh "${esc(ev.title)}".</p>
                 <button type="button" class="btn-gallery btn-primary-gallery btn-sm-gallery" id="ai2-run-btn">${icon('spark')} Chạy AI-2 truy vết</button>`
              : aiState.status === 'processing'
                ? `<p style="font-size:0.85rem;">Đang duyệt đồ thị DAG nhân – quả và tổng hợp căn cứ lịch sử...</p><div class="skeleton-line"></div>`
                : aiState.status === 'error'
                  ? `<div role="alert" style="background:var(--status-danger-soft);color:var(--status-danger);padding:12px;border-radius:6px;font-size:0.85rem;margin-bottom:12px;">
                       <strong>Cảnh báo độ tin cậy:</strong> ${esc(aiState.error)}
                     </div>
                     <div class="toolbar-group">
                       <button type="button" class="btn-gallery btn-primary-gallery btn-sm-gallery" id="ai2-retry-btn">Thử lại</button>
                       <button type="button" class="btn-gallery btn-ghost-gallery btn-sm-gallery" id="ai2-skip-btn">Bỏ qua / Xem thủ công</button>
                     </div>`
                  : `<p style="font-size:0.84rem;background:var(--bg-subtle);padding:10px 12px;border-radius:6px;margin-bottom:10px;">
                       <strong>Giải thích (${Math.round(aiState.data.confidence * 100)}%):</strong> ${esc(aiState.data.explanation)}
                     </p>
                     ${
                       aiState.data.suggestions.length
                         ? `<div style="font-size:0.84rem;margin-bottom:10px;">
                              <strong>Gợi ý liên kết mở rộng để tự nghiên cứu:</strong>
                              <ul style="margin:6px 0 0 18px;padding:0;">
                                ${aiState.data.suggestions.map((sg) => `<li>${esc(ev.year)} → ${esc(sg.toYear)}: <em>${esc(sg.suggestedLabel)}</em> "${esc(sg.toTitle)}"</li>`).join('')}
                              </ul>
                            </div>`
                         : ''
                     }
                     <div class="toolbar-group">
                       <button type="button" class="btn-gallery btn-primary-gallery btn-sm-gallery" id="ai2-save-btn">${icon('check')} Lưu tóm tắt chuỗi</button>
                       <button type="button" class="btn-gallery btn-ghost-gallery btn-sm-gallery" id="ai2-skip-btn">Đóng kết quả</button>
                     </div>`
          }
        </div>
      `;
    };

    const renderAll = () => {
      const { events, links } = getVisibleGraph();
      if (!events.length) {
        renderEmptyState(stageEl, { title: 'Chưa có liên kết nhân quả trong phạm vi này', description: 'Hãy chọn "Tất cả phạm vi" để xem toàn bộ đồ thị.' });
        return;
      }

      if (eventSelect) {
        eventSelect.innerHTML = events
          .map((e) => `<option value="${esc(e.id)}" ${e.id === selectedId ? 'selected' : ''}>${e.year} — ${esc(e.title)}</option>`)
          .join('');
      }

      if (!events.some((e) => e.id === selectedId)) selectedId = events[0].id;
      const activeEv = events.find((e) => e.id === selectedId) || events[0];
      const chain = traceChain(activeEv.id, links);
      const { positions, width, height } = computeLayout(events, links);

      // Build SVG edges
      const edgesSvg = links
        .map((l) => {
          const a = positions.get(l.fromEventId);
          const b = positions.get(l.toEventId);
          if (!a || !b) return '';
          const x1 = a.x + a.w;
          const y1 = a.y + a.h / 2;
          const x2 = b.x;
          const y2 = b.y + b.h / 2;
          const dx = Math.max(48, Math.abs(x2 - x1) * 0.45);
          const d = `M ${x1} ${y1} C ${x1 + dx} ${y1}, ${x2 - dx} ${y2}, ${x2} ${y2}`;
          const meta = TYPE_META[l.type] || TYPE_META.direct;
          const inChain = chain.activeEdges.has(l.id);
          const cls = `graph-edge ${inChain ? 'is-highlight' : 'is-dimmed'}`;
          const marker = inChain ? 'url(#arrow-active)' : 'url(#arrow-muted)';
          const midX = (x1 + x2) / 2;
          const midY = (y1 + y2) / 2 - 6;
          return `
            <g>
              <path class="${cls}" d="${d}" stroke="${inChain ? 'var(--accent-vermilion)' : meta.stroke}" stroke-dasharray="${meta.dash}" stroke-width="${inChain ? 3 : meta.width}" marker-end="${marker}">
                <title>${esc(l.label)}: ${esc(l.explanation)}</title>
              </path>
              ${
                inChain
                  ? `<text x="${midX}" y="${midY}" text-anchor="middle" fill="var(--ink-primary)" font-size="10" font-weight="600" font-family="var(--font-sans)">${esc(l.label.length > 22 ? `${l.label.slice(0, 21)}…` : l.label)}</text>`
                  : ''
              }
            </g>
          `;
        })
        .join('');

      // Build SVG nodes
      const nodesSvg = events
        .map((ev) => {
          const p = positions.get(ev.id);
          const isFocus = walkStepId ? ev.id === walkStepId : ev.id === activeEv.id;
          const inChain = chain.allNodes.has(ev.id);
          const cls = `graph-node ${isFocus ? 'is-active' : inChain ? 'is-chain' : 'is-dimmed'}`;
          const stripeColor = ev.scope === 'world' ? 'var(--brand-indigo)' : ev.scope === 'both' ? 'var(--accent-bronze)' : 'var(--accent-vermilion)';
          const shortTitle = ev.title.length > 26 ? `${ev.title.slice(0, 25)}…` : ev.title;
          const roleTag = ev.id === activeEv.id ? 'Đang chọn' : chain.upNodes.has(ev.id) ? 'Nguyên nhân' : chain.downNodes.has(ev.id) ? 'Hệ quả' : '';
          return `
            <g class="${cls}" data-node-id="${esc(ev.id)}" tabindex="0" role="button" aria-label="${esc(ev.year)} — ${esc(ev.title)}" transform="translate(${p.x}, ${p.y})">
              <rect class="graph-node-rect" width="${p.w}" height="${p.h}" />
              <rect x="0" y="0" width="6" height="${p.h}" rx="3" fill="${stripeColor}" />
              <text x="16" y="23" fill="${stripeColor}" font-family="var(--font-display)" font-size="13.5" font-weight="700">${esc(ev.year)}</text>
              ${roleTag ? `<text x="${p.w - 10}" y="22" text-anchor="end" fill="var(--ink-muted)" font-family="var(--font-sans)" font-size="10" font-weight="600">${esc(roleTag)}</text>` : ''}
              <text x="16" y="45" fill="var(--ink-primary)" font-family="var(--font-sans)" font-size="11.5" font-weight="600">${esc(shortTitle)}</text>
              <text x="16" y="62" fill="var(--ink-muted)" font-family="var(--font-sans)" font-size="10">${esc(ev.location.slice(0, 28))}</text>
            </g>
          `;
        })
        .join('');

      const scaledW = Math.round(width * zoom);
      const scaledH = Math.round(height * zoom);

      stageEl.innerHTML = `
        <div class="causality-stage">
          <div class="causality-scroll-pane" id="causality-scroll-pane" aria-label="Vùng cuộn và kéo sơ đồ nhân quả">
            <svg class="causality-svg" id="causality-svg" width="${scaledW}" height="${scaledH}" viewBox="0 0 ${width} ${height}" role="img" aria-label="Sơ đồ nhân quả lịch sử tương tác">
              <defs>
                <marker id="arrow-muted" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                  <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--border-strong)" />
                </marker>
                <marker id="arrow-active" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
                  <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--accent-vermilion)" />
                </marker>
              </defs>
              <g id="svg-viewport">
                ${edgesSvg}
                ${nodesSvg}
              </g>
            </svg>
          </div>
          <div class="graph-legend" aria-label="Chú giải loại liên kết">
            <span class="legend-swatch"><span class="legend-line"></span>Nguyên nhân trực tiếp</span>
            <span class="legend-swatch"><span class="legend-line legend-line-vermilion"></span>Bước ngoặt quyết định</span>
            <span class="legend-swatch"><span class="legend-line legend-line-dashed"></span>Bối cảnh / Tạo điều kiện</span>
            <span class="legend-swatch"><span class="legend-line legend-line-dotted"></span>Hệ quả dài hạn</span>
          </div>
        </div>
      `;

      // Drag-to-scroll & auto-center on active node inside crisp 1:1 readable SVG pane
      const pane = stageEl.querySelector('#causality-scroll-pane');
      const focusPos = positions.get(walkStepId || activeEv.id);
      if (pane && focusPos) {
        const targetX = Math.max(0, focusPos.x * zoom - pane.clientWidth / 2 + (focusPos.w * zoom) / 2);
        const targetY = Math.max(0, focusPos.y * zoom - pane.clientHeight / 2 + (focusPos.h * zoom) / 2);
        pane.scrollLeft = panX || targetX;
        pane.scrollTop = panY || targetY;
      }

      let dragging = false;
      let sx = 0;
      let sy = 0;
      let startSL = 0;
      let startST = 0;
      pane?.addEventListener('mousedown', (e) => {
        if (e.target.closest('[data-node-id]')) return;
        dragging = true;
        sx = e.clientX;
        sy = e.clientY;
        startSL = pane.scrollLeft;
        startST = pane.scrollTop;
      });
      window.addEventListener('mouseup', () => { dragging = false; });
      pane?.addEventListener('mousemove', (e) => {
        if (!dragging) return;
        pane.scrollLeft = startSL - (e.clientX - sx);
        pane.scrollTop = startST - (e.clientY - sy);
        panX = pane.scrollLeft;
        panY = pane.scrollTop;
      });

      stageEl.querySelectorAll('[data-node-id]').forEach((node) => {
        const pick = () => {
          stopWalkthrough();
          selectedId = node.dataset.nodeId;
          panX = 0;
          panY = 0;
          aiState = { status: 'idle', data: null, error: '', simulateError: false, saved: false };
          renderAll();
        };
        node.addEventListener('click', pick);
        node.addEventListener('keydown', (e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            pick();
          }
        });
      });

      // Inspector panel
      const incoming = links.filter((l) => l.toEventId === activeEv.id);
      const outgoing = links.filter((l) => l.fromEventId === activeEv.id);
      const evMap = new Map(allEvents.map((e) => [e.id, e]));

      detailEl.innerHTML = `
        <div class="surface-panel panel-pad">
          <div class="museum-plate-media mb-3" style="border-radius:6px;">
            <img src="${esc(resolveAsset(activeEv.image))}" alt="${esc(activeEv.title)}" width="640" height="400">
          </div>
          <div class="toolbar-group mb-2">
            <span class="chip chip-vermilion tabular-nums">${esc(activeEv.dateLabel)}</span>
            <span class="chip chip-indigo">${chain.upNodes.size} nguyên nhân · ${chain.downNodes.size} hệ quả</span>
          </div>
          <h2 style="font-size:1.28rem;margin-bottom:6px;">${esc(activeEv.title)}</h2>
          <p style="font-size:0.88rem;margin-bottom:14px;">${esc(activeEv.summary)}</p>

          <div class="mb-3">
            <strong style="font-size:0.85rem;color:var(--brand-indigo);">Nguyên nhân trực tiếp dẫn tới mốc này (${incoming.length}):</strong>
            ${
              incoming.length
                ? `<ul style="margin:6px 0 0 18px;padding:0;font-size:0.85rem;display:grid;gap:6px;">
                     ${incoming
                       .map((l) => {
                         const src = evMap.get(l.fromEventId);
                         return `<li><button type="button" class="btn-ghost-gallery" style="padding:0;min-height:auto;text-align:left;color:var(--brand-indigo);font-weight:600;" data-jump-node="${esc(l.fromEventId)}">${esc(src?.year)} — ${esc(src?.title)}</button>: ${esc(l.explanation)}</li>`;
                       })
                       .join('')}
                   </ul>`
                : '<p class="mb-0 mt-1" style="font-size:0.84rem;color:var(--ink-muted);">Đây là mốc khởi nguồn trong phạm vi đang lọc.</p>'
            }
          </div>

          <div class="mb-3">
            <strong style="font-size:0.85rem;color:var(--accent-vermilion);">Hệ quả trực tiếp từ mốc này (${outgoing.length}):</strong>
            ${
              outgoing.length
                ? `<ul style="margin:6px 0 0 18px;padding:0;font-size:0.85rem;display:grid;gap:6px;">
                     ${outgoing
                       .map((l) => {
                         const dst = evMap.get(l.toEventId);
                         return `<li><button type="button" class="btn-ghost-gallery" style="padding:0;min-height:auto;text-align:left;color:var(--accent-vermilion);font-weight:600;" data-jump-node="${esc(l.toEventId)}">${esc(dst?.year)} — ${esc(dst?.title)}</button>: ${esc(l.explanation)}</li>`;
                       })
                       .join('')}
                   </ul>`
                : '<p class="mb-0 mt-1" style="font-size:0.84rem;color:var(--ink-muted);">Đây là mốc kết quả gần nhất trong chuỗi hiện tại.</p>'
            }
          </div>

          <a href="${getBasePath()}pages/student-timeline.html?event=${encodeURIComponent(activeEv.id)}" class="btn-gallery btn-secondary-gallery btn-sm-gallery" style="width:100%;">
            ${icon('timeline')} Mở chi tiết mốc trên Trục thời gian
          </a>

          ${renderAi2Box(activeEv, events, links)}
        </div>
      `;

      detailEl.querySelectorAll('[data-jump-node]').forEach((b) => {
        b.addEventListener('click', () => {
          stopWalkthrough();
          selectedId = b.dataset.jumpNode;
          aiState = { status: 'idle', data: null, error: '', simulateError: false, saved: false };
          renderAll();
        });
      });

      // AI-2 handlers
      const simEl = detailEl.querySelector('#ai2-sim-error');
      if (simEl) simEl.addEventListener('change', () => { aiState.simulateError = simEl.checked; });

      const runAi2 = async () => {
        aiState = { ...aiState, status: 'processing', error: '', saved: false };
        renderAll();
        const res = await runAiCausalityTracer({
          eventId: activeEv.id,
          events: allEvents,
          links: allLinks,
          simulateError: aiState.simulateError
        });
        if (!res.ok) aiState = { ...aiState, status: 'error', error: res.error };
        else aiState = { ...aiState, status: 'result', data: res };
        renderAll();
      };
      detailEl.querySelector('#ai2-run-btn')?.addEventListener('click', runAi2);
      detailEl.querySelector('#ai2-retry-btn')?.addEventListener('click', () => {
        aiState.simulateError = false;
        runAi2();
      });
      detailEl.querySelector('#ai2-skip-btn')?.addEventListener('click', () => {
        aiState = { status: 'idle', data: null, error: '', simulateError: false, saved: false };
        renderAll();
      });
      detailEl.querySelector('#ai2-save-btn')?.addEventListener('click', () => {
        aiState.saved = true;
        showToast('Đã lưu tóm tắt chuỗi nhân quả vào sổ tay ôn tập.', 'success');
        renderAll();
      });
    };

    scopeSelect?.addEventListener('change', () => { stopWalkthrough(); renderAll(); });
    eventSelect?.addEventListener('change', () => {
      stopWalkthrough();
      selectedId = eventSelect.value;
      aiState = { status: 'idle', data: null, error: '', simulateError: false, saved: false };
      renderAll();
    });
    zoomInBtn?.addEventListener('click', () => { zoom = Math.min(1.5, Number((zoom + 0.14).toFixed(2))); renderAll(); });
    zoomOutBtn?.addEventListener('click', () => { zoom = Math.max(0.55, Number((zoom - 0.14).toFixed(2))); renderAll(); });
    resetViewBtn?.addEventListener('click', () => { zoom = 0.92; panX = 0; panY = 0; renderAll(); });

    walkBtn?.addEventListener('click', () => {
      if (walkTimer) {
        stopWalkthrough();
        renderAll();
        showToast('Đã dừng chế độ truy vết từng bước.', 'info');
        return;
      }
      const { events, links } = getVisibleGraph();
      const chain = traceChain(selectedId, links);
      const seq = events.filter((e) => chain.allNodes.has(e.id)).sort((a, b) => a.year - b.year);
      if (seq.length < 2) {
        showToast('Mốc hiện tại chưa có chuỗi nhiều bước để chạy mô phỏng.', 'warning');
        return;
      }
      let idx = 0;
      walkStepId = seq[0].id;
      renderAll();
      showToast(`Bắt đầu truy vết chuỗi ${seq.length} mốc từ năm ${seq[0].year}.`, 'info');
      walkTimer = setInterval(() => {
        idx += 1;
        if (idx >= seq.length) {
          stopWalkthrough();
          renderAll();
          showToast('Đã hoàn thành truy vết toàn bộ chuỗi nhân – quả.', 'success');
          return;
        }
        walkStepId = seq[idx].id;
        renderAll();
      }, 1500);
    });

    renderAll();
  } catch (err) {
    if (stageEl) renderErrorState(stageEl, { message: err.message, onRetry: initStudentCausality });
  }
}
