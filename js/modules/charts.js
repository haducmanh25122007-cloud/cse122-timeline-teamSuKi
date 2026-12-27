// Accessible SVG Chart Renderers (labels + values + semantic color + tabular numbers)

import { esc } from '../ui.js';

export function renderHorizontalBarChart(container, items, { title = 'Biểu đồ tiến độ', maxVal = 100, unit = '%' } = {}) {
  if (!container) return;
  if (!items || items.length === 0) {
    container.innerHTML = '<p class="mb-0">Chưa có dữ liệu biểu đồ.</p>';
    return;
  }

  const rowH = 44;
  const padTop = 12;
  const width = 560;
  const height = padTop + items.length * rowH + 8;

  const bars = items
    .map((item, idx) => {
      const y = padTop + idx * rowH;
      const pct = Math.max(0, Math.min(100, Math.round((item.value / maxVal) * 100)));
      const barW = Math.max(4, Math.round((pct / 100) * 340));
      const fill = item.tone === 'vermilion'
        ? 'var(--accent-vermilion)'
        : item.tone === 'bronze'
          ? 'var(--accent-bronze)'
          : item.tone === 'success'
            ? 'var(--status-success)'
            : 'var(--brand-indigo)';
      return `
        <g transform="translate(0, ${y})">
          <text x="0" y="13" fill="var(--ink-primary)" font-size="12.5" font-weight="600" font-family="var(--font-sans)">${esc(item.label)}</text>
          <text x="${width}" y="13" text-anchor="end" fill="var(--ink-secondary)" font-size="12.5" font-weight="600" font-family="var(--font-sans)">${esc(item.displayValue ?? `${item.value}${unit}`)}</text>
          <rect x="0" y="20" width="${width}" height="10" rx="5" fill="var(--bg-subtle)" />
          <rect x="0" y="20" width="${Math.round((barW / 340) * width)}" height="10" rx="5" fill="${fill}" />
        </g>
      `;
    })
    .join('');

  container.innerHTML = `
    <svg class="chart-svg" viewBox="0 0 ${width} ${height}" role="img" aria-label="${esc(title)}">
      <title>${esc(title)}</title>
      ${bars}
    </svg>
  `;
}

export function renderTrendLineChart(container, points, { title = 'Xu hướng điểm thi thử', maxVal = 10 } = {}) {
  if (!container) return;
  if (!points || points.length === 0) {
    container.innerHTML = '<p class="mb-0">Chưa có lịch sử điểm để vẽ xu hướng.</p>';
    return;
  }

  const W = 540;
  const H = 210;
  const padL = 36;
  const padR = 20;
  const padT = 20;
  const padB = 34;
  const innerW = W - padL - padR;
  const innerH = H - padT - padB;

  const coords = points.map((pt, i) => {
    const x = points.length === 1 ? padL + innerW / 2 : padL + (i / (points.length - 1)) * innerW;
    const y = padT + innerH - (Math.max(0, Math.min(maxVal, pt.value)) / maxVal) * innerH;
    return { ...pt, x: Math.round(x), y: Math.round(y) };
  });

  const polyline = coords.map((c) => `${c.x},${c.y}`).join(' ');
  const gridLevels = [0, 2.5, 5, 7.5, 10];

  const gridSvg = gridLevels
    .map((lv) => {
      const y = Math.round(padT + innerH - (lv / maxVal) * innerH);
      return `
        <line x1="${padL}" y1="${y}" x2="${W - padR}" y2="${y}" stroke="var(--border-hairline)" stroke-dasharray="${lv === 0 ? '' : '3 3'}" />
        <text x="${padL - 8}" y="${y + 4}" text-anchor="end" fill="var(--ink-muted)" font-size="11" font-family="var(--font-sans)">${lv}</text>
      `;
    })
    .join('');

  const dotsSvg = coords
    .map(
      (c) => `
      <g>
        <circle cx="${c.x}" cy="${c.y}" r="5" fill="var(--bg-surface)" stroke="var(--accent-vermilion)" stroke-width="2.5" />
        <text x="${c.x}" y="${c.y - 10}" text-anchor="middle" fill="var(--ink-primary)" font-size="11.5" font-weight="700" font-family="var(--font-sans)">${esc(c.value)}</text>
        <text x="${c.x}" y="${H - 10}" text-anchor="middle" fill="var(--ink-muted)" font-size="11" font-family="var(--font-sans)">${esc(c.label)}</text>
      </g>
    `
    )
    .join('');

  container.innerHTML = `
    <svg class="chart-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(title)}">
      <title>${esc(title)}</title>
      ${gridSvg}
      <polyline points="${polyline}" fill="none" stroke="var(--brand-indigo)" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" />
      ${dotsSvg}
    </svg>
  `;
}

export function renderDonutChart(container, segments, { title = 'Phân bổ tỷ trọng', centerLabel = 'Tổng' } = {}) {
  if (!container) return;
  const total = segments.reduce((acc, s) => acc + (Number(s.value) || 0), 0);
  if (total === 0) {
    container.innerHTML = '<p class="mb-0">Chưa có dữ liệu thống kê.</p>';
    return;
  }

  const r = 64;
  const c = 2 * Math.PI * r;
  let offset = 0;

  const palette = {
    indigo: 'var(--brand-indigo)',
    vermilion: 'var(--accent-vermilion)',
    bronze: 'var(--accent-bronze)',
    success: 'var(--status-success)',
    warning: 'var(--status-warning)',
    danger: 'var(--status-danger)'
  };

  const arcs = segments
    .map((seg) => {
      const frac = seg.value / total;
      const len = frac * c;
      const dash = `${len.toFixed(1)} ${(c - len).toFixed(1)}`;
      const el = `<circle cx="90" cy="90" r="${r}" fill="none" stroke="${palette[seg.tone] || palette.indigo}" stroke-width="20" stroke-dasharray="${dash}" stroke-dashoffset="${(-offset).toFixed(1)}" transform="rotate(-90 90 90)" />`;
      offset += len;
      return el;
    })
    .join('');

  const legend = segments
    .map((seg) => {
      const pct = Math.round((seg.value / total) * 100);
      return `
        <li style="display:flex;align-items:center;justify-content:space-between;gap:12px;padding:6px 0;border-bottom:1px solid var(--border-hairline);font-size:0.86rem;">
          <span style="display:inline-flex;align-items:center;gap:8px;color:var(--ink-primary);">
            <span style="width:10px;height:10px;border-radius:2px;background:${palette[seg.tone] || palette.indigo};display:inline-block;"></span>
            ${esc(seg.label)}
          </span>
          <strong class="tabular-nums" style="color:var(--ink-primary);white-space:nowrap;">${seg.value} (${pct}%)</strong>
        </li>
      `;
    })
    .join('');

  container.innerHTML = `
    <div style="display:grid;grid-template-columns:180px minmax(0,1fr);gap:20px;align-items:center;">
      <svg viewBox="0 0 180 180" width="180" height="180" role="img" aria-label="${esc(title)}">
        <title>${esc(title)}</title>
        <circle cx="90" cy="90" r="${r}" fill="none" stroke="var(--bg-subtle)" stroke-width="20" />
        ${arcs}
        <text x="90" y="86" text-anchor="middle" fill="var(--ink-primary)" font-family="var(--font-display)" font-size="26" font-weight="700">${total}</text>
        <text x="90" y="106" text-anchor="middle" fill="var(--ink-muted)" font-family="var(--font-sans)" font-size="11.5">${esc(centerLabel)}</text>
      </svg>
      <ul style="list-style:none;margin:0;padding:0;">${legend}</ul>
    </div>
  `;
}
