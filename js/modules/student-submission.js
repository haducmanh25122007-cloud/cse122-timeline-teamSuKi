// Student Essay Assignments & Submission Workflow (Draft / Submit / Graded Feedback)

import { bootPage } from '../main.js';
import { loadAllData, createRecord, updateRecord } from '../api.js';
import { enforceRole } from '../auth.js';
import { esc, formatDateVi, showToast, renderLoadingState, renderEmptyState, renderErrorState } from '../ui.js';
import { icon } from '../icons.js';

function countWords(text) {
  const clean = (text || '').trim();
  if (!clean) return 0;
  return clean.split(/\s+/).length;
}

const STATUS_BADGE = {
  graded: { cls: 'chip-success', label: 'Đã chấm điểm' },
  pending: { cls: 'chip-warning', label: 'Đã nộp — chờ chấm' },
  draft: { cls: 'chip-indigo', label: 'Đang lưu nháp' },
  revision: { cls: 'chip-vermilion', label: 'Cần bổ sung theo góp ý' }
};

export async function initStudentSubmission() {
  const user = enforceRole(['student', 'admin']);
  if (!user) return;
  bootPage({ activeKey: 'student-submission', role: 'student', hasSidebar: true });

  const listEl = document.getElementById('student-asg-list');
  const editorEl = document.getElementById('student-asg-editor');
  if (listEl) renderLoadingState(listEl, 'Đang tải danh sách bài tập tự luận...');

  try {
    let db = await loadAllData();
    const periods = db.periods || [];
    const assignments = (db.assignments || []).filter((a) => a.status !== 'archived');
    let mySubs = (db.submissions || []).filter((s) => s.userId === user.id);

    const params = new URLSearchParams(window.location.search);
    let activeAsgId = params.get('asg') || assignments[0]?.id;

    const renderList = () => {
      if (!assignments.length) {
        renderEmptyState(listEl, { title: 'Chưa có bài tập tự luận nào', description: 'Giáo viên chưa giao bài tập cho lớp của bạn.' });
        return;
      }
      listEl.innerHTML = assignments
        .map((a) => {
          const sub = mySubs.find((s) => s.assignmentId === a.id);
          const period = periods.find((p) => p.id === a.periodId);
          const st = sub ? STATUS_BADGE[sub.status] || { cls: '', label: sub.status } : { cls: '', label: 'Chưa làm' };
          return `
            <button type="button" class="surface-panel panel-pad" data-pick-asg="${esc(a.id)}" style="text-align:left;width:100%;cursor:pointer;border-left:4px solid ${a.id === activeAsgId ? 'var(--accent-vermilion)' : 'var(--border-hairline)'};background:${a.id === activeAsgId ? 'var(--brand-indigo-soft)' : 'var(--bg-surface)'};">
              <div class="toolbar-group mb-2" style="justify-content:space-between;">
                <span class="chip chip-bronze">${esc(period?.code || 'Lịch sử')}</span>
                <span class="chip ${st.cls}">${esc(st.label)}</span>
              </div>
              <strong style="display:block;font-size:0.96rem;color:var(--ink-primary);margin-bottom:6px;">${esc(a.title)}</strong>
              <span class="tabular-nums" style="font-size:0.8rem;color:var(--ink-muted);">Hạn nộp: ${formatDateVi(a.due)} · Tối thiểu ${a.minWords} từ${sub?.score != null ? ` · Điểm: ${sub.score}/10` : ''}</span>
            </button>
          `;
        })
        .join('');

      listEl.querySelectorAll('[data-pick-asg]').forEach((btn) => {
        btn.addEventListener('click', () => {
          activeAsgId = btn.dataset.pickAsg;
          renderList();
          renderEditor();
        });
      });
    };

    const renderEditor = () => {
      const asg = assignments.find((a) => a.id === activeAsgId);
      if (!asg) {
        renderEmptyState(editorEl, { title: 'Chọn một bài tập bên trái', description: 'Mở đề bài để soạn bài tự luận, lưu nháp hoặc xem nhận xét của giáo viên.' });
        return;
      }
      const sub = mySubs.find((s) => s.assignmentId === asg.id);
      const period = periods.find((p) => p.id === asg.periodId);
      const textVal = sub?.text || '';
      const words = countWords(textVal);
      const locked = sub?.status === 'graded';

      editorEl.innerHTML = `
        <article class="surface-panel panel-pad">
          <div class="toolbar-group mb-2">
            <span class="chip chip-bronze">${esc(period ? `${period.code}: ${period.name}` : '')}</span>
            <span class="chip tabular-nums">Hạn nộp: ${formatDateVi(asg.due)}</span>
          </div>
          <h2 style="font-size:1.4rem;margin-bottom:8px;">${esc(asg.title)}</h2>
          <p style="font-size:0.92rem;background:var(--bg-subtle);padding:12px 14px;border-radius:6px;margin-bottom:16px;">
            <strong>Yêu cầu đề bài:</strong> ${esc(asg.instructions)}
          </p>

          ${
            sub && (sub.score != null || sub.feedback)
              ? `
            <div class="surface-panel panel-pad mb-4" style="border-left:4px solid ${sub.status === 'graded' ? 'var(--status-success)' : 'var(--accent-vermilion)'};background:${sub.status === 'graded' ? 'var(--status-success-soft)' : 'var(--accent-vermilion-soft)'};">
              <div class="toolbar-group mb-1" style="justify-content:space-between;">
                <strong>Phản hồi của Giáo viên</strong>
                ${sub.score != null ? `<span class="chip chip-success tabular-nums" style="font-size:0.95rem;">${sub.score} / 10 điểm</span>` : ''}
              </div>
              <p class="mb-0" style="font-size:0.9rem;color:var(--ink-primary);">${esc(sub.feedback || 'Giáo viên đã ghi nhận bài làm.')}</p>
            </div>
          `
              : ''
          }

          <form id="submission-form" novalidate>
            <div class="field-group">
              <div style="display:flex;justify-content:space-between;align-items:center;">
                <label class="field-label" for="sub-textarea">Bài làm tự luận của bạn <span class="field-required">*</span></label>
                <span class="chip tabular-nums" id="sub-word-count">${words} / ${asg.minWords} từ gợi ý</span>
              </div>
              <textarea class="field-control" id="sub-textarea" rows="10" placeholder="Trình bày lập luận lịch sử rõ mốc thời gian, mối liên hệ nhân quả và dẫn chứng SGK..." ${locked ? 'readonly' : ''} aria-describedby="sub-err">${esc(textVal)}</textarea>
              <span class="field-error" id="sub-err"></span>
            </div>

            <div class="toolbar-group">
              ${
                locked
                  ? '<span class="chip chip-success">Bài tập đã hoàn tất và được giáo viên chấm điểm.</span>'
                  : `
                <button type="button" class="btn-gallery btn-secondary-gallery" id="sub-draft-btn">${icon('edit')} Lưu bản nháp</button>
                <button type="submit" class="btn-gallery btn-primary-gallery">${icon('check')} Nộp bài chính thức</button>
              `
              }
            </div>
          </form>
        </article>
      `;

      const ta = editorEl.querySelector('#sub-textarea');
      const wcEl = editorEl.querySelector('#sub-word-count');
      const errEl = editorEl.querySelector('#sub-err');

      ta?.addEventListener('input', () => {
        const w = countWords(ta.value);
        if (wcEl) wcEl.textContent = `${w} / ${asg.minWords} từ gợi ý`;
        if (errEl) errEl.textContent = '';
        ta.removeAttribute('aria-invalid');
      });

      const persistSub = async (targetStatus) => {
        const body = ta.value.trim();
        const w = countWords(body);
        if (!body) {
          ta.setAttribute('aria-invalid', 'true');
          errEl.textContent = 'Vui lòng nhập nội dung bài làm trước khi lưu hoặc nộp.';
          ta.focus();
          return;
        }
        if (targetStatus === 'pending' && w < 30) {
          ta.setAttribute('aria-invalid', 'true');
          errEl.textContent = `Bài nộp chính thức cần tối thiểu 30 từ (hiện tại ${w} từ). Bạn có thể Lưu bản nháp để viết tiếp.`;
          ta.focus();
          return;
        }

        const payload = {
          userId: user.id,
          assignmentId: asg.id,
          text: body,
          wordCount: w,
          status: targetStatus,
          submittedAt: targetStatus === 'pending' ? new Date().toISOString() : sub?.submittedAt || null,
          score: sub?.score ?? null,
          feedback: sub?.feedback || ''
        };

        if (sub) {
          const upd = await updateRecord('submissions', sub.id, payload);
          mySubs = mySubs.map((s) => (s.id === sub.id ? upd : s));
        } else {
          const crt = await createRecord('submissions', payload);
          mySubs = [crt, ...mySubs];
        }
        showToast(targetStatus === 'draft' ? 'Đã lưu bản nháp bài tự luận.' : 'Đã nộp bài thành công cho giáo viên chấm điểm.', 'success');
        renderList();
        renderEditor();
      };

      editorEl.querySelector('#sub-draft-btn')?.addEventListener('click', () => persistSub('draft'));
      editorEl.querySelector('#submission-form')?.addEventListener('submit', (e) => {
        e.preventDefault();
        persistSub('pending');
      });
    };

    renderList();
    renderEditor();
  } catch (err) {
    if (listEl) renderErrorState(listEl, { message: err.message, onRetry: initStudentSubmission });
  }
}
