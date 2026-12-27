// Student THPT Exam Lab (2025 Format: Part I 24 MCQ + Part II 4 True/False) + Topic Practice + Wrong Review

import { bootPage } from '../main.js';
import { loadAllData, createRecord, updateRecord, getBasePath } from '../api.js';
import { enforceRole, setCurrentUser, getPreferences } from '../auth.js';
import { esc, formatDateVi, showToast, renderLoadingState, renderEmptyState, renderErrorState } from '../ui.js';
import { renderHorizontalBarChart } from './charts.js';
import { icon } from '../icons.js';

const WRONG_STORAGE_KEY = 'suki_wrong_questions_v1';
const LETTERS = ['A', 'B', 'C', 'D'];

function scorePart2(statements, userMap) {
  let right = 0;
  for (const st of statements) {
    if (userMap && typeof userMap[st.key] === 'boolean' && userMap[st.key] === st.isTrue) {
      right += 1;
    }
  }
  if (right === 4) return 1.0;
  if (right === 3) return 0.5;
  if (right === 2) return 0.25;
  if (right === 1) return 0.1;
  return 0;
}

function getSavedWrongIds() {
  try {
    return JSON.parse(localStorage.getItem(WRONG_STORAGE_KEY) || '[]');
  } catch {
    return [];
  }
}

function saveWrongIds(ids) {
  localStorage.setItem(WRONG_STORAGE_KEY, JSON.stringify([...new Set(ids)]));
}

function formatClock(sec) {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export async function initStudentQuiz() {
  const user = enforceRole(['student', 'teacher', 'admin']);
  if (!user) return;
  bootPage({ activeKey: 'student-quiz', role: user.role === 'teacher' ? 'teacher' : 'student', hasSidebar: true });

  const workspace = document.getElementById('quiz-workspace');
  const modeTabs = document.querySelectorAll('[data-quiz-mode]');
  if (workspace) renderLoadingState(workspace, 'Đang tải ngân hàng 60 câu hỏi Đề thi Tốt nghiệp THPT...');

  try {
    const db = await loadAllData();
    const periods = (db.periods || []).filter((p) => p.status !== 'archived');
    const allQuestions = (db.quizQuestions || []).filter((q) => q.status !== 'archived');
    let myResults = (db.quizResults || []).filter((r) => r.userId === user.id);

    let mode = 'mock'; // 'mock' | 'practice' | 'review'
    let timerId = null;

    // Mock exam state
    let examState = {
      started: false,
      submitted: false,
      questions: [],
      currentIdx: 0,
      answers: {}, // qId -> number (Part I) or {a:bool, b:bool, c:bool, d:bool} (Part II)
      flagged: new Set(),
      remainingSec: 50 * 60,
      lastReport: null
    };

    // Practice state
    let practiceFilters = {
      period: 'all',
      year: 'all',
      part: 'all',
      book: getPreferences().textbook || 'all'
    };
    const practiceAns = {};
    const practiceChecked = new Set();

    const stopTimer = () => {
      if (timerId) {
        clearInterval(timerId);
        timerId = null;
      }
    };

    const startMockExam = () => {
      stopTimer();
      const part1Pool = allQuestions.filter((q) => q.part === 'I');
      const part2Pool = allQuestions.filter((q) => q.part === 'II');
      const chosen1 = part1Pool.slice(0, Math.min(24, part1Pool.length));
      const chosen2 = part2Pool.slice(0, Math.min(4, part2Pool.length));

      examState = {
        started: true,
        submitted: false,
        questions: [...chosen1, ...chosen2],
        currentIdx: 0,
        answers: {},
        flagged: new Set(),
        remainingSec: 50 * 60,
        lastReport: null
      };

      timerId = setInterval(() => {
        examState.remainingSec = Math.max(0, examState.remainingSec - 1);
        const clockEl = document.getElementById('exam-countdown');
        if (clockEl) clockEl.textContent = formatClock(examState.remainingSec);
        if (examState.remainingSec === 0) {
          submitMockExam();
        }
      }, 1000);

      renderMode();
    };

    const submitMockExam = async () => {
      stopTimer();
      let part1Correct = 0;
      let part1Total = 0;
      let part2Score = 0;
      const periodStats = new Map(periods.map((p) => [p.id, { ok: 0, total: 0, period: p }]));
      const missed = getSavedWrongIds();

      for (const q of examState.questions) {
        const st = periodStats.get(q.periodId);
        if (q.part === 'I') {
          part1Total += 1;
          if (st) st.total += 1;
          if (examState.answers[q.id] === q.answer) {
            part1Correct += 1;
            if (st) st.ok += 1;
          } else {
            missed.push(q.id);
          }
        } else {
          const pts = scorePart2(q.statements, examState.answers[q.id]);
          part2Score += pts;
          if (st) {
            st.total += 1;
            st.ok += pts;
          }
          if (pts < 1) missed.push(q.id);
        }
      }

      saveWrongIds(missed);
      const totalScore = Number((part1Correct * 0.25 + part2Score).toFixed(2));
      const breakdown = [...periodStats.values()]
        .filter((x) => x.total > 0)
        .map((x) => ({
          periodId: x.period.id,
          label: `${x.period.code}: ${x.period.name.slice(0, 36)}`,
          pct: Math.round((x.ok / x.total) * 100)
        }));
      const weakest = [...breakdown].sort((a, b) => a.pct - b.pct)[0];

      const saved = await createRecord('quizResults', {
        userId: user.id,
        mode: 'thpt-mock',
        title: `Đề thi thử TN THPT 2025 — Lần ${myResults.length + 1}`,
        score: totalScore,
        part1Correct,
        part1Total,
        part2Score: Number(part2Score.toFixed(2)),
        durationSec: 50 * 60 - examState.remainingSec,
        weakPeriodId: weakest ? weakest.periodId : 'per-1',
        status: 'completed'
      });

      myResults = [saved, ...myResults];
      const newAvg = Number((myResults.reduce((s, r) => s + Number(r.score || 0), 0) / myResults.length).toFixed(2));
      if (user.role === 'student') {
        const updatedUser = await updateRecord('users', user.id, { avgScore: newAvg });
        if (updatedUser) setCurrentUser(updatedUser);
      }

      examState.submitted = true;
      examState.lastReport = { totalScore, part1Correct, part1Total, part2Score: Number(part2Score.toFixed(2)), breakdown };
      showToast(`Đã chấm bài thi thử TN THPT: ${totalScore} / 10.0 điểm.`, 'success');
      renderMode();
    };

    const renderQuestionCard = (q, idx, total, { isSubmitted, answerVal, onSelectP1, onSelectP2, showExplain }) => {
      const bookNote = `${q.textbookRefs?.kntt || ''} | ${q.textbookRefs?.ctst || ''} | ${q.textbookRefs?.cd || ''}`;
      if (q.part === 'I') {
        return `
          <article class="surface-panel panel-pad">
            <div class="toolbar-group mb-3" style="justify-content:space-between;">
              <div class="toolbar-group">
                <span class="chip chip-indigo tabular-nums">Phần I — Câu ${idx + 1} / ${total}</span>
                <span class="chip">${esc(q.year)}</span>
              </div>
              <span style="font-size:0.8rem;color:var(--ink-muted);">${esc(q.source)}</span>
            </div>
            <h2 style="font-size:1.18rem;line-height:1.45;margin-bottom:14px;">${esc(q.question)}</h2>
            <div class="quiz-option-list">
              ${q.options
                .map((opt, oi) => {
                  let cls = 'quiz-option';
                  if (isSubmitted) {
                    if (oi === q.answer) cls += ' is-correct';
                    else if (answerVal === oi) cls += ' is-wrong';
                  } else if (answerVal === oi) {
                    cls += ' is-selected';
                  }
                  return `
                    <button type="button" class="${cls}" data-pick-p1="${oi}" ${isSubmitted ? 'disabled' : ''}>
                      <span class="quiz-option-letter">${LETTERS[oi]}</span>
                      <span>${esc(opt)}</span>
                    </button>
                  `;
                })
                .join('')}
            </div>
            ${
              showExplain
                ? `
              <div class="mt-4" style="background:var(--bg-subtle);padding:14px;border-radius:8px;border-left:3px solid var(--brand-indigo);">
                <p class="mb-2" style="font-size:0.9rem;color:var(--ink-primary);"><strong>Căn cứ lịch sử (Đáp án ${LETTERS[q.answer]}):</strong> ${esc(q.explanation)}</p>
                <p class="mb-2" style="font-size:0.8rem;color:var(--ink-muted);">Đối chiếu 3 bộ SGK: ${esc(bookNote)}</p>
                <a href="${getBasePath()}pages/student-timeline.html?event=${encodeURIComponent(q.relatedEventId)}" class="btn-gallery btn-secondary-gallery btn-sm-gallery">${icon('timeline')} Xem mốc này trên Trục thời gian</a>
              </div>
            `
                : ''
            }
          </article>
        `;
      }

      // Part II True/False passage
      const curMap = answerVal || {};
      const p2Pts = isSubmitted ? scorePart2(q.statements, curMap) : null;
      return `
        <article class="surface-panel panel-pad">
          <div class="toolbar-group mb-3" style="justify-content:space-between;">
            <div class="toolbar-group">
              <span class="chip chip-vermilion tabular-nums">Phần II Đúng/Sai — Câu ${idx + 1} / ${total}</span>
              ${isSubmitted ? `<span class="chip chip-success tabular-nums">+${p2Pts} điểm</span>` : ''}
            </div>
            <span style="font-size:0.8rem;color:var(--ink-muted);">${esc(q.source)}</span>
          </div>
          <h2 style="font-size:1.18rem;margin-bottom:10px;">${esc(q.question)}</h2>
          <blockquote class="source-quote">${esc(q.passage)}</blockquote>
          <div style="display:grid;gap:10px;">
            ${q.statements
              .map((st) => {
                const chosen = curMap[st.key];
                const rightBadge = isSubmitted
                  ? `<span class="chip ${chosen === st.isTrue ? 'chip-success' : 'chip-danger'}">${st.isTrue ? 'Đáp án: Đúng' : 'Đáp án: Sai'}</span>`
                  : '';
                return `
                  <div class="tf-statement-row">
                    <div>
                      <strong>${st.key})</strong> ${esc(st.text)}
                      <div class="mt-1">${rightBadge}</div>
                    </div>
                    <div class="tf-toggle-group" role="group" aria-label="Chọn Đúng hoặc Sai cho ý ${st.key}">
                      <button type="button" class="btn-gallery btn-sm-gallery ${chosen === true ? 'btn-primary-gallery' : 'btn-secondary-gallery'}" data-pick-p2="${st.key}" data-val="true" ${isSubmitted ? 'disabled' : ''}>Đúng</button>
                      <button type="button" class="btn-gallery btn-sm-gallery ${chosen === false ? 'btn-vermilion' : 'btn-secondary-gallery'}" data-pick-p2="${st.key}" data-val="false" ${isSubmitted ? 'disabled' : ''}>Sai</button>
                    </div>
                  </div>
                `;
              })
              .join('')}
          </div>
          ${
            showExplain
              ? `
            <div class="mt-4" style="background:var(--bg-subtle);padding:14px;border-radius:8px;border-left:3px solid var(--accent-vermilion);">
              <p class="mb-2" style="font-size:0.9rem;color:var(--ink-primary);"><strong>Giải thích Phần II:</strong> ${esc(q.explanation)}</p>
              <p class="mb-2" style="font-size:0.8rem;color:var(--ink-muted);">Đối chiếu 3 bộ SGK: ${esc(bookNote)}</p>
              <a href="${getBasePath()}pages/student-timeline.html?event=${encodeURIComponent(q.relatedEventId)}" class="btn-gallery btn-secondary-gallery btn-sm-gallery">${icon('timeline')} Xem mốc này trên Trục thời gian</a>
            </div>
          `
              : ''
          }
        </article>
      `;
    };

    const renderMockView = () => {
      if (!examState.started) {
        workspace.innerHTML = `
          <div class="two-col-grid">
            <section class="surface-panel-elevated panel-pad-lg">
              <span class="chip chip-vermilion mb-3">Chuẩn cấu trúc Bộ GD&ĐT từ năm 2025</span>
              <h2 class="mb-2">Phòng thi thử Tốt nghiệp THPT môn Lịch sử</h2>
              <p class="mb-4">Bài thi mô phỏng chuẩn cấu trúc GDPT 2018 gồm 28 câu trong 50 phút, tự động chấm thang điểm 10.0 và phân tích điểm mạnh/yếu theo 6 chủ đề SGK.</p>
              <ul style="margin:0 0 20px 18px;padding:0;display:grid;gap:8px;font-size:0.92rem;color:var(--ink-secondary);">
                <li><strong>Phần I (24 câu — 6,0 điểm):</strong> Trắc nghiệm nhiều phương án lựa chọn (0,25 điểm/câu).</li>
                <li><strong>Phần II (4 câu — 4,0 điểm):</strong> Trắc nghiệm Đúng/Sai dựa trên đoạn sử liệu (1 ý: 0,1; 2 ý: 0,25; 3 ý: 0,5; 4 ý: 1,0 điểm).</li>
                <li>Sau khi nộp bài, mỗi câu có lời giải căn cứ lịch sử và nút mở thẳng mốc sự kiện trên Trục thời gian.</li>
              </ul>
              <button type="button" class="btn-gallery btn-primary-gallery" id="start-mock-btn">${icon('play')} Bắt đầu thi thử 50 phút</button>
            </section>

            <section class="surface-panel panel-pad">
              <h2 class="mb-3" style="font-size:1.3rem;">Lịch sử thi thử gần đây</h2>
              ${
                myResults.length
                  ? `<div class="table-scroll"><table class="data-table">
                      <thead><tr><th>Đề thi</th><th>Điểm</th><th>Phần I</th><th>Ngày</th></tr></thead>
                      <tbody>
                        ${myResults
                          .slice(0, 5)
                          .map(
                            (r) => `
                          <tr>
                            <td>${esc(r.title)}</td>
                            <td class="tabular-nums"><strong>${Number(r.score).toFixed(2)}</strong></td>
                            <td class="tabular-nums">${r.part1Correct}/${r.part1Total}</td>
                            <td class="tabular-nums">${formatDateVi(r.createdAt)}</td>
                          </tr>
                        `
                          )
                          .join('')}
                      </tbody>
                    </table></div>`
                  : '<p class="mb-0">Chưa có lượt thi thử nào. Nhấn "Bắt đầu thi thử" để ghi nhận điểm đầu tiên.</p>'
              }
            </section>
          </div>
        `;
        workspace.querySelector('#start-mock-btn').addEventListener('click', startMockExam);
        return;
      }

      const q = examState.questions[examState.currentIdx];
      const isAnswered = (item) => {
        const v = examState.answers[item.id];
        if (item.part === 'I') return typeof v === 'number';
        return v && Object.keys(v).length === 4;
      };
      const answeredCount = examState.questions.filter(isAnswered).length;

      workspace.innerHTML = `
        ${
          examState.submitted && examState.lastReport
            ? `
          <section class="surface-panel-elevated panel-pad mb-5" style="border-top:4px solid var(--status-success);">
            <div class="dashboard-split">
              <div>
                <span class="chip chip-success mb-2">Đã hoàn thành chấm điểm tự động</span>
                <h2 class="mb-1 tabular-nums" style="font-size:2rem;">${examState.lastReport.totalScore} / 10,0 điểm</h2>
                <p class="mb-3">Phần I: <strong>${examState.lastReport.part1Correct}/${examState.lastReport.part1Total}</strong> câu đúng (${(examState.lastReport.part1Correct * 0.25).toFixed(2)}đ) — Phần II Đúng/Sai: <strong>${examState.lastReport.part2Score}đ</strong>.</p>
                <div class="toolbar-group">
                  <button type="button" class="btn-gallery btn-primary-gallery btn-sm-gallery" id="retake-mock-btn">Thi lại đề mới</button>
                  <button type="button" class="btn-gallery btn-secondary-gallery btn-sm-gallery" id="goto-wrong-review">Ôn ngay câu làm sai</button>
                </div>
              </div>
              <div id="mock-result-chart"></div>
            </div>
          </section>
        `
            : ''
        }

        <div class="quiz-layout">
          <div>
            <div id="active-question-host">
              ${renderQuestionCard(q, examState.currentIdx, examState.questions.length, {
                isSubmitted: examState.submitted,
                answerVal: examState.answers[q.id],
                showExplain: examState.submitted
              })}
            </div>
            <div class="toolbar-bar mt-4">
              <div class="toolbar-group">
                <button type="button" class="btn-gallery btn-secondary-gallery btn-sm-gallery" id="exam-prev" ${examState.currentIdx === 0 ? 'disabled' : ''}>${icon('chevronLeft')} Câu trước</button>
                <button type="button" class="btn-gallery btn-secondary-gallery btn-sm-gallery" id="exam-next" ${examState.currentIdx >= examState.questions.length - 1 ? 'disabled' : ''}>Câu sau ${icon('chevronRight')}</button>
              </div>
              <button type="button" class="btn-gallery btn-ghost-gallery btn-sm-gallery" id="exam-flag-btn" ${examState.submitted ? 'disabled' : ''}>
                ${icon('flag')} ${examState.flagged.has(q.id) ? 'Bỏ đánh dấu xem lại' : 'Đánh dấu xem lại'}
              </button>
            </div>
          </div>

          <aside class="surface-panel panel-pad inspector-panel" aria-label="Bảng giám sát bài thi">
            <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:14px;padding-bottom:12px;border-bottom:1px solid var(--border-hairline);">
              <span style="font-size:0.86rem;font-weight:600;color:var(--ink-secondary);">Thời gian còn lại</span>
              <span class="chip chip-vermilion tabular-nums" id="exam-countdown" style="font-size:1.05rem;">${formatClock(examState.remainingSec)}</span>
            </div>
            <p class="mb-3 tabular-nums" style="font-size:0.86rem;">Đã hoàn thành: <strong>${answeredCount} / ${examState.questions.length}</strong> câu</p>
            <div class="exam-palette-grid mb-4">
              ${examState.questions
                .map((item, i) => {
                  let cls = 'palette-cell tabular-nums';
                  if (i === examState.currentIdx) cls += ' is-current';
                  if (examState.submitted) {
                    const ok = item.part === 'I'
                      ? examState.answers[item.id] === item.answer
                      : scorePart2(item.statements, examState.answers[item.id]) === 1;
                    cls += ok ? ' is-correct' : ' is-wrong';
                  } else if (examState.flagged.has(item.id)) {
                    cls += ' is-flagged';
                  } else if (isAnswered(item)) {
                    cls += ' is-answered';
                  }
                  return `<button type="button" class="${cls}" data-jump-q="${i}" aria-label="Tới câu ${i + 1}">${item.part === 'II' ? `II.${i - 23}` : i + 1}</button>`;
                })
                .join('')}
            </div>
            ${
              !examState.submitted
                ? `<button type="button" class="btn-gallery btn-vermilion" id="submit-exam-btn" style="width:100%;">${icon('check')} Nộp bài & Chấm điểm</button>`
                : ''
            }
          </aside>
        </div>
      `;

      if (examState.submitted && examState.lastReport) {
        const chartHost = workspace.querySelector('#mock-result-chart');
        renderHorizontalBarChart(
          chartHost,
          examState.lastReport.breakdown.map((b) => ({
            label: b.label,
            value: b.pct,
            tone: b.pct >= 75 ? 'success' : b.pct >= 50 ? 'bronze' : 'vermilion'
          })),
          { title: 'Phân tích tỷ lệ chính xác theo 6 chủ đề SGK' }
        );
        workspace.querySelector('#retake-mock-btn')?.addEventListener('click', startMockExam);
        workspace.querySelector('#goto-wrong-review')?.addEventListener('click', () => {
          mode = 'review';
          modeTabs.forEach((t) => t.classList.toggle('is-active', t.dataset.quizMode === 'review'));
          renderMode();
        });
      }

      workspace.querySelectorAll('[data-pick-p1]').forEach((btn) => {
        btn.addEventListener('click', () => {
          examState.answers[q.id] = Number(btn.dataset.pickP1);
          renderMockView();
        });
      });
      workspace.querySelectorAll('[data-pick-p2]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const cur = { ...(examState.answers[q.id] || {}) };
          cur[btn.dataset.pickP2] = btn.dataset.val === 'true';
          examState.answers[q.id] = cur;
          renderMockView();
        });
      });
      workspace.querySelector('#exam-prev')?.addEventListener('click', () => {
        if (examState.currentIdx > 0) {
          examState.currentIdx -= 1;
          renderMockView();
        }
      });
      workspace.querySelector('#exam-next')?.addEventListener('click', () => {
        if (examState.currentIdx < examState.questions.length - 1) {
          examState.currentIdx += 1;
          renderMockView();
        }
      });
      workspace.querySelector('#exam-flag-btn')?.addEventListener('click', () => {
        if (examState.flagged.has(q.id)) examState.flagged.delete(q.id);
        else examState.flagged.add(q.id);
        renderMockView();
      });
      workspace.querySelectorAll('[data-jump-q]').forEach((btn) => {
        btn.addEventListener('click', () => {
          examState.currentIdx = Number(btn.dataset.jumpQ);
          renderMockView();
        });
      });
      workspace.querySelector('#submit-exam-btn')?.addEventListener('click', submitMockExam);
    };

    const renderPracticeView = () => {
      const years = [...new Set(allQuestions.map((q) => q.year))].sort((a, b) => b - a);
      const filtered = allQuestions.filter((q) => {
        if (practiceFilters.period !== 'all' && q.periodId !== practiceFilters.period) return false;
        if (practiceFilters.year !== 'all' && String(q.year) !== String(practiceFilters.year)) return false;
        if (practiceFilters.part !== 'all' && q.part !== practiceFilters.part) return false;
        return true;
      });

      workspace.innerHTML = `
        <section class="toolbar-bar mb-4" aria-label="Bộ lọc câu hỏi luyện tập">
          <div class="toolbar-group" style="flex:1;">
            <label class="sr-only" for="pr-period">Chủ đề SGK</label>
            <select class="field-control" id="pr-period" style="width:auto;max-width:250px;">
              <option value="all">Tất cả 6 chủ đề SGK</option>
              ${periods.map((p) => `<option value="${esc(p.id)}" ${practiceFilters.period === p.id ? 'selected' : ''}>${esc(p.code)}: ${esc(p.name)}</option>`).join('')}
            </select>
            <label class="sr-only" for="pr-year">Năm thi</label>
            <select class="field-control" id="pr-year" style="width:auto;">
              <option value="all">Mọi năm (2021–2025)</option>
              ${years.map((y) => `<option value="${y}" ${String(practiceFilters.year) === String(y) ? 'selected' : ''}>Năm ${y}</option>`).join('')}
            </select>
            <label class="sr-only" for="pr-part">Dạng câu hỏi</label>
            <select class="field-control" id="pr-part" style="width:auto;">
              <option value="all" ${practiceFilters.part === 'all' ? 'selected' : ''}>Cả Phần I & II</option>
              <option value="I" ${practiceFilters.part === 'I' ? 'selected' : ''}>Phần I (4 lựa chọn)</option>
              <option value="II" ${practiceFilters.part === 'II' ? 'selected' : ''}>Phần II (Đúng/Sai tư liệu)</option>
            </select>
          </div>
          <span class="chip chip-indigo tabular-nums">${filtered.length} câu hỏi</span>
        </section>

        <div id="practice-list" style="display:grid;gap:18px;"></div>
      `;

      const listHost = workspace.querySelector('#practice-list');
      if (!filtered.length) {
        renderEmptyState(listHost, { title: 'Không có câu hỏi khớp bộ lọc', description: 'Hãy chọn "Mọi năm" hoặc "Cả Phần I & II".' });
      } else {
        listHost.innerHTML = filtered
          .slice(0, 12)
          .map((q, idx) => {
            const checked = practiceChecked.has(q.id);
            return `
              <div data-pr-card="${esc(q.id)}">
                ${renderQuestionCard(q, idx, Math.min(12, filtered.length), {
                  isSubmitted: checked,
                  answerVal: practiceAns[q.id],
                  showExplain: checked
                })}
                ${
                  !checked
                    ? `<div class="mt-2"><button type="button" class="btn-gallery btn-secondary-gallery btn-sm-gallery" data-pr-check="${esc(q.id)}">${icon('check')} Kiểm tra đáp án câu này</button></div>`
                    : ''
                }
              </div>
            `;
          })
          .join('');

        listHost.querySelectorAll('[data-pr-card]').forEach((wrap) => {
          const qid = wrap.dataset.prCard;
          wrap.querySelectorAll('[data-pick-p1]').forEach((btn) => {
            btn.addEventListener('click', () => {
              practiceAns[qid] = Number(btn.dataset.pickP1);
              renderPracticeView();
            });
          });
          wrap.querySelectorAll('[data-pick-p2]').forEach((btn) => {
            btn.addEventListener('click', () => {
              practiceAns[qid] = { ...(practiceAns[qid] || {}), [btn.dataset.pickP2]: btn.dataset.val === 'true' };
              renderPracticeView();
            });
          });
          wrap.querySelector('[data-pr-check]')?.addEventListener('click', () => {
            practiceChecked.add(qid);
            const qObj = filtered.find((x) => x.id === qid);
            if (qObj && qObj.part === 'I' && practiceAns[qid] !== qObj.answer) {
              saveWrongIds([...getSavedWrongIds(), qid]);
            }
            renderPracticeView();
          });
        });
      }

      workspace.querySelector('#pr-period').addEventListener('change', (e) => { practiceFilters.period = e.target.value; renderPracticeView(); });
      workspace.querySelector('#pr-year').addEventListener('change', (e) => { practiceFilters.year = e.target.value; renderPracticeView(); });
      workspace.querySelector('#pr-part').addEventListener('change', (e) => { practiceFilters.part = e.target.value; renderPracticeView(); });
    };

    const renderReviewView = () => {
      const wrongIds = getSavedWrongIds();
      const wrongQs = allQuestions.filter((q) => wrongIds.includes(q.id));
      workspace.innerHTML = `
        <div class="two-col-grid mb-5">
          <section class="surface-panel panel-pad">
            <div class="toolbar-group mb-3" style="justify-content:space-between;">
              <h2 class="mb-0" style="font-size:1.25rem;">Câu hỏi cần ôn lại (${wrongQs.length})</h2>
              ${wrongQs.length ? '<button type="button" class="btn-gallery btn-ghost-gallery btn-sm-gallery" id="clear-wrong-btn">Xóa danh sách sai</button>' : ''}
            </div>
            <div id="wrong-q-list" style="display:grid;gap:14px;"></div>
          </section>

          <section class="surface-panel panel-pad">
            <h2 class="mb-3" style="font-size:1.25rem;">Lịch sử các lượt thi thử THPT</h2>
            ${
              myResults.length
                ? `<div class="table-scroll"><table class="data-table">
                    <thead><tr><th>Lượt thi</th><th>Điểm</th><th>Phần I</th><th>Phần II</th><th>Ngày</th></tr></thead>
                    <tbody>
                      ${myResults
                        .map(
                          (r) => `
                        <tr>
                          <td>${esc(r.title)}</td>
                          <td class="tabular-nums"><strong>${Number(r.score).toFixed(2)}</strong></td>
                          <td class="tabular-nums">${r.part1Correct}/${r.part1Total}</td>
                          <td class="tabular-nums">${Number(r.part2Score || 0).toFixed(2)}</td>
                          <td class="tabular-nums">${formatDateVi(r.createdAt)}</td>
                        </tr>
                      `
                        )
                        .join('')}
                    </tbody>
                  </table></div>`
                : '<p class="mb-0">Chưa có lịch sử thi thử.</p>'
            }
          </section>
        </div>
      `;

      const wHost = workspace.querySelector('#wrong-q-list');
      if (!wrongQs.length) {
        renderEmptyState(wHost, {
          title: 'Tuyệt vời! Chưa có câu làm sai nào cần ôn lại',
          description: 'Các câu bạn làm sai trong phòng thi thử hoặc chế độ luyện tập sẽ tự động lưu tại đây để ôn tập tập trung.'
        });
      } else {
        wHost.innerHTML = wrongQs
          .map((q, i) =>
            renderQuestionCard(q, i, wrongQs.length, {
              isSubmitted: true,
              answerVal: null,
              showExplain: true
            })
          )
          .join('');
      }
      workspace.querySelector('#clear-wrong-btn')?.addEventListener('click', () => {
        saveWrongIds([]);
        showToast('Đã dọn sạch danh sách câu cần ôn lại.', 'info');
        renderReviewView();
      });
    };

    const renderMode = () => {
      if (mode === 'mock') renderMockView();
      else if (mode === 'practice') renderPracticeView();
      else renderReviewView();
    };

    modeTabs.forEach((btn) => {
      btn.addEventListener('click', () => {
        mode = btn.dataset.quizMode;
        modeTabs.forEach((b) => b.classList.toggle('is-active', b === btn));
        renderMode();
      });
    });

    renderMode();
  } catch (err) {
    if (workspace) renderErrorState(workspace, { message: err.message, onRetry: initStudentQuiz });
  }
}
