// Simulated AI Engine (BTL-09 Section 12)
// Full flow: Input -> Validation -> Processing -> Result -> Explanation -> Accept/Edit/Reject -> Save
// Includes explicit error / low-confidence simulation with Edit / Retry / Skip / Manual recovery.

function wait(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// AI-1: Event Organizer & Historical Significance Summarizer
export async function runAiEventSummarizer({ title, year, detail, periods, simulateError = false }) {
  const cleanTitle = (title || '').trim();
  const numYear = Number(year);
  if (cleanTitle.length < 4 || !Number.isFinite(numYear) || numYear < 1000 || numYear > 2030) {
    return {
      ok: false,
      stage: 'validation',
      error: 'Cần nhập tên sự kiện (tối thiểu 4 ký tự) và năm lịch sử hợp lệ (1000–2030) để AI phân tích.'
    };
  }

  await wait(480);

  if (simulateError) {
    return {
      ok: false,
      stage: 'uncertain',
      error: 'AI mô phỏng phát hiện nguồn tư liệu chưa đủ độ tin cậy hoặc bị gián đoạn phân tích. Bạn có thể Thử lại, Chỉnh sửa đầu vào hoặc Dùng nhập thủ công.'
    };
  }

  // Match best period from GDPT 2018 6 themes
  const text = `${cleanTitle} ${detail || ''}`.toLowerCase();
  let matchedPeriod = periods.find((p) => numYear >= p.startYear && numYear <= p.endYear) || periods[0];

  if (text.includes('hồ chí minh') || text.includes('nguyễn ái quốc') || text.includes('nhà rồng') || text.includes('văn miếu') || text.includes('quốc tử giám')) {
    matchedPeriod = periods.find((p) => p.code === 'CD6') || matchedPeriod;
  } else if (text.includes('thăng long') || text.includes('đại việt') || text.includes('giữ nước') || text.includes('dời đô')) {
    matchedPeriod = periods.find((p) => p.code === 'CD3') || matchedPeriod;
  } else if (text.includes('asean') || text.includes('băng cốc') || text.includes('đông nam á')) {
    matchedPeriod = periods.find((p) => p.code === 'CD2') || matchedPeriod;
  } else if (text.includes('đổi mới') || text.includes('đại hội vi') || text.includes('kinh tế thị trường')) {
    matchedPeriod = periods.find((p) => p.code === 'CD4') || matchedPeriod;
  } else if (text.includes('đối ngoại') || text.includes('apec') || text.includes('wto') || text.includes('paris') || text.includes('giơnevơ') || text.includes('fontainebleau')) {
    matchedPeriod = periods.find((p) => p.code === 'CD5') || matchedPeriod;
  } else if (text.includes('liên hợp quốc') || text.includes('ianta') || text.includes('berlin') || text.includes('chiến tranh lạnh') || text.includes('đa cực')) {
    matchedPeriod = periods.find((p) => p.code === 'CD1') || matchedPeriod;
  } else if (numYear >= 1945 && numYear <= 1988) {
    matchedPeriod = periods.find((p) => p.code === 'CD3') || matchedPeriod;
  }

  const bullets = [
    `Bối cảnh năm ${numYear}: "${cleanTitle}" đặt trong mạch vận động của ${matchedPeriod ? matchedPeriod.name : 'Lịch sử hiện đại'}.`,
    `Ý nghĩa cốt lõi: Tạo chuyển biến quan trọng về cục diện chính trị, ngoại giao hoặc tiến trình phát triển dân tộc và khu vực.`,
    `Gợi ý ôn thi TN THPT: Chú ý mốc thời gian (${numYear}), lực lượng tham gia và mối liên hệ nhân quả với sự kiện liền trước/sau.`
  ];

  return {
    ok: true,
    stage: 'result',
    confidence: 0.91,
    suggestedPeriodId: matchedPeriod ? matchedPeriod.id : null,
    suggestedPeriodName: matchedPeriod ? matchedPeriod.name : 'Chủ đề lịch sử',
    summaryText: bullets.join(' '),
    bullets,
    explanation: `Đối chiếu niên đại (${numYear}) cùng từ khóa nội dung với khung 6 chủ đề Lịch sử 12 GDPT 2018 (KNTT, CTST, Cánh diều). Người dùng toàn quyền chỉnh sửa trước khi lưu.`
  };
}

// AI-2: Causal Chain Tracer & Link Recommender
export async function runAiCausalityTracer({ eventId, events, links, simulateError = false }) {
  const target = events.find((e) => e.id === eventId);
  if (!target) {
    return {
      ok: false,
      stage: 'validation',
      error: 'Hãy chọn một mốc sự kiện cụ thể trước khi chạy AI truy vết nhân quả.'
    };
  }

  await wait(520);

  if (simulateError) {
    return {
      ok: false,
      stage: 'uncertain',
      error: 'Không đủ dữ liệu quan hệ trực tiếp hoặc mô phỏng độ tin cậy thấp (< 50%). Hãy chọn Thử lại, mở rộng phạm vi sự kiện hoặc nối liên kết thủ công.'
    };
  }

  const eventMap = new Map(events.map((e) => [e.id, e]));
  const upstream = [];
  const downstream = [];
  const visitedUp = new Set([eventId]);
  const visitedDown = new Set([eventId]);

  // BFS upstream (causes)
  const qUp = [eventId];
  while (qUp.length) {
    const cur = qUp.shift();
    for (const l of links) {
      if (l.status !== 'archived' && l.toEventId === cur && !visitedUp.has(l.fromEventId)) {
        visitedUp.add(l.fromEventId);
        upstream.push({ link: l, event: eventMap.get(l.fromEventId) });
        qUp.push(l.fromEventId);
      }
    }
  }

  // BFS downstream (effects)
  const qDown = [eventId];
  while (qDown.length) {
    const cur = qDown.shift();
    for (const l of links) {
      if (l.status !== 'archived' && l.fromEventId === cur && !visitedDown.has(l.toEventId)) {
        visitedDown.add(l.toEventId);
        downstream.push({ link: l, event: eventMap.get(l.toEventId) });
        qDown.push(l.toEventId);
      }
    }
  }

  // Propose 1-2 plausible missing links chronologically in same scope/period
  const existingPairs = new Set(links.map((l) => `${l.fromEventId}->${l.toEventId}`));
  const suggestions = events
    .filter((e) => e.id !== target.id && e.status !== 'archived' && e.year > target.year && e.year - target.year <= 25)
    .filter((e) => !existingPairs.has(`${target.id}->${e.id}`))
    .slice(0, 2)
    .map((cand) => ({
      fromEventId: target.id,
      toEventId: cand.id,
      toTitle: cand.title,
      toYear: cand.year,
      suggestedLabel: cand.periodId === target.periodId ? 'tạo tiền đề trực tiếp cho' : 'tác động bối cảnh tới',
      reason: `Diễn ra sau "${target.title}" (${target.year}) ${cand.year - target.year} năm, có liên hệ bối cảnh cùng giai đoạn lịch sử.`
    }));

  return {
    ok: true,
    stage: 'result',
    confidence: 0.89,
    target,
    upstream: upstream.filter((x) => x.event),
    downstream: downstream.filter((x) => x.event),
    suggestions,
    explanation: `Đã duyệt đồ thị nhân quả không vòng lặp (DAG) quanh sự kiện "${target.title}" (${target.year}): tìm thấy ${upstream.length} nguyên nhân tiền đề và ${downstream.length} hệ quả trực tiếp/gián tiếp.`
  };
}

// AI-3: THPT Quiz Question Generator for Teacher Review
export async function runAiQuizGenerator({ event, period, part = 'I', simulateError = false }) {
  if (!event) {
    return {
      ok: false,
      stage: 'validation',
      error: 'Giáo viên cần chọn ít nhất một sự kiện lịch sử để AI sinh câu hỏi gợi ý.'
    };
  }

  await wait(550);

  if (simulateError) {
    return {
      ok: false,
      stage: 'uncertain',
      error: 'AI mô phỏng báo lỗi kiểm định đáp án nhiễu (độ chắc chắn chưa đạt ngưỡng duyệt đề). Hãy nhấn Thử lại hoặc tự soạn câu hỏi thủ công.'
    };
  }

  if (part === 'II') {
    const passage = `Đọc đoạn tư liệu lịch sử sau đây: "${event.primarySource || event.summary}" (Bối cảnh năm ${event.year} — ${event.location || 'Lịch sử hiện đại'}).`;
    const statements = [
      { key: 'a', text: `Sự kiện "${event.title}" diễn ra vào năm ${event.year}.`, isTrue: true },
      { key: 'b', text: `Đây là dấu mốc tiêu biểu thuộc phạm vi ${period ? period.name : 'chương trình Lịch sử 12 GDPT 2018'}.`, isTrue: true },
      { key: 'c', text: `Sự kiện này hoàn toàn tách rời, không chịu tác động hay liên hệ với bối cảnh quốc tế đương thời.`, isTrue: false },
      { key: 'd', text: `Thắng lợi/kết quả của sự kiện đã mở ra chuyển biến có ý nghĩa lịch sử lâu dài.`, isTrue: true }
    ];
    return {
      ok: true,
      stage: 'result',
      confidence: 0.92,
      draft: {
        part: 'II',
        periodId: event.periodId,
        scope: event.scope || 'vietnam',
        year: 2025,
        examCode: 'AI-GV-DUYET',
        source: 'Câu hỏi gợi ý AI-3 (Chờ GV duyệt) — Chuẩn định dạng TN THPT 2025',
        question: `Phân tích đoạn tư liệu về "${event.title}" (${event.year})`,
        passage,
        statements,
        explanation: `Căn cứ tư liệu sự kiện "${event.title}" (${event.year}): ${event.significance || event.summary}`,
        relatedEventId: event.id,
        textbookRefs: event.textbookRefs || { kntt: 'Lịch sử 12 KNTT', ctst: 'Lịch sử 12 CTST', cd: 'Lịch sử 12 Cánh diều' }
      },
      explanation: `AI đã trích dẫn nguồn tư liệu gốc từ sự kiện "${event.title}" và thiết kế 4 mệnh đề Đúng/Sai chuẩn ma trận đề thi Tốt nghiệp THPT từ năm 2025. Giáo viên bắt buộc kiểm tra và duyệt trước khi lưu.`
    };
  }

  return {
    ok: true,
    stage: 'result',
    confidence: 0.94,
    draft: {
      part: 'I',
      periodId: event.periodId,
      scope: event.scope || 'vietnam',
      year: 2025,
      examCode: 'AI-GV-DUYET',
      source: 'Câu hỏi gợi ý AI-3 (Chờ GV duyệt) — Chuẩn GDPT 2018',
      question: `Nhận định nào sau đây phản ánh đúng ý nghĩa lịch sử của sự kiện "${event.title}" (${event.year})?`,
      options: [
        event.significance || event.summary,
        'Chấm dứt hoàn toàn mọi quan hệ đối ngoại đa phương của các quốc gia trong khu vực.',
        'Đưa nền kinh tế quay lại cơ chế bao cấp tập trung trước năm 1986.',
        'Xóa bỏ hoàn toàn vai trò điều phối của các tổ chức quốc tế đương thời.'
      ],
      answer: 0,
      explanation: `Sự kiện "${event.title}" (${event.year}) có ý nghĩa trọng tâm: ${event.significance || event.summary}`,
      relatedEventId: event.id,
      textbookRefs: event.textbookRefs || { kntt: 'Lịch sử 12 KNTT', ctst: 'Lịch sử 12 CTST', cd: 'Lịch sử 12 Cánh diều' }
    },
    explanation: `AI sinh 1 câu hỏi Phần I (4 lựa chọn) bám sát trường "Ý nghĩa lịch sử" của sự kiện "${event.title}" và đối chiếu 3 bộ SGK. Giáo viên có thể sửa câu dẫn, đáp án nhiễu trước khi lưu vào ngân hàng đề.`
  };
}
