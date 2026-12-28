// ==============================================================================
// LOGIC ĐIỀU KHIỂN BÁO CÁO KHOA HỌC: IMAGEHD TRÊN FPGA & ASIC TAPEOUT
// Scan-First Dispatch + Click-to-Detail + Deferred Simulators & Bilingual PDF Reader
// ==============================================================================

const WebReport = (function () {
  const PAPER_READER_INDEX = 7;
  let bookmarkedPlaceholders = {};
  let currentWeekIndex = 4;
  let currentTopicIndex = 0;
  let mermaidRenderSeq = 0;

  try {
    const savedWeek = localStorage.getItem('nckh_active_week_v3');
    if (savedWeek !== null && !isNaN(parseInt(savedWeek))) {
      currentWeekIndex = parseInt(savedWeek);
      if (currentWeekIndex < 0 || currentWeekIndex > PAPER_READER_INDEX) {
        currentWeekIndex = 4;
      }
    }
  } catch (e) {
    console.warn('LocalStorage error:', e);
  }

  try {
    bookmarkedPlaceholders = JSON.parse(localStorage.getItem('nckh_bookmarked_placeholders') || '{}');
  } catch (e) {
    console.warn('LocalStorage error:', e);
  }

  function escapeHtml(s) {
    return String(s || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function cleanText(s) {
    return String(s || '').replace(/\s+/g, ' ').trim();
  }

  function trimClause(text, maxLen) {
    const t = cleanText(text).replace(/\s*·\s*/g, ' · ').trim();
    if (!t || t.length <= maxLen) return t;
    const sliced = t.slice(0, maxLen);
    const sepIdx = Math.max(sliced.lastIndexOf('; '), sliced.lastIndexOf(', '), sliced.lastIndexOf(' '));
    const cut = sepIdx > Math.floor(maxLen * 0.55) ? sliced.slice(0, sepIdx) : sliced;
    return cut.replace(/[:;,.\-·]+$/g, '').trim() + '...';
  }

  function renderKpiStrip(kpis) {
    const kpiDeck = document.getElementById('kpi-deck');
    if (!kpiDeck) return;
    if (!kpis || kpis.length === 0) {
      kpiDeck.innerHTML = '';
      return;
    }
    kpiDeck.innerHTML = kpis
      .map((k, i) => {
        const inkColor = i === 0 || i === kpis.length - 1 ? '#1D4ED8' : '#0C1222';
        return `
          <div class="kpi-card">
            <div class="kpi-num" style="color: ${inkColor}">${escapeHtml(k.value)}</div>
            <div class="kpi-label">${escapeHtml(k.label)}</div>
            <div class="kpi-sub">${escapeHtml(k.sub)}</div>
          </div>
        `;
      })
      .join('');
  }

  function updateWeekHeaderAndTabs() {
    if (!window.WEEKS_DATA || !window.WEEKS_DATA[currentWeekIndex]) return;
    const weekData = window.WEEKS_DATA[currentWeekIndex];

    document.querySelectorAll('.session-tab-btn').forEach((btn, idx) => {
      const isSelected = idx === currentWeekIndex;
      btn.classList.toggle('active', isSelected);
      btn.setAttribute('aria-selected', isSelected ? 'true' : 'false');
    });

    const eyebrowEl = document.getElementById('intro-eyebrow');
    if (eyebrowEl) {
      eyebrowEl.textContent = 'BÁO CÁO NGHIÊN CỨU KHOA HỌC · EDGE AI & FPGA';
    }

    const introCopyMap = {
      0: {
        lead: 'Nền tảng toán học siêu vector 10.000-bit (HDC), mã hóa không gian trực giao và học thích nghi 1 lượt vượt qua hiện tượng quên thảm hại với bộ nhớ khống chế <= 126.6 KB.',
        spec: '10.000-bit HDC · <= 126.6 KB',
      },
      1: {
        lead: 'Kiểm chứng vật lý dữ liệu Radar FMCW 5.8 GHz Đại học Glasgow (1.754 mẫu), giải bài toán sụp đổ độ chính xác CNN từ 56.19% lên 88.30% trên thiết bị biên.',
        spec: 'FMCW 5.8 GHz · 88.30% Accuracy',
      },
      2: {
        lead: 'Thiết bị AI tại biên tự học liên tục phát hiện té ngã dựa trên Cảm biến Radar FMCW 5.8 GHz, lượng tử hóa INT8 và lõi Binary K-Means 0-DSP triển khai thực tế trên Intel Cyclone V FPGA (lộ trình hướng tới ASIC SkyWater 130nm).',
        spec: '60.74 MHz · 0 DSP Silicon Core',
      },
      3: {
        lead: 'Video hoạt họa xuyên suốt 31 phân đoạn (09:04) cùng toàn tuyến Xử lý Tín hiệu Radar FMCW 5.8 GHz → Vector 512 chiều [0, 1] (Dual-Branch Grid512), đối chiếu MobileNetV2 ONNX và 5 đồ thị 300 DPI chuẩn IEEE.',
        spec: '31 Phân đoạn · Grid512 · Δ +19.1%',
      },
      4: {
        lead: 'Kiến trúc phần cứng FPGA/ASIC Tuần 5: Task T5.1 chuẩn hóa f_clk vs. F_max, Latency, Throughput_clk = P / II, mảng PE 4×4 INT8, Area–Delay & công thức định cỡ PE; nối tiếp Task T5.3 giải phẫu tích chập Conv2D, DCU/PCU, trọng số FP32 · INT8 · BNN (0 DSP) và Row/Window Buffer qua video 20:28 (41 phân đoạn).',
        spec: 'T5.1 & T5.3 · Conv2D · DCU/PCU · BNN',
      },
      5: {
        lead: 'Tuần 6 — Thiết kế khối nhân cộng tích lũy pe_mac V3 (4-DFF PPA, 49 FF/PE, Latency = 1 clk, II = 1 clk) & Mô hình mô phỏng ống nước tương tác (1 PE 4-DFF + Mảng Systolic 2×2 tái sử dụng a_out/b_out), kiểm chứng WaveDrom và cocotb + NumPy.',
        spec: 'pe_mac V3 · 4-DFF · Systolic 2×2',
      },
      6: {
        lead: 'Tuần 7 — Thiết kế & kiểm chứng bit-exact PCU 1×1 (p=2, 8 PPE, 32 MAC/clk) và DCU 3×3 (n=4, 4 DPE, 36 MAC/clk, Row Buffer 3-Bank Modulo-3 + Window Buffer 192 DFF) trên 52 lớp MobileNetV2 (ImageHD FCCM 2026): 52,224/52,224 đầu ra CIFAR-10 bit-exact, ModelSim ASE 0 Err/0 Warn & video 3Blue1Brown 1080p60.',
        spec: 'PCU 1×1 & DCU 3×3 · 68 MAC/clk · Bit-Exact',
      },
    };
    const activeCopy = introCopyMap[currentWeekIndex] || introCopyMap[4] || introCopyMap[3];

    const metaEl = document.getElementById('active-week-meta');
    if (metaEl) {
      metaEl.textContent = activeCopy.lead;
    }

    const captionSpecEl = document.getElementById('intro-caption-spec');
    if (captionSpecEl) {
      captionSpecEl.textContent = activeCopy.spec;
    }

    renderKpiStrip(weekData.kpis || []);
  }

  function updateReaderHeroCard() {
    document.querySelectorAll('.session-tab-btn').forEach((btn, idx) => {
      const isSelected = idx === PAPER_READER_INDEX;
      btn.classList.toggle('active', isSelected);
      btn.setAttribute('aria-selected', isSelected ? 'true' : 'false');
    });

    const eyebrowEl = document.getElementById('intro-eyebrow');
    if (eyebrowEl) {
      eyebrowEl.textContent = 'BÁO CÁO NGHIÊN CỨU KHOA HỌC · EDGE AI & FPGA';
    }

    const metaEl = document.getElementById('active-week-meta');
    if (metaEl) {
      metaEl.textContent = 'Kho đối chiếu song ngữ nguyên bản ba công trình nền tảng: ImageHD (ĐH Nam California, USC 2024), Radar FMCW Continual Learning (ĐH Glasgow, Springer 2022) và OnlineHD Single-Pass Adaptive HDC (UC San Diego / UC Irvine, DATE 2021).';
    }

    const captionSpecEl = document.getElementById('intro-caption-spec');
    if (captionSpecEl) {
      captionSpecEl.textContent = 'USC 2024 · Glasgow 2022 · DATE 2021 · 37 Trang';
    }

    renderKpiStrip([
      { value: '37 Trang', label: '3 Bài báo khoa học gốc', sub: '10 trang USC + 21 Glasgow + 6 DATE' },
      { value: '100% Nguyên bản', label: 'Độ chuẩn định dạng', sub: 'Khung dịch thuật học thuật gắn cố định' },
      { value: '+12.1% & 8.5×', label: 'OnlineHD (DATE 2021)', sub: 'Chống bão hòa 1 lượt · Bền lỗi bit 8.5×' },
      { value: '56.19% → 383×', label: 'Glasgow 2022 & USC 2024', sub: 'Khắc phục đổi phòng · Tối ưu năng lượng' },
    ]);
  }

  function switchWeek(weekIdx, scrollToContent = false) {
    if (weekIdx !== PAPER_READER_INDEX && PaperReader.isFullscreen) {
      PaperReader.exitPdfFullscreen();
    }
    currentWeekIndex = weekIdx;
    currentTopicIndex = 0;
    try {
      localStorage.setItem('nckh_active_week_v3', weekIdx);
    } catch (e) {}

    document.querySelectorAll('.session-tab-btn').forEach((btn, idx) => {
      const isSelected = idx === weekIdx;
      btn.classList.toggle('active', isSelected);
      btn.setAttribute('aria-selected', isSelected ? 'true' : 'false');
    });

    const workspaceEl = document.getElementById('editorial-workspace');
    const tocContainer = document.getElementById('master-toc-container');
    const chaptersContainer = document.getElementById('chapters-stream-container');
    const outlineContainer = document.getElementById('article-outline-container');
    const divider = document.querySelector('.header-divider');
    const readerContainer = document.getElementById('bilingual-paper-reader-section');

    if (weekIdx === PAPER_READER_INDEX) {
      if (workspaceEl) workspaceEl.style.display = 'none';
      if (tocContainer) tocContainer.style.display = 'none';
      if (chaptersContainer) chaptersContainer.style.display = 'none';
      if (outlineContainer) outlineContainer.style.display = 'none';
      if (divider) divider.style.display = 'none';
      if (readerContainer) readerContainer.style.display = 'flex';

      updateReaderHeroCard();
      PaperReader.init();
      PaperReader.render();
    } else {
      if (readerContainer) readerContainer.style.display = 'none';
      if (workspaceEl) workspaceEl.style.display = '';
      if (tocContainer) tocContainer.style.display = '';
      if (chaptersContainer) chaptersContainer.style.display = 'block';
      if (outlineContainer) outlineContainer.style.display = '';
      if (divider) divider.style.display = 'none';

      if (window.WEEKS_DATA && window.WEEKS_DATA[weekIdx]) {
        REPORT_DATABASE = window.WEEKS_DATA[weekIdx].topics;
      }

      updateWeekHeaderAndTabs();
      renderMasterTOC();
      renderAllChaptersStream();
      renderQuickTOCDrawer();
    }

    if (scrollToContent || window.scrollY > 360) {
      scrollToWorkspace();
    } else {
      scrollToTop();
    }
  }

  function resolveInitialHashLocation() {
    const rawHash = (window.location.hash || '').replace(/^#/, '').trim();
    if (!rawHash || !Array.isArray(window.WEEKS_DATA)) return null;
    for (let wIdx = 0; wIdx < window.WEEKS_DATA.length; wIdx++) {
      const w = window.WEEKS_DATA[wIdx];
      if (w.id === rawHash) {
        return { weekIndex: wIdx, topicIndex: 0, anchorId: null };
      }
      const topics = w.topics || [];
      for (let tIdx = 0; tIdx < topics.length; tIdx++) {
        const t = topics[tIdx];
        if (t.id === rawHash || `chapter-${t.id}` === rawHash) {
          return { weekIndex: wIdx, topicIndex: tIdx, anchorId: `chapter-${t.id}` };
        }
        if ((t.htmlContent || '').includes(`id="${rawHash}"`)) {
          return { weekIndex: wIdx, topicIndex: tIdx, anchorId: rawHash };
        }
      }
    }
    return null;
  }

  function init() {
    PaperReader.init();
    const hashLoc = resolveInitialHashLocation();
    if (hashLoc) {
      currentWeekIndex = hashLoc.weekIndex;
      currentTopicIndex = hashLoc.topicIndex;
      try {
        localStorage.setItem('nckh_active_week_v3', currentWeekIndex);
      } catch (e) {}
    }
    if (currentWeekIndex === PAPER_READER_INDEX) {
      switchWeek(PAPER_READER_INDEX);
    } else {
      if (window.WEEKS_DATA && window.WEEKS_DATA[currentWeekIndex]) {
        REPORT_DATABASE = window.WEEKS_DATA[currentWeekIndex].topics;
      }
      updateWeekHeaderAndTabs();
      renderMasterTOC();
      renderAllChaptersStream();
      renderQuickTOCDrawer();
      if (hashLoc && hashLoc.anchorId) {
        requestAnimationFrame(() => {
          const el = document.getElementById(hashLoc.anchorId);
          if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        });
      }
    }
    setupScrollProgress();
    setupKeyboardShortcuts();
    setupLightboxEvents();
    setupSelectionTranslate();
  }

  function getMajorTopicEntries() {
    return (REPORT_DATABASE || []).map((topic, idx) => ({
      idx,
      anchor: `chapter-${topic.id}`,
      label: topic.menuTitle || topic.shortTitle || topic.title,
    }));
  }

  // Mục lục chuyên đề cột trái chuẩn Mẫu B
  function renderMasterTOC() {
    const titleEl = document.getElementById('master-toc-title');
    if (titleEl) {
      const weekGroupTitles = {
        0: 'Tuần 01 · Nền tảng Thuật toán',
        1: 'Tuần 02 · Radar Glasgow',
        2: 'Tuần 03 · K-Means RTL',
        3: 'Tuần 04 · Vector & Grid512',
        4: 'Tuần 05 · Kiến trúc Hệ thống',
      };
      titleEl.textContent = weekGroupTitles[currentWeekIndex] || 'Chuyên đề trong tuần';
    }
    const container = document.getElementById('master-toc-list');
    if (!container) return;
    const entries = getMajorTopicEntries();
    container.innerHTML = `<ul class="toc-flat-list">${entries
      .map((entry) => {
        const isActive = entry.idx === currentTopicIndex;
        return `<li><a class="toc-flat-link ${isActive ? 'active' : ''}" ${isActive ? 'aria-current="page"' : ''} href="#${escapeHtml(entry.anchor)}" onclick="WebReport.selectTopic(${entry.idx}); return false;">${escapeHtml(entry.label)}</a></li>`;
      })
      .join('')}</ul>`;
  }

  function renderQuickTOCDrawer() {
    const drawerBody = document.getElementById('quick-toc-drawer-body');
    if (!drawerBody) return;
    const entries = getMajorTopicEntries();
    drawerBody.innerHTML = `<ul class="drawer-flat-list">${entries
      .map((entry) => {
        const isActive = entry.idx === currentTopicIndex;
        return `<li><a class="drawer-flat-link ${isActive ? 'active' : ''}" ${isActive ? 'aria-current="page"' : ''} href="#${escapeHtml(entry.anchor)}" onclick="WebReport.closeQuickTOC(); WebReport.selectTopic(${entry.idx}); return false;">${escapeHtml(entry.label)}</a></li>`;
      })
      .join('')}</ul>`;
  }

  function selectTopic(idx, scrollToPanel = true) {
    const total = (REPORT_DATABASE || []).length;
    if (idx < 0 || idx >= total) return;
    currentTopicIndex = idx;
    renderMasterTOC();
    renderAllChaptersStream();
    renderQuickTOCDrawer();
    if (scrollToPanel) {
      const ws = document.getElementById('editorial-workspace');
      if (ws) ws.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  // Split dense prose paragraphs (>230 chars) into crisp scannable bullets while protecting links, code & LaTeX
  function structureLongParagraphHtml(innerHtml) {
    const tmp = document.createElement('div');
    tmp.innerHTML = innerHtml;
    if (tmp.querySelector('img, canvas, iframe, svg')) return innerHtml;
    const textLen = cleanText(tmp.textContent).length;
    if (textLen < 230) return innerHtml;

    const tokens = [];
    const tokenized = innerHtml
      .replace(/<a\b[^>]*>.*?<\/a>/gi, (m) => {
        tokens.push(m);
        return `__TOK_${tokens.length - 1}__`;
      })
      .replace(/<code>.*?<\/code>/gi, (m) => {
        tokens.push(m);
        return `__TOK_${tokens.length - 1}__`;
      })
      .replace(/\$\$[\s\S]*?\$\$|\$[^$\n]+\$/g, (m) => {
        tokens.push(m);
        return `__TOK_${tokens.length - 1}__`;
      })
      .replace(/&[A-Za-z0-9#]+;/g, (m) => {
        tokens.push(m);
        return `__TOK_${tokens.length - 1}__`;
      });

    const parts = tokenized
      .replace(/(\d)\.(\d)/g, '$1__DOT__$2')
      .replace(/\b(et al|v\d+|Sec|Fig|Alg|e\.g|i\.e)\./gi, '$1__DOT__')
      .split(/\s*;\s+|\.\s+(?=[A-ZĐÂĂÊÔƠƯ<_*`("'])/)
      .map((p) =>
        p
          .replace(/__DOT__/g, '.')
          .replace(/__TOK_(\d+)__/g, (_, i) => tokens[Number(i)])
          .trim()
      )
      .filter((p) => cleanText(p).length > 3);

    if (parts.length <= 1) return innerHtml;
    return `<ul class="detail-bullets">${parts.map((p) => `<li>${p}</li>`).join('')}</ul>`;
  }

  const TECH_ACRONYMS = new Set([
    'FPGA', 'ASIC', 'RTL', 'IP', 'HDC', 'DSP', 'BRAM', 'SRAM', 'CNN', 'BNN', 'ONNX',
    'INT8', 'FP32', 'FMCW', 'CVD', 'GAP', 'STA', 'PLL', 'MUX', 'ADD', 'DFF', 'FSM',
    'XOR', 'RMW', 'DMA', 'M10K', 'ALMS', 'ALM', 'USC', 'IEEE', 'II', 'PE', 'PPA',
    'SP', 'SDP', 'TDP', 'FIFO', 'SOC', 'CPU', 'GPU', 'NMI', 'ACC', 'FAR', 'FPS',
    'MHZ', 'GHZ', 'KB', 'MB', 'NS', 'MS', 'T5.1', 'T5.3', 'T5.4', 'V3.1', '1D', '2D', '3D',
    'DCU', 'PCU', 'CONV2D', 'IMAGEHD', 'W', 'MAC',
    'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'
  ]);

  function normalizeScreamingCaps(text) {
    const s = cleanText(text || '');
    if (!s) return '';
    const letters = s.replace(/[^A-Za-zÀ-ỹ]/g, '');
    if (letters.length < 6) return s;
    const upperCount = letters.replace(/[^A-ZÀÁẢÃẠĂẮẰẲẴẶÂẤẦẨẪẬĐÈÉẺẼẸÊẾỀỂỄỆÌÍỈĨỊÒÓỎÕỌÔỐỒỔỖỘƠỚỜỞỠỢÙÚỦŨỤƯỨỪỬỮỰỲÝỶỸỴ]/g, '').length;
    if (upperCount / letters.length < 0.72) return s;

    const lower = s.toLocaleLowerCase('vi-VN');
    let capitalizeNext = true;
    return lower.replace(/([A-Za-zÀ-ỹ0-9_+-]+(?:\.[A-Za-zÀ-ỹ0-9_+-]+)*)|([:·—–(-]\s*|\.\s+)/g, (match, word, sep) => {
      if (sep) {
        capitalizeNext = true;
        return sep;
      }
      const up = word.toUpperCase();
      if (TECH_ACRONYMS.has(up)) {
        capitalizeNext = false;
        if (up === 'MHZ') return 'MHz';
        if (up === 'GHZ') return 'GHz';
        if (up === 'ALMS') return 'ALMs';
        if (up === 'SOC') return 'SoC';
        if (up === 'IMAGEHD') return 'ImageHD';
        if (up === 'CONV2D') return 'Conv2D';
        return up;
      }
      if (capitalizeNext) {
        capitalizeNext = false;
        return word.charAt(0).toLocaleUpperCase('vi-VN') + word.slice(1);
      }
      return word;
    });
  }

  function formatOutlineHeadingHtml(rawText) {
    let s = cleanText(rawText || '');
    // Convert common inline LaTeX math tokens inside headings into clean plain tokens first
    s = s.replace(/\$([^$]+)\$/g, (_, mathInner) => {
      return mathInner
        .replace(/\\text\{([^}]*)\}/g, '$1')
        .replace(/\\mathrm\{([^}]*)\}/g, '$1')
        .replace(/\\mathbf\{([^}]*)\}/g, '$1')
        .replace(/\\max\b/g, 'max')
        .replace(/\\min\b/g, 'min')
        .replace(/\\times\b/g, '×')
        .replace(/\\rightarrow\b|\\to\b/g, '→')
        .replace(/\\le\b/g, '≤')
        .replace(/\\ge\b/g, '≥');
    });
    s = normalizeScreamingCaps(s);
    if (s.length > 54) {
      s = s.replace(/\s*\([^)]{10,}\)\s*$/, '').trim();
    }
    s = trimClause(s, 58);

    let safe = escapeHtml(s);
    safe = safe
      .replace(/\b([fFTL])_\{([^}]+)\}/g, '<em>$1</em><sub>$2</sub>')
      .replace(/\b([fFTL])_([A-Za-z0-9]+)\b/g, '<em>$1</em><sub>$2</sub>')
      .replace(/_\{([^}]+)\}/g, '<sub>$1</sub>');
    return safe;
  }

  let activeOutlineHeadings = [];

  function updateOutlineScrollSpy() {
    if (currentWeekIndex === PAPER_READER_INDEX || activeOutlineHeadings.length === 0) return;
    const links = Array.from(document.querySelectorAll('#article-outline-list a'));
    if (links.length === 0) return;

    let currentId = activeOutlineHeadings[0].id;
    for (const h of activeOutlineHeadings) {
      if (h.getBoundingClientRect().top <= 128) {
        currentId = h.id;
      }
    }
    links.forEach((a) => {
      a.classList.toggle('active', a.getAttribute('data-target-id') === currentId);
    });
  }

  function renderArticleOutline(panelEl) {
    const listEl = document.getElementById('article-outline-list');
    if (!listEl || !panelEl) return;

    const bodyEl = panelEl.querySelector('.chapter-body-content');
    if (!bodyEl) {
      listEl.innerHTML = '';
      activeOutlineHeadings = [];
      return;
    }

    const h2List = Array.from(bodyEl.querySelectorAll(':scope > h2[id]:not(.doc-lede-heading)'));
    const h3List = Array.from(bodyEl.querySelectorAll(':scope > h3[id]'));
    let selector = ':scope > h2[id]:not(.doc-lede-heading), :scope > h3[id], .review-question-card[id]';
    let primaryTag = 'H2';

    if (h2List.length <= 1 && h3List.length >= 2) {
      selector = ':scope > h3[id], :scope > h4[id], .review-question-card[id]';
      primaryTag = 'H3';
    }

    const headings = Array.from(bodyEl.querySelectorAll(selector));
    activeOutlineHeadings = headings;

    if (headings.length === 0) {
      listEl.innerHTML = '<li class="outline-empty">Đọc liền mạch toàn bài</li>';
      return;
    }

    listEl.innerHTML = headings
      .map((h, idx) => {
        const isRqCard = h.classList.contains('review-question-card');
        const isSub = isRqCard || h.tagName !== primaryTag;
        let rawHeadingText = h.textContent;
        if (isRqCard) {
          const rqNum = h.querySelector('.rq-num');
          const rqTitle = h.querySelector('.rq-title');
          rawHeadingText = `${rqNum ? rqNum.textContent.trim() : ''} · ${rqTitle ? rqTitle.textContent.trim() : ''}`;
        }
        const labelHtml = formatOutlineHeadingHtml(rawHeadingText);
        const cls = [isSub ? 'outline-sub' : '', idx === 0 ? 'active' : ''].filter(Boolean).join(' ');
        return `<li><a href="#${escapeHtml(h.id)}" data-target-id="${escapeHtml(h.id)}" class="${cls}" onclick="WebReport.scrollToAnchor('${escapeHtml(h.id)}'); return false;">${labelHtml}</a></li>`;
      })
      .join('');
  }

  // Open-Scroll Technical Specification Body (Direction B — zero nested accordions, zero paragraph chopping)
  function buildTopicDetailHtml(topic) {
    const wrap = document.createElement('div');
    wrap.className = 'chapter-body-content';
    wrap.innerHTML = topic.htmlContent || '';

    // Hide duplicate top-level H1 visually while keeping its anchor ID in the DOM
    const firstH1 = wrap.querySelector(':scope > h1');
    if (firstH1) {
      firstH1.classList.add('sr-only-heading');
    }

    // If a report uses a single H2 right at the top as a subtitle before H3 sections, style it quietly
    const topH2s = wrap.querySelectorAll(':scope > h2');
    const topH3s = wrap.querySelectorAll(':scope > h3');
    if (topH2s.length === 1 && topH3s.length >= 2) {
      topH2s[0].classList.add('doc-lede-heading');
    }

    // Convert Mermaid code blocks into deferred interactive diagram containers
    wrap.querySelectorAll('pre code.language-mermaid, pre.mermaid').forEach((codeEl) => {
      const preEl = codeEl.tagName === 'PRE' ? codeEl : codeEl.parentElement;
      const div = document.createElement('div');
      div.className = 'mermaid';
      div.dataset.mermaidPending = 'true';
      div.dataset.mermaidCode = codeEl.textContent.trim();
      div.textContent = 'Đang chuẩn bị sơ đồ...';
      div.title = 'Nhấp để phóng to sơ đồ';
      div.onclick = () => {
        const svg = div.querySelector('svg');
        if (svg) openSvgLightbox(svg);
      };
      preEl.replaceWith(div);
    });

    return wrap.outerHTML;
  }

  // Master-Detail Open-Scroll Specification View (Direction B)
  function renderAllChaptersStream() {
    const container = document.getElementById('chapters-stream-container');
    if (!container) return;
    const total = (REPORT_DATABASE || []).length;
    if (total === 0) {
      container.innerHTML = '';
      return;
    }
    if (currentTopicIndex < 0 || currentTopicIndex >= total) currentTopicIndex = 0;

    const topic = REPORT_DATABASE[currentTopicIndex];
    const headline = topic.shortTitle || topic.menuTitle || topic.title;
    const summary = cleanText(topic.summary || '');
    const detailInner = buildTopicDetailHtml(topic);

    const prevDisabled = currentTopicIndex === 0 ? 'disabled' : '';
    const nextDisabled = currentTopicIndex >= total - 1 ? 'disabled' : '';

    container.innerHTML = `
      <article class="active-topic-panel topic-detail" id="chapter-${escapeHtml(topic.id)}">
        <header class="doc-header active-topic-header">
          <h2 class="active-topic-title">${escapeHtml(headline)}</h2>
          ${summary ? `<p class="doc-subtitle active-topic-summary">${escapeHtml(summary)}</p>` : ''}
          <div class="spec-ribbon">
            <span><strong>Hạng mục:</strong> Chuyên đề ${currentTopicIndex + 1} / ${total}${topic.code ? ` · ${escapeHtml(normalizeScreamingCaps(topic.code))}` : ''}</span>
            ${topic.category ? `<span><strong>Nhóm:</strong> ${escapeHtml(normalizeScreamingCaps(topic.category))}</span>` : ''}
            ${topic.readTime ? `<span><strong>Thời lượng đọc:</strong> ${escapeHtml(topic.readTime)}</span>` : ''}
          </div>
        </header>
        <div class="active-topic-body">
          ${detailInner}
        </div>
        <footer class="chapter-pager">
          <button type="button" class="pager-btn" ${prevDisabled} onclick="WebReport.selectTopic(${currentTopicIndex - 1})">← Chuyên đề trước</button>
          <span class="pager-status">Chuyên đề ${currentTopicIndex + 1} / ${total}</span>
          <button type="button" class="pager-btn" ${nextDisabled} onclick="WebReport.selectTopic(${currentTopicIndex + 1})">Chuyên đề tiếp theo →</button>
        </footer>
      </article>
    `;

    const panelEl = container.querySelector('.active-topic-panel');
    renderArticleOutline(panelEl);
    activateDetailContent(panelEl);
    updateOutlineScrollSpy();
  }

  function isElementVisibleInStream(node) {
    return !node.closest('[hidden]');
  }

  function fitWideEquations(rootEl) {
    const scope = rootEl || document;
    const containers = scope.querySelectorAll('.chapter-body-content mjx-container[display="true"]');
    const isDesktop = window.innerWidth >= 768;
    containers.forEach((mjx) => {
      mjx.style.fontSize = '';
      mjx.style.overflowX = '';
      if (!isDesktop) return;
      const parent = mjx.parentElement;
      if (!parent) return;
      const availW = parent.clientWidth - 4;
      const contentW = mjx.scrollWidth;
      if (availW > 120 && contentW > availW) {
        const ratio = Math.max(0.72, Math.floor(((availW - 2) / contentW) * 1000) / 1000);
        mjx.style.fontSize = `${(ratio * 100).toFixed(1)}%`;
        mjx.style.overflowX = 'visible';
      }
    });
  }

  window.addEventListener('resize', () => {
    fitWideEquations(document.getElementById('chapters-stream-container'));
  });

  function scheduleMathJaxTypeset(detailEl, attempt = 0) {
    if (!detailEl || !document.body.contains(detailEl) || !isElementVisibleInStream(detailEl)) return;
    if (detailEl.dataset.mathTypeset === 'true') return;

    const mathTargets = Array.from(detailEl.querySelectorAll('.sub-dispatch-detail:not([hidden]), .chapter-body-content')).filter(isElementVisibleInStream);
    const targetList = mathTargets.length > 0 ? mathTargets : [detailEl];

    if (window.MathJax && typeof window.MathJax.typesetPromise === 'function') {
      detailEl.dataset.mathTypeset = 'true';
      window.MathJax.typesetPromise(targetList)
        .then(() => fitWideEquations(detailEl))
        .catch((err) => {
          console.warn('MathJax typeset warning:', err);
        });
      return;
    }

    if (window.MathJax && window.MathJax.startup && window.MathJax.startup.promise) {
      window.MathJax.startup.promise = window.MathJax.startup.promise.then(() => {
        if (window.MathJax.typesetPromise && detailEl.dataset.mathTypeset !== 'true') {
          detailEl.dataset.mathTypeset = 'true';
          return window.MathJax.typesetPromise(targetList)
            .then(() => fitWideEquations(detailEl))
            .catch((err) => {
              console.warn('MathJax typeset warning:', err);
            });
        }
      }).catch((err) => {
        console.warn('MathJax startup warning:', err);
      });
      return;
    }

    if (attempt < 20) {
      setTimeout(() => scheduleMathJaxTypeset(detailEl, attempt + 1), 250);
    }
  }

  function initMasterVideoPlayer(rootEl) {
    if (!rootEl || rootEl.dataset.playerInit === 'true') return;
    const timeline = Array.isArray(window.WEEK4_MASTER_TIMELINE) ? window.WEEK4_MASTER_TIMELINE : [];
    rootEl.dataset.playerInit = 'true';

    const getPartKey = (title) => {
      if (/phần\s+IV(?:\b|:|\.)/i.test(title)) return 'P4';
      if (/phần\s+V(?:\b|:|\.)|Outro/i.test(title)) return 'P5';
      if (/phần\s+III(?:\b|:|\.)/i.test(title)) return 'P3';
      if (/phần\s+II(?:\b|:|\.)/i.test(title)) return 'P2';
      if (/phần\s+I(?:\b|:|\.)/i.test(title)) return 'P1';
      return 'INTRO';
    };

    const filterDefs = [
      { key: 'ALL', label: `Tất cả (${timeline.length})` },
      { key: 'P1', label: 'I · AI & DSP' },
      { key: 'P2', label: 'II · HDC 10k' },
      { key: 'P3', label: 'III · K-Means' },
      { key: 'P4', label: 'IV · Thích ứng' },
      { key: 'P5', label: 'V · Tổng kết' },
    ];

    rootEl.innerHTML = `
      <div class="master-video-shell">
        <div class="master-video-topbar">
          <div class="master-video-now">
            <span class="master-now-badge" id="mv-now-badge">00:00.00</span>
            <span class="master-now-title" id="mv-now-title">${timeline[0] ? escapeHtml(timeline[0].title) : 'Video Thuyết Trình Xuyên Suốt Toàn Dự Án'}</span>
          </div>
          <div class="master-video-controls-bar">
            <div class="master-speed-group" role="group" aria-label="Tốc độ phát video">
              <button type="button" class="master-speed-btn active" data-rate="1">1.0×</button>
              <button type="button" class="master-speed-btn" data-rate="1.25">1.25×</button>
              <button type="button" class="master-speed-btn" data-rate="1.5">1.5×</button>
            </div>
          </div>
        </div>
        <div class="master-video-stage">
          <video id="master-presentation-video" controls playsinline preload="metadata">
            <source src="media/Radar_HDC_Thuyet_Trinh_Xuyen_Suot_Du_An_web.mp4" type="video/mp4" />
            Trình duyệt không hỗ trợ phát thẻ video HTML5.
          </video>
        </div>
        <div class="master-timeline-panel">
          <div class="master-timeline-header">
            <span class="master-timeline-heading">Mục lục ${timeline.length} phân đoạn tương tác (Bấm để nhảy mốc)</span>
            <div class="master-timeline-filters" id="mv-timeline-filters">
              ${filterDefs.map((f, i) => `<button type="button" class="timeline-filter-pill ${i === 0 ? 'active' : ''}" data-part="${f.key}">${escapeHtml(f.label)}</button>`).join('')}
            </div>
          </div>
          <div class="master-timeline-grid" id="mv-timeline-grid">
            ${timeline.map((seg, i) => `
              <button type="button" class="timeline-seg-btn ${i === 0 ? 'is-active' : ''}" data-idx="${i}" data-start="${seg.start}" data-end="${seg.end}" data-part="${getPartKey(seg.title)}">
                <span class="timeline-seg-time">${escapeHtml(seg.start_exact)}</span>
                <span class="timeline-seg-body">
                  <span class="timeline-seg-title">${escapeHtml(seg.title)}</span>
                  <span class="timeline-seg-meta">#${escapeHtml(String(seg.seg_id))} · ${escapeHtml(seg.start_exact)} → ${escapeHtml(seg.end_exact)} (${Number(seg.duration).toFixed(1)} s)</span>
                </span>
              </button>
            `).join('')}
          </div>
        </div>
      </div>
    `;

    const videoEl = rootEl.querySelector('#master-presentation-video');
    const nowBadge = rootEl.querySelector('#mv-now-badge');
    const nowTitle = rootEl.querySelector('#mv-now-title');
    const segButtons = Array.from(rootEl.querySelectorAll('.timeline-seg-btn'));
    const filterButtons = Array.from(rootEl.querySelectorAll('.timeline-filter-pill'));
    const speedButtons = Array.from(rootEl.querySelectorAll('.master-speed-btn'));

    speedButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        const rate = parseFloat(btn.dataset.rate || '1');
        if (videoEl) videoEl.playbackRate = rate;
        speedButtons.forEach((b) => b.classList.toggle('active', b === btn));
      });
    });

    filterButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        const part = btn.dataset.part || 'ALL';
        filterButtons.forEach((b) => b.classList.toggle('active', b === btn));
        segButtons.forEach((sb) => {
          const match = part === 'ALL' || sb.dataset.part === part || (part === 'P1' && sb.dataset.part === 'INTRO');
          sb.style.display = match ? '' : 'none';
        });
      });
    });

    const setActiveIdx = (activeIdx) => {
      segButtons.forEach((b, idx) => b.classList.toggle('is-active', idx === activeIdx));
      const activeSeg = timeline[activeIdx];
      if (activeSeg && nowBadge && nowTitle) {
        nowBadge.textContent = `${activeSeg.start_exact} → ${activeSeg.end_exact}`;
        nowTitle.textContent = activeSeg.title;
      }
    };

    segButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = parseInt(btn.dataset.idx || '0', 10);
        const startSec = parseFloat(btn.dataset.start || '0');
        setActiveIdx(idx);
        if (videoEl) {
          videoEl.currentTime = startSec;
          const p = videoEl.play();
          if (p && typeof p.catch === 'function') p.catch(() => {});
        }
      });
    });

    if (videoEl) {
      videoEl.addEventListener('timeupdate', () => {
        const t = videoEl.currentTime || 0;
        const foundIdx = timeline.findIndex((seg) => t >= seg.start - 0.05 && t < seg.end);
        if (foundIdx >= 0) {
          setActiveIdx(foundIdx);
        }
      });
    }
  }

  function initT53VideoPlayer(rootEl) {
    if (!rootEl || rootEl.dataset.playerInit === 'true') return;
    const timeline = Array.isArray(window.WEEK5_T53_TIMELINE) ? window.WEEK5_T53_TIMELINE : [];
    rootEl.dataset.playerInit = 'true';

    const getChapterKey = (seg) => {
      const ch = String(seg.chapter || '').trim();
      if (ch === 'Chương V') return 'CH5';
      if (ch === 'Chương IV') return 'CH4';
      if (ch === 'Chương III') return 'CH3';
      if (ch === 'Chương II') return 'CH2';
      return 'CH1';
    };

    const isWeightSegment = (seg) => {
      const key = String(seg.key || '');
      if (/^18[b-e]_wtyp_/i.test(key)) return true;
      return String(seg.label || '').includes('Giải phẫu Trọng số W');
    };

    const countByKey = (key) => {
      if (key === 'ALL') return timeline.length;
      if (key === 'WTYP') return timeline.filter(isWeightSegment).length;
      return timeline.filter((s) => getChapterKey(s) === key).length;
    };

    const filterDefs = [
      { key: 'ALL', label: `Tất cả (${countByKey('ALL')})` },
      { key: 'CH1', label: `Chương I (${countByKey('CH1')})` },
      { key: 'CH2', label: `Chương II (${countByKey('CH2')})` },
      { key: 'CH3', label: `Chương III (${countByKey('CH3')})` },
      { key: 'WTYP', label: `FP32 · INT8 · BNN (${countByKey('WTYP')})` },
      { key: 'CH4', label: `Chương IV (${countByKey('CH4')})` },
      { key: 'CH5', label: `Chương V (${countByKey('CH5')})` },
    ];

    const firstSeg = timeline[0];
    const lastSeg = timeline[timeline.length - 1];
    const totalClock = lastSeg ? String(lastSeg.mmss_range || '20:28').split('–').slice(-1)[0].trim() : '20:28';
    const weightFirstIdx = timeline.findIndex(isWeightSegment);
    const weightSegs = timeline.filter(isWeightSegment);
    const weightStartClock = weightSegs.length ? String(weightSegs[0].mmss_range || '09:56').split('–')[0].trim() : '09:56';
    const weightEndClock = weightSegs.length ? String(weightSegs[weightSegs.length - 1].mmss_range || '11:26').split('–').slice(-1)[0].trim() : '11:26';

    rootEl.innerHTML = `
      <div class="master-video-shell t53-video-shell">
        <div class="master-video-topbar">
          <div class="master-video-now">
            <span class="master-now-badge" id="t53-now-badge">${firstSeg ? escapeHtml(firstSeg.mmss_range) : `00:00 – ${escapeHtml(totalClock)}`}</span>
            <span class="master-now-title" id="t53-now-title">${firstSeg ? escapeHtml(firstSeg.label) : 'Báo cáo Toàn diện Tuần 5: Tích chập CNN, Trọng số W & Kiến trúc FPGA'}</span>
          </div>
          <div class="master-video-controls-bar">
            ${weightFirstIdx >= 0 ? `<button type="button" class="master-jump-btn" id="t53-jump-weights" title="Nhảy thẳng tới cụm ${weightSegs.length} cảnh Giải phẫu Trọng số FP32 · INT8 · BNN (${escapeHtml(weightStartClock)} – ${escapeHtml(weightEndClock)})">FP32 · INT8 · BNN (${escapeHtml(weightStartClock)})</button>` : ''}
            <div class="master-speed-group" role="group" aria-label="Tốc độ phát video">
              <button type="button" class="master-speed-btn active" data-rate="1">1.0×</button>
              <button type="button" class="master-speed-btn" data-rate="1.25">1.25×</button>
              <button type="button" class="master-speed-btn" data-rate="1.5">1.5×</button>
            </div>
          </div>
        </div>
        <div class="master-video-stage">
          <video id="t53-presentation-video" controls playsinline preload="metadata" poster="images/w5/t53_video_poster.jpg?v=2028">
            <source src="media/Tuan5_Bao_Cao_Tich_Chap_CNN_FPGA_1080p60_web.mp4?v=2028" type="video/mp4" />
            Trình duyệt không hỗ trợ phát thẻ video HTML5.
          </video>
        </div>
        <div class="master-timeline-panel">
          <div class="master-timeline-header">
            <span class="master-timeline-heading">Mục lục ${timeline.length} phân đoạn tương tác · ${escapeHtml(totalClock)} (Bấm để nhảy mốc)</span>
            <div class="master-timeline-filters" id="t53-timeline-filters">
              ${filterDefs.map((f, i) => `<button type="button" class="timeline-filter-pill ${i === 0 ? 'active' : ''}" data-part="${f.key}">${escapeHtml(f.label)}</button>`).join('')}
            </div>
          </div>
          <div class="master-timeline-grid" id="t53-timeline-grid">
            ${timeline.map((seg, i) => {
              const startClock = String(seg.mmss_range || '00:00').split('–')[0].trim();
              const weightFlag = isWeightSegment(seg) ? 'true' : 'false';
              return `
                <button type="button" class="timeline-seg-btn ${i === 0 ? 'is-active' : ''}" data-idx="${i}" data-seg-num="${seg.idx}" data-start="${seg.abs_start}" data-end="${seg.abs_end}" data-part="${getChapterKey(seg)}" data-wtyp="${weightFlag}">
                  <span class="timeline-seg-time">${escapeHtml(startClock)}</span>
                  <span class="timeline-seg-body">
                    <span class="timeline-seg-title">${escapeHtml(seg.label)}</span>
                    <span class="timeline-seg-meta">#${String(seg.idx).padStart(2, '0')} · ${escapeHtml(seg.chapter)} · ${escapeHtml(seg.mmss_range)} (${Number(seg.duration).toFixed(1)} s)</span>
                  </span>
                </button>
              `;
            }).join('')}
          </div>
        </div>
      </div>
    `;

    const videoEl = rootEl.querySelector('#t53-presentation-video');
    const nowBadge = rootEl.querySelector('#t53-now-badge');
    const nowTitle = rootEl.querySelector('#t53-now-title');
    const jumpWeightsBtn = rootEl.querySelector('#t53-jump-weights');
    const segButtons = Array.from(rootEl.querySelectorAll('.timeline-seg-btn'));
    const filterButtons = Array.from(rootEl.querySelectorAll('.timeline-filter-pill'));
    const speedButtons = Array.from(rootEl.querySelectorAll('.master-speed-btn'));

    speedButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        const rate = parseFloat(btn.dataset.rate || '1');
        if (videoEl) videoEl.playbackRate = rate;
        speedButtons.forEach((b) => b.classList.toggle('active', b === btn));
      });
    });

    const applyFilter = (partKey) => {
      filterButtons.forEach((b) => b.classList.toggle('active', (b.dataset.part || 'ALL') === partKey));
      segButtons.forEach((sb) => {
        const match =
          partKey === 'ALL' ||
          (partKey === 'WTYP' ? sb.dataset.wtyp === 'true' : sb.dataset.part === partKey);
        sb.style.display = match ? '' : 'none';
      });
    };

    filterButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        applyFilter(btn.dataset.part || 'ALL');
      });
    });

    const setActiveIdx = (activeIdx) => {
      segButtons.forEach((b, idx) => b.classList.toggle('is-active', idx === activeIdx));
      const activeSeg = timeline[activeIdx];
      if (activeSeg && nowBadge && nowTitle) {
        nowBadge.textContent = activeSeg.mmss_range;
        nowTitle.textContent = activeSeg.label;
      }
    };

    const seekToSegmentIndex = (idx) => {
      const seg = timeline[idx];
      if (!seg) return;
      setActiveIdx(idx);
      if (videoEl) {
        const targetSec = Number(seg.abs_start) || 0;
        const applySeek = () => {
          try {
            videoEl.currentTime = targetSec;
          } catch (e) {}
          const p = videoEl.play();
          if (p && typeof p.catch === 'function') p.catch(() => {});
        };
        if (videoEl.readyState >= 1) {
          applySeek();
        } else {
          videoEl.addEventListener('loadedmetadata', applySeek, { once: true });
          videoEl.load();
        }
      }
      const targetBtn = segButtons[idx];
      if (targetBtn && targetBtn.style.display !== 'none') {
        targetBtn.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }
    };

    if (jumpWeightsBtn && weightFirstIdx >= 0) {
      jumpWeightsBtn.addEventListener('click', () => {
        applyFilter('WTYP');
        seekToSegmentIndex(weightFirstIdx);
      });
    }

    segButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = parseInt(btn.dataset.idx || '0', 10);
        seekToSegmentIndex(idx);
      });
    });

    if (videoEl) {
      videoEl.addEventListener('timeupdate', () => {
        const t = videoEl.currentTime || 0;
        const foundIdx = timeline.findIndex((seg) => t >= Number(seg.abs_start) - 0.05 && t < Number(seg.abs_end));
        if (foundIdx >= 0) {
          setActiveIdx(foundIdx);
        }
      });
    }
  }

  function activateDetailContent(detailEl) {
    if (!detailEl || !isElementVisibleInStream(detailEl)) return;

    // 1. Deferred Mermaid rendering only inside visible containers + click-to-zoom binding
    const allMermaids = Array.from(detailEl.querySelectorAll('.mermaid')).filter(isElementVisibleInStream);
    allMermaids.forEach((node) => {
      if (!node.dataset.zoomBound) {
        node.dataset.zoomBound = 'true';
        node.title = 'Nhấp để phóng to sơ đồ';
        node.addEventListener('click', () => {
          const svg = node.querySelector('svg');
          if (svg) openSvgLightbox(svg);
        });
      }
    });

    const pendingMermaids = allMermaids.filter((node) => node.dataset.mermaidPending === 'true');
    pendingMermaids.forEach(async (node) => {
      const code = node.dataset.mermaidCode || '';
      node.removeAttribute('data-mermaid-pending');
      if (window.mermaid && typeof window.mermaid.render === 'function' && code) {
        try {
          const id = `nckh-mermaid-${++mermaidRenderSeq}`;
          const { svg, bindFunctions } = await window.mermaid.render(id, code);
          node.innerHTML = svg;
          if (typeof bindFunctions === 'function') bindFunctions(node);
        } catch (err) {
          console.warn('Mermaid render warning:', err);
        }
      }
    });

    // 2. Deferred MathJax typesetting on visible subtrees (retries safely while MathJax CDN loads)
    scheduleMathJaxTypeset(detailEl);

    // 3. Lightbox zoom click binding on images
    detailEl.querySelectorAll('img').forEach((img) => {
      if (!img.classList.contains('zoomable-img')) {
        img.classList.add('zoomable-img');
        img.onclick = () => openLightbox(img.src);
      }
    });

    // 4. Bookmark restore
    Object.keys(bookmarkedPlaceholders).forEach((id) => {
      if (bookmarkedPlaceholders[id]) {
        const btn = detailEl.querySelector(`#${id} .btn-mark-ready`);
        if (btn) {
          btn.classList.add('bookmarked');
          btn.innerHTML = `★ Đã ghim cần vẽ`;
        }
      }
    });

    // 5. Deferred canvas simulators & Week 4 Master Video Player
    const plinkoCanvas = detailEl.querySelector('#plinko-canvas');
    if (plinkoCanvas && isElementVisibleInStream(plinkoCanvas) && !plinkoCanvas.dataset.simInit) {
      plinkoCanvas.dataset.simInit = 'true';
      requestAnimationFrame(() => {
        if (window.PlinkoSim && window.PlinkoSim.init) window.PlinkoSim.init();
      });
    }

    const hdcCanvas = detailEl.querySelector('#hdc-survey-canvas');
    if (hdcCanvas && isElementVisibleInStream(hdcCanvas) && !hdcCanvas.dataset.simInit) {
      hdcCanvas.dataset.simInit = 'true';
      requestAnimationFrame(() => {
        if (window.HDCSurveySim && window.HDCSurveySim.init) window.HDCSurveySim.init();
      });
    }

    const accumSim = detailEl.querySelector('#accum-vector-sim');
    if (accumSim && isElementVisibleInStream(accumSim) && !accumSim.dataset.simInit) {
      accumSim.dataset.simInit = 'true';
      requestAnimationFrame(() => {
        if (window.AccumVectorSim && window.AccumVectorSim.init) window.AccumVectorSim.init();
      });
    }

    const masterVideoRoot = detailEl.querySelector('#master-video-player-root');
    if (masterVideoRoot && isElementVisibleInStream(masterVideoRoot) && !masterVideoRoot.dataset.playerInit) {
      initMasterVideoPlayer(masterVideoRoot);
    }

    const t53VideoRoot = detailEl.querySelector('#t53-video-player-root');
    if (t53VideoRoot && isElementVisibleInStream(t53VideoRoot) && !t53VideoRoot.dataset.playerInit) {
      initT53VideoPlayer(t53VideoRoot);
    }

    const peMacSimEl = detailEl.querySelector('#pe-mac-water-sim');
    if (peMacSimEl && isElementVisibleInStream(peMacSimEl) && !peMacSimEl.dataset.pemacInit) {
      requestAnimationFrame(() => {
        if (window.PeMacWaterSim && window.PeMacWaterSim.mount) window.PeMacWaterSim.mount(peMacSimEl);
      });
    }

    const peMacWdEl = detailEl.querySelector('#pe-mac-wavedrom-viewer');
    if (peMacWdEl && isElementVisibleInStream(peMacWdEl) && !peMacWdEl.dataset.wdInit) {
      requestAnimationFrame(() => {
        if (window.PeMacWaterSim && window.PeMacWaterSim.mountWaveDrom) window.PeMacWaterSim.mountWaveDrom(peMacWdEl);
      });
    }
  }

  function setTopicExpanded(topicEl, expand) {
    if (!topicEl) return;
    const btn = topicEl.querySelector(':scope > .dispatch-trigger');
    const detail = topicEl.querySelector(':scope > .topic-detail');
    if (!btn || !detail) return;
    topicEl.dataset.expanded = expand ? 'true' : 'false';
    btn.setAttribute('aria-expanded', expand ? 'true' : 'false');
    detail.hidden = !expand;
    if (expand) {
      activateDetailContent(detail);
    }
  }

  function setSubExpanded(subEl, expand) {
    if (!subEl) return;
    const btn = subEl.querySelector(':scope > .sub-dispatch-trigger');
    const detail = subEl.querySelector(':scope > .sub-dispatch-detail');
    if (!btn || !detail) return;
    subEl.dataset.expanded = expand ? 'true' : 'false';
    btn.setAttribute('aria-expanded', expand ? 'true' : 'false');
    detail.hidden = !expand;
    if (expand) {
      activateDetailContent(detail);
    }
  }

  function toggleTopicItem(btnEl) {
    const topicEl = btnEl.closest('.topic-dispatch-item');
    if (!topicEl) return;
    setTopicExpanded(topicEl, topicEl.dataset.expanded !== 'true');
  }

  function toggleSubItem(btnEl) {
    const subEl = btnEl.closest('.sub-dispatch-item');
    if (!subEl) return;
    setSubExpanded(subEl, subEl.dataset.expanded !== 'true');
  }

  function toggleAllTopics(btnEl) {
    const container = document.getElementById('chapters-stream-container');
    if (!container) return;
    const topics = Array.from(container.querySelectorAll('.topic-dispatch-item'));
    const expandAll = btnEl.dataset.allExpanded !== 'true';
    topics.forEach((t) => setTopicExpanded(t, expandAll));
    btnEl.dataset.allExpanded = expandAll ? 'true' : 'false';
    btnEl.textContent = expandAll ? 'Thu gọn tất cả' : 'Mở tất cả';
  }

  function toggleAllSubItems(btnEl) {
    const detail = btnEl.closest('.active-topic-panel, .topic-detail');
    if (!detail) return;
    const subs = Array.from(detail.querySelectorAll('.sub-dispatch-item'));
    const expandAll = btnEl.dataset.allSubExpanded !== 'true';
    subs.forEach((s) => setSubExpanded(s, expandAll));
    btnEl.dataset.allSubExpanded = expandAll ? 'true' : 'false';
    btnEl.textContent = expandAll ? 'Thu gọn các phần' : 'Mở tất cả phần';
  }

  function scrollToAnchor(targetId) {
    closeQuickTOC();
    const matchTopicIdx = (REPORT_DATABASE || []).findIndex(
      (t) => `chapter-${t.id}` === targetId || (t.htmlContent || '').includes(`id="${targetId}"`)
    );
    if (matchTopicIdx >= 0 && matchTopicIdx !== currentTopicIndex) {
      selectTopic(matchTopicIdx, false);
    }

    const targetEl = document.getElementById(targetId);
    if (!targetEl) {
      console.warn('Anchor element not found:', targetId);
      return;
    }

    const parentSub = targetEl.classList.contains('sub-dispatch-item')
      ? targetEl
      : targetEl.closest('.sub-dispatch-item');
    if (parentSub) {
      setSubExpanded(parentSub, true);
    }

    targetEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function scrollToTop() {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function scrollToWorkspace() {
    const targetId = currentWeekIndex === PAPER_READER_INDEX ? 'bilingual-paper-reader-section' : 'editorial-workspace';
    const targetEl = document.getElementById(targetId);
    if (targetEl) {
      targetEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  function openQuickTOC() {
    const modal = document.getElementById('quick-toc-modal');
    if (modal) modal.style.display = 'flex';
  }

  function closeQuickTOC() {
    const modal = document.getElementById('quick-toc-modal');
    if (modal) modal.style.display = 'none';
  }

  function togglePlaceholderBookmark(id) {
    bookmarkedPlaceholders[id] = !bookmarkedPlaceholders[id];
    try {
      localStorage.setItem('nckh_bookmarked_placeholders', JSON.stringify(bookmarkedPlaceholders));
    } catch (e) {}

    const btn = document.querySelector(`#${id} .btn-mark-ready`);
    if (btn) {
      if (bookmarkedPlaceholders[id]) {
        btn.classList.add('bookmarked');
        btn.innerHTML = `★ Đã ghim cần vẽ`;
      } else {
        btn.classList.remove('bookmarked');
        btn.innerHTML = `📌 Đánh dấu cần vẽ`;
      }
    }
  }

  // ================== LIGHTBOX MODAL FUNCTIONS ==================
  let lightboxScale = 1;
  let isDraggingLightbox = false;
  let startPanX = 0, startPanY = 0;
  let translatePanX = 0, translatePanY = 0;
  let currentPanRAF = null;
  let lightboxMode = 'img'; // 'img' | 'svg'

  function getActiveLightboxTarget() {
    if (lightboxMode === 'svg') {
      return document.getElementById('lightbox-svg-stage');
    }
    return document.getElementById('lightbox-img-element');
  }

  function updateLightboxTransform() {
    const target = getActiveLightboxTarget();
    if (!target) return;
    target.style.transform = `translate(${translatePanX}px, ${translatePanY}px) scale(${lightboxScale})`;
    const lbl = document.getElementById('lightbox-zoom-label');
    if (lbl) lbl.textContent = `${Math.round(lightboxScale * 100)}%`;
  }

  function resetLightboxTransform() {
    lightboxScale = 1;
    translatePanX = 0;
    translatePanY = 0;
    updateLightboxTransform();
  }

  function openLightbox(src) {
    const modal = document.getElementById('img-lightbox');
    const modalImg = document.getElementById('lightbox-img-element');
    const svgStage = document.getElementById('lightbox-svg-stage');
    if (!modal || !modalImg) return;
    lightboxMode = 'img';
    if (svgStage) {
      svgStage.style.display = 'none';
      svgStage.innerHTML = '';
    }
    modalImg.style.display = 'block';
    modalImg.src = src;
    if (src && src.toLowerCase().includes('.svg') && !src.toLowerCase().includes('horizontal') && !src.toLowerCase().includes('kmeans_core_schematic')) {
      modalImg.style.background = '#0b1120';
      modalImg.style.padding = '12px';
      modalImg.style.width = '88vw';
      modalImg.style.height = 'auto';
    } else if (src && src.toLowerCase().includes('.svg')) {
      modalImg.style.background = '#ffffff';
      modalImg.style.padding = '16px';
      modalImg.style.width = '92vw';
      modalImg.style.height = 'auto';
    } else {
      modalImg.style.background = '#ffffff';
      modalImg.style.padding = '25px';
      modalImg.style.width = '';
      modalImg.style.height = '';
    }
    modal.style.display = 'flex';
    resetLightboxTransform();
  }

  function openSvgLightbox(svgElement) {
    const modal = document.getElementById('img-lightbox');
    const modalImg = document.getElementById('lightbox-img-element');
    const svgStage = document.getElementById('lightbox-svg-stage');
    if (!modal || !svgStage || !svgElement) return;

    lightboxMode = 'svg';
    if (modalImg) modalImg.style.display = 'none';

    const origId = svgElement.getAttribute('id');
    const clonedSvg = svgElement.cloneNode(true);
    if (origId) {
      const lbId = `${origId}-lightbox`;
      clonedSvg.setAttribute('id', lbId);
      clonedSvg.querySelectorAll('style').forEach((st) => {
        st.textContent = st.textContent.replaceAll(`#${origId}`, `#${lbId}`);
      });
    }
    // Ensure crisp vector scaling at any zoom level (including Mermaid foreignObject HTML labels)
    if (!clonedSvg.getAttribute('viewBox')) {
      const bb = svgElement.getBoundingClientRect();
      if (bb.width > 0 && bb.height > 0) {
        clonedSvg.setAttribute('viewBox', `0 0 ${bb.width} ${bb.height}`);
      }
    }
    clonedSvg.style.maxWidth = 'none';
    clonedSvg.style.backgroundColor = '#ffffff';

    svgStage.innerHTML = '';
    svgStage.appendChild(clonedSvg);
    svgStage.style.display = 'flex';
    modal.style.display = 'flex';
    resetLightboxTransform();
  }

  function closeLightbox() {
    const modal = document.getElementById('img-lightbox');
    const svgStage = document.getElementById('lightbox-svg-stage');
    if (modal) modal.style.display = 'none';
    if (svgStage) {
      svgStage.style.display = 'none';
      svgStage.innerHTML = '';
    }
    resetLightboxTransform();
  }

  function setupLightboxEvents() {
    const modal = document.getElementById('img-lightbox');
    const modalImg = document.getElementById('lightbox-img-element');
    const svgStage = document.getElementById('lightbox-svg-stage');
    const closeBtn = document.getElementById('lightbox-close');
    const zoomInBtn = document.getElementById('lightbox-zoom-in');
    const zoomOutBtn = document.getElementById('lightbox-zoom-out');
    const zoomResetBtn = document.getElementById('lightbox-zoom-reset');
    if (!modal || !modalImg) return;

    if (closeBtn) {
      closeBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        closeLightbox();
      });
    }

    if (zoomInBtn) {
      zoomInBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        lightboxScale = Math.min(10.0, lightboxScale * 1.35);
        updateLightboxTransform();
      });
    }

    if (zoomOutBtn) {
      zoomOutBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        lightboxScale = Math.max(0.35, lightboxScale / 1.35);
        updateLightboxTransform();
      });
    }

    if (zoomResetBtn) {
      zoomResetBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        resetLightboxTransform();
      });
    }

    modal.addEventListener('click', (e) => {
      if (e.target === modal) {
        closeLightbox();
      }
    });

    modal.addEventListener('wheel', (e) => {
      e.preventDefault();
      const target = getActiveLightboxTarget();
      if (!target) return;
      const zoomSensitivity = 0.18;
      const delta = e.deltaY < 0 ? (1 + zoomSensitivity) : (1 - zoomSensitivity);
      const prevScale = lightboxScale;
      lightboxScale = Math.max(0.35, Math.min(lightboxScale * delta, 10.0));

      const rect = target.getBoundingClientRect();
      const mouseX = e.clientX - (rect.left + rect.width / 2);
      const mouseY = e.clientY - (rect.top + rect.height / 2);
      const scaleRatio = lightboxScale / prevScale;
      translatePanX -= mouseX * (scaleRatio - 1);
      translatePanY -= mouseY * (scaleRatio - 1);

      updateLightboxTransform();
    }, { passive: false });

    const bindDragAndDblClick = (el) => {
      if (!el) return;
      el.addEventListener('mousedown', (e) => {
        e.preventDefault();
        isDraggingLightbox = true;
        startPanX = e.clientX - translatePanX;
        startPanY = e.clientY - translatePanY;
      });
      el.addEventListener('dblclick', (e) => {
        e.stopPropagation();
        if (Math.abs(lightboxScale - 1) < 0.05) {
          lightboxScale = 2.5;
          updateLightboxTransform();
        } else {
          resetLightboxTransform();
        }
      });
    };

    bindDragAndDblClick(modalImg);
    bindDragAndDblClick(svgStage);

    window.addEventListener('mouseup', () => {
      isDraggingLightbox = false;
    });

    window.addEventListener('mousemove', (e) => {
      if (!isDraggingLightbox) return;
      if (currentPanRAF) cancelAnimationFrame(currentPanRAF);
      currentPanRAF = requestAnimationFrame(() => {
        translatePanX = e.clientX - startPanX;
        translatePanY = e.clientY - startPanY;
        updateLightboxTransform();
      });
    });

    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && modal.style.display === 'flex') {
        closeLightbox();
      }
    });
  }

  // ==============================================================================
  // KHO BÀI BÁO GỐC SONG NGỮ (DUAL-PANE BILINGUAL SCIENTIFIC PAPERS READER)
  // ==============================================================================
  function formatMarkdown(md) {
    if (!md) return '';
    let text = md.trim();

    // Render markdown tables
    text = text.replace(/((?:\|[^\n]+\|\r?\n)+)/g, function(tableBlock) {
      const lines = tableBlock.trim().split(/\r?\n/).filter(l => l.trim().startsWith('|'));
      if (lines.length < 2) return tableBlock;
      let html = '<div class="table-responsive"><table>';
      let isHeader = true;
      lines.forEach((line, idx) => {
        if (/^\|[\s\-:]+(\|[\s\-:]+)+\|?$/.test(line.trim())) {
          isHeader = false;
          return;
        }
        const cells = line.split('|').slice(1, -1).map(c => c.trim());
        if (idx === 0) {
          html += '<thead><tr>' + cells.map(c => `<th>${c}</th>`).join('') + '</tr></thead><tbody>';
        } else {
          html += '<tr>' + cells.map(c => {
            let content = c;
            if (content.includes('56.19%') || content.includes('SỤP ĐỔ HOÀN TOÀN')) {
              content = `<span style="color: #f43f5e; font-weight: 800; background: rgba(244,63,94,0.18); padding: 2px 6px; border-radius: 4px; border: 1px solid rgba(244,63,94,0.4);">${content}</span>`;
            } else if (content.includes('88.30%') || content.includes('81.41%')) {
              content = `<span style="color: #05df95; font-weight: 800; background: rgba(5,223,149,0.18); padding: 2px 6px; border-radius: 4px; border: 1px solid rgba(5,223,149,0.4);">${content}</span>`;
            }
            return `<td>${content}</td>`;
          }).join('') + '</tr>';
        }
      });
      html += '</tbody></table></div>';
      return html;
    });

    // Headers
    text = text.replace(/^### (.*$)/gim, '<h4 class="md-h4">$1</h4>');
    text = text.replace(/^## (.*$)/gim, '<h3 class="md-h3">$1</h3>');
    text = text.replace(/^# (.*$)/gim, '<h2 class="md-h2">$1</h2>');

    // Bold, Italic, Code
    text = text.replace(/\*\*\*(.*?)\*\*\*/g, '<strong><em>$1</em></strong>');
    text = text.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
    text = text.replace(/\*([^\*\n]+)\*/g, '<em>$1</em>');
    text = text.replace(/`([^`\n]+)`/g, '<code>$1</code>');

    // Bullet Lists
    text = text.replace(/(?:^[ \t]*[\*\-][ \t]+([^\n]+)(?:\r?\n|$))+/gm, function(match) {
      const items = match.trim().split(/\r?\n/).map(line => {
        const itemContent = line.replace(/^[ \t]*[\*\-][ \t]+/, '');
        return `<li>${itemContent}</li>`;
      }).join('');
      return `<ul>${items}</ul>`;
    });

    // Paragraphs
    const blocks = text.split(/\r?\n\r?\n/);
    return blocks.map(b => {
      b = b.trim();
      if (!b) return '';
      if (b.startsWith('<table') || b.startsWith('<div class="table-responsive"') || b.startsWith('<ul') || b.startsWith('<ol') || b.startsWith('<h')) {
        return b;
      }
      return `<p>${b.replace(/\r?\n/g, '<br>')}</p>`;
    }).join('');
  }

  const COMPOUND_HYPHEN_PREFIXES = new Set([
    'single', 'multi', 'high', 'low', 'on', 'off', 'non', 'cross', 'micro',
    'resource', 'brain', 'hardware', 'energy', 'word', 'bit', 'fixed',
    'floating', 'real', 'one', 'end', 'state', 'self', 'co', 're', 'pre',
    'sub', 'inter', 'intra', 'semi', 'ultra', 'quasi', 'element',
    'backpropagation', 'exemplar', 'hdc', 'two', 'three', 'four', 'five',
    'six', ' eight', '8', '16', '32', '64', '128', '1', '2', '4', 'k', 'per',
    'time', 'data', 'class', 'batch', 'memory', 'power', 'full', 'half', 'open'
  ]);

  const PaperReader = {
    activePaperId: 'usc-2024',
    activePage: 1,
    viewMode: 'split',
    pdfZoom: 1.0,
    selectionMode: 'text', // 'text' (reading-order stream) | 'box' (2D rectangular marquee)
    showHotspots: false,
    isFullscreen: false,
    isWidescreen: false,
    activeSectionId: null,
    searchQuery: '',
    currentRenderedLines: [],
    currentBlocks: [],
    activeSelectedText: '',
    activeSelectedBlockIdx: null,
    activeSelectedSpans: [],
    highlightStorageKey: 'nckh_paper_highlights_v1',
    highlightMode: 'off', // 'off' | 'pen' | 'eraser'
    activeHighlightColor: 'yellow',
    highlightsByPage: {},
    isSpacePressed: false,
    translationCache: new Map(),
    activeTranslateReqId: 0,

    dictionary: {
      "continual learning": "Học liên tục thích ứng tại biên (cập nhật theo luồng dữ liệu mới mà không quên tri thức đã học)",
      "on-device continual learning": "Tự học liên tục trực tiếp trên vi mạch biên (không cần huấn luyện lại ngoại tuyến trên máy chủ)",
      "catastrophic forgetting": "Hiện tượng quên lãng thảm hại khi trọng số cũ bị ghi đè bởi dữ liệu lớp mới",
      "hyperdimensional computing": "Tính toán Siêu chiều (HDC) biểu diễn thông tin bằng siêu vector phân tán D ≈ 10.000 chiều",
      "hdc": "Tính toán Siêu chiều (Hyperdimensional Computing)",
      "backpropagation": "Lan truyền ngược đạo hàm (tốn nhiều phép tính dấu phẩy động, bộ nhớ kích hoạt và năng lượng)",
      "exemplar": "Mẫu đại diện (exemplar) được lưu giữ cô đọng trong bộ nhớ để duy trì ranh giới phân lớp",
      "fpga": "Vi mạch mảng cổng lập trình được tại hiện trường (Field-Programmable Gate Array)",
      "asic": "Vi mạch tích hợp chuyên dụng theo ứng dụng (Application-Specific Integrated Circuit)",
      "bram": "Khối bộ nhớ tĩnh nội chip tốc độ cao trên FPGA (Block RAM)",
      "sram": "Bộ nhớ tĩnh truy cập ngẫu nhiên tích hợp trên chip bán dẫn (Static RAM)",
      "lut": "Bảng tra chân lý logic cấu hình được trên FPGA (Look-Up Table)",
      "flip-flop": "Phần tử thanh ghi chốt trạng thái đồng bộ theo xung nhịp (Flip-Flop)",
      "flip-flops": "Các phần tử thanh ghi chốt trạng thái đồng bộ trên FPGA (Flip-Flops)",
      "quantization": "Lượng tử hóa mô hình (chuyển từ số thực dấu phẩy động FP32 sang số nguyên cố định INT8 / nhị phân)",
      "int8": "Định dạng số nguyên có dấu 8-bit giúp giảm 4× bộ nhớ và tăng tốc trên khối DSP/LUT",
      "radar": "Cảm biến phát – thu sóng vô tuyến đo cự ly và vận tốc hướng tâm",
      "fmcw": "Sóng liên tục điều biến tần số tuyến tính (Frequency-Modulated Continuous-Wave)",
      "micro-doppler": "Hiệu ứng vi dịch tần Doppler sinh ra bởi dao động vi mô của tay, chân và thân người",
      "doppler": "Độ dịch tần số sóng phản xạ tỷ lệ thuận với vận tốc chuyển động hướng tâm",
      "spectrogram": "Ảnh phổ thời gian – tần số biểu diễn phân bố năng lượng vi Doppler",
      "fall detection": "Nhận diện và cảnh báo té ngã thời gian thực trong giám sát sức khỏe người cao tuổi",
      "adl": "Các hoạt động sinh hoạt thường nhật (Activities of Daily Living)",
      "portability": "Tính khả chuyển dữ liệu / mô hình khi thay đổi phòng lắp đặt hoặc đối tượng giám sát",
      "data portability": "Tính khả chuyển dữ liệu liên môi trường (huấn luyện ở phòng này, vận hành ở phòng khác)",
      "cross-room": "Kịch bản kiểm thử chéo giữa các phòng / viện dưỡng lão khác nhau",
      "autoencoder": "Mạng nơ-ron tự mã hóa nén đặc trưng không giám sát (Autoencoder)",
      "alexnet": "Kiến trúc mạng tích chập sâu kinh điển (AlexNet)",
      "mobilenet": "Họ mạng tích chập gọn nhẹ dùng phép tách kênh Depthwise Separable cho thiết bị biên",
      "mobilenetv2": "Mạng tích chập gọn nhẹ MobileNetV2 với khối phần dư đảo ngược (Inverted Residual)",
      "inverted residual": "Khối phần dư đảo ngược: Mở rộng kênh 1×1 → Tích chập chiều sâu 3×3 → Chiếu nén kênh 1×1",
      "latency": "Độ trễ xử lý đầu-cuối cho mỗi mẫu dữ liệu (ms / mẫu)",
      "throughput": "Thông lượng xử lý (số mẫu hoặc khung hình hoàn tất trên mỗi giây)",
      "energy-efficient": "Tối ưu hiệu quả năng lượng (mJ tiêu thụ thấp trên mỗi tác vụ)",
      "power consumption": "Công suất điện tiêu thụ của thiết bị (W hoặc mW)",
      "zcu104": "Bo mạch FPGA AMD Xilinx Zynq UltraScale+ MPSoC ZCU104 (tiến trình 16nm)",
      "kintex-7": "Dòng chip FPGA tầm trung hiệu năng cao Xilinx Kintex-7 (28nm)",
      "accuracy": "Độ chính xác phân loại (%)",
      "confusion matrix": "Ma trận nhầm lẫn đối chiếu nhãn dự đoán và nhãn thực tế của từng lớp",
      "stft": "Biến đổi Fourier thời gian ngắn (Short-Time Fourier Transform)",
      "quasi-orthogonality": "Tính tựa trực giao: hai siêu vector ngẫu nhiên bất kỳ có độ tương đồng xấp xỉ 0",
      "hamming distance": "Khoảng cách Hamming đếm số vị trí bit khác nhau giữa hai siêu vector nhị phân",
      "cosine similarity": "Độ tương đồng Cosine đo cosin góc giữa hai vector trong không gian nhiều chiều",
      "clustering": "Gom cụm dữ liệu thành các tâm đại diện (centroids / prototypes)",
      "kmeans++": "Thuật toán khởi tạo tâm cụm phân tán xác suất k-Means++",
      "top-m": "Chiến lược giới hạn tối đa M cụm đại diện quan trọng nhất trong bộ nhớ",
      "bounded memory": "Khống chế trần bộ nhớ cố định trên chip, không phình to theo thời gian",
      "golden model": "Mô hình tham chiếu chuẩn bit-exact dùng để đối chứng thiết kế phần cứng RTL",
      "pipeline": "Kiến trúc đường ống gối đầu các công đoạn xử lý song song theo chu kỳ xung nhịp",
      "ancortek": "Hệ thống radar FMCW Ancortek SDR-KIT 580B hoạt động ở băng tần 5.8 GHz",
      "inshep": "Dự án nghiên cứu cảm biến radar chăm sóc người cao tuổi của ĐH Glasgow (EPSRC INSHEP)",
      "walker": "Khung tập đi kim loại hỗ trợ người cao tuổi (gây phản xạ Doppler mạnh trên phổ radar)",
      "walking stick": "Gậy chống hỗ trợ đi lại của người cao tuổi (tạo chu kỳ bước 3 nhịp bất đối xứng)",
      "table 12": "Bảng 12 (Trang 19 bài Glasgow): chứng minh mô hình tĩnh sụp đổ xuống 56.19% khi đổi phòng",
      "sparsity": "Độ thưa của vector kích hoạt hoặc ma trận trọng số",
      "onlinehd": "Khung huấn luyện siêu chiều trực tuyến thích ứng một lượt chống bão hòa mô hình (DATE 2021)",
      "single-pass": "Học trực tuyến một lượt duy nhất qua từng mẫu dữ liệu luồng (không lưu tập mẫu huấn luyện)",
      "single-pass learning": "Học trực tuyến một lượt (chỉ duyệt qua mỗi mẫu dữ liệu đúng một lần)",
      "single-pass training": "Huấn luyện trực tuyến một lượt (không cần bộ nhớ ngoài lưu lại dữ liệu cũ)",
      "model saturation": "Hiện tượng bão hòa siêu vector lớp khi cộng dồn đồng đều quá nhiều mẫu phổ biến lặp lại",
      "bundling": "Phép bó gộp (Bundling): cộng tích lũy theo chiều và lấy ngưỡng đa số để gộp thông tin",
      "binding": "Phép ràng buộc (Binding): nhân/XOR từng chiều để gắn kết cặp vị trí – giá trị trực giao",
      "permutation": "Phép hoán vị dịch vòng (Permutation): mã hóa thứ tự chuỗi hoặc cấu trúc không gian",
      "holographic": "Tính phân bố toàn ảnh: thông tin trải đều độc lập (i.i.d.) trên mọi chiều của siêu vector",
      "energy-delay product": "Tích Năng lượng – Độ trễ (EDP = Energy × Delay), thước đo tổng hợp hiệu quả phần cứng",
      "edp": "Tích Năng lượng – Độ trễ (Energy-Delay Product)"
    },

    searchState: {
      query: '',
      matches: [],
      currentIdx: 0,
      isOpen: false
    },

    getCurrentPaper() {
      if (!window.PAPERS_DATA || window.PAPERS_DATA.length === 0) return null;
      let p = window.PAPERS_DATA.find(item => item.id === this.activePaperId);
      return p || window.PAPERS_DATA[0];
    },

    init() {
      try {
        const savedPaper = localStorage.getItem('nckh_paper_id');
        const savedPage = localStorage.getItem('nckh_paper_page');
        if (savedPaper) this.activePaperId = savedPaper;
        if (savedPage && !isNaN(parseInt(savedPage, 10))) this.activePage = parseInt(savedPage, 10);
      } catch (e) {}

      this.initSearchInputEvents();
      this.initFullscreenEvents();
      this.loadHighlights();
      this.setupGeometricSelectionEngine();
    },

    initFullscreenEvents() {
      const onFsChange = () => {
        const isNativeFs = !!(document.fullscreenElement || document.webkitFullscreenElement || document.mozFullScreenElement || document.msFullscreenElement);
        if (!isNativeFs && this.isFullscreen) {
          this.exitPdfFullscreen(false);
        }
      };
      document.addEventListener('fullscreenchange', onFsChange);
      document.addEventListener('webkitfullscreenchange', onFsChange);
      document.addEventListener('mozfullscreenchange', onFsChange);
      document.addEventListener('MSFullscreenChange', onFsChange);

      window.addEventListener('keydown', (e) => {
        if (e.code === 'Space' && currentWeekIndex === PAPER_READER_INDEX && e.target.tagName !== 'INPUT' && e.target.tagName !== 'TEXTAREA') {
          this.isSpacePressed = true;
        }
      });
      window.addEventListener('keyup', (e) => {
        if (e.code === 'Space') {
          this.isSpacePressed = false;
        }
      });

      window.addEventListener('mousemove', (e) => {
        if (!this.isFullscreen) return;
        const island = document.getElementById('pdf-fullscreen-island');
        if (!island) return;
        if (e.clientY < 65) {
          island.classList.remove('island-hidden');
          clearTimeout(this.islandTimer);
        } else if (!island.matches(':hover')) {
          clearTimeout(this.islandTimer);
          this.islandTimer = setTimeout(() => {
            if (this.isFullscreen && !island.matches(':hover')) {
              island.classList.add('island-hidden');
            }
          }, 1800);
        }
      });

      this.setupWheelZoomAndPan();
    },

    setupWheelZoomAndPan() {
      const canvas = document.getElementById('pdf-scroll-canvas');
      if (!canvas || this.hasSetupWheel) return;
      this.hasSetupWheel = true;

      // 1. Ctrl/Cmd + Mouse wheel zoom (normal wheel scrolls the PDF smoothly!)
      canvas.addEventListener('wheel', (e) => {
        if (e.ctrlKey || e.metaKey) {
          e.preventDefault();
          const delta = e.deltaY < 0 ? 0.1 : -0.1;
          PaperReader.changePdfZoom(delta);
        }
      }, { passive: false });

      // 2. Hand panning ONLY on Middle-Click OR Space+Left-Drag OR dragging the gray outer canvas backdrop
      // NEVER hijack left-click drag inside #pdf-page-container so text/region selection works at ALL zoom levels!
      let isPanning = false;
      let startX = 0, startY = 0, scrollLeft = 0, scrollTop = 0;

      canvas.addEventListener('mousedown', (e) => {
        const isOuterBackdrop = (e.target === canvas);
        const isMiddleClick = (e.button === 1);
        const isSpacePan = (e.button === 0 && PaperReader.isSpacePressed);

        if (isMiddleClick || isSpacePan || (isOuterBackdrop && e.button === 0)) {
          isPanning = true;
          startX = e.clientX;
          startY = e.clientY;
          scrollLeft = canvas.scrollLeft;
          scrollTop = canvas.scrollTop;
          canvas.classList.add('is-panning');
          e.preventDefault();
        }
      });

      window.addEventListener('mousemove', (e) => {
        if (!isPanning) return;
        e.preventDefault();
        canvas.scrollLeft = scrollLeft - (e.clientX - startX) * 1.25;
        canvas.scrollTop = scrollTop - (e.clientY - startY) * 1.25;
      });

      window.addEventListener('mouseup', () => {
        if (isPanning) {
          isPanning = false;
          canvas.classList.remove('is-panning');
        }
      });
    },

    // =========================================================================
    // MULTI-COLOR PDF HIGHLIGHTER (ALL WORDS, PHRASES, TABLES & FIGURE REGIONS)
    // =========================================================================
    loadHighlights() {
      try {
        const raw = localStorage.getItem(this.highlightStorageKey);
        this.highlightsByPage = raw ? (JSON.parse(raw) || {}) : {};
      } catch (e) {
        this.highlightsByPage = {};
      }
    },

    saveHighlights() {
      try {
        localStorage.setItem(this.highlightStorageKey, JSON.stringify(this.highlightsByPage));
      } catch (e) {}
    },

    getHighlightPageKey() {
      return `${this.activePaperId}::${this.activePage}`;
    },

    getPageHighlights() {
      const key = this.getHighlightPageKey();
      return Array.isArray(this.highlightsByPage[key]) ? this.highlightsByPage[key] : [];
    },

    syncHighlightToolbarUI() {
      const penBtn = document.getElementById('btn-hl-pen-toggle');
      const eraserBtn = document.getElementById('btn-hl-eraser-toggle');
      const countEl = document.getElementById('hl-page-count');
      const hotspotsLayer = document.getElementById('pdf-hotspots-layer');
      const hlLayer = document.getElementById('pdf-user-highlights-layer');

      if (penBtn) penBtn.classList.toggle('active', this.highlightMode === 'pen');
      if (eraserBtn) eraserBtn.classList.toggle('active', this.highlightMode === 'eraser');
      if (countEl) countEl.textContent = String(this.getPageHighlights().length);
      if (hotspotsLayer) hotspotsLayer.classList.toggle('mode-highlight', this.highlightMode === 'pen');
      if (hlLayer) hlLayer.classList.toggle('mode-eraser', this.highlightMode === 'eraser');

      document.querySelectorAll('.hl-swatch-btn').forEach((btn) => {
        btn.classList.toggle('active', btn.dataset.hlColor === this.activeHighlightColor);
      });
    },

    renderUserHighlights() {
      const hlLayer = document.getElementById('pdf-user-highlights-layer');
      if (!hlLayer) return;
      const list = this.getPageHighlights();
      if (!list.length) {
        hlLayer.innerHTML = '';
        this.syncHighlightToolbarUI();
        return;
      }
      const padY = 0.14;
      hlLayer.innerHTML = list.map((hl) =>
        (hl.rects || []).map((r) => {
          const w = Math.max(0.4, r.x1 - r.x0);
          return `<div class="pdf-user-hl-rect hl-${hl.color || 'yellow'}" data-hl-id="${hl.id}" title="${this.highlightMode === 'eraser' ? 'Nhấp để xóa highlight này' : ''}" style="left:${r.x0.toFixed(2)}%;top:${Math.max(0, r.y - padY).toFixed(2)}%;width:${w.toFixed(2)}%;height:${(r.h + padY * 2).toFixed(2)}%;"></div>`;
        }).join('')
      ).join('');

      hlLayer.querySelectorAll('.pdf-user-hl-rect').forEach((el) => {
        el.addEventListener('click', (ev) => {
          if (this.highlightMode !== 'eraser') return;
          ev.stopPropagation();
          this.removeHighlightById(el.dataset.hlId);
        });
      });
      this.syncHighlightToolbarUI();
    },

    addHighlightFromSpans(spans, color) {
      if (!spans || !spans.length) return;
      const key = this.getHighlightPageKey();
      if (!Array.isArray(this.highlightsByPage[key])) this.highlightsByPage[key] = [];
      const hl = {
        id: 'hl_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
        color: color || this.activeHighlightColor || 'yellow',
        text: this.stitchSpansToText(spans, false).slice(0, 200),
        rects: spans.map((s) => ({
          x0: Number(s.x0.toFixed(3)),
          x1: Number(s.x1.toFixed(3)),
          y: Number(s.y.toFixed(3)),
          h: Number(s.h.toFixed(3))
        }))
      };
      this.highlightsByPage[key].push(hl);
      this.saveHighlights();
      this.renderUserHighlights();
    },

    removeHighlightById(id) {
      const key = this.getHighlightPageKey();
      const list = this.highlightsByPage[key];
      if (!Array.isArray(list)) return;
      this.highlightsByPage[key] = list.filter((h) => h.id !== id);
      this.saveHighlights();
      this.renderUserHighlights();
    },

    clearCurrentPageHighlights() {
      const key = this.getHighlightPageKey();
      if (!this.getPageHighlights().length) return;
      this.highlightsByPage[key] = [];
      this.saveHighlights();
      this.renderUserHighlights();
    },

    toggleHighlightPen() {
      this.highlightMode = this.highlightMode === 'pen' ? 'off' : 'pen';
      this.renderUserHighlights();
    },

    toggleHighlightEraser() {
      this.highlightMode = this.highlightMode === 'eraser' ? 'off' : 'eraser';
      this.renderUserHighlights();
    },

    selectHighlightColor(color) {
      if (!['yellow', 'green', 'blue', 'pink', 'orange'].includes(color)) return;
      this.activeHighlightColor = color;
      // If user already selected text/words, immediately apply this highlight color!
      if (this.activeSelectedSpans && this.activeSelectedSpans.length > 0) {
        this.addHighlightFromSpans(this.activeSelectedSpans, color);
        this.renderSelectionOverlay([]);
      } else {
        this.highlightMode = 'pen';
        this.renderUserHighlights();
      }
    },

    highlightWordAtPoint(px, py) {
      const lines = this.currentRenderedLines || [];
      const near = lines.filter((l) =>
        py >= (l.y - 0.9) && py <= (l.y + l.h + 0.9) &&
        px >= (l.x - 2.0) && px <= (l.x + l.w + 2.0)
      );
      if (!near.length) return false;
      near.sort((a, b) => Math.abs(py - (a.y + a.h * 0.5)) - Math.abs(py - (b.y + b.h * 0.5)));
      const line = near[0];
      const idx = Math.max(0, Math.min(line.text.length - 1, this.charAtX(line, px)));
      let s = idx, e = idx + 1;
      [s, e] = this.snapWordBounds(line.text, s, e);
      if (e <= s) return false;
      const span = {
        lineIdx: line.idx,
        c0: s,
        c1: e,
        x0: this.xAtChar(line, s),
        x1: this.xAtChar(line, e),
        y: line.y,
        h: line.h,
        blockIdx: line.blockIdx,
        zone: line.zone,
        text: line.text.slice(s, e)
      };
      this.addHighlightFromSpans([span], this.activeHighlightColor);
      return true;
    },

    setSelectionMode(mode) {
      this.selectionMode = mode === 'box' ? 'box' : 'text';
      const btnText = document.getElementById('btn-sel-mode-text');
      const btnBox = document.getElementById('btn-sel-mode-box');
      const hotspotsLayer = document.getElementById('pdf-hotspots-layer');
      if (btnText) btnText.classList.toggle('active', this.selectionMode === 'text');
      if (btnBox) btnBox.classList.toggle('active', this.selectionMode === 'box');
      if (hotspotsLayer) hotspotsLayer.classList.toggle('mode-box', this.selectionMode === 'box');
    },

    // ==========================================================================
    // SUB-CHARACTER PROPORTIONAL METRICS & ZERO-DEAD-ZONE GEOMETRIC SELECTION
    // ==========================================================================
    charWeight(ch) {
      if ('iljtf1.,;:\'!|()[]{}I'.includes(ch)) return 0.52;
      if (ch === ' ') return 0.58;
      if ('mwMW—⊕⊙∑%@#'.includes(ch)) return 1.42;
      if (ch >= 'A' && ch <= 'Z') return 1.16;
      if ((ch >= '0' && ch <= '9') || '+-=<>×÷±≃≫≤≥←→'.includes(ch)) return 1.08;
      return 1.0;
    },

    prepareLinesWithCharMetrics(rawLines) {
      return (rawLines || []).map((l, idx) => {
        const text = String(l.text || '');
        const cum = new Float64Array(text.length + 1);
        let acc = 0;
        for (let i = 0; i < text.length; i++) {
          acc += this.charWeight(text[i]);
          cum[i + 1] = acc;
        }
        return {
          ...l,
          idx,
          text,
          zone: l.zone !== undefined ? l.zone : ((l.x + l.w * 0.5) < 50 ? 1 : 2),
          totalWeight: acc || 1,
          cumWeights: cum
        };
      });
    },

    xAtChar(line, charIdx) {
      const n = line.text.length;
      if (n === 0 || charIdx <= 0) return line.x;
      if (charIdx >= n) return line.x + line.w;
      return line.x + line.w * (line.cumWeights[charIdx] / line.totalWeight);
    },

    charAtX(line, px) {
      const n = line.text.length;
      if (n === 0 || px <= line.x) return 0;
      if (px >= line.x + line.w) return n;
      const targetW = ((px - line.x) / Math.max(0.1, line.w)) * line.totalWeight;
      let lo = 0, hi = n;
      while (lo < hi) {
        const mid = (lo + hi) >> 1;
        if (line.cumWeights[mid + 1] < targetW) {
          lo = mid + 1;
        } else {
          hi = mid;
        }
      }
      // Round to nearest character boundary
      const wLo = line.cumWeights[lo];
      const wHi = line.cumWeights[Math.min(n, lo + 1)];
      return (targetW - wLo) <= (wHi - targetW) ? lo : Math.min(n, lo + 1);
    },

    clientToPagePct(clientX, clientY) {
      const pageContainer = document.getElementById('pdf-page-container');
      if (!pageContainer) return { px: 0, py: 0 };
      const rect = pageContainer.getBoundingClientRect();
      const w = Math.max(1, rect.width);
      const h = Math.max(1, rect.height);
      const px = Math.max(0, Math.min(100, ((clientX - rect.left) / w) * 100));
      const py = Math.max(0, Math.min(100, ((clientY - rect.top) / h) * 100));
      return { px, py };
    },

    hitTestReadingPoint(px, py, isAnchor = true, anchorPos = null) {
      const lines = this.currentRenderedLines;
      if (!lines || lines.length === 0) return null;

      // Global top-left / bottom-right page bounds for effortless full-page drag
      const minY = Math.min(...lines.map(l => l.y));
      const maxY = Math.max(...lines.map(l => l.y + l.h));
      if (py < minY - 0.8 && px < 50) {
        return { lineIdx: 0, charIdx: 0 };
      }
      if (py > maxY + 1.0 && px >= 48) {
        const last = lines[lines.length - 1];
        return { lineIdx: last.idx, charIdx: last.text.length };
      }

      // 1. Direct or cushioned vertical row hit (covers inter-line spacing with 0 dead strips)
      const rowHits = lines.filter(l => py >= (l.y - 0.58) && py <= (l.y + l.h + 0.58));
      if (rowHits.length > 0) {
        // Filter by column affinity so margin drag on left column never grabs right column!
        const colFiltered = rowHits.filter(l => {
          if (px >= l.x - 2.0 && px <= l.x + l.w + 2.0) return true;
          if (l.zone === 0 || l.zone === 3) return true;
          return px < 50.0 ? l.zone === 1 : l.zone === 2;
        });
        const pool = colFiltered.length > 0 ? colFiltered : rowHits;
        let best = pool[0];
        let bestDist = Infinity;
        for (const l of pool) {
          const hDist = px < l.x ? (l.x - px) : (px > l.x + l.w ? (px - (l.x + l.w)) : 0);
          const vCenterDist = Math.abs(py - (l.y + l.h * 0.5));
          const score = hDist + vCenterDist * 1.5;
          if (score < bestDist) {
            bestDist = score;
            best = l;
          }
        }
        return { lineIdx: best.idx, charIdx: this.charAtX(best, px) };
      }

      // 2. Paragraph gap / top-of-column / bottom-of-column whitespace snapping
      const twoColLines = lines.filter(l => l.zone === 1 || l.zone === 2);
      const firstTwoColY = twoColLines.length > 0 ? Math.min(...twoColLines.map(l => l.y)) : 18.0;
      const lastTwoColY = twoColLines.length > 0 ? Math.max(...twoColLines.map(l => l.y + l.h)) : 92.0;

      let targetZones;
      if (py < firstTwoColY - 0.5 && lines.some(l => l.zone === 0)) {
        targetZones = [0];
      } else if (py > lastTwoColY + 1.2 && lines.some(l => l.zone === 3)) {
        targetZones = [3];
      } else {
        targetZones = px < 50.0 ? [1, 0] : [2, 3];
      }

      let colLines = lines.filter(l => targetZones.includes(l.zone));
      if (colLines.length === 0) colLines = lines;

      let above = null;
      let below = null;
      for (const l of colLines) {
        if (l.y + l.h <= py) {
          if (!above || (l.y + l.h) >= (above.y + above.h)) above = l;
        }
        if (l.y >= py) {
          if (!below || l.y < below.y) below = l;
        }
      }

      if (!above && below) {
        return { lineIdx: below.idx, charIdx: 0 };
      }
      if (above && !below) {
        return { lineIdx: above.idx, charIdx: above.text.length };
      }
      if (above && below) {
        if (isAnchor) {
          const dAbove = py - (above.y + above.h);
          const dBelow = below.y - py;
          return dBelow <= dAbove + 0.6
            ? { lineIdx: below.idx, charIdx: 0 }
            : { lineIdx: above.idx, charIdx: above.text.length };
        }
        // Drag focus inside a paragraph gap: finish cleanly at end of `above` when dragging down, or start of `below` when dragging up
        if (anchorPos && anchorPos.lineIdx > above.idx) {
          return { lineIdx: below.idx, charIdx: 0 };
        }
        return { lineIdx: above.idx, charIdx: above.text.length };
      }

      return { lineIdx: 0, charIdx: 0 };
    },

    buildStreamSpans(posA, posB) {
      const lines = this.currentRenderedLines;
      if (!posA || !posB || !lines.length) return [];

      let start = posA;
      let end = posB;
      if (start.lineIdx > end.lineIdx || (start.lineIdx === end.lineIdx && start.charIdx > end.charIdx)) {
        start = posB;
        end = posA;
      }

      const spans = [];
      for (let idx = start.lineIdx; idx <= end.lineIdx; idx++) {
        const l = lines[idx];
        if (!l) continue;
        const c0 = idx === start.lineIdx ? start.charIdx : 0;
        const c1 = idx === end.lineIdx ? end.charIdx : l.text.length;
        if (c1 <= c0) continue;
        spans.push({
          lineIdx: idx,
          c0,
          c1,
          x0: this.xAtChar(l, c0),
          x1: this.xAtChar(l, c1),
          y: l.y,
          h: l.h,
          blockIdx: l.blockIdx,
          zone: l.zone,
          text: l.text.slice(c0, c1)
        });
      }
      return spans;
    },

    snapWordBounds(text, c0, c1) {
      let s = Math.max(0, Math.min(text.length, c0));
      let e = Math.max(0, Math.min(text.length, c1));
      while (s > 0 && /\S/.test(text[s - 1]) && /\S/.test(text[s])) s--;
      while (e < text.length && /\S/.test(text[e - 1]) && /\S/.test(text[e])) e++;
      return [s, e];
    },

    buildBoxSpans(x0, y0, x1, y1) {
      const lines = this.currentRenderedLines;
      if (!lines || !lines.length) return [];
      const rx0 = Math.min(x0, x1);
      const ry0 = Math.min(y0, y1);
      const rx1 = Math.max(x0, x1);
      const ry1 = Math.max(y0, y1);

      const hits = [];
      for (const l of lines) {
        const lx0 = l.x;
        const lx1 = l.x + l.w;
        const ly0 = l.y;
        const ly1 = l.y + l.h;
        const interW = Math.min(lx1, rx1) - Math.max(lx0, rx0);
        const interH = Math.min(ly1, ry1) - Math.max(ly0, ry0);
        const midY = (ly0 + ly1) * 0.5;
        if (interW <= 0.15) continue;
        if (interH < l.h * 0.28 && !(midY >= ry0 && midY <= ry1)) continue;

        let c0 = rx0 <= lx0 + 0.3 ? 0 : this.charAtX(l, rx0);
        let c1 = rx1 >= lx1 - 0.3 ? l.text.length : this.charAtX(l, rx1);
        [c0, c1] = this.snapWordBounds(l.text, c0, c1);
        if (c1 <= c0) continue;

        hits.push({
          lineIdx: l.idx,
          c0,
          c1,
          x0: this.xAtChar(l, c0),
          x1: this.xAtChar(l, c1),
          y: l.y,
          h: l.h,
          blockIdx: l.blockIdx,
          zone: l.zone,
          isTableLike: l.w < 20.0,
          text: l.text.slice(c0, c1)
        });
      }

      // If box captures multi-column table cells / diagram labels, sort visually by row (y) then x;
      // if box captures 2 prose columns, preserve column reading order (zone -> y -> x)
      const shortRatio = hits.length > 0 ? hits.filter(h => h.isTableLike).length / hits.length : 0;
      if (shortRatio >= 0.45) {
        hits.sort((a, b) => {
          if (Math.abs(a.y - b.y) <= 0.72) return a.x0 - b.x0;
          return a.y - b.y;
        });
      } else {
        hits.sort((a, b) => (a.lineIdx - b.lineIdx));
      }
      return hits;
    },

    renderSelectionOverlay(spans) {
      const selLayer = document.getElementById('pdf-custom-selection-layer');
      if (!selLayer) return;
      this.activeSelectedSpans = spans || [];
      if (!spans || spans.length === 0) {
        selLayer.innerHTML = '';
        return;
      }
      selLayer.innerHTML = spans.map(s => {
        const padY = 0.12;
        const w = Math.max(0.35, s.x1 - s.x0);
        return `<div class="pdf-sel-rect" style="left:${s.x0.toFixed(2)}%;top:${Math.max(0, s.y - padY).toFixed(2)}%;width:${w.toFixed(2)}%;height:${(s.h + padY * 2).toFixed(2)}%;"></div>`;
      }).join('');
    },

    stitchSpansToText(spans, isBoxMode = false) {
      if (!spans || spans.length === 0) return '';
      let out = '';
      let prev = null;

      for (const s of spans) {
        const chunk = (s.text || '').trim();
        if (!chunk) continue;
        if (!prev) {
          out = chunk;
          prev = s;
          continue;
        }

        const sameVisualRow = Math.abs(s.y - prev.y) <= 0.72 && s.x0 > prev.x0;
        const isHeading = /^(?:Abstract\b|Index Terms\b|[IVX]+\.\s+[A-Z]|[A-Z]\.\s+[A-Z]|TABLE\s+[IVX\d]+|Table\s+\d+|Fig\.\s*\d+|Figure\s+\d+|Algorithm\s+\d+)/.test(chunk);
        const diffBlock = s.blockIdx !== prev.blockIdx;

        if (isBoxMode && sameVisualRow) {
          out += '  |  ' + chunk;
        } else if (isHeading || (diffBlock && Math.abs(s.y - (prev.y + prev.h)) > 0.65) || s.zone !== prev.zone) {
          out += '\n\n' + chunk;
        } else if (out.endsWith('-') && /^[a-z]/.test(chunk)) {
          const lastWord = out.slice(0, -1).split(/\s+/).pop().toLowerCase();
          if (COMPOUND_HYPHEN_PREFIXES.has(lastWord)) {
            out += chunk;
          } else {
            out = out.slice(0, -1) + chunk;
          }
        } else {
          out += ' ' + chunk;
        }
        prev = s;
      }
      return out.trim();
    },

    selectSentenceAtLine(lineIdx, clickPx) {
      const lines = this.currentRenderedLines;
      const targetLine = lines[lineIdx];
      if (!targetLine) return;

      const blockLines = lines.filter(l => l.blockIdx === targetLine.blockIdx);
      if (blockLines.length <= 1) {
        const spans = [{
          lineIdx: targetLine.idx,
          c0: 0,
          c1: targetLine.text.length,
          x0: targetLine.x,
          x1: targetLine.x + targetLine.w,
          y: targetLine.y,
          h: targetLine.h,
          blockIdx: targetLine.blockIdx,
          zone: targetLine.zone,
          text: targetLine.text
        }];
        this.commitSelectionSpans(spans, {
          scope: 'sentence',
          blockIdx: targetLine.blockIdx,
          canExpandBlock: false
        });
        return;
      }

      // Build character map across all lines of this paragraph block
      let paraText = '';
      const segments = [];
      let clickedGlobalOffset = 0;
      const clickCharInLine = this.charAtX(targetLine, clickPx);

      blockLines.forEach((bl, bIdx) => {
        const t = bl.text;
        let joinType = 'none';
        if (bIdx > 0) {
          if (paraText.endsWith('-') && /^[a-z]/.test(t)) {
            const prefix = paraText.slice(0, -1).split(/\s+/).pop().toLowerCase();
            if (COMPOUND_HYPHEN_PREFIXES.has(prefix)) {
              joinType = 'compound';
            } else {
              paraText = paraText.slice(0, -1);
              segments[segments.length - 1].gEnd -= 1;
              joinType = 'dehyphen';
            }
          } else {
            paraText += ' ';
            joinType = 'space';
          }
        }
        const gStart = paraText.length;
        paraText += t;
        const gEnd = paraText.length;
        segments.push({ line: bl, gStart, gEnd, joinType });
        if (bl.idx === targetLine.idx) {
          clickedGlobalOffset = Math.min(gEnd - 1, gStart + clickCharInLine);
        }
      });

      // Find sentence boundaries around clickedGlobalOffset while protecting academic abbreviations
      const isSentenceBreak = (str, dotPos) => {
        const ch = str[dotPos];
        if (!'.?!'.includes(ch)) return false;
        const after = str.slice(dotPos + 1);
        if (after.length === 0) return true;
        if (!/^\s+[A-Z0-9"'(•vec\u20d7]/.test(after)) return false;
        const before = str.slice(Math.max(0, dotPos - 14), dotPos);
        if (/\b(?:Fig|Figs|Eq|Eqs|Sec|Alg|Tab|Ref|Dr|Prof|al|vs|etc|e\.g|i\.e|cf|No|Vol|pp|[A-Z]|[IVX]{1,4})$/.test(before)) {
          return false;
        }
        return true;
      };

      let sStart = 0;
      for (let i = Math.max(0, clickedGlobalOffset - 1); i >= 0; i--) {
        if (isSentenceBreak(paraText, i)) {
          sStart = i + 1;
          while (sStart < paraText.length && /\s/.test(paraText[sStart])) sStart++;
          break;
        }
      }
      let sEnd = paraText.length;
      for (let i = clickedGlobalOffset; i < paraText.length; i++) {
        if (isSentenceBreak(paraText, i)) {
          sEnd = i + 1;
          break;
        }
      }

      const sentenceText = paraText.slice(sStart, sEnd).trim();
      const spans = [];
      for (const seg of segments) {
        const ov0 = Math.max(sStart, seg.gStart);
        const ov1 = Math.min(sEnd, seg.gEnd);
        if (ov1 <= ov0) continue;
        const c0 = ov0 - seg.gStart;
        const c1 = Math.min(seg.line.text.length, ov1 - seg.gStart + (seg.gEnd < seg.gStart + seg.line.text.length ? 1 : 0));
        spans.push({
          lineIdx: seg.line.idx,
          c0,
          c1,
          x0: this.xAtChar(seg.line, c0),
          x1: this.xAtChar(seg.line, c1),
          y: seg.line.y,
          h: seg.line.h,
          blockIdx: seg.line.blockIdx,
          zone: seg.line.zone,
          text: seg.line.text.slice(c0, c1)
        });
      }

      this.commitSelectionSpans(spans, {
        overrideText: sentenceText,
        scope: 'sentence',
        blockIdx: targetLine.blockIdx,
        enclosingBlockText: paraText,
        canExpandBlock: paraText.length > sentenceText.length + 18
      });
    },

    expandSelectionToBlock(explicitBlockIdx = null) {
      const bIdx = explicitBlockIdx !== null ? explicitBlockIdx : this.activeSelectedBlockIdx;
      if (bIdx === null || bIdx === undefined) return;
      const blockLines = this.currentRenderedLines.filter(l => l.blockIdx === bIdx);
      if (blockLines.length === 0) return;

      const spans = blockLines.map(l => ({
        lineIdx: l.idx,
        c0: 0,
        c1: l.text.length,
        x0: l.x,
        x1: l.x + l.w,
        y: l.y,
        h: l.h,
        blockIdx: l.blockIdx,
        zone: l.zone,
        text: l.text
      }));
      const blkObj = (this.currentBlocks || []).find(b => b.idx === bIdx);
      this.commitSelectionSpans(spans, {
        overrideText: blkObj && blkObj.text ? blkObj.text : this.stitchSpansToText(spans, false),
        scope: 'paragraph',
        blockIdx: bIdx,
        enclosingBlockText: blkObj ? blkObj.text : '',
        canExpandBlock: false
      });
    },

    selectAllCurrentPage() {
      const lines = this.currentRenderedLines;
      if (!lines || lines.length === 0) return;
      const spans = lines.map(l => ({
        lineIdx: l.idx,
        c0: 0,
        c1: l.text.length,
        x0: l.x,
        x1: l.x + l.w,
        y: l.y,
        h: l.h,
        blockIdx: l.blockIdx,
        zone: l.zone,
        text: l.text
      }));
      const fullPageText = (this.currentBlocks && this.currentBlocks.length > 0)
        ? this.currentBlocks.map(b => b.text).filter(Boolean).join('\n\n')
        : this.stitchSpansToText(spans, false);

      this.commitSelectionSpans(spans, {
        overrideText: fullPageText,
        scope: 'fullpage',
        blockIdx: null,
        canExpandBlock: false
      });
    },

    commitSelectionSpans(spans, meta = {}) {
      this.renderSelectionOverlay(spans);
      const isBox = !!meta.isBox;
      const text = (meta.overrideText !== undefined ? meta.overrideText : this.stitchSpansToText(spans, isBox)).trim();
      this.activeSelectedText = text;
      this.activeSelectedBlockIdx = meta.blockIdx !== undefined ? meta.blockIdx : null;

      const expandBtn = document.getElementById('hud-btn-expand-block');
      if (expandBtn) {
        expandBtn.style.display = meta.canExpandBlock ? 'inline-flex' : 'none';
      }

      if (text.length >= 1) {
        this.showTranslationForText(text, this.activePage, meta);
      }
    },

    setupGeometricSelectionEngine() {
      if (this.hasSetupGeoSelection) return;
      this.hasSetupGeoSelection = true;

      let isDragging = false;
      let activeDragMode = 'text';
      let startClientX = 0, startClientY = 0;
      let startPct = null;
      let lastClientX = 0, lastClientY = 0;
      let anchorReadingPos = null;
      let liveSpans = [];
      let autoScrollRaf = null;

      const updateDragAtClient = (clientX, clientY) => {
        const curPct = this.clientToPagePct(clientX, clientY);
        const marqueeEl = document.getElementById('pdf-marquee-rect');

        if (activeDragMode === 'box') {
          const rx0 = Math.min(startPct.px, curPct.px);
          const ry0 = Math.min(startPct.py, curPct.py);
          const rw = Math.abs(curPct.px - startPct.px);
          const rh = Math.abs(curPct.py - startPct.py);
          if (marqueeEl) {
            marqueeEl.style.display = 'block';
            marqueeEl.style.left = `${rx0.toFixed(2)}%`;
            marqueeEl.style.top = `${ry0.toFixed(2)}%`;
            marqueeEl.style.width = `${rw.toFixed(2)}%`;
            marqueeEl.style.height = `${rh.toFixed(2)}%`;
          }
          liveSpans = this.buildBoxSpans(startPct.px, startPct.py, curPct.px, curPct.py);
          this.renderSelectionOverlay(liveSpans);
        } else {
          if (marqueeEl) marqueeEl.style.display = 'none';
          const focusPos = this.hitTestReadingPoint(curPct.px, curPct.py, false, anchorReadingPos);
          liveSpans = this.buildStreamSpans(anchorReadingPos, focusPos);
          this.renderSelectionOverlay(liveSpans);
        }
      };

      const runAutoScrollLoop = () => {
        if (!isDragging) {
          autoScrollRaf = null;
          return;
        }
        const canvas = document.getElementById('pdf-scroll-canvas');
        let scrolled = false;
        if (canvas) {
          const cr = canvas.getBoundingClientRect();
          const edge = 54;
          if (lastClientY > cr.bottom - edge) {
            const speed = Math.min(22, Math.max(4, Math.round((lastClientY - (cr.bottom - edge)) * 0.42)));
            const prevTop = canvas.scrollTop;
            canvas.scrollTop += speed;
            if (canvas.scrollTop === prevTop && lastClientY > window.innerHeight - 48) {
              window.scrollBy(0, speed);
            }
            scrolled = true;
          } else if (lastClientY < cr.top + edge) {
            const speed = Math.min(22, Math.max(4, Math.round(((cr.top + edge) - lastClientY) * 0.42)));
            const prevTop = canvas.scrollTop;
            canvas.scrollTop -= speed;
            if (canvas.scrollTop === prevTop && lastClientY < 96) {
              window.scrollBy(0, -speed);
            }
            scrolled = true;
          }
          if (lastClientX > cr.right - edge) {
            canvas.scrollLeft += 10;
            scrolled = true;
          } else if (lastClientX < cr.left + edge) {
            canvas.scrollLeft -= 10;
            scrolled = true;
          }
        }
        if (scrolled) {
          updateDragAtClient(lastClientX, lastClientY);
        }
        autoScrollRaf = requestAnimationFrame(runAutoScrollLoop);
      };

      document.addEventListener('mousedown', (e) => {
        if (currentWeekIndex !== PAPER_READER_INDEX) return;
        if (e.button !== 0 || this.isSpacePressed) return;
        const hotspotsLayer = document.getElementById('pdf-hotspots-layer');
        if (!hotspotsLayer || !hotspotsLayer.contains(e.target)) return;

        e.preventDefault();
        isDragging = true;
        startClientX = e.clientX;
        startClientY = e.clientY;
        lastClientX = e.clientX;
        lastClientY = e.clientY;
        startPct = this.clientToPagePct(e.clientX, e.clientY);
        activeDragMode = (this.selectionMode === 'box' || e.altKey) ? 'box' : 'text';
        anchorReadingPos = this.hitTestReadingPoint(startPct.px, startPct.py, true, null);
        liveSpans = [];

        if (!autoScrollRaf) {
          autoScrollRaf = requestAnimationFrame(runAutoScrollLoop);
        }
      });

      window.addEventListener('mousemove', (e) => {
        if (!isDragging) return;
        lastClientX = e.clientX;
        lastClientY = e.clientY;
        const dist = Math.hypot(e.clientX - startClientX, e.clientY - startClientY);
        if (dist < 4) return;
        if (e.altKey && activeDragMode !== 'box') {
          activeDragMode = 'box';
        }
        updateDragAtClient(e.clientX, e.clientY);
      });

      window.addEventListener('mouseup', (e) => {
        if (!isDragging) return;
        isDragging = false;
        if (autoScrollRaf) {
          cancelAnimationFrame(autoScrollRaf);
          autoScrollRaf = null;
        }
        const dist = Math.hypot(e.clientX - startClientX, e.clientY - startClientY);
        if (dist >= 4) {
          updateDragAtClient(e.clientX, e.clientY);
          const marqueeAfter = document.getElementById('pdf-marquee-rect');
          if (marqueeAfter) marqueeAfter.style.display = 'none';

          if (this.highlightMode === 'pen') {
            if (liveSpans.length > 0) {
              this.addHighlightFromSpans(liveSpans, this.activeHighlightColor);
              this.renderSelectionOverlay([]);
            } else {
              // Fallback for rasterized figures/equations/diagrams where no PDF text line exists
              const endPct = this.clientToPagePct(e.clientX, e.clientY);
              const rx0 = Math.min(startPct.px, endPct.px);
              const ry0 = Math.min(startPct.py, endPct.py);
              const rw = Math.abs(endPct.px - startPct.px);
              const rh = Math.abs(endPct.py - startPct.py);
              if (rw >= 0.6 && rh >= 0.5) {
                this.addHighlightFromSpans([{ x0: rx0, x1: rx0 + rw, y: ry0, h: rh, text: '[Vùng sơ đồ]' }], this.activeHighlightColor);
              }
            }
            return;
          }

          if (liveSpans.length > 0) {
            // Check if selection lies inside a single paragraph block for context & paragraph expansion
            const touchedBlocks = Array.from(new Set(liveSpans.map(s => s.blockIdx)));
            const singleBlockIdx = touchedBlocks.length === 1 ? touchedBlocks[0] : null;
            const blkObj = singleBlockIdx !== null ? (this.currentBlocks || []).find(b => b.idx === singleBlockIdx) : null;
            const selectedStr = this.stitchSpansToText(liveSpans, activeDragMode === 'box');
            const wordCount = selectedStr.split(/\s+/).filter(Boolean).length;
            const isShortPhrase = singleBlockIdx !== null && wordCount <= 15 && !/[.?!]$/.test(selectedStr);

            // Extract enclosing sentence if user dragged a short mid-sentence phrase
            let enclosingSentence = '';
            if (isShortPhrase && blkObj && blkObj.text) {
              const normSel = selectedStr.replace(/\s+/g, ' ');
              const sentences = blkObj.text.split(/(?<=[.?!])\s+(?=[A-Z0-9"(])/);
              enclosingSentence = sentences.find(sn => sn.includes(normSel.slice(0, Math.min(22, normSel.length)))) || '';
            }

            this.commitSelectionSpans(liveSpans, {
              isBox: activeDragMode === 'box',
              scope: activeDragMode === 'box' ? 'region' : (isShortPhrase ? 'phrase' : 'passage'),
              blockIdx: singleBlockIdx,
              enclosingSentence,
              enclosingBlockText: blkObj ? blkObj.text : '',
              canExpandBlock: !!(blkObj && blkObj.text && blkObj.text.length > selectedStr.length + 22)
            });
          }
          return;
        }

        // Single-click without drag:
        const clickPct = this.clientToPagePct(e.clientX, e.clientY);
        if (this.highlightMode === 'pen') {
          this.highlightWordAtPoint(clickPct.px, clickPct.py);
          return;
        }
        // Normal mode: find clicked line (within comfortable tolerance) and select its complete sentence!
        const nearLines = this.currentRenderedLines.filter(l =>
          clickPct.py >= (l.y - 0.85) &&
          clickPct.py <= (l.y + l.h + 0.85) &&
          clickPct.px >= (l.x - 5.5) &&
          clickPct.px <= (l.x + l.w + 5.5)
        );
        if (nearLines.length > 0) {
          nearLines.sort((a, b) => {
            const da = Math.abs(clickPct.py - (a.y + a.h * 0.5));
            const db = Math.abs(clickPct.py - (b.y + b.h * 0.5));
            return da - db;
          });
          this.selectSentenceAtLine(nearLines[0].idx, clickPct.px);
        }
      });

      document.addEventListener('dblclick', (e) => {
        if (currentWeekIndex !== PAPER_READER_INDEX) return;
        const hotspotsLayer = document.getElementById('pdf-hotspots-layer');
        if (!hotspotsLayer || !hotspotsLayer.contains(e.target)) return;
        const clickPct = this.clientToPagePct(e.clientX, e.clientY);
        const pos = this.hitTestReadingPoint(clickPct.px, clickPct.py, true, null);
        if (pos && this.currentRenderedLines[pos.lineIdx]) {
          this.expandSelectionToBlock(this.currentRenderedLines[pos.lineIdx].blockIdx);
        }
      });

      // Native Ctrl+C copies activeSelectedText when no standard browser selection is active
      document.addEventListener('copy', (e) => {
        if (currentWeekIndex !== PAPER_READER_INDEX) return;
        const nativeSel = window.getSelection();
        if (nativeSel && nativeSel.toString().trim().length > 0) return;
        if (this.activeSelectedText && e.clipboardData) {
          e.clipboardData.setData('text/plain', this.activeSelectedText);
          e.preventDefault();
        }
      });
    },

    togglePaperSwitch() {
      if (!window.PAPERS_DATA || window.PAPERS_DATA.length === 0) return;
      const curIdx = window.PAPERS_DATA.findIndex(p => p.id === this.activePaperId);
      const nextIdx = (curIdx + 1) % window.PAPERS_DATA.length;
      this.selectPaper(window.PAPERS_DATA[nextIdx].id);
    },

    showFullscreenIslandBriefly() {
      const island = document.getElementById('pdf-fullscreen-island');
      if (!island) return;
      island.classList.remove('island-hidden');
      clearTimeout(this.islandTimer);
      this.islandTimer = setTimeout(() => {
        if (this.isFullscreen && !island.matches(':hover')) {
          island.classList.add('island-hidden');
        }
      }, 2500);
    },

    render() {
      const paper = this.getCurrentPaper();
      if (!paper) return;

      if (this.activePage < 1) this.activePage = 1;
      if (this.activePage > paper.totalPages) this.activePage = paper.totalPages;

      if (!this.hasInitialMobileFit && window.innerWidth < 940) {
        this.hasInitialMobileFit = true;
        const canvas = document.getElementById('pdf-scroll-canvas');
        const availW = (canvas && canvas.clientWidth > 120 ? canvas.clientWidth : window.innerWidth - 36) - 24;
        this.pdfZoom = Math.max(0.36, Math.min(1.0, Math.round((availW / 880) * 100) / 100));
      }

      this.renderPaperTabs(paper);
      this.renderNavControls(paper);
      this.renderPdfPane(paper);
      this.renderPaginationStrip(paper);
    },

    renderPaperTabs(currentPaper) {
      const container = document.getElementById('paper-tab-buttons');
      const badgeContainer = document.getElementById('paper-meta-badge');
      if (!container || !window.PAPERS_DATA) return;

      let html = '';
      window.PAPERS_DATA.forEach(p => {
        const isActive = p.id === currentPaper.id;
        html += `
          <button class="paper-tab-btn ${isActive ? 'active' : ''}" onclick="WebReport.selectPaper('${p.id}')">
            <span class="paper-tab-badge">${p.code}</span>
            <span>${p.shortTitle}</span>
          </button>
        `;
      });
      container.innerHTML = html;

      if (badgeContainer) {
        badgeContainer.innerHTML = `
          <span class="paper-meta-pill">${escapeHtml(currentPaper.affiliation)}</span>
          <span class="paper-meta-pill"> · Năm ${escapeHtml(currentPaper.year)}</span>
          <span class="paper-meta-pill"> · ${currentPaper.totalPages} Trang gốc</span>
        `;
      }
    },

    renderNavControls(paper) {
      const select = document.getElementById('paper-page-select');
      const prevBtn = document.getElementById('btn-paper-prev-page');
      const nextBtn = document.getElementById('btn-paper-next-page');
      const counter = document.getElementById('page-counter-pill');
      const pdfLink = document.getElementById('btn-native-pdf-link');
      const metaInfo = document.getElementById('pdf-page-meta-info');
      const zoomPill = document.getElementById('zoom-level-pill');

      if (select) {
        let optHtml = '';
        for (let i = 1; i <= paper.totalPages; i++) {
          const t = paper.translations[String(i)];
          const title = t ? t.title : `Trang ${i}`;
          optHtml += `<option value="${i}" ${i === this.activePage ? 'selected' : ''}>${title}</option>`;
        }
        select.innerHTML = optHtml;
      }

      if (prevBtn) prevBtn.disabled = this.activePage <= 1;
      if (nextBtn) nextBtn.disabled = this.activePage >= paper.totalPages;
      if (counter) counter.textContent = `Trang ${this.activePage} / ${paper.totalPages}`;
      if (pdfLink) pdfLink.href = paper.pdfFile;
      if (metaInfo) metaInfo.textContent = `Trang ${this.activePage} / ${paper.totalPages} • 150 DPI`;
      if (zoomPill) zoomPill.textContent = `${Math.round(this.pdfZoom * 100)}%`;

      const islandBadge = document.getElementById('fs-island-paper-badge');
      const islandCounter = document.getElementById('fs-island-page-counter');
      const islandZoom = document.getElementById('fs-island-zoom-pill');
      const badgeMap = {
        'usc-2024': 'USC 2024 ⇄',
        'glasgow-2022': 'GLASGOW 2022 ⇄',
        'onlinehd-2021': 'ONLINEHD 2021 ⇄'
      };
      if (islandBadge) islandBadge.textContent = badgeMap[paper.id] || `${paper.code} ⇄`;
      if (islandCounter) islandCounter.textContent = `Trang ${this.activePage} / ${paper.totalPages}`;
      if (islandZoom) islandZoom.textContent = `${Math.round(this.pdfZoom * 100)}%`;
    },

    renderPdfPane(paper) {
      const img = document.getElementById('pdf-page-img');
      const hotspotsLayer = document.getElementById('pdf-hotspots-layer');
      const selLayer = document.getElementById('pdf-custom-selection-layer');
      const canvas = document.getElementById('pdf-scroll-canvas');
      const pageContainer = document.getElementById('pdf-page-container');

      if (!img || !hotspotsLayer) return;

      const pageImgPath = `${paper.imageDir}/page_${this.activePage}.png`;
      img.src = pageImgPath;

      if (pageContainer) {
        pageContainer.style.transform = 'none';
        pageContainer.style.width = `${Math.round(880 * this.pdfZoom)}px`;
      }

      if (selLayer) selLayer.innerHTML = '';
      const marqueeEl = document.getElementById('pdf-marquee-rect');
      if (marqueeEl) marqueeEl.style.display = 'none';
      this.activeSelectedSpans = [];

      const pageData = paper.pages[this.activePage - 1] || {};
      this.currentBlocks = pageData.blocks || [];
      this.currentRenderedLines = this.prepareLinesWithCharMetrics(pageData.lines || []);

      // Render optional paragraph outline boxes (visible when "Khối chữ" toggle is active)
      hotspotsLayer.classList.toggle('mode-box', this.selectionMode === 'box');
      hotspotsLayer.innerHTML = (this.currentBlocks || []).map(b =>
        `<div class="pdf-block-outline" style="left:${b.x}%;top:${b.y}%;width:${b.w}%;height:${b.h}%;"></div>`
      ).join('');

      this.renderSearchHighlights();
      this.renderUserHighlights();

      if (canvas && !this.preserveScroll) {
        canvas.scrollTop = 0;
      }
      this.preserveScroll = false;
    },

    renderPaginationStrip(paper) {
      const container = document.getElementById('paper-pagination-strip');
      if (!container) return;

      let html = '';
      for (let i = 1; i <= paper.totalPages; i++) {
        const isActive = i === this.activePage;
        html += `
          <button class="page-pill-btn ${isActive ? 'active' : ''}"
                  onclick="WebReport.goToPage(${i})"
                  title="Nhảy tới Trang ${i}">
            ${i}
          </button>
        `;
      }
      container.innerHTML = html;
    },

    selectPaper(paperId) {
      this.activePaperId = paperId;
      this.activePage = 1;
      this.closePdfSearch();
      this.closeTranslationHud();
      try {
        localStorage.setItem('nckh_paper_id', paperId);
        localStorage.setItem('nckh_paper_page', '1');
      } catch (e) {}
      this.render();
    },

    goToPage(pageNo, resetSearch = false) {
      const paper = this.getCurrentPaper();
      if (!paper) return;
      if (pageNo < 1) pageNo = 1;
      if (pageNo > paper.totalPages) pageNo = paper.totalPages;

      this.activePage = pageNo;
      try {
        localStorage.setItem('nckh_paper_page', String(pageNo));
      } catch (e) {}
      if (resetSearch) {
        this.closePdfSearch();
      }
      this.render();
    },

    goToPrevPage() {
      if (this.activePage > 1) {
        this.goToPage(this.activePage - 1);
      }
    },

    goToNextPage() {
      const paper = this.getCurrentPaper();
      if (paper && this.activePage < paper.totalPages) {
        this.goToPage(this.activePage + 1);
      }
    },

    setPdfZoom(zoom) {
      this.pdfZoom = Math.min(2.5, Math.max(0.36, Math.round(zoom * 100) / 100));
      const pageContainer = document.getElementById('pdf-page-container');
      const pill = document.getElementById('zoom-level-pill');
      const islandZoom = document.getElementById('fs-island-zoom-pill');
      if (pageContainer) {
        pageContainer.style.transform = 'none';
        pageContainer.style.width = `${Math.round(880 * this.pdfZoom)}px`;
      }
      if (pill) {
        pill.textContent = `${Math.round(this.pdfZoom * 100)}%`;
      }
      if (islandZoom) {
        islandZoom.textContent = `${Math.round(this.pdfZoom * 100)}%`;
      }
    },

    changePdfZoom(delta) {
      this.setPdfZoom(this.pdfZoom + delta);
    },

    resetPdfZoom() {
      this.setPdfZoom(1.0);
    },

    fitPdfWidth() {
      const canvas = document.getElementById('pdf-scroll-canvas');
      if (!canvas) return;
      const availableWidth = canvas.clientWidth - 44;
      const targetScale = Math.min(Math.max(availableWidth / 880, 0.36), 2.5);
      this.setPdfZoom(targetScale);
    },

    fitPdfPage() {
      const canvas = document.getElementById('pdf-scroll-canvas');
      if (!canvas) return;
      const availableHeight = canvas.clientHeight - 40;
      const targetScale = Math.min(Math.max(availableHeight / 1140, 0.36), 2.0);
      this.setPdfZoom(targetScale);
    },

    toggleHotspots() {
      this.showHotspots = !this.showHotspots;
      const btn = document.getElementById('btn-toggle-hotspots');
      const pane = document.getElementById('pdf-viewer-main-canvas');
      if (btn) btn.classList.toggle('active', this.showHotspots);
      if (pane) pane.classList.toggle('show-hotspots', this.showHotspots);
    },

    togglePdfFullscreen() {
      if (this.isFullscreen) {
        this.exitPdfFullscreen();
      } else {
        this.enterPdfFullscreen();
      }
    },

    enterPdfFullscreen() {
      this.isFullscreen = true;
      document.body.classList.add('pdf-fullscreen-active');
      const btn = document.getElementById('btn-fullscreen-toggle') || document.getElementById('btn-expand-width');
      if (btn) {
        btn.classList.add('btn-fs-active');
        btn.innerHTML = '<span id="fs-btn-icon">✕</span> <span id="fs-btn-text">Thoát [Esc]</span>';
        btn.title = 'Thoát chế độ toàn màn hình (Phím tắt: Esc hoặc F)';
      }
      const el = document.documentElement;
      const rfs = el.requestFullscreen || el.webkitRequestFullscreen || el.mozRequestFullScreen || el.msRequestFullscreen;
      if (rfs && !document.fullscreenElement && !document.webkitFullscreenElement) {
        try {
          rfs.call(el).catch(() => {});
        } catch (e) {}
      }
      setTimeout(() => {
        this.fitPdfWidth();
        this.showFullscreenIslandBriefly();
      }, 120);
    },

    exitPdfFullscreen(callNative = true) {
      this.isFullscreen = false;
      document.body.classList.remove('pdf-fullscreen-active');
      const btn = document.getElementById('btn-fullscreen-toggle') || document.getElementById('btn-expand-width');
      if (btn) {
        btn.classList.remove('btn-fs-active');
        btn.innerHTML = '<span id="fs-btn-icon">⛶</span> <span id="fs-btn-text">Toàn màn hình [F]</span>';
        btn.title = 'Chế độ đọc toàn màn hình (Phím tắt: F hoặc Esc để thoát)';
      }
      if (callNative) {
        const efs = document.exitFullscreen || document.webkitExitFullscreen || document.mozCancelFullScreen || document.msExitFullscreen;
        if (efs && (document.fullscreenElement || document.webkitFullscreenElement)) {
          try {
            efs.call(document).catch(() => {});
          } catch (e) {}
        }
      }
      setTimeout(() => {
        this.resetPdfZoom();
      }, 120);
    },

    toggleExpandWidth() {
      this.togglePdfFullscreen();
    },

    // ==========================================================================
    // FLOATING IN-PAGE SEARCH BAR
    // ==========================================================================
    openPdfSearch() {
      const bar = document.getElementById('pdf-floating-search-bar');
      const input = document.getElementById('pdf-search-input');
      if (!bar) return;
      bar.style.display = 'inline-flex';
      this.searchState.isOpen = true;
      if (input) {
        input.focus();
        input.select();
      }
    },

    closePdfSearch() {
      const bar = document.getElementById('pdf-floating-search-bar');
      const input = document.getElementById('pdf-search-input');
      const badge = document.getElementById('search-match-badge');
      const hlLayer = document.getElementById('pdf-search-highlights-layer');
      if (bar) bar.style.display = 'none';
      if (input) input.value = '';
      if (badge) badge.textContent = '0/0';
      if (hlLayer) hlLayer.innerHTML = '';
      this.searchState = { query: '', matches: [], currentIdx: 0, isOpen: false };
    },

    togglePdfSearch() {
      if (this.searchState.isOpen) {
        this.closePdfSearch();
      } else {
        this.openPdfSearch();
      }
    },

    initSearchInputEvents() {
      const input = document.getElementById('pdf-search-input');
      if (!input) return;

      input.addEventListener('input', (e) => {
        PaperReader.performSearch(e.target.value);
      });

      input.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          if (e.shiftKey) {
            PaperReader.searchPrevMatch();
          } else {
            PaperReader.searchNextMatch();
          }
        } else if (e.key === 'Escape') {
          PaperReader.closePdfSearch();
        }
      });
    },

    performSearch(rawQuery) {
      const query = (rawQuery || '').trim().toLowerCase();
      this.searchState.query = query;
      const badge = document.getElementById('search-match-badge');
      const hlLayer = document.getElementById('pdf-search-highlights-layer');

      if (!query || query.length < 2) {
        this.searchState.matches = [];
        this.searchState.currentIdx = 0;
        if (badge) badge.textContent = '0/0';
        if (hlLayer) hlLayer.innerHTML = '';
        return;
      }

      const paper = this.getCurrentPaper();
      if (!paper) return;

      const matches = [];
      paper.pages.forEach(p => {
        const searchItems = (p.lines && p.lines.length > 0) ? p.lines : (p.blocks || []);
        searchItems.forEach((item, idx) => {
          if (item.text && item.text.toLowerCase().includes(query)) {
            matches.push({
              pageNumber: p.pageNumber,
              blockIndex: idx,
              block: item
            });
          }
        });
      });

      this.searchState.matches = matches;
      this.searchState.currentIdx = 0;

      if (matches.length > 0) {
        if (badge) badge.textContent = `1/${matches.length}`;
        const firstMatch = matches[0];
        if (firstMatch.pageNumber !== this.activePage) {
          this.preserveScroll = true;
          this.goToPage(firstMatch.pageNumber, false);
        } else {
          this.renderSearchHighlights();
      this.renderUserHighlights();
        }
        this.scrollToMatch(firstMatch);
      } else {
        if (badge) badge.textContent = '0/0';
        if (hlLayer) hlLayer.innerHTML = '';
      }
    },

    searchNextMatch() {
      const s = this.searchState;
      if (s.matches.length === 0) return;

      s.currentIdx = (s.currentIdx + 1) % s.matches.length;
      const match = s.matches[s.currentIdx];
      const badge = document.getElementById('search-match-badge');
      if (badge) badge.textContent = `${s.currentIdx + 1}/${s.matches.length}`;

      if (match.pageNumber !== this.activePage) {
        this.preserveScroll = true;
        this.goToPage(match.pageNumber, false);
      } else {
        this.renderSearchHighlights();
      this.renderUserHighlights();
      }
      this.scrollToMatch(match);
    },

    searchPrevMatch() {
      const s = this.searchState;
      if (s.matches.length === 0) return;

      s.currentIdx = (s.currentIdx - 1 + s.matches.length) % s.matches.length;
      const match = s.matches[s.currentIdx];
      const badge = document.getElementById('search-match-badge');
      if (badge) badge.textContent = `${s.currentIdx + 1}/${s.matches.length}`;

      if (match.pageNumber !== this.activePage) {
        this.preserveScroll = true;
        this.goToPage(match.pageNumber, false);
      } else {
        this.renderSearchHighlights();
      this.renderUserHighlights();
      }
      this.scrollToMatch(match);
    },

    renderSearchHighlights() {
      const hlLayer = document.getElementById('pdf-search-highlights-layer');
      if (!hlLayer) return;

      const s = this.searchState;
      if (!s.matches || s.matches.length === 0) {
        hlLayer.innerHTML = '';
        return;
      }

      let html = '';
      s.matches.forEach((m, idx) => {
        if (m.pageNumber === this.activePage) {
          const isActive = idx === s.currentIdx;
          html += `
            <div class="pdf-search-highlight ${isActive ? 'active-match' : ''}"
                 id="search-match-${idx}"
                 style="left: ${m.block.x}%; top: ${m.block.y}%; width: ${m.block.w}%; height: ${m.block.h}%;">
            </div>
          `;
        }
      });
      hlLayer.innerHTML = html;
    },

    scrollToMatch(match) {
      setTimeout(() => {
        const el = document.getElementById(`search-match-${this.searchState.currentIdx}`);
        const canvas = document.getElementById('pdf-scroll-canvas');
        if (el && canvas) {
          const elRect = el.getBoundingClientRect();
          const canvasRect = canvas.getBoundingClientRect();
          canvas.scrollBy({
            top: elRect.top - canvasRect.top - 150,
            behavior: 'smooth'
          });
        }
      }, 100);
    },

    // ==========================================================================
    // CONTEXT-AWARE ACADEMIC TRANSLATION ENGINE (5-STAGE PIPELINE)
    // ==========================================================================
    dehyphenateAcademicText(raw) {
      if (!raw) return '';
      return String(raw)
        .replace(/ﬁ/g, 'fi')
        .replace(/ﬂ/g, 'fl')
        .replace(/ﬀ/g, 'ff')
        .replace(/ﬃ/g, 'ffi')
        .replace(/ﬄ/g, 'ffl')
        .replace(/\u20d7\s*([A-Za-z])/g, '$1')
        .replace(/([A-Za-z]+)-\s*\n\s*([a-z][A-Za-z]*)/g, (_, w1, w2) => {
          return COMPOUND_HYPHEN_PREFIXES.has(w1.toLowerCase()) ? `${w1}-${w2}` : `${w1}${w2}`;
        })
        .replace(/([A-Za-z]{2,})-\s+([a-z]{2,})/g, (_, w1, w2) => {
          return COMPOUND_HYPHEN_PREFIXES.has(w1.toLowerCase()) ? `${w1}-${w2}` : `${w1}${w2}`;
        });
    },

    locateContext(rawText, pageNo) {
      const paper = this.getCurrentPaper();
      if (!paper) return { tag: `Trang ${pageNo}`, section: null };

      const cleanQuery = this.dehyphenateAcademicText(rawText).toLowerCase().replace(/\s+/g, ' ').trim();
      const queryWords = cleanQuery.split(' ').filter(w => w.length > 2);

      const transPage = paper.translations && paper.translations[String(pageNo)];
      const sections = (transPage && transPage.sections) || [];

      let bestSection = null;
      let maxScore = 0;

      for (const sec of sections) {
        const enText = (sec.en || '').toLowerCase().replace(/\s+/g, ' ');
        if (cleanQuery.length <= 260 && enText.includes(cleanQuery)) {
          return { tag: sec.tag || 'Mục nội dung', section: sec };
        }
        let score = 0;
        for (const w of queryWords.slice(0, 45)) {
          if (enText.includes(w)) score++;
        }
        if (score > maxScore) {
          maxScore = score;
          bestSection = sec;
        }
      }

      if (bestSection && (maxScore >= Math.min(2, queryWords.length) || (queryWords.length > 0 && maxScore / Math.min(45, queryWords.length) >= 0.28))) {
        return { tag: bestSection.tag || 'Mục nội dung', section: bestSection };
      }

      const pageData = paper.pages && paper.pages[pageNo - 1];
      if (pageData && pageData.blocks) {
        for (const b of pageData.blocks) {
          const bText = (b.text || '').trim();
          if (bText.toLowerCase().includes(cleanQuery.slice(0, 60))) {
            const headerMatch = bText.match(/^([IVX]+\.\s+[A-Z\s]+|[A-Z]\.\s+[A-Za-z\s]{3,35}|TABLE\s+[IVX\d]+|Table\s+\d+|Abstract|Index Terms)/);
            if (headerMatch) {
              return { tag: headerMatch[0].trim(), section: null };
            }
          }
        }
      }

      return { tag: `Trang ${pageNo}`, section: null };
    },

    findCorpusTranslation(cleanQuery, pageNo) {
      const paper = this.getCurrentPaper();
      if (!paper) return null;

      const normQuery = cleanQuery.toLowerCase().replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();
      const queryWords = normQuery.split(' ').filter(w => w.length > 2);
      if (queryWords.length === 0) return null;

      const headingPatterns = [
        { paperId: 'usc-2024', re: /^(?:b\.\s*motivation|motivation\s+and\s+challenges)$/i, vi: '<strong>B. ĐỘNG LỰC & THÁCH THỨC NGHIÊN CỨU:</strong>\n\nHọc liên tục tại biên cần vượt qua giới hạn khắt khe của bộ nhớ BRAM nội chip và giải quyết hiện tượng quên lãng thảm hại (Catastrophic Forgetting).' },
        { paperId: 'usc-2024', re: /^(?:table\s+i$|table\s+i:\s*comparison\s+of\s+representative\s+continual)/i, vi: '<strong>BẢNG I: SO SÁNH CÁC QUY TRÌNH HỌC LIÊN TỤC TIÊU BIỂU TẠI BIÊN:</strong>\n\nĐối chiếu các phương pháp học liên tục về giám sát nhãn, mạng xương sống, cơ chế cập nhật, khống chế trần bộ nhớ (Bounded Memory) và nền tảng phần cứng thực thi.' },
        { paperId: 'usc-2024', re: /^(?:table\s+(?:vii|7)$|table\s+(?:vii|7):\s*end-to-end\s+performance)/i, vi: '<strong>BẢNG VII: ĐỐI CHUẨN HIỆU NĂNG ĐẦU-CUỐI VỚI CPU, GPU & JETSON:</strong>\n\nBộ tăng tốc FPGA ImageHD (batch-1) đạt tốc độ nhanh gấp 40.4× và tiết kiệm năng lượng 383× so với CPU (nhanh gấp 4.84×, tiết kiệm năng lượng 105.1× so với GPU).' },
        { paperId: 'glasgow-2022', re: /^(?:table\s+12$|table\s+12\s+accuracies\s+.*cross-room)/i, vi: '<strong>BẢNG 12: ĐỘ CHÍNH XÁC TRONG KỊCH BẢN KIỂM THỬ CHÉO LIÊN PHÒNG (CROSS-ROOM):</strong>\n\nMinh chứng thực nghiệm cho thấy mô hình tĩnh (AlexNet + KNN/SVM) sụp đổ xuống 56.19% – 57.19% khi chuyển từ phòng Lab ra viện dưỡng lão thực tế.' },
        { paperId: 'usc-2024', re: /^(?:fig\.\s*2$|fig\.\s*2\.?\s*overall\s+hardware\s+architecture)/i, vi: '<strong>HÌNH 2: KIẾN TRÚC PHẦN CỨNG TỔNG THỂ CỦA IMAGEHD TRÊN FPGA:</strong>\n\nGồm 3 khối đường ống streaming: Bộ trích xuất đặc trưng CNN lượng tử hóa INT8, Khối mã hóa siêu chiều HEU và Khối học / gộp cụm HLU–CMU.' },
        { paperId: 'onlinehd-2021', re: /^(?:iii\.\s*onlinehd\s+adaptive\s+learning|a\.\s*onlinehd\s+single-pass\s+training)$/i, vi: '<strong>MỤC III: HỌC THÍCH ỨNG MỘT LƯỢT ONLINEHD (ADAPTIVE SINGLE-PASS LEARNING):</strong>\n\nCập nhật siêu vector lớp theo hệ số độ lệch tương đồng (1 − δ) nhằm triệt tiêu hiện tượng bão hòa mô hình (model saturation) ngay trong 1 lượt duyệt dữ liệu.' },
        { paperId: 'onlinehd-2021', re: /^(?:table\s+ii$|table\s+ii\s+impact\s+of\s+bit\s+precision)/i, vi: '<strong>BẢNG II: TÁC ĐỘNG CỦA ĐỘ RỘNG BIT LÊN TÍCH NĂNG LƯỢNG – ĐỘ TRỄ (EDP) TRÊN CPU & FPGA:</strong>\n\nTrên FPGA Kintex-7, giảm độ rộng phần tử xuống 2-bit / 1-bit ở số chiều cao giúp giảm mạnh EDP (từ 12.90× xuống 4.08×–4.19×) nhờ tính song song mức bit trên LUT.' },
        { paperId: 'onlinehd-2021', re: /^(?:table\s+iii$|table\s+iii\s+onlinehd\s+quality\s+loss)/i, vi: '<strong>BẢNG III: MỨC SUY GIẢM ĐỘ CHÍNH XÁC KHI PHẦN CỨNG NHIỄU LỖI BIT:</strong>\n\nTại tỷ lệ lỗi phần cứng 10%, OnlineHD 1-bit bền vững gấp 8.5× so với DNN nhờ biểu diễn phân bố toàn ảnh (holographic) trên không gian siêu chiều.' }
      ];

      if (cleanQuery.length <= 130) {
        for (const hp of headingPatterns) {
          if ((!hp.paperId || hp.paperId === paper.id) && hp.re.test(cleanQuery)) {
            return hp.vi;
          }
        }
      }

      return null;
    },

    // Pre-contextualize English text according to active paper domain & surrounding paragraph context
    // BEFORE neural machine translation so polysemous CS/VLSI/Radar terms translate in the exact scientific sense!
    preContextualizeEnglishForPaper(enText, paperId, contextSample) {
      let s = enText;
      const ctx = `${paperId || ''} ${contextSample || ''} ${enText}`.toLowerCase();
      const isHdc = /hdc|hyper-?dimensional|hypervector|onlinehd|imagehd|bundling|hamming/.test(ctx);
      const isHw = /fpga|asic|lut|bram|sram|dsp|hardware|bit|vivado|zcu104|kintex|edp|embedded/.test(ctx);
      const isRadar = paperId === 'glasgow-2022' || /radar|doppler|fmcw|spectrogram|walker|elderly|care home/.test(ctx);

      // 1. Repair known PDF author typos & broken inline callout symbols
      s = s
        .replace(/\bstart-of-the-art\b/gi, 'state-of-the-art')
        .replace(/\bAdaptive Retaining\b/gi, 'Adaptive Retraining')
        .replace(/\bchanges on the mode\b/gi, 'changes to the model')
        .replace(/\bwhich is already exist\b/gi, 'which already exists')
        .replace(/\bperform in by single time looking at each training data points\b/gi, 'be performed by examining each training sample only once')
        .replace(/\bby one-time looking at each training data point\b/gi, 'by examining each training sample only once')
        .replace(/\bcrates two hypervectors\b/gi, 'creates two hypervectors')
        .replace(/\bmiss-predicted\b/gi, 'mispredicted')
        .replace(/\bmiss-prediction\b/gi, 'misprediction')
        .replace(/\bmiss-classified\b/gi, 'misclassified')
        .replace(/\(\s*•\s*([A-E])\s*\)/g, '(Bước $1)');

      // 2. HDC context disambiguation (eliminates "một cách ngây thơ", "điểm dữ liệu chung", "mô hình một lần", "đóng gói")
      if (isHdc) {
        s = s
          .replace(/\bSingle-Pass\s+Online\s+Learning\b/gi, 'one-pass online learning')
          .replace(/\bnaively\s+adding\s+([^.,;]+?)\s+to\b/gi, 'directly adding $1 without adaptive weighting to')
          .replace(/\bnaively\s+accumulating\s+([^.,;]+?)(?=[.,;]|\s+(?:in|to|for|and|which|where|although)\b|$)/gi, 'directly accumulating $1 without adaptive weighting')
          .replace(/\bnaively\s+combining\s+([^.,;]+?)(?=[.,;]|$)/gi, 'directly combining $1 without adaptive weighting')
          .replace(/\bnaive data accumulating\b/gi, 'unweighted uniform data accumulation')
          .replace(/\bnaive data accumulation\b/gi, 'unweighted uniform data accumulation')
          .replace(/\bnaive hypervector addition\b/gi, 'unweighted uniform hypervector addition')
          .replace(/\bcommon data points\b/gi, 'frequently occurring data samples')
          .replace(/\ba common data point\b/gi, 'a frequently occurring data sample')
          .replace(/\bcommon patterns\b/gi, 'frequently occurring patterns')
          .replace(/\bnon-common patterns\b/gi, 'rare or novel patterns')
          .replace(/\bnon-common pattern\b/gi, 'rare or novel pattern')
          .replace(/\bnon-common inputs\b/gi, 'rare or novel input samples')
          .replace(/\bclass hypervectors\b/gi, 'class prototype hypervectors')
          .replace(/\bclass hypervector\b/gi, 'class prototype hypervector')
          .replace(/\bquery hypervector\b/gi, 'encoded query hypervector');
      }

      // 3. FPGA / VLSI hardware context disambiguation (eliminates "dép xỏ ngón" for flip-flops, "mạnh mẽ" for hardware robustness)
      if (isHw) {
        s = s
          .replace(/\bflip-flops\b/gi, 'Flip-Flop register elements')
          .replace(/\bflip-flop\b/gi, 'Flip-Flop register element')
          .replace(/\blookup tables\b/gi, 'LUT logic lookup tables')
          .replace(/\blookup table\b/gi, 'LUT logic lookup table')
          .replace(/\bultra-robust against\b/gi, 'highly resilient against')
          .replace(/\brobust against errors\b/gi, 'resilient against bit errors')
          .replace(/\brobustness to a hardware error\b/gi, 'resilience against hardware bit errors')
          .replace(/\brobustness to hardware error\b/gi, 'resilience against hardware bit errors')
          .replace(/\brobustness to noise\b/gi, 'resilience against hardware noise')
          .replace(/\brobustness to possible noise\b/gi, 'resilience against hardware noise');
      }

      // 4. Radar & elderly care context disambiguation (eliminates "người đi bộ" for walker, "tính di động" for portability)
      if (isRadar) {
        s = s
          .replace(/\busing a walker\b/gi, 'using a metallic walking-aid frame (walker)')
          .replace(/\bwith a walker\b/gi, 'with a metallic walking-aid frame (walker)')
          .replace(/\bdata portability\b/gi, 'cross-environment data generalizability (data portability)');
      }

      return s;
    },

    refineAcademicTranslation(viText, paperId = '') {
      if (!viText) return '';
      let refined = viText;

      const academicReplacements = [
        // HDC & Continual Learning terminology
        [/(?:điện toán|tính toán) siêu chiều(?:\s*\((?:Hyperdimensional Computing\s*-\s*)?HDC\))?/giu, 'Tính toán Siêu chiều (HDC)'],
        [/siêu vectơ|siêu véc-tơ|hypervector/giu, 'siêu vector (hypervector)'],
        [/siêu vector \(hypervector\)\s*\(hypervector\)/giu, 'siêu vector (hypervector)'],
        [/Học trực tuyến mạnh mẽ,\s*hiệu quả và một lần|học trực tuyến một lần mạnh mẽ,\s*hiệu quả/giu, 'Học trực tuyến một lượt bền vững và hiệu quả'],
        [/học trực tuyến một lượt(?:\s+một lần)?/giu, 'học trực tuyến một lượt (single-pass)'],
        [/mô hình một lần|mô hình một kỷ nguyên một lượt|mô hình một lượt một kỷ nguyên/giu, 'mô hình học một lượt (single-pass)'],
        [/học một lần/giu, 'học trực tuyến một lượt (single-pass learning)'],
        [/đào tạo một lần|huấn luyện một lần/giu, 'huấn luyện trực tuyến một lượt (single-pass training)'],
        [/sản phẩm trễ năng lượng|tích số trễ năng lượng/giu, 'Tích Năng lượng – Độ trễ'],
        [/khung đào tạo/giu, 'khung huấn luyện (training framework)'],
        [/đào tạo lại ngoại tuyến/giu, 'huấn luyện lại ngoại tuyến (offline retraining)'],
        [/(?:quá trình\s+)?đào tạo lại/giu, 'huấn luyện lặp tinh chỉnh (retraining)'],
        [/mô hình được đào tạo lại|mô hình đào tạo lại/giu, 'mô hình đã huấn luyện lặp (retrained model)'],
        [/dữ liệu đào tạo/giu, 'dữ liệu huấn luyện'],
        [/chi phí đào tạo/giu, 'chi phí huấn luyện'],
        [/vòng lặp đào tạo|lần lặp đào tạo/giu, 'vòng lặp huấn luyện'],
        [/(?:tình trạng\s+|độ\s+|sự\s+)?bão hòa(?: của)? mô hình/giu, 'bão hòa mô hình siêu vector (model saturation)'],
        [/tích lũy đồng đều mà không có trọng số thích ứng|tích lũy dữ liệu không có trọng số đồng nhất/giu, 'cộng dồn đồng đều không có trọng số thích ứng'],
        [/thêm đồng đều mà không có trọng số thích ứng/giu, 'cộng trực tiếp không có trọng số thích ứng'],
        [/kết hợp đồng đều mà không có trọng số thích ứng/giu, 'cộng gộp đồng đều không có trọng số thích ứng'],
        [/một cách ngây thơ/giu, 'một cách đồng đều không chọn lọc'],
        [/điểm dữ liệu chung/giu, 'mẫu dữ liệu phổ biến'],
        [/điểm dữ liệu/giu, 'mẫu dữ liệu'],
        [/độ tương tự/giu, 'độ tương đồng'],
        [/phân phối ba chiều|phân bố ba chiều/giu, 'phân bố toàn ảnh (holographic distribution)'],
        [/sự quên lãng thảm khốc|quên lãng thảm khốc|quên thảm khốc/giu, 'hiện tượng quên lãng thảm hại (Catastrophic Forgetting)'],
        [/lan truyền ngược/giu, 'lan truyền ngược (Backpropagation)'],
        [/bộ phân loại nặng(?: về)? mẫu|người phân loại nặng mẫu/giu, 'bộ phân loại lưu trữ nặng mẫu cũ (exemplar-heavy classifier)'],
        [/bộ nhớ mẫu thống nhất/giu, 'bộ nhớ mẫu đại diện thống nhất (unified exemplar memory)'],
        [/hợp nhất cụm/giu, 'gộp cụm (cluster merging)'],
        [/luồng dữ liệu không cố định|luồng dữ liệu không dừng/giu, 'luồng dữ liệu biến thiên không dừng (non-stationary data streams)'],
        [/thiết bị(?: bị)? hạn chế(?: về)? tài nguyên/giu, 'thiết bị biên hạn chế tài nguyên'],

        // Smooth clumsy machine repetitions
        [/phương pháp học tập lấy cảm hứng từ não bộ để học tập hiệu quả và mạnh mẽ/giu, 'phương pháp học máy lấy cảm hứng từ não bộ nhằm huấn luyện hiệu quả và bền vững'],
        [/học tập hiệu quả và mạnh mẽ/giu, 'huấn luyện hiệu quả và bền vững'],
        [/cung cấp độ chính xác phân loại/giu, 'đạt độ chính xác phân loại'],
        [/bảng tìm kiếm logic LUT|bảng tra cứu logic LUT|bảng tra cứu/giu, 'bảng tra logic (LUT)'],
        [/phần tử thanh ghi Flip-Flop/giu, 'thanh ghi chốt Flip-Flop'],
        [/mạng thần kinh tích chập/giu, 'mạng nơ-ron tích chập (CNN)'],
        [/mạng thần kinh/giu, 'mạng nơ-ron'],
        [/bộ trích xuất tính năng/giu, 'bộ trích xuất đặc trưng (feature extractor)'],
        [/kiến trúc luồng dữ liệu phát trực tuyến/giu, 'kiến trúc dòng dữ liệu đường ống (streaming dataflow)'],
        [/bộ nhớ bị ràng buộc|bộ nhớ có giới hạn/giu, 'khống chế trần bộ nhớ cố định (bounded memory)'],
        [/đếm pop|bộ đếm pop|đếm nhạc pop/giu, 'cây đếm bit 1 (Popcount)'],

        // Radar Micro-Doppler (Glasgow 2022)
        [/tính di động của dữ liệu|tính di động dữ liệu/giu, 'tính khả chuyển dữ liệu liên môi trường (data portability)'],
        [/tình huống liên phòng|kịch bản liên phòng|phòng chéo/giu, 'kịch bản kiểm thử chéo liên phòng (cross-room)'],
        [/quang phổ vi-?doppler|quang phổ/giu, 'ảnh phổ vi Doppler (spectrogram)'],
        [/hoạt động hàng ngày/giu, 'hoạt động sinh hoạt thường nhật (ADL)'],
        [/xe tập đi|khung hỗ trợ đi bộ bằng kim loại \(walker\)/giu, 'khung tập đi kim loại (walker)']
      ];

      for (const [regex, rep] of academicReplacements) {
        refined = refined.replace(regex, rep);
      }

      refined = refined.replace(/(^|[^\p{L}\p{N}])các\s+các(?=[^\p{L}\p{N}]|$)/gui, '$1các');
      return refined.trim();
    },

    buildContextualInsightHtml(cleanEn, paperId, pageNo, ctxInfo, meta = {}) {
      const low = cleanEn.toLowerCase();
      const notes = [];

      // 1. Detect specific mathematical equations & algorithmic mechanisms in the highlighted passage
      if (/\(1\s*[-−]\s*δ|1\s*[-−]\s*delta|updates the model based on the.*similarity|eliminates? model saturation/i.test(cleanEn)) {
        notes.push('Cơ chế trọng tâm OnlineHD (Eq. 1–2): Hệ số thích ứng (1 − δ_l) tự động triệt tiêu lượng cộng thêm khi mẫu đã quen thuộc (δ_l ≈ 1) và khuếch đại mẫu mang thông tin mới (δ_l nhỏ), chống bão hòa thanh ghi tâm cụm mà không cần lưu tập mẫu cũ.');
      } else if (/holographic|bit\s*flip|noisy hardware|hardware error|most significant bits/i.test(cleanEn)) {
        notes.push('Bản chất vật lý bán dẫn: Khác với trọng số FP32/INT8 của DNN (lật 1 bit MSB làm biến dạng hoàn toàn giá trị), siêu vector nhị phân D = 10.000 phân tán thông tin đồng đều (i.i.d.) nên chịu lỗi lật bit phần cứng tốt gấp 8.5×.');
      } else if (/energy-delay product|\bedp\b|2-bit precision|kintex-7|lookup table/i.test(cleanEn) && paperId === 'onlinehd-2021') {
        notes.push('Liên hệ kiến trúc FPGA: CPU xử lý từ 32/64-bit cố định nên kém hiệu quả ở 1-bit chiều cao, ngược lại mảng LUT/FF trên FPGA khai thác song song mức bit giúp giảm mạnh tích Năng lượng – Độ trễ (EDP tối ưu ở 1–2 bit).');
      } else if (/unified exemplar memory|cluster merging|bounds? total class exemplars|top-m/i.test(cleanEn)) {
        notes.push('Liên hệ vi mạch ImageHD: Khống chế cứng tổng số tâm cụm trong BRAM nội chip bằng bộ nhớ mẫu thống nhất và gộp cặp cụm gần nhất, loại bỏ truy cập DRAM ngoài (giữ công suất toàn chip ở mức 3.7 W).');
      } else if (/word-packed|popcount|hamming distance|heu|hlu/i.test(cleanEn)) {
        notes.push('Thực thi phần cứng: Đóng gói siêu vector nhị phân theo từ rộng (64-bit / 128-bit) kết hợp cổng XOR/XNOR và cây cộng Popcount giúp tính khoảng cách Hamming trong vài chu kỳ xung nhịp với 0 khối nhân DSP.');
      } else if (/cross-room|56\.19%|age uk|west cumbria|portability/i.test(cleanEn)) {
        notes.push('Căn cứ thực nghiệm đề tài: Độ chính xác sụp đổ xuống 56.19% khi đổi phòng lắp đặt (Bảng 12 Glasgow) chính là lý do thiết bị biên bắt buộc phải có lõi tự học liên tục (Continual Learning) ngay tại chỗ.');
      } else if (/walker|walking stick|person id 20/i.test(cleanEn)) {
        notes.push('Đặc thù tín hiệu Radar người cao tuổi: Khung tập đi kim loại và gậy chống làm biến dạng mạnh phổ vi Doppler so với người trẻ, đòi hỏi chia đa cụm con (Multi-Centroid) cho từng lớp hành động.');
      } else if (ctxInfo && ctxInfo.section && ctxInfo.section.insight && cleanEn.length >= 140) {
        notes.push(ctxInfo.section.insight);
      }

      if (notes.length === 0) return '';
      return `<div class="docked-context-note"><strong>Giải nghĩa ngữ cảnh học thuật:</strong> ${escapeHtml(notes[0])}</div>`;
    },

    async translateSingleChunkGtx(enChunk) {
      const cacheKey = enChunk;
      if (this.translationCache.has(cacheKey)) {
        return this.translationCache.get(cacheKey);
      }
      const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=en&tl=vi&dt=t&q=${encodeURIComponent(enChunk)}`;
      const resp = await fetch(url);
      if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
      const data = await resp.json();
      const out = (data && data[0]) ? data[0].map(item => item[0] || '').join('').trim() : '';
      if (out) {
        this.translationCache.set(cacheKey, out);
      }
      return out;
    },

    async translateDirectly(text, pageNo, meta = {}) {
      const paper = this.getCurrentPaper();
      const paperId = paper ? paper.id : '';
      const clean = this.dehyphenateAcademicText(text)
        .replace(/[ \t]+/g, ' ')
        .replace(/\n{3,}/g, '\n\n')
        .trim();
      if (!clean) return '';

      // TIER 1: Direct glossary match for single terms / short technical keywords
      const lower = clean.toLowerCase().replace(/[.,;:?!]+$/, '');
      if (this.dictionary[lower]) {
        return `<strong>${escapeHtml(clean)}:</strong> ${escapeHtml(this.dictionary[lower])}`;
      }

      // TIER 2: Paper-scoped exact heading match
      const corpusMatch = this.findCorpusTranslation(clean, pageNo);
      if (corpusMatch) {
        return corpusMatch;
      }

      // TIER 3: Context-conditioned pre-disambiguation + parallel paragraph chunked neural translation
      const contextSample = `${meta.enclosingBlockText || ''} ${meta.sectionTag || ''}`;
      const paragraphs = clean.split(/\n{2,}/).map(p => p.trim()).filter(Boolean);

      // Pack paragraphs into URL-safe chunks <= 1050 chars so even full-page (7,000+ chars) translates 100% cleanly!
      const chunks = [];
      let curChunk = '';
      for (const p of paragraphs) {
        const preP = this.preContextualizeEnglishForPaper(p, paperId, contextSample);
        if (preP.length > 1050) {
          if (curChunk) {
            chunks.push(curChunk);
            curChunk = '';
          }
          // Split oversized paragraph along sentence boundaries
          const sents = preP.split(/(?<=[.?!])\s+/);
          let sub = '';
          for (const sn of sents) {
            if ((sub + ' ' + sn).trim().length > 1050 && sub) {
              chunks.push(sub.trim());
              sub = sn;
            } else {
              sub = (sub ? sub + ' ' : '') + sn;
            }
          }
          if (sub) chunks.push(sub.trim());
        } else if ((curChunk ? curChunk.length + 2 + preP.length : preP.length) > 1050) {
          chunks.push(curChunk);
          curChunk = preP;
        } else {
          curChunk = curChunk ? `${curChunk}\n\n${preP}` : preP;
        }
      }
      if (curChunk) chunks.push(curChunk);

      let rawVi = '';
      try {
        const translatedChunks = await Promise.all(chunks.map(c => this.translateSingleChunkGtx(c)));
        rawVi = translatedChunks.filter(Boolean).join('\n\n').trim();
      } catch (err) {
        console.warn('Live chunk translation warning, using local corpus fallback:', err);
      }

      if (!rawVi) {
        if (meta.ctxInfo && meta.ctxInfo.section && meta.ctxInfo.section.vi) {
          return meta.ctxInfo.section.vi;
        }
        for (const [k, v] of Object.entries(this.dictionary)) {
          if (lower.includes(k)) return `<strong>${escapeHtml(k.toUpperCase())}:</strong> ${escapeHtml(v)}`;
        }
        return escapeHtml(clean);
      }

      let refinedVi = this.refineAcademicTranslation(rawVi, paperId);

      // If user dragged a short mid-sentence phrase, also translate its enclosing sentence for full grammatical context!
      if (meta.scope === 'phrase' && meta.enclosingSentence && meta.enclosingSentence.length > clean.length + 18) {
        try {
          const preSent = this.preContextualizeEnglishForPaper(
            this.dehyphenateAcademicText(meta.enclosingSentence),
            paperId,
            contextSample
          );
          const rawSentVi = await this.translateSingleChunkGtx(preSent);
          if (rawSentVi) {
            const refinedSentVi = this.refineAcademicTranslation(rawSentVi, paperId);
            refinedVi = `**Cụm đã chọn:** ${refinedVi}\n\n*Đặt trong ngữ cảnh trọn câu:* ${refinedSentVi}`;
          }
        } catch (e) {}
      }

      return refinedVi;
    },

    formatTranslationOutput(rawHtmlOrMd) {
      if (!rawHtmlOrMd) return '';
      const s = String(rawHtmlOrMd).trim();
      if (/\*\*|^[ \t]*[\*\-][ \t]+|^\|.+\|/m.test(s)) {
        return formatMarkdown(s);
      }
      return s
        .split(/\n{2,}/)
        .map(p => `<p>${p.trim().replace(/\n/g, '<br />')}</p>`)
        .join('');
    },

    async showTranslationForText(rawText, pageNo, meta = {}) {
      const text = this.dehyphenateAcademicText(rawText)
        .replace(/[ \t]+/g, ' ')
        .replace(/\n{3,}/g, '\n\n')
        .trim();
      if (!text) return;

      this.activeSelectedText = text;
      const reqId = ++this.activeTranslateReqId;

      const srcEl = document.getElementById('hud-source-text');
      const transEl = document.getElementById('hud-trans-text');
      const pageTagEl = document.getElementById('hud-page-tag');

      if (!transEl) return;
      if (srcEl) srcEl.textContent = text;

      const ctxInfo = this.locateContext(text, pageNo);
      const scopeBadgeMap = {
        phrase: 'Cụm từ theo ngữ cảnh câu',
        sentence: 'Trọn câu',
        paragraph: 'Trọn đoạn văn',
        region: 'Vùng quét chọn',
        fullpage: 'Toàn bộ trang'
      };
      const scopeLabel = meta.scope && scopeBadgeMap[meta.scope] ? ` · ${scopeBadgeMap[meta.scope]}` : '';
      if (pageTagEl) {
        const tagCore = ctxInfo && ctxInfo.tag && ctxInfo.tag !== `Trang ${pageNo}`
          ? `Trang ${pageNo} · ${ctxInfo.tag}`
          : `Trang ${pageNo}`;
        pageTagEl.textContent = `${tagCore}${scopeLabel}`;
      }

      transEl.innerHTML = '<span class="hud-loading-spinner"></span> <em>Đang phân tích ngữ cảnh học thuật và dịch...</em>';
      transEl.scrollTop = 0;

      const enrichedMeta = {
        ...meta,
        ctxInfo,
        sectionTag: ctxInfo ? ctxInfo.tag : ''
      };

      const translated = await this.translateDirectly(text, pageNo, enrichedMeta);
      if (reqId !== this.activeTranslateReqId) return;

      const mainHtml = this.formatTranslationOutput(translated);
      const insightHtml = this.buildContextualInsightHtml(text, this.activePaperId, pageNo, ctxInfo, enrichedMeta);
      transEl.innerHTML = mainHtml + insightHtml;
      transEl.scrollTop = 0;

      if (window.MathJax && typeof window.MathJax.typesetPromise === 'function' && /\$/.test(translated)) {
        window.MathJax.typesetPromise([transEl]).catch(() => {});
      }
    },

    toggleHudCollapse() {},

    closeTranslationHud() {
      this.activeTranslateReqId++;
      this.activeSelectedText = '';
      this.activeSelectedBlockIdx = null;
      this.renderSelectionOverlay([]);
      const expandBtn = document.getElementById('hud-btn-expand-block');
      if (expandBtn) expandBtn.style.display = 'none';

      const transEl = document.getElementById('hud-trans-text');
      const srcEl = document.getElementById('hud-source-text');
      const pageTagEl = document.getElementById('hud-page-tag');
      if (srcEl) srcEl.textContent = '';
      if (pageTagEl) pageTagEl.textContent = 'Chế độ chờ chọn văn bản';
      if (transEl) {
        transEl.innerHTML = '<span class="docked-trans-placeholder">Kéo chuột bôi đen tự do (hoặc nhấp đơn chọn trọn câu, nhấp đúp chọn cả đoạn, bấm "Quét vùng ⬚" khoanh bảng biểu/sơ đồ, "Chọn cả trang" [Ctrl+A]) để dịch theo ngữ cảnh tại đây.</span>';
        transEl.scrollTop = 0;
      }
    },

    copyHudSourceText() {
      const copyBtn = document.getElementById('hud-btn-copy-en');
      const enText = (this.activeSelectedText || document.getElementById('hud-source-text')?.textContent || '').trim();
      if (!enText) return;
      navigator.clipboard.writeText(enText).then(() => {
        if (copyBtn) {
          copyBtn.textContent = 'Đã chép EN ✓';
          setTimeout(() => { copyBtn.textContent = 'Chép EN'; }, 1500);
        }
      });
    },

    copyHudTranslation() {
      const transEl = document.getElementById('hud-trans-text');
      const copyBtn = document.getElementById('hud-btn-copy');
      if (!transEl || transEl.querySelector('.docked-trans-placeholder')) return;

      const fullText = (transEl.innerText || '').trim();
      if (!fullText) return;
      navigator.clipboard.writeText(fullText).then(() => {
        if (copyBtn) {
          copyBtn.textContent = 'Đã chép VI ✓';
          setTimeout(() => { copyBtn.textContent = 'Chép VI'; }, 1500);
        }
      });
    }
  };

  function setupSelectionTranslate() {
    // Handled directly with sub-character precision by PaperReader.setupGeometricSelectionEngine()
  }

  // Thiết lập thanh tiến độ cuộn & Scrollspy mục lục bài viết (Mẫu B)
  function setupScrollProgress() {
    window.addEventListener('scroll', () => {
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      const scrolled = window.scrollY;
      const percent = docHeight > 0 ? (scrolled / docHeight) * 100 : 0;
      const bar = document.getElementById('read-progress-bar');
      if (bar) bar.style.width = percent + '%';
      updateOutlineScrollSpy();
    }, { passive: true });
  }

  // Phím tắt bàn phím
  function setupKeyboardShortcuts() {
    document.addEventListener('keydown', (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'f' && currentWeekIndex === PAPER_READER_INDEX) {
        e.preventDefault();
        PaperReader.openPdfSearch();
        return;
      }

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'a' && currentWeekIndex === PAPER_READER_INDEX) {
        if (e.target.tagName !== 'INPUT' && e.target.tagName !== 'TEXTAREA') {
          e.preventDefault();
          PaperReader.selectAllCurrentPage();
          return;
        }
      }

      if (e.key === 'Escape') {
        closeLightbox();
        closeQuickTOC();
        PaperReader.closePdfSearch();
        PaperReader.closeTranslationHud();
        if (PaperReader.isFullscreen) {
          PaperReader.exitPdfFullscreen();
        }
      }

      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;

      if (currentWeekIndex === PAPER_READER_INDEX) {
        if (e.key === 'ArrowLeft') {
          e.preventDefault();
          PaperReader.goToPrevPage();
        } else if (e.key === 'ArrowRight') {
          e.preventDefault();
          PaperReader.goToNextPage();
        } else if (e.key.toLowerCase() === 'f' && !e.ctrlKey && !e.metaKey && !e.altKey) {
          e.preventDefault();
          PaperReader.togglePdfFullscreen();
        }
      }
    });
  }

  // Tự động chạy khi DOM sẵn sàng
  window.addEventListener('DOMContentLoaded', init);

  return {
    switchWeek,
    selectTopic,
    scrollToAnchor,
    scrollToTop,
    scrollToWorkspace,
    toggleTopicItem,
    toggleSubItem,
    toggleAllTopics,
    toggleAllSubItems,
    openQuickTOC,
    closeQuickTOC,
    openLightbox,
    closeLightbox,
    togglePlaceholderBookmark,

    // Bilingual Paper Reader API
    selectPaper: (id) => PaperReader.selectPaper(id),
    togglePaperSwitch: () => PaperReader.togglePaperSwitch(),
    goToPage: (n) => PaperReader.goToPage(n),
    goToPrevPage: () => PaperReader.goToPrevPage(),
    goToNextPage: () => PaperReader.goToNextPage(),
    changePdfZoom: (d) => PaperReader.changePdfZoom(d),
    resetPdfZoom: () => PaperReader.resetPdfZoom(),
    toggleHotspots: () => PaperReader.toggleHotspots(),
    setPdfSelectionMode: (m) => PaperReader.setSelectionMode(m),
    togglePdfHighlightPen: () => PaperReader.toggleHighlightPen(),
    togglePdfHighlightEraser: () => PaperReader.toggleHighlightEraser(),
    selectPdfHighlightColor: (c) => PaperReader.selectHighlightColor(c),
    clearPdfPageHighlights: () => PaperReader.clearCurrentPageHighlights(),
    selectAllPdfPage: () => PaperReader.selectAllCurrentPage(),
    expandPdfSelectionToBlock: () => PaperReader.expandSelectionToBlock(),
    toggleExpandWidth: () => PaperReader.toggleExpandWidth(),
    togglePdfFullscreen: () => PaperReader.togglePdfFullscreen(),
    enterPdfFullscreen: () => PaperReader.enterPdfFullscreen(),
    exitPdfFullscreen: () => PaperReader.exitPdfFullscreen(),
    fitPdfWidth: () => PaperReader.fitPdfWidth(),
    fitPdfPage: () => PaperReader.fitPdfPage(),
    openPdfSearch: () => PaperReader.openPdfSearch(),
    closePdfSearch: () => PaperReader.closePdfSearch(),
    togglePdfSearch: () => PaperReader.togglePdfSearch(),
    searchNextMatch: () => PaperReader.searchNextMatch(),
    searchPrevMatch: () => PaperReader.searchPrevMatch(),
    showTranslationForText: (t, p, meta) => PaperReader.showTranslationForText(t, p, meta),
    toggleHudCollapse: () => PaperReader.toggleHudCollapse(),
    closeTranslationHud: () => PaperReader.closeTranslationHud(),
    copyHudSourceText: () => PaperReader.copyHudSourceText(),
    copyHudTranslation: () => PaperReader.copyHudTranslation(),
    getPaperReader: () => PaperReader,
    openSvgLightbox: (svgEl) => openSvgLightbox(svgEl),
  };
  window.PaperReader = PaperReader;
})();

window.WebReport = WebReport;

// ==============================================================================
// MÔ PHỎNG VẬT LÝ TƯƠNG TÁC: BÀN ĐINH PLINKO & LAN TRUYỀN NGƯỢC (PLINKO SIMULATOR)
// Trực quan hóa hiện tượng Quên Thảm Hại (Catastrophic Forgetting) trong Deep Learning
// ==============================================================================

const PlinkoSim = (function () {
  let canvas = null;
  let ctx = null;
  let animationId = null;

  // Virtual canvas dimensions
  const V_WIDTH = 840;
  const V_HEIGHT = 500;

  // Simulation state
  let pegs = [];
  let sparks = [];
  let floatingTexts = [];
  let backpropRays = [];
  let teleportParticles = [];
  let ball = null;
  let simulationState = 'idle'; // 'idle', 'falling', 'landed', 'backprop', 'teleporting', 'landed_success'
  let currentPass = 1; // 1: initial drop (to Té ngã), 2: retrained drop (to Đi bộ)
  let backpropProgress = 0;
  let teleportTimer = 0;
  let autoBackpropTimeout = null;
  let hasAutoStarted = false;
  let isPegsRetrained = false;

  // Box definitions (3 boxes as requested by user)
  const boxes = [
    {
      id: 'dibo',
      name: 'ĐI BỘ',
      role: 'Ground Truth (Nhãn thực)',
      icon: '🚶',
      color: '#05df95',
      x1: 45,
      x2: 275,
      target: false,
    },
    {
      id: 'cuinguoi',
      name: 'CÚI NGƯỜI',
      role: 'Hành vi bình thường',
      icon: '🙇',
      color: '#00c8ff',
      x1: 295,
      x2: 525,
      target: false,
    },
    {
      id: 'tenga',
      name: 'TÉ NGÃ',
      role: 'Dự đoán sai (Loss cao!)',
      icon: '🚨',
      color: '#f43f5e',
      x1: 545,
      x2: 795,
      target: true,
    },
  ];

  // Khởi tạo các hàng đinh zíc-zắc (Peg grid)
  function initPegs() {
    pegs = [];
    const rows = 7;
    const startY = 100;
    const rowHeight = 44;

    for (let r = 0; r < rows; r++) {
      const count = 5 + r; // 5, 6, 7, 8, 9, 10, 11
      const y = startY + r * rowHeight;
      const totalSpan = 320 + r * 50;
      const startX = (V_WIDTH - totalSpan) / 2;
      const spacing = totalSpan / (count - 1);

      for (let c = 0; c < count; c++) {
        const x = startX + c * spacing;
        pegs.push({
          row: r,
          col: c,
          x0: x,
          y0: y,
          x: x,
          y: y,
          radius: 6.5,
          angle: (Math.random() - 0.5) * 0.25,
          originalAngle: 0,
          hit: false,
          hitIntensity: 0,
          shakeAmp: 0,
          shakeFreq: 28,
          shakeTime: 0,
          isPath: false,
          wName: `w_{${r + 1}${c + 1}}`,
        });
      }
    }
  }

  // Khởi tạo quả bóng mang tên "Người đi bộ"
  function initBall() {
    ball = {
      x: 432,
      y: 35,
      vx: 1.4,
      vy: 1.35,
      radius: 16,
      color: '#fbbf24',
      label: 'Người đi bộ',
      icon: '🚶',
      scale: 1,
      alpha: 1,
      trail: [],
      hitPegs: [],
      landedBox: null,
      damping: 0.65,
    };
  }

  function setupDPI() {
    if (!canvas) return;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = V_WIDTH * dpr;
    canvas.height = V_HEIGHT * dpr;
    ctx = canvas.getContext('2d');
    ctx.scale(dpr, dpr);
  }

  function init() {
    canvas = document.getElementById('plinko-canvas');
    if (!canvas) return;

    setupDPI();
    initPegs();
    initBall();
    resetStateUI();

    if (!animationId) {
      lastTime = performance.now();
      requestAnimationFrame(loop);
    }

    // Tự động thả bóng lần đầu sau 1 giây nếu chưa chạy
    if (!hasAutoStarted) {
      hasAutoStarted = true;
      setTimeout(() => {
        if (simulationState === 'idle') {
          dropBall();
        }
      }, 900);
    }
  }

  function resetStateUI() {
    simulationState = 'idle';
    currentPass = 1;
    isPegsRetrained = false;
    backpropProgress = 0;
    teleportTimer = 0;
    sparks = [];
    floatingTexts = [];
    backpropRays = [];
    teleportParticles = [];

    const alarmBox = document.getElementById('plinko-alarm-box');
    if (alarmBox) {
      alarmBox.className = 'plinko-alarm-box';
      alarmBox.style.opacity = '1';
      alarmBox.style.display = 'none';
      const icon = alarmBox.querySelector('.alarm-icon');
      if (icon) icon.textContent = '🚨';
    }

    const statusEl = document.getElementById('plinko-status-indicator');
    if (statusEl) {
      statusEl.textContent = 'Sẵn sàng thả bóng "Người đi bộ"';
      statusEl.className = 'p-status-val text-cyan';
    }

    const step1 = document.getElementById('p-step-1');
    const step2 = document.getElementById('p-step-2');
    if (step1) step1.className = 'plinko-step-box active';
    if (step2) {
      step2.className = 'plinko-step-box';
      const t = step2.querySelector('.p-step-title');
      const d = step2.querySelector('.p-step-desc');
      if (t) t.textContent = 'BƯỚC 2: BACKWARD PASS (LAN TRUYỀN NGƯỢC)';
      if (d) d.innerHTML = 'Mạng tính đạo hàm $\\nabla L$ và dùng kìm gõ chỉnh lại các đinh. <strong>Hệ quả:</strong> Để cứu bóng đi bộ, các góc đinh cũ bị phá vỡ, gây ra hiện tượng <strong>Quên thảm hại (Catastrophic Forgetting)</strong>!';
    }

    if (autoBackpropTimeout) {
      clearTimeout(autoBackpropTimeout);
      autoBackpropTimeout = null;
    }
  }

  // Thả bóng lần đầu (Pass 1 - rơi vào Té ngã)
  function dropBall() {
    reset();
    simulationState = 'falling';
    currentPass = 1;
    ball.x = 432;
    ball.y = 35;
    ball.vx = 1.4;
    ball.vy = 1.35;
    ball.scale = 1;
    ball.alpha = 1;
    ball.hitPegs = [];
    ball.trail = [];
    ball.landedBox = null;

    const statusEl = document.getElementById('plinko-status-indicator');
    if (statusEl) {
      statusEl.textContent = 'Bóng "Người đi bộ" đang nảy zíc-zắc qua dàn đinh W...';
      statusEl.className = 'p-status-val text-cyan';
    }
  }

  // Kích hoạt Lan truyền ngược & Uốn nắn đinh
  function triggerBackprop() {
    if (simulationState === 'backprop' || simulationState === 'teleporting') return;
    simulationState = 'backprop';
    backpropProgress = 0;
    isPegsRetrained = true;

    // Ẩn bảng báo động cũ
    const alarmBox = document.getElementById('plinko-alarm-box');
    if (alarmBox) {
      alarmBox.style.opacity = '0';
      setTimeout(() => { if (simulationState === 'backprop') alarmBox.style.display = 'none'; }, 250);
    }

    const statusEl = document.getElementById('plinko-status-indicator');
    if (statusEl) {
      statusEl.textContent = '⚡ ĐANG LAN TRUYỀN NGƯỢC: Rung lắc & Uốn nắn vi chỉnh lại toàn bộ dàn đinh...';
      statusEl.className = 'p-status-val text-rose';
    }

    const step1 = document.getElementById('p-step-1');
    const step2 = document.getElementById('p-step-2');
    if (step1) step1.className = 'plinko-step-box';
    if (step2) step2.className = 'plinko-step-box step-danger';

    createBackpropRays();
  }

  // Hiệu ứng bóng biến mất và hồi chuyển về đầu vào
  function startTeleportSequence() {
    simulationState = 'teleporting';
    teleportTimer = 0;
    teleportParticles = [];

    const statusEl = document.getElementById('plinko-status-indicator');
    if (statusEl) {
      statusEl.textContent = '✨ HIỆU ỨNG MỚI: Quả bóng tan biến khỏi hộp "Té ngã" và hồi chuyển về đầu vào tín hiệu...';
      statusEl.className = 'p-status-val text-cyan';
    }

    // Tạo các hạt hào quang tan biến bốc lên từ quả bóng ở hộp Té ngã
    for (let i = 0; i < 40; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = Math.random() * 3.5 + 1.0;
      teleportParticles.push({
        x: ball.x,
        y: ball.y,
        vx: Math.cos(angle) * speed * 0.8,
        vy: -Math.random() * 5.0 - 2.5,
        alpha: 1.0,
        radius: Math.random() * 3 + 1.5,
        color: i % 2 === 0 ? '#00c8ff' : '#05df95',
      });
    }
  }

  // Thả bóng lần 2 sau khi dàn đinh đã được uốn nắn (rơi vào Đi bộ)
  function startPass2() {
    currentPass = 2;
    simulationState = 'falling';
    ball.x = 415;
    ball.y = 35;
    ball.vx = -1.4; // Lệch sang trái
    ball.vy = 1.35;
    ball.scale = 1;
    ball.alpha = 1;
    ball.hitPegs = [];
    ball.trail = [];
    ball.landedBox = null;

    const statusEl = document.getElementById('plinko-status-indicator');
    if (statusEl) {
      statusEl.textContent = '🎯 BÓNG THẢ LẠI LẦN 2: Dàn đinh đã uốn nắn hướng bóng rơi vào hộp "Đi bộ"...';
      statusEl.className = 'p-status-val text-emerald';
    }

    createSparks(420, 45, 20, '#05df95');
  }

  function reset() {
    resetStateUI();
    initBall();
    pegs.forEach((p) => {
      p.hit = false;
      p.hitIntensity = 0;
      p.shakeAmp = 0;
      p.shakeTime = 0;
      p.isPath = false;
      p.x = p.x0;
      p.y = p.y0;
      p.angle = (Math.random() - 0.5) * 0.2;
    });
  }

  function createBackpropRays() {
    backpropRays = [];
    const sourceX = 670; // Tâm hộp Té Ngã
    const sourceY = 430;

    const sortedPegs = [...ball.hitPegs].reverse();
    if (sortedPegs.length === 0) {
      pegs.forEach((p) => {
        if (p.col >= p.row - 1 && p.row >= 1) {
          sortedPegs.push(p);
        }
      });
    }

    let prevPoint = { x: sourceX, y: sourceY };
    sortedPegs.forEach((peg, idx) => {
      peg.isPath = true;
      backpropRays.push({
        fromX: prevPoint.x,
        fromY: prevPoint.y,
        toX: peg.x0,
        toY: peg.y0,
        peg: peg,
        delay: idx * 0.14,
        active: false,
        done: false,
      });
      prevPoint = { x: peg.x0, y: peg.y0 };
    });
  }

  let lastTime = 0;
  function loop(currentTime) {
    const dt = Math.min((currentTime - lastTime) / 1000, 0.05);
    lastTime = currentTime;

    update(dt);
    render();

    animationId = requestAnimationFrame(loop);
  }

  function update(dt) {
    // 1. Cập nhật rung lắc đinh (Peg Shaking & Twisting)
    pegs.forEach((p) => {
      if (p.shakeAmp > 0.05) {
        p.shakeTime += dt;
        const decay = Math.exp(-3.2 * p.shakeTime);
        const currentAmp = p.shakeAmp * decay;
        p.x = p.x0 + Math.sin(p.shakeTime * p.shakeFreq) * currentAmp;
        p.y = p.y0 + Math.cos(p.shakeTime * p.shakeFreq * 1.2) * (currentAmp * 0.6);
        if (decay < 0.02) {
          p.shakeAmp = 0;
          p.x = p.x0;
          p.y = p.y0;
        }
      } else {
        p.x = p.x0;
        p.y = p.y0;
      }

      if (p.hitIntensity > 0) {
        p.hitIntensity = Math.max(0, p.hitIntensity - dt * 2.5);
      }
    });

    // 2. Cập nhật vật lý bóng rơi
    if (simulationState === 'falling' && ball) {
      ball.vy += 22 * dt;

      if (currentPass === 2) {
        // Pass 2: Dàn đinh đã uốn nắn ép bóng dạt sang trái
        if (ball.y > 100 && ball.x > 170) {
          ball.vx -= 2.8 * dt;
        }
      } else {
        // Pass 1: Bóng ban đầu dạt sang phải vào Té ngã
        if (ball.y > 100 && ball.x < 630) {
          ball.vx += 2.8 * dt;
        }
      }

      ball.x += ball.vx * 60 * dt;
      ball.y += ball.vy * 60 * dt;

      // Vệt chuyển động (trail)
      ball.trail.push({ x: ball.x, y: ball.y, alpha: 1.0 });
      if (ball.trail.length > 22) ball.trail.shift();
      ball.trail.forEach((t) => (t.alpha -= dt * 1.8));

      // Va chạm với các đinh
      pegs.forEach((peg) => {
        const dx = ball.x - peg.x;
        const dy = ball.y - peg.y;
        const dist = Math.hypot(dx, dy);
        const minDist = ball.radius + peg.radius;

        if (dist < minDist) {
          const nx = dx / (dist || 1);
          const ny = dy / (dist || 1);

          ball.x = peg.x + nx * (minDist + 0.5);
          ball.y = peg.y + ny * (minDist + 0.5);

          const dot = ball.vx * nx + ball.vy * ny;
          if (dot < 0) {
            ball.vx -= (1 + ball.damping) * dot * nx;
            ball.vy -= (1 + ball.damping) * dot * ny;

            if (currentPass === 2) {
              // Pass 2: Đinh đã nghiêng sang trái, ép bóng nảy zíc-zắc sang dàn đinh bên trái
              if (ball.x > 180) {
                ball.vx = -Math.abs(ball.vx) * 0.7 - 1.3;
              } else {
                ball.vx += (Math.random() - 0.5) * 1.2;
              }
            } else {
              // Pass 1: Đinh ép bóng nảy sang dàn đinh bên phải (Té Ngã)
              if (ball.x < 620) {
                ball.vx = Math.abs(ball.vx) * 0.7 + 1.2;
              } else {
                ball.vx += (Math.random() - 0.5) * 1.2;
              }
            }
            ball.vy = Math.max(ball.vy, 0.7);
          }

          peg.hit = true;
          peg.hitIntensity = 1.0;
          if (!ball.hitPegs.includes(peg)) {
            ball.hitPegs.push(peg);
          }

          createSparks(peg.x, peg.y, 8, currentPass === 2 ? '#05df95' : '#00c8ff');
        }
      });

      // Tường biên trái và phải
      if (ball.x - ball.radius < 35) {
        ball.x = 35 + ball.radius;
        ball.vx = Math.abs(ball.vx) * 0.7;
      }
      if (ball.x + ball.radius > V_WIDTH - 35) {
        ball.x = V_WIDTH - 35 - ball.radius;
        ball.vx = -Math.abs(ball.vx) * 0.7;
      }

      // Vách ngăn giữa các hộp (x = 285, x = 535)
      const dividers = [285, 535];
      dividers.forEach((divX) => {
        if (ball.y > 405) {
          if (Math.abs(ball.x - divX) < ball.radius + 4) {
            if (ball.x < divX) {
              ball.x = divX - ball.radius - 4;
              ball.vx = -Math.abs(ball.vx) * 0.6;
            } else {
              ball.x = divX + ball.radius + 4;
              ball.vx = Math.abs(ball.vx) * 0.6;
            }
          }
        }
      });

      // Rơi chạm đáy
      if (ball.y + ball.radius >= 472) {
        ball.y = 472 - ball.radius;
        ball.vy = -ball.vy * 0.35;
        ball.vx *= 0.65;

        if (Math.abs(ball.vy) < 0.3 && Math.abs(ball.vx) < 0.2) {
          ball.vy = 0;
          ball.vx = 0;
          simulationState = 'landed';

          if (ball.x > 535) {
            ball.landedBox = boxes[2]; // Té Ngã
          } else if (ball.x > 285) {
            ball.landedBox = boxes[1]; // Cúi Người
          } else {
            ball.landedBox = boxes[0]; // Đi Bộ
          }

          handleBallLanded();
        }
      }
    }

    // 3. Cập nhật Lan truyền ngược (Backpropagation Wave)
    if (simulationState === 'backprop') {
      backpropProgress += dt * 0.95;

      backpropRays.forEach((ray) => {
        if (backpropProgress >= ray.delay && !ray.active && !ray.done) {
          ray.active = true;
          ray.peg.shakeAmp = 9.5;
          ray.peg.shakeTime = 0;
          ray.peg.hitIntensity = 1.0;
          // Uốn nắn đinh: kim trọng số bị bẻ lệch nghiêng hẳn sang trái (-0.55 rad)!
          ray.peg.angle = -0.55 + (Math.random() - 0.5) * 0.25;

          floatingTexts.push({
            x: ray.peg.x0 + (Math.random() - 0.5) * 25,
            y: ray.peg.y0 - 12,
            text: `ΔW = -η·∇L`,
            color: '#f43f5e',
            alpha: 1.0,
            vy: -26,
          });

          createSparks(ray.peg.x0, ray.peg.y0, 12, '#f43f5e');
        }
      });

      // Khi lan truyền ngược hoàn tất: Bắt đầu hiệu ứng bóng biến mất và quay về đầu vào!
      if (backpropProgress > 2.2) {
        startTeleportSequence();
      }
    }

    // 4. Cập nhật hiệu ứng biến mất & chuyển tức thời (Teleport / Dissolve)
    if (simulationState === 'teleporting') {
      teleportTimer += dt;

      // Pha 1: Bóng ở hộp Té ngã tan biến (0.0s -> 0.4s)
      if (teleportTimer <= 0.4) {
        ball.scale = Math.max(0, 1 - teleportTimer * 2.5);
        ball.alpha = Math.max(0, 1 - teleportTimer * 2.5);
      } else if (teleportTimer < 0.6) {
        ball.scale = 0;
        ball.alpha = 0;
      } else {
        // Pha 2: Bóng tụ quang xuất hiện lại ở đầu vào tín hiệu (0.6s -> 1.0s)
        ball.x = 415;
        ball.y = 35;
        ball.scale = Math.min(1, (teleportTimer - 0.6) * 2.5);
        ball.alpha = Math.min(1, (teleportTimer - 0.6) * 2.5);
      }

      // Cập nhật các hạt tan biến
      for (let i = teleportParticles.length - 1; i >= 0; i--) {
        const tp = teleportParticles[i];
        tp.x += tp.vx * dt * 50;
        tp.y += tp.vy * dt * 50;
        tp.vx += (420 - tp.x) * 2.0 * dt;
        tp.alpha -= dt * 1.5;
        if (tp.alpha <= 0) teleportParticles.splice(i, 1);
      }

      // Khi hiệu ứng chuyển tức thời hoàn tất (sau ~1.15s) -> Bắt đầu thả rơi lần 2!
      if (teleportTimer >= 1.15) {
        startPass2();
      }
    }

    // 5. Hạt tia lửa
    for (let i = sparks.length - 1; i >= 0; i--) {
      const s = sparks[i];
      s.x += s.vx * dt * 50;
      s.y += s.vy * dt * 50;
      s.alpha -= dt * 2.2;
      if (s.alpha <= 0) sparks.splice(i, 1);
    }

    // 6. Chữ công thức bay
    for (let i = floatingTexts.length - 1; i >= 0; i--) {
      const ft = floatingTexts[i];
      ft.y += ft.vy * dt;
      ft.alpha -= dt * 0.8;
      if (ft.alpha <= 0) floatingTexts.splice(i, 1);
    }
  }

  function handleBallLanded() {
    createSparks(ball.x, ball.y, 30, ball.landedBox.color);

    const alarmBox = document.getElementById('plinko-alarm-box');
    const statusEl = document.getElementById('plinko-status-indicator');

    if (ball.landedBox && ball.landedBox.id === 'tenga') {
      // Pass 1: Rơi nhầm vào Té ngã
      if (alarmBox) {
        alarmBox.className = 'plinko-alarm-box';
        const icon = alarmBox.querySelector('.alarm-icon');
        if (icon) icon.textContent = '🚨';
        const t = alarmBox.querySelector('.alarm-title');
        if (t) t.textContent = 'PHÁT HIỆN LỖI PHÂN LOẠI (LOSS CAO): BÓNG "ĐI BỘ" RƠI NHẦM VÀO HỘP "TÉ NGÃ"!';
        const s = alarmBox.querySelector('.alarm-sub');
        if (s) s.textContent = 'Nhấp "Uốn nắn đinh" để kích hoạt Lan truyền ngược và xem hiệu ứng thử lại...';
        alarmBox.style.opacity = '1';
        alarmBox.style.display = 'flex';
      }
      if (statusEl) {
        statusEl.textContent = '🚨 LỖI PHÂN LOẠI! Bóng "Đi bộ" rơi nhầm vào hộp "Té ngã" (Loss cực đại)!';
        statusEl.className = 'p-status-val text-rose';
      }

      autoBackpropTimeout = setTimeout(() => {
        if (simulationState === 'landed') {
          triggerBackprop();
        }
      }, 1200);

    } else if (ball.landedBox && ball.landedBox.id === 'dibo') {
      // Pass 2: Rơi chuẩn xác vào hộp Đi bộ!
      simulationState = 'landed_success';
      if (alarmBox) {
        alarmBox.className = 'plinko-alarm-box success';
        const icon = alarmBox.querySelector('.alarm-icon');
        if (icon) icon.textContent = '🎉';
        const t = alarmBox.querySelector('.alarm-title');
        if (t) t.textContent = 'DỰ ĐOÁN CHÍNH XÁC (LOSS ≈ 0): BÓNG ĐÃ RƠI ĐÚNG VÀO HỘP "ĐI BỘ"!';
        const s = alarmBox.querySelector('.alarm-sub');
        if (s) s.textContent = 'Dàn đinh sau lan truyền ngược đã sửa thành công cho người đi bộ. Nhưng cấu trúc bị uốn lệch sẽ gây QUÊN THẢM HẠI!';
        alarmBox.style.opacity = '1';
        alarmBox.style.display = 'flex';
      }
      if (statusEl) {
        statusEl.textContent = '🎉 THÀNH CÔNG: Bóng "Đi bộ" đã rơi đúng vào ô "Đi bộ"! (Loss ≈ 0)';
        statusEl.className = 'p-status-val text-emerald';
      }

      floatingTexts.push({
        x: (boxes[0].x1 + boxes[0].x2) / 2,
        y: 400,
        text: 'Loss = 0.000 ✅',
        color: '#05df95',
        alpha: 1.0,
        vy: -20,
      });

      const step2 = document.getElementById('p-step-2');
      if (step2) {
        step2.className = 'plinko-step-box step-danger';
        const t = step2.querySelector('.p-step-title');
        if (t) t.innerHTML = '✅ Đã sửa sai cho "Đi bộ" &bull; ⚠️ Gây ra "Quên thảm hại"';
        const d = step2.querySelector('.p-step-desc');
        if (d) d.innerHTML = 'Dàn đinh bị bẻ cong sang trái giúp bóng <strong>Đi bộ</strong> rơi trúng hộp. <strong>Hệ quả:</strong> Mọi góc đinh cũ bị phá vỡ, nếu sau này thả bóng <em>"Cúi người"</em> hay <em>"Té ngã"</em> thì bóng cũng sẽ bị nảy sai lệch hoàn toàn!';
      }
    } else {
      if (statusEl) {
        statusEl.textContent = `Bóng đã rơi vào hộp "${ball.landedBox.name}"`;
      }
    }
  }

  function createSparks(x, y, count, color) {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = Math.random() * 4.5 + 1.5;
      sparks.push({
        x: x,
        y: y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 1.2,
        color: color,
        radius: Math.random() * 2.5 + 1.5,
        alpha: 1.0,
      });
    }
  }

  // ================== CANVAS RENDERING ==================
  function render() {
    if (!ctx) return;

    ctx.clearRect(0, 0, V_WIDTH, V_HEIGHT);

    // Grid dots kỹ thuật nền Slate
    ctx.fillStyle = 'rgba(255, 255, 255, 0.04)';
    for (let x = 30; x < V_WIDTH; x += 30) {
      for (let y = 30; y < V_HEIGHT; y += 30) {
        ctx.fillRect(x, y, 1.5, 1.5);
      }
    }

    drawTopFunnel();
    drawBottomBoxes();
    drawBackpropRays();
    drawTeleportBeam();
    drawTeleportParticles();
    drawPegs();
    drawBall();
    drawSparks();
    drawFloatingTexts();
  }

  function drawTopFunnel() {
    ctx.save();
    ctx.strokeStyle = 'rgba(0, 200, 255, 0.4)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(370, 10);
    ctx.lineTo(405, 55);
    ctx.lineTo(405, 70);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(470, 10);
    ctx.lineTo(435, 55);
    ctx.lineTo(435, 70);
    ctx.stroke();

    ctx.fillStyle = currentPass === 2 ? '#05df95' : '#00c8ff';
    ctx.font = 'bold 11px JetBrains Mono, monospace';
    ctx.textAlign = 'center';
    const tag = currentPass === 2
      ? '▼ ĐẦU VÀO TÍN HIỆU (THỬ LẠI LẦN 2 SAU UỐN ĐINH)'
      : '▼ ĐẦU VÀO TÍN HIỆU RADAR (SENSOR INPUT)';
    ctx.fillText(tag, 420, 22);
    ctx.restore();
  }

  function drawBottomBoxes() {
    boxes.forEach((box) => {
      const isLanded = ball && ball.landedBox && ball.landedBox.id === box.id;
      const isDanger = box.id === 'tenga' && (isLanded || simulationState === 'backprop');
      const isSuccess = box.id === 'dibo' && (isLanded || simulationState === 'landed_success');

      ctx.save();

      const bgGrad = ctx.createLinearGradient(box.x1, 415, box.x1, 485);
      if (isDanger) {
        bgGrad.addColorStop(0, 'rgba(244, 63, 94, 0.28)');
        bgGrad.addColorStop(1, 'rgba(244, 63, 94, 0.45)');
      } else if (isSuccess) {
        bgGrad.addColorStop(0, 'rgba(5, 223, 149, 0.28)');
        bgGrad.addColorStop(1, 'rgba(5, 223, 149, 0.48)');
      } else {
        bgGrad.addColorStop(0, 'rgba(30, 41, 59, 0.5)');
        bgGrad.addColorStop(1, 'rgba(15, 23, 42, 0.85)');
      }
      ctx.fillStyle = bgGrad;
      ctx.fillRect(box.x1, 415, box.x2 - box.x1, 75);

      ctx.strokeStyle = isDanger ? '#ff4d6d' : (isSuccess ? '#05df95' : (isLanded ? box.color : 'rgba(255, 255, 255, 0.15)'));
      ctx.lineWidth = isDanger || isSuccess || isLanded ? 2.5 : 1.2;
      ctx.strokeRect(box.x1, 415, box.x2 - box.x1, 75);

      ctx.strokeStyle = box.color;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(box.x1, 415);
      ctx.lineTo(box.x2, 415);
      ctx.stroke();

      const centerX = (box.x1 + box.x2) / 2;
      ctx.textAlign = 'center';

      ctx.font = 'bold 16px Inter, sans-serif';
      ctx.fillStyle = isDanger ? '#ffffff' : (isSuccess ? '#ffffff' : box.color);
      ctx.fillText(`${box.icon} ${box.name}`, centerX, 442);

      ctx.font = '11px JetBrains Mono, monospace';
      ctx.fillStyle = isDanger ? '#ffe4e6' : (isSuccess ? '#d1fae5' : '#94a3b8');
      ctx.fillText(box.role, centerX, 464);

      // Vách ngăn giữa các hộp
      ctx.fillStyle = '#475569';
      ctx.fillRect(box.x2, 400, 6, 90);

      ctx.restore();
    });
  }

  function drawPegs() {
    pegs.forEach((peg) => {
      ctx.save();
      ctx.translate(peg.x, peg.y);

      if (peg.hitIntensity > 0.05) {
        ctx.beginPath();
        ctx.arc(0, 0, peg.radius + 10 * peg.hitIntensity, 0, Math.PI * 2);
        ctx.fillStyle = peg.isPath && simulationState === 'backprop'
          ? `rgba(244, 63, 94, ${peg.hitIntensity * 0.5})`
          : `rgba(0, 200, 255, ${peg.hitIntensity * 0.4})`;
        ctx.fill();
      }

      ctx.beginPath();
      ctx.arc(1.5, 2, peg.radius, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(0, 0, 0, 0.6)';
      ctx.fill();

      const pegGrad = ctx.createRadialGradient(-2, -2, 1, 0, 0, peg.radius);
      if (peg.isPath && simulationState === 'backprop') {
        pegGrad.addColorStop(0, '#ffffff');
        pegGrad.addColorStop(0.5, '#f43f5e');
        pegGrad.addColorStop(1, '#9f1239');
      } else if (isPegsRetrained) {
        pegGrad.addColorStop(0, '#ffffff');
        pegGrad.addColorStop(0.4, '#05df95');
        pegGrad.addColorStop(1, '#047857');
      } else {
        pegGrad.addColorStop(0, '#ffffff');
        pegGrad.addColorStop(0.4, '#38bdf8');
        pegGrad.addColorStop(1, '#0369a1');
      }

      ctx.beginPath();
      ctx.arc(0, 0, peg.radius, 0, Math.PI * 2);
      ctx.fillStyle = pegGrad;
      ctx.fill();

      ctx.strokeStyle = peg.isPath && simulationState === 'backprop'
        ? '#ff4d6d'
        : (isPegsRetrained ? '#05df95' : '#00c8ff');
      ctx.lineWidth = 1.2;
      ctx.stroke();

      // Kim chỉ góc trọng số W
      ctx.rotate(peg.angle);
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, -peg.radius + 1);
      ctx.stroke();

      ctx.restore();
    });
  }

  function drawBackpropRays() {
    if (simulationState !== 'backprop' && simulationState !== 'finished') return;

    backpropRays.forEach((ray) => {
      if (ray.active) {
        ctx.save();
        ctx.strokeStyle = 'rgba(244, 63, 94, 0.85)';
        ctx.lineWidth = 2.5;
        ctx.setLineDash([6, 4]);

        ctx.beginPath();
        ctx.moveTo(ray.fromX, ray.fromY);
        const midX = (ray.fromX + ray.toX) / 2 + (Math.random() - 0.5) * 8;
        const midY = (ray.fromY + ray.toY) / 2;
        ctx.lineTo(midX, midY);
        ctx.lineTo(ray.toX, ray.toY);
        ctx.stroke();

        ctx.restore();
      }
    });
  }

  // Chùm tia chuyển tức thời từ hộp Té ngã về đầu vào
  function drawTeleportBeam() {
    if (simulationState !== 'teleporting') return;

    ctx.save();
    // Chùm tia năng lượng uốn cong
    ctx.strokeStyle = 'rgba(0, 200, 255, 0.85)';
    ctx.lineWidth = 3;
    ctx.setLineDash([8, 6]);
    ctx.lineDashOffset = -teleportTimer * 80;
    ctx.beginPath();
    ctx.moveTo(670, 440);
    ctx.quadraticCurveTo(550, 160, 418, 45);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(5, 223, 149, 0.5)';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(670, 440);
    ctx.quadraticCurveTo(550, 160, 418, 45);
    ctx.stroke();

    // Vòng tròn cổng năng lượng mở ra tại đầu vào tín hiệu
    if (teleportTimer > 0.35) {
      const portalRadius = Math.min(26, (teleportTimer - 0.35) * 50);
      ctx.beginPath();
      ctx.arc(418, 45, portalRadius, 0, Math.PI * 2);
      ctx.strokeStyle = '#05df95';
      ctx.lineWidth = 2.5;
      ctx.stroke();

      ctx.fillStyle = 'rgba(5, 223, 149, 0.25)';
      ctx.fill();
    }
    ctx.restore();
  }

  function drawTeleportParticles() {
    teleportParticles.forEach((tp) => {
      ctx.save();
      ctx.beginPath();
      ctx.arc(tp.x, tp.y, tp.radius, 0, Math.PI * 2);
      ctx.fillStyle = tp.color;
      ctx.globalAlpha = Math.max(0, tp.alpha);
      ctx.fill();
      ctx.restore();
    });
  }

  function drawBall() {
    if (!ball || ball.alpha <= 0.01) return;

    ctx.save();
    ctx.globalAlpha = ball.alpha;

    ball.trail.forEach((t) => {
      ctx.save();
      ctx.beginPath();
      ctx.arc(t.x, t.y, ball.radius * 0.75 * ball.scale, 0, Math.PI * 2);
      ctx.fillStyle = currentPass === 2
        ? `rgba(5, 223, 149, ${Math.max(0, t.alpha * 0.35 * ball.alpha)})`
        : `rgba(251, 191, 36, ${Math.max(0, t.alpha * 0.35 * ball.alpha)})`;
      ctx.fill();
      ctx.restore();
    });

    ctx.translate(ball.x, ball.y);
    ctx.scale(ball.scale, ball.scale);

    ctx.beginPath();
    ctx.arc(0, 0, ball.radius + 8, 0, Math.PI * 2);
    ctx.fillStyle = currentPass === 2 ? 'rgba(5, 223, 149, 0.3)' : 'rgba(245, 158, 11, 0.25)';
    ctx.fill();

    const ballGrad = ctx.createRadialGradient(-5, -6, 2, 0, 0, ball.radius);
    if (currentPass === 2) {
      ballGrad.addColorStop(0, '#f0fdf4');
      ballGrad.addColorStop(0.3, '#86efac');
      ballGrad.addColorStop(0.7, '#10b981');
      ballGrad.addColorStop(1, '#047857');
    } else {
      ballGrad.addColorStop(0, '#fffbeb');
      ballGrad.addColorStop(0.3, '#fde047');
      ballGrad.addColorStop(0.7, '#f59e0b');
      ballGrad.addColorStop(1, '#b45309');
    }

    ctx.beginPath();
    ctx.arc(0, 0, ball.radius, 0, Math.PI * 2);
    ctx.fillStyle = ballGrad;
    ctx.fill();

    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.8;
    ctx.stroke();

    ctx.fillStyle = '#0f172a';
    ctx.font = '14px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('🚶', 0, 1);

    // Thẻ nhãn rõ nét: "Người đi bộ"
    ctx.font = 'bold 11px Inter, sans-serif';
    const tagText = 'Người đi bộ';
    const tagWidth = ctx.measureText(tagText).width + 14;

    ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
    ctx.fillRect(-tagWidth / 2, -ball.radius - 22, tagWidth, 18);
    ctx.strokeStyle = currentPass === 2 ? '#05df95' : '#f59e0b';
    ctx.lineWidth = 1.2;
    ctx.strokeRect(-tagWidth / 2, -ball.radius - 22, tagWidth, 18);

    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.fillText(tagText, 0, -ball.radius - 9);

    ctx.restore();
  }

  function drawSparks() {
    sparks.forEach((s) => {
      ctx.save();
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.radius, 0, Math.PI * 2);
      ctx.fillStyle = s.color;
      ctx.globalAlpha = Math.max(0, s.alpha);
      ctx.fill();
      ctx.restore();
    });
  }

  function drawFloatingTexts() {
    floatingTexts.forEach((ft) => {
      ctx.save();
      ctx.font = 'bold 12px JetBrains Mono, monospace';
      ctx.fillStyle = ft.color;
      ctx.globalAlpha = Math.max(0, ft.alpha);
      ctx.textAlign = 'center';
      ctx.fillText(ft.text, ft.x, ft.y);
      ctx.restore();
    });
  }

  return {
    init,
    dropBall,
    triggerBackprop,
    reset,
  };
})();

window.PlinkoSim = PlinkoSim;

// ==============================================================================
// MÔ PHỎNG TƯƠNG TÁC: BỨC TƯỜNG 6 TỜ KHẢO SÁT 10.000 BIT & CƠ CHẾ GHIM ĐÈ (HDC SIMULATOR)
// Đóng dấu 6 tờ giấy nhãn vào tường -> Mang tờ mới đi so sánh từng tờ -> Giống tờ nào thì ghim đè!
// ==============================================================================

const HDCSurveySim = (function () {
  let canvas = null;
  let ctx = null;
  let animationId = null;

  const V_WIDTH = 860;
  const V_HEIGHT = 520;

  // 6 Nhãn hành động chuẩn trên tường bộ nhớ BRAM
  const LABELS_CONFIG = [
    {
      idx: 0,
      code: 'A01',
      name: 'ĐI BỘ',
      icon: '🚶',
      color: '#05df95',
      bgTint: 'rgba(5, 223, 149, 0.14)',
      bits: [1, 0, 1, 1, 0, 1, 0, 1, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1, 1, 0],
    },
    {
      idx: 1,
      code: 'A02',
      name: 'NGỒI XUỐNG',
      icon: '🪑',
      color: '#00c8ff',
      bgTint: 'rgba(0, 200, 255, 0.14)',
      bits: [0, 1, 0, 0, 1, 1, 1, 0, 0, 1, 0, 0, 1, 1, 0, 0, 1, 0, 0, 1],
    },
    {
      idx: 2,
      code: 'A03',
      name: 'ĐỨNG LÊN',
      icon: '🧍',
      color: '#a855f7',
      bgTint: 'rgba(168, 85, 247, 0.14)',
      bits: [1, 1, 0, 1, 0, 0, 1, 0, 1, 1, 0, 1, 0, 1, 0, 1, 1, 0, 1, 0],
    },
    {
      idx: 3,
      code: 'A04',
      name: 'CÚI NGƯỜI',
      icon: '🙇',
      color: '#f59e0b',
      bgTint: 'rgba(245, 158, 11, 0.14)',
      bits: [0, 0, 1, 1, 1, 0, 0, 1, 1, 0, 1, 0, 1, 1, 1, 0, 0, 1, 0, 1],
    },
    {
      idx: 4,
      code: 'A05',
      name: 'UỐNG NƯỚC',
      icon: '🥤',
      color: '#38bdf8',
      bgTint: 'rgba(56, 189, 248, 0.14)',
      bits: [1, 0, 0, 1, 1, 0, 1, 1, 0, 0, 1, 0, 0, 1, 0, 1, 0, 1, 1, 1],
    },
    {
      idx: 5,
      code: 'A06',
      name: 'TÉ NGÃ',
      icon: '🚨',
      color: '#f43f5e',
      bgTint: 'rgba(244, 63, 94, 0.16)',
      bits: [0, 1, 1, 0, 0, 1, 1, 0, 0, 1, 1, 1, 0, 0, 1, 0, 1, 1, 0, 0],
    },
  ];

  let wallSheets = [];
  let inputSheet = null;
  let sparks = [];
  let shockwaves = [];
  let floatingTexts = [];

  // Trạng thái: 'stamping', 'idle', 'spawning', 'comparing', 'moving_to_pin', 'pinning', 'done'
  let simState = 'idle';
  let stateTimer = 0;
  let stampIdx = -1;
  let scanIdx = 0;
  let scanProgress = 0;
  let hasAutoRun = false;
  let alarmHideTimeout = null;

  function setupDPI() {
    if (!canvas) return;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = V_WIDTH * dpr;
    canvas.height = V_HEIGHT * dpr;
    ctx = canvas.getContext('2d');
    ctx.scale(dpr, dpr);
  }

  function initWallSheets(alreadyStamped) {
    wallSheets = [];
    const startX = 28;
    const gap = 12;
    const w = 124;
    const h = 228;
    const y = 250;

    LABELS_CONFIG.forEach((cfg, i) => {
      const x = startX + i * (w + gap);
      wallSheets.push({
        idx: i,
        code: cfg.code,
        name: cfg.name,
        icon: cfg.icon,
        color: cfg.color,
        bgTint: cfg.bgTint,
        bits: [...cfg.bits],
        x: x,
        y: y,
        w: w,
        h: h,
        cx: x + w / 2,
        cy: y + h / 2,
        stamped: !!alreadyStamped,
        stampScale: alreadyStamped ? 1.0 : 2.4,
        shakeTime: 0,
        pinnedCount: 1,
        compareScore: null,
        compareState: 'none', // 'none', 'scanning', 'mismatch', 'matched', 'pinned'
      });
    });
  }

  function init() {
    canvas = document.getElementById('hdc-survey-canvas');
    if (!canvas) return;

    setupDPI();
    initWallSheets(false);

    // Cho phép nhấp trực tiếp vào từng tờ giấy trên tường để thử nghiệm tờ đó
    canvas.onclick = function (e) {
      const rect = canvas.getBoundingClientRect();
      const scaleX = V_WIDTH / rect.width;
      const scaleY = V_HEIGHT / rect.height;
      const mx = (e.clientX - rect.left) * scaleX;
      const my = (e.clientY - rect.top) * scaleY;

      for (let i = 0; i < wallSheets.length; i++) {
        const s = wallSheets[i];
        if (mx >= s.x && mx <= s.x + s.w && my >= s.y - 20 && my <= s.y + s.h) {
          spawnAndCompare(i);
          break;
        }
      }
    };

    if (!animationId) {
      lastTime = performance.now();
      animationId = requestAnimationFrame(loop);
    }

    // Khởi chạy hiệu ứng đóng dấu 6 tờ giấy lên tường
    startStampingWall(true);
  }

  function setStatus(text, colorClass) {
    const el = document.getElementById('hdc-status-indicator');
    if (el) {
      el.textContent = text;
      el.className = 'p-status-val ' + (colorClass || 'text-emerald');
    }
  }

  function setStepActive(stepNum) {
    const s1 = document.getElementById('hdc-step-1');
    const s2 = document.getElementById('hdc-step-2');
    if (s1 && s2) {
      if (stepNum === 1) {
        s1.className = 'plinko-step-box active';
        s2.className = 'plinko-step-box';
      } else {
        s1.className = 'plinko-step-box';
        s2.className = 'plinko-step-box step-emerald';
      }
    }
  }

  function hideBanner() {
    if (alarmHideTimeout) {
      clearTimeout(alarmHideTimeout);
      alarmHideTimeout = null;
    }
    const box = document.getElementById('hdc-alarm-box');
    if (box) {
      box.style.opacity = '0';
      setTimeout(() => {
        if (simState !== 'done') box.style.display = 'none';
      }, 300);
    }
  }

  function showSuccessBanner(targetSheet, score) {
    const box = document.getElementById('hdc-alarm-box');
    if (!box) return;
    const title = box.querySelector('.alarm-title');
    const sub = box.querySelector('.alarm-sub');
    if (title) {
      title.textContent = `📌 ĐÃ GHIM ĐÈ TỜ MỚI VÀO TỜ "${targetSheet.name}" (GIỐNG ${score}%)!`;
    }
    if (sub) {
      sub.textContent = `Gộp phiếu 1 lượt (Tổng: ${targetSheet.pinnedCount} tờ). 5 tờ giấy nhãn còn lại trên tường giữ nguyên 100%, không bị Quên thảm hại!`;
    }
    box.style.display = 'flex';
    box.style.opacity = '1';

    if (alarmHideTimeout) clearTimeout(alarmHideTimeout);
    alarmHideTimeout = setTimeout(() => {
      box.style.opacity = '0';
      setTimeout(() => {
        box.style.display = 'none';
      }, 400);
    }, 2600);
  }

  function startStampingWall(autoSpawnAfter) {
    hideBanner();
    initWallSheets(false);
    inputSheet = null;
    sparks = [];
    shockwaves = [];
    floatingTexts = [];
    simState = 'stamping';
    stateTimer = 0;
    stampIdx = -1;
    setStepActive(1);
    setStatus('🔨 Đang đóng dấu 6 tờ giấy nhãn mẫu chuẩn lên bức tường bộ nhớ BRAM...', 'text-cyan');

    if (autoSpawnAfter && !hasAutoRun) {
      hasAutoRun = true;
    }
  }

  function resetAndStamp() {
    hasAutoRun = false;
    startStampingWall(true);
  }

  function spawnRandom() {
    const randIdx = Math.floor(Math.random() * LABELS_CONFIG.length);
    spawnAndCompare(randIdx);
  }

  function spawnAndCompare(targetIdx) {
    hideBanner();

    // Đảm bảo cả 6 tờ trên tường đều đã được đóng dấu
    wallSheets.forEach((s) => {
      s.stamped = true;
      s.stampScale = 1.0;
      s.compareScore = null;
      s.compareState = 'none';
    });

    const cfg = LABELS_CONFIG[targetIdx] || LABELS_CONFIG[0];
    // Tạo mẫu bit của tờ Input giống ~94% so với tờ mẫu đích (chỉ lệch 1 bit)
    const inputBits = [...cfg.bits];
    inputBits[3] = inputBits[3] === 1 ? 0 : 1;

    inputSheet = {
      targetIdx: cfg.idx,
      name: cfg.name,
      icon: cfg.icon,
      color: cfg.color,
      bits: inputBits,
      x: V_WIDTH / 2,
      y: 112,
      startX: V_WIDTH / 2,
      startY: 112,
      w: 124,
      h: 152,
      scale: 0.2,
      alpha: 0.0,
      pinAnim: 0, // 0 -> 1 khi ghim đinh
      pinnedDone: false,
    };

    simState = 'spawning';
    stateTimer = 0;
    scanIdx = 0;
    scanProgress = 0;
    setStepActive(1);
    setStatus(`📄 Xuất hiện tờ khảo sát mới "${cfg.icon} ${cfg.name}" (10.000 bit) tại đầu vào...`, 'text-cyan');
    createSparks(V_WIDTH / 2, 112, 18, cfg.color);
  }

  function createSparks(x, y, count, color) {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = Math.random() * 4.2 + 1.2;
      sparks.push({
        x: x,
        y: y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 0.8,
        color: color,
        radius: Math.random() * 2.5 + 1.4,
        alpha: 1.0,
      });
    }
  }

  function createShockwave(x, y, color) {
    shockwaves.push({
      x: x,
      y: y,
      radius: 6,
      maxRadius: 68,
      color: color,
      alpha: 1.0,
    });
  }

  let lastTime = 0;
  function loop(currentTime) {
    const dt = Math.min((currentTime - lastTime) / 1000, 0.05);
    lastTime = currentTime;

    update(dt);
    render();

    animationId = requestAnimationFrame(loop);
  }

  function update(dt) {
    // Cập nhật độ rung của các tờ giấy trên tường
    wallSheets.forEach((s) => {
      if (s.shakeTime > 0) {
        s.shakeTime = Math.max(0, s.shakeTime - dt);
      }
      if (s.stamped && s.stampScale > 1.0) {
        s.stampScale = Math.max(1.0, s.stampScale - dt * 7.5);
      }
    });

    // 1. Pha đóng dấu 6 tờ giấy nhãn lên tường
    if (simState === 'stamping') {
      stateTimer += dt;
      const nextIdx = Math.floor(stateTimer / 0.16);
      if (nextIdx > stampIdx && nextIdx < wallSheets.length) {
        stampIdx = nextIdx;
        const sh = wallSheets[stampIdx];
        sh.stamped = true;
        sh.stampScale = 2.0;
        sh.shakeTime = 0.25;
        createSparks(sh.cx, sh.y + 158, 14, sh.color);
        createShockwave(sh.cx, sh.y + 158, sh.color);
        floatingTexts.push({
          x: sh.cx,
          y: sh.y + 135,
          text: `CỘP! [${sh.name}]`,
          color: sh.color,
          alpha: 1.0,
          vy: -24,
        });
      }

      if (stateTimer >= 1.25) {
        simState = 'idle';
        setStatus('✅ Đã đóng dấu xong 6 tờ giấy nhãn lên tường! Chuẩn bị đưa tờ mới vào so sánh...', 'text-emerald');
        // Tự động chạy demo tờ Đi bộ sau khi đóng dấu xong
        setTimeout(() => {
          if (simState === 'idle') {
            spawnAndCompare(0);
          }
        }, 500);
      }
    }

    // 2. Pha xuất hiện tờ khảo sát Input ở đầu vào
    else if (simState === 'spawning' && inputSheet) {
      stateTimer += dt;
      const p = Math.min(1, stateTimer / 0.45);
      // Ease out back
      inputSheet.scale = 0.2 + 0.8 * (1 - Math.pow(1 - p, 3));
      inputSheet.alpha = Math.min(1, p * 1.5);

      if (stateTimer >= 0.55) {
        simState = 'comparing';
        stateTimer = 0;
        scanIdx = 0;
        scanProgress = 0;
        wallSheets[0].compareState = 'scanning';
        setStatus(
          `🔍 Đang mang tờ Input đi so sánh lần lượt với từng tờ trên tường (Tờ 1/6: ${wallSheets[0].name})...`,
          'text-cyan'
        );
      }
    }

    // 3. Pha mang tờ giấy Input đi so sánh với từng tờ trong 6 tờ trên tường
    else if (simState === 'comparing' && inputSheet) {
      const currentWall = wallSheets[scanIdx];
      if (currentWall) {
        // Di chuyển mượt tờ Input tới ngay phía trên tờ đang được so sánh
        const targetX = currentWall.cx;
        const targetY = 112;
        inputSheet.x += (targetX - inputSheet.x) * Math.min(1, dt * 14);
        inputSheet.y += (targetY - inputSheet.y) * Math.min(1, dt * 14);

        scanProgress += dt / 0.42; // Mỗi tờ quét mất ~0.42 giây

        if (scanProgress >= 1.0) {
          // Chốt kết quả so sánh cho tờ thứ scanIdx
          const isMatch = scanIdx === inputSheet.targetIdx;
          if (isMatch) {
            currentWall.compareScore = 94;
            currentWall.compareState = 'matched';
            currentWall.shakeTime = 0.25;
            createSparks(currentWall.cx, currentWall.y + 40, 22, '#05df95');
            createShockwave(currentWall.cx, currentWall.cy, '#05df95');
            floatingTexts.push({
              x: currentWall.cx,
              y: currentWall.y - 10,
              text: 'GIỐNG 94% (KHỚP!)',
              color: '#05df95',
              alpha: 1.0,
              vy: -22,
            });
          } else {
            // Điểm ngẫu nhiên quanh 50% (tính trực giao siêu chiều)
            const orthoScores = [49, 51, 48, 52, 50, 47];
            currentWall.compareScore = orthoScores[(scanIdx + inputSheet.targetIdx) % orthoScores.length];
            currentWall.compareState = 'mismatch';
          }

          // Chuyển sang tờ tiếp theo trên tường
          scanIdx++;
          scanProgress = 0;

          if (scanIdx < wallSheets.length) {
            wallSheets[scanIdx].compareState = 'scanning';
            setStatus(
              `🔍 Đang so sánh tờ Input với từng tờ trên tường (Tờ ${scanIdx + 1}/6: ${wallSheets[scanIdx].name})...`,
              'text-cyan'
            );
          } else {
            // Đã so sánh xong cả 6 tờ -> Bay tới tờ giống nhất để ghim đè!
            simState = 'moving_to_pin';
            stateTimer = 0;
            inputSheet.startX = inputSheet.x;
            inputSheet.startY = inputSheet.y;
            const winSheet = wallSheets[inputSheet.targetIdx];
            setStepActive(2);
            setStatus(
              `🎯 Tờ "${winSheet.name}" giống nhất (${winSheet.compareScore}%)! Đang đưa tờ Input tới GHIM ĐÈ...`,
              'text-emerald'
            );
          }
        }
      }
    }

    // 4. Pha bay thẳng tới áp chồng lên tờ giấy nhãn giống nhất
    else if (simState === 'moving_to_pin' && inputSheet) {
      stateTimer += dt;
      const winSheet = wallSheets[inputSheet.targetIdx];
      const p = Math.min(1, stateTimer / 0.52);
      const ease = 1 - Math.pow(1 - p, 3);

      // Bay chồng khít lên tờ đích (lệch nhẹ 3px để thấy rõ lớp giấy đè lên nhau)
      const destX = winSheet.cx + 3;
      const destY = winSheet.cy - 3;
      inputSheet.x = inputSheet.startX + (destX - inputSheet.startX) * ease;
      inputSheet.y = inputSheet.startY + (destY - inputSheet.startY) * ease;
      inputSheet.h = 152 + (winSheet.h - 152) * ease;

      if (p >= 1.0) {
        simState = 'pinning';
        stateTimer = 0;
        inputSheet.pinAnim = 0;
      }
    }

    // 5. Pha đinh ghim cắm phập xuống ghim đè tờ Input vào tờ nhãn trên tường
    else if (simState === 'pinning' && inputSheet) {
      stateTimer += dt;
      const winSheet = wallSheets[inputSheet.targetIdx];
      const p = Math.min(1, stateTimer / 0.35);
      inputSheet.pinAnim = p;

      if (p >= 1.0 && !inputSheet.pinnedDone) {
        inputSheet.pinnedDone = true;
        winSheet.pinnedCount += 1;
        winSheet.compareState = 'pinned';
        winSheet.shakeTime = 0.4;

        // Hiệu ứng đinh ghim cắm phập xuống
        const pinX = winSheet.cx;
        const pinY = winSheet.y + 12;
        createSparks(pinX, pinY, 35, '#05df95');
        createSparks(pinX, pinY, 18, '#fbbf24');
        createShockwave(pinX, pinY, '#05df95');

        floatingTexts.push({
          x: winSheet.cx,
          y: winSheet.y - 16,
          text: `📌 ĐÃ GHIM ĐÈ! (${winSheet.pinnedCount} TỜ)`,
          color: '#05df95',
          alpha: 1.0,
          vy: -20,
        });

        setStatus(
          `📌 HOÀN TẤT: Đã ghim đè tờ Input vào tờ "${winSheet.name}" (Tổng: ${winSheet.pinnedCount} tờ). 5 tờ còn lại giữ nguyên 100%!`,
          'text-emerald'
        );
        showSuccessBanner(winSheet, winSheet.compareScore || 94);
      }

      if (stateTimer >= 0.75) {
        simState = 'done';
      }
    }

    // Cập nhật hạt tia lửa
    for (let i = sparks.length - 1; i >= 0; i--) {
      const s = sparks[i];
      s.x += s.vx * dt * 50;
      s.y += s.vy * dt * 50;
      s.alpha -= dt * 2.0;
      if (s.alpha <= 0) sparks.splice(i, 1);
    }

    // Cập nhật vòng xung kích (Shockwaves)
    for (let i = shockwaves.length - 1; i >= 0; i--) {
      const sw = shockwaves[i];
      sw.radius += (sw.maxRadius - sw.radius) * dt * 8;
      sw.alpha -= dt * 2.2;
      if (sw.alpha <= 0) shockwaves.splice(i, 1);
    }

    // Cập nhật chữ bay
    for (let i = floatingTexts.length - 1; i >= 0; i--) {
      const ft = floatingTexts[i];
      ft.y += ft.vy * dt;
      ft.alpha -= dt * 0.75;
      if (ft.alpha <= 0) floatingTexts.splice(i, 1);
    }
  }

  // ================== CANVAS RENDERING ==================
  function render() {
    if (!ctx) return;

    ctx.clearRect(0, 0, V_WIDTH, V_HEIGHT);

    // 1. Nền lưới kỹ thuật Slate Dark
    ctx.fillStyle = 'rgba(255, 255, 255, 0.035)';
    for (let x = 25; x < V_WIDTH; x += 28) {
      for (let y = 25; y < V_HEIGHT; y += 28) {
        ctx.fillRect(x, y, 1.5, 1.5);
      }
    }

    // 2. Vẽ khu vực trạm đầu vào ở phía trên
    drawTopInputStation();

    // 3. Vẽ thanh tiêu đề Bức tường bộ nhớ BRAM
    drawWallHeader();

    // 4. Vẽ chùm tia quét so sánh (nếu đang ở pha comparing)
    if (simState === 'comparing' && inputSheet && wallSheets[scanIdx]) {
      drawComparisonBeam(inputSheet, wallSheets[scanIdx]);
    }

    // 5. Vẽ 6 tờ giấy nhãn được đóng dấu trên tường
    drawWallSheets();

    // 6. Vẽ tờ giấy khảo sát mới (Input Sheet) đang di chuyển hoặc vừa ghim đè
    drawInputSheet();

    // 7. Vẽ vòng xung kích, tia lửa & chữ bay
    drawShockwaves();
    drawSparks();
    drawFloatingTexts();
  }

  function drawTopInputStation() {
    ctx.save();
    // Khung khu vực sinh tờ giấy Input mới
    ctx.strokeStyle = 'rgba(0, 200, 255, 0.25)';
    ctx.lineWidth = 1.2;
    ctx.setLineDash([5, 5]);
    ctx.strokeRect(260, 30, 340, 162);
    ctx.setLineDash([]);

    ctx.fillStyle = '#00c8ff';
    ctx.font = 'bold 11px JetBrains Mono, monospace';
    ctx.textAlign = 'center';
    ctx.fillText('▼ ĐẦU VÀO: TỜ PHIẾU KHẢO SÁT MỚI (INPUT 10.000 BIT)', V_WIDTH / 2, 20);

    if (!inputSheet || simState === 'moving_to_pin' || simState === 'pinning' || simState === 'done') {
      ctx.fillStyle = 'rgba(148, 163, 184, 0.45)';
      ctx.font = '11px Inter, sans-serif';
      ctx.fillText(
        simState === 'done'
          ? '✅ Tờ phiếu Input đã được ghim đè vào tờ nhãn giống nhất bên dưới!'
          : 'Nhấp nút bên dưới hoặc nhấp vào tờ giấy bất kỳ trên tường để thử nghiệm',
        V_WIDTH / 2,
        112
      );
    }
    ctx.restore();
  }

  function drawWallHeader() {
    ctx.save();
    const y = 208;
    ctx.strokeStyle = 'rgba(5, 223, 149, 0.3)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(28, y);
    ctx.lineTo(220, y);
    ctx.moveTo(640, y);
    ctx.lineTo(V_WIDTH - 28, y);
    ctx.stroke();

    ctx.fillStyle = '#05df95';
    ctx.font = 'bold 11.5px JetBrains Mono, monospace';
    ctx.textAlign = 'center';
    ctx.fillText('🧱 BỨC TƯỜNG 6 TỜ GIẤY NHÃN ĐÓNG DẤU SẴN (NGĂN LƯU TRỮ BRAM ≤ 126.6 KB)', V_WIDTH / 2, y + 4);
    ctx.restore();
  }

  function drawWallSheets() {
    wallSheets.forEach((sh) => {
      ctx.save();

      // Hiệu ứng rung nhẹ khi đóng dấu hoặc ghim đinh
      let dx = 0;
      let dy = 0;
      if (sh.shakeTime > 0) {
        dx = Math.sin(sh.shakeTime * 55) * 4 * (sh.shakeTime / 0.4);
        dy = Math.cos(sh.shakeTime * 45) * 3 * (sh.shakeTime / 0.4);
      }
      ctx.translate(sh.x + dx, sh.y + dy);

      const isScanning = sh.compareState === 'scanning';
      const isMatched = sh.compareState === 'matched' || sh.compareState === 'pinned';

      // 1. Vẽ các lớp giấy xếp chồng phía dưới nếu đã ghim nhiều tờ (pinnedCount > 1)
      const stackLayers = Math.min(4, sh.pinnedCount - 1);
      for (let k = stackLayers; k >= 1; k--) {
        ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
        ctx.strokeStyle = sh.color;
        ctx.lineWidth = 1;
        ctx.fillRect(k * 3.5, -k * 3.5, sh.w, sh.h);
        ctx.strokeRect(k * 3.5, -k * 3.5, sh.w, sh.h);
      }

      // 2. Bóng đổ của tờ giấy trên tường
      ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
      ctx.fillRect(4, 6, sh.w, sh.h);

      // 3. Thân tờ giấy khảo sát
      const bgGrad = ctx.createLinearGradient(0, 0, 0, sh.h);
      if (isMatched) {
        bgGrad.addColorStop(0, 'rgba(5, 223, 149, 0.24)');
        bgGrad.addColorStop(1, 'rgba(15, 23, 42, 0.96)');
      } else if (isScanning) {
        bgGrad.addColorStop(0, 'rgba(0, 200, 255, 0.22)');
        bgGrad.addColorStop(1, 'rgba(15, 23, 42, 0.95)');
      } else {
        bgGrad.addColorStop(0, '#1e293b');
        bgGrad.addColorStop(1, '#0f172a');
      }
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, sh.w, sh.h);

      // Viền tờ giấy
      ctx.strokeStyle = isMatched
        ? '#05df95'
        : isScanning
        ? '#00c8ff'
        : 'rgba(255, 255, 255, 0.18)';
      ctx.lineWidth = isMatched || isScanning ? 2.4 : 1.2;
      ctx.strokeRect(0, 0, sh.w, sh.h);

      // Dải màu đỉnh tờ giấy
      ctx.fillStyle = sh.color;
      ctx.fillRect(0, 0, sh.w, 4);

      // 4. Đinh ghim cố định tờ giấy trên tường (Thumbtack)
      drawThumbtack(sh.w / 2, 11, sh.color, 1.0);

      // 5. Tiêu đề tờ khảo sát
      ctx.fillStyle = '#94a3b8';
      ctx.font = 'bold 9.5px JetBrains Mono, monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`TỜ MẪU #${sh.idx + 1} (10.000b)`, sh.w / 2, 28);

      // 6. Lưới 20 ô bit đại diện cho 10.000 câu trả lời Đúng (1) / Sai (0)
      drawBitMatrix(sh.bits, 10, 36, sh.w - 20, 78, sh.color, isMatched);

      // 7. CON DẤU NHÃN ĐÓNG MỌC (Rubber Stamp Seal)
      if (sh.stamped) {
        ctx.save();
        ctx.translate(sh.w / 2, 152);
        ctx.rotate(-0.08);
        ctx.scale(sh.stampScale, sh.stampScale);

        // Khung con dấu 2 viền
        const sw = sh.w - 14;
        const shHeight = 42;
        ctx.fillStyle = sh.bgTint;
        ctx.fillRect(-sw / 2, -shHeight / 2, sw, shHeight);

        ctx.strokeStyle = sh.color;
        ctx.lineWidth = 2;
        ctx.strokeRect(-sw / 2, -shHeight / 2, sw, shHeight);

        ctx.lineWidth = 0.8;
        ctx.strokeRect(-sw / 2 + 3, -shHeight / 2 + 3, sw - 6, shHeight - 6);

        // Chữ đóng dấu nhãn
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 12px Inter, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(`${sh.icon} ${sh.name}`, 0, -2);

        ctx.fillStyle = sh.color;
        ctx.font = 'bold 8.5px JetBrains Mono, monospace';
        ctx.fillText('ĐÃ ĐÓNG DẤU NHÃN', 0, 12);

        ctx.restore();
      }

      // 8. Bộ đếm số tờ phiếu đã ghim chồng lên nhau
      const badgeY = 188;
      ctx.fillStyle = sh.pinnedCount > 1 ? 'rgba(5, 223, 149, 0.2)' : 'rgba(15, 23, 42, 0.8)';
      ctx.strokeStyle = sh.pinnedCount > 1 ? '#05df95' : 'rgba(255, 255, 255, 0.12)';
      ctx.lineWidth = 1;
      ctx.fillRect(8, badgeY, sh.w - 16, 20);
      ctx.strokeRect(8, badgeY, sh.w - 16, 20);

      ctx.fillStyle = sh.pinnedCount > 1 ? '#05df95' : '#cbd5e1';
      ctx.font = 'bold 10px JetBrains Mono, monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`📌 Đã ghim: ${sh.pinnedCount} tờ`, sh.w / 2, badgeY + 13.5);

      // Dòng trạng thái bảo toàn tri thức ở đáy tờ giấy
      ctx.fillStyle = isMatched ? '#05df95' : '#64748b';
      ctx.font = '9px Inter, sans-serif';
      ctx.fillText(
        sh.compareState === 'pinned'
          ? '✨ Vừa ghim đè (+1)'
          : simState === 'done' || simState === 'pinning'
          ? '🔒 Giữ nguyên 100%'
          : 'Ngăn độc lập BRAM',
        sh.w / 2,
        221
      );

      // 9. Hiển thị thẻ Kết quả So sánh (% Giống nhau) ngay trên đầu tờ giấy
      if (sh.compareScore !== null) {
        const scoreTagY = -24;
        ctx.fillStyle = isMatched ? '#05df95' : 'rgba(30, 41, 59, 0.95)';
        ctx.strokeStyle = isMatched ? '#ffffff' : 'rgba(148, 163, 184, 0.4)';
        ctx.lineWidth = 1.2;
        ctx.fillRect(4, scoreTagY, sh.w - 8, 19);
        ctx.strokeRect(4, scoreTagY, sh.w - 8, 19);

        ctx.fillStyle = isMatched ? '#042f2e' : '#cbd5e1';
        ctx.font = 'bold 10px JetBrains Mono, monospace';
        ctx.textAlign = 'center';
        ctx.fillText(
          isMatched ? `✅ GIỐNG: ${sh.compareScore}%` : `Giống: ${sh.compareScore}%`,
          sh.w / 2,
          scoreTagY + 13
        );
      }

      ctx.restore();
    });
  }

  function drawBitMatrix(bits, x, y, w, h, activeColor, highlightAll) {
    const cols = 5;
    const rows = 4;
    const cellW = (w - (cols - 1) * 3) / cols;
    const cellH = (h - (rows - 1) * 3) / rows;

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const b = bits[(r * cols + c) % bits.length];
        const cx = x + c * (cellW + 3);
        const cy = y + r * (cellH + 3);

        ctx.fillStyle = b === 1
          ? (highlightAll ? 'rgba(5, 223, 149, 0.32)' : 'rgba(0, 200, 255, 0.16)')
          : 'rgba(15, 23, 42, 0.75)';
        ctx.fillRect(cx, cy, cellW, cellH);

        ctx.fillStyle = b === 1 ? (highlightAll ? '#05df95' : activeColor) : '#475569';
        ctx.font = 'bold 9px JetBrains Mono, monospace';
        ctx.textAlign = 'center';
        ctx.fillText(b === 1 ? '1' : '0', cx + cellW / 2, cy + cellH - 3.5);
      }
    }
  }

  function drawThumbtack(x, y, color, scale) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);

    // Bóng đinh ghim
    ctx.beginPath();
    ctx.arc(1.5, 2, 6, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
    ctx.fill();

    // Đầu đinh ghim 3D
    const grad = ctx.createRadialGradient(-2, -2, 1, 0, 0, 6);
    grad.addColorStop(0, '#ffffff');
    grad.addColorStop(0.4, color);
    grad.addColorStop(1, '#0f172a');

    ctx.beginPath();
    ctx.arc(0, 0, 6, 0, Math.PI * 2);
    ctx.fillStyle = grad;
    ctx.fill();

    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.restore();
  }

  function drawComparisonBeam(inp, wall) {
    ctx.save();
    const x1 = inp.x;
    const y1 = inp.y + inp.h / 2;
    const x2 = wall.cx;
    const y2 = wall.y;

    // Luồng sáng nối tờ Input và tờ trên tường
    const beamGrad = ctx.createLinearGradient(x1, y1, x2, y2);
    beamGrad.addColorStop(0, 'rgba(0, 200, 255, 0.38)');
    beamGrad.addColorStop(1, 'rgba(5, 223, 149, 0.38)');

    ctx.fillStyle = beamGrad;
    ctx.beginPath();
    ctx.moveTo(x1 - inp.w / 2 + 6, y1);
    ctx.lineTo(x1 + inp.w / 2 - 6, y1);
    ctx.lineTo(x2 + wall.w / 2 - 6, y2);
    ctx.lineTo(x2 - wall.w / 2 + 6, y2);
    ctx.closePath();
    ctx.fill();

    // Tia laser quét dọc trên tờ giấy đang so sánh
    const scanY = wall.y + (wall.h * (scanProgress % 1.0));
    ctx.strokeStyle = '#00c8ff';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(wall.x - 4, scanY);
    ctx.lineTo(wall.x + wall.w + 4, scanY);
    ctx.stroke();

    // Nhãn XOR giữa luồng quét
    ctx.fillStyle = '#0f172a';
    ctx.strokeStyle = '#00c8ff';
    ctx.lineWidth = 1.2;
    ctx.fillRect(x2 - 48, (y1 + y2) / 2 - 10, 96, 18);
    ctx.strokeRect(x2 - 48, (y1 + y2) / 2 - 10, 96, 18);

    ctx.fillStyle = '#00c8ff';
    ctx.font = 'bold 9.5px JetBrains Mono, monospace';
    ctx.textAlign = 'center';
    ctx.fillText('⚡ ĐẾM BIT GIỐNG', x2, (y1 + y2) / 2 + 3);

    ctx.restore();
  }

  function drawInputSheet() {
    if (!inputSheet || inputSheet.alpha <= 0.01) return;

    ctx.save();
    ctx.globalAlpha = inputSheet.alpha;
    ctx.translate(inputSheet.x, inputSheet.y);
    ctx.scale(inputSheet.scale, inputSheet.scale);

    const w = inputSheet.w;
    const h = inputSheet.h;
    const isPinnedPhase = simState === 'pinning' || simState === 'done';

    // Hào quang quanh tờ giấy Input
    ctx.fillStyle = isPinnedPhase ? 'rgba(5, 223, 149, 0.22)' : 'rgba(0, 200, 255, 0.15)';
    ctx.fillRect(-w / 2 - 5, -h / 2 - 5, w + 10, h + 10);

    // Thân tờ giấy Input (nền đặc #0f172a để khi đè lên không bị xuyên thấu chữ tờ dưới)
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(-w / 2, -h / 2, w, h);

    const grad = ctx.createLinearGradient(0, -h / 2, 0, h / 2);
    if (isPinnedPhase) {
      grad.addColorStop(0, 'rgba(5, 223, 149, 0.28)');
      grad.addColorStop(1, 'rgba(15, 23, 42, 0.98)');
    } else {
      grad.addColorStop(0, '#1e293b');
      grad.addColorStop(1, '#0f172a');
    }
    ctx.fillStyle = grad;
    ctx.fillRect(-w / 2, -h / 2, w, h);

    ctx.strokeStyle = isPinnedPhase ? '#05df95' : '#00c8ff';
    ctx.lineWidth = 2.4;
    ctx.strokeRect(-w / 2, -h / 2, w, h);

    if (isPinnedPhase) {
      // Dải màu đỉnh tờ giấy + tiêu đề nằm dưới đinh ghim để không bị đinh che chữ
      ctx.fillStyle = '#05df95';
      ctx.fillRect(-w / 2, -h / 2, w, 4);

      ctx.fillStyle = '#05df95';
      ctx.font = 'bold 9.5px JetBrains Mono, monospace';
      ctx.textAlign = 'center';
      ctx.fillText('PHIẾU INPUT (ĐÃ GHIM)', 0, -h / 2 + 28);

      // Lưới bit của tờ Input
      drawBitMatrix(inputSheet.bits, -w / 2 + 10, -h / 2 + 36, w - 20, 78, inputSheet.color, true);

      // Con dấu nhãn của tờ Input vừa ghim đè
      ctx.save();
      ctx.translate(0, -h / 2 + 152);
      ctx.rotate(-0.06);
      const sw = w - 14;
      const shHeight = 42;
      ctx.fillStyle = 'rgba(5, 223, 149, 0.18)';
      ctx.fillRect(-sw / 2, -shHeight / 2, sw, shHeight);
      ctx.strokeStyle = '#05df95';
      ctx.lineWidth = 2;
      ctx.strokeRect(-sw / 2, -shHeight / 2, sw, shHeight);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 12px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`${inputSheet.icon} ${inputSheet.name}`, 0, -2);
      ctx.fillStyle = '#05df95';
      ctx.font = 'bold 8.5px JetBrains Mono, monospace';
      ctx.fillText('GHIM ĐÈ THÀNH CÔNG', 0, 12);
      ctx.restore();

      // Bộ đếm số tờ đã ghim ở phần đáy tờ giấy
      const winSheet = wallSheets[inputSheet.targetIdx];
      const countVal = winSheet ? winSheet.pinnedCount : 2;
      const badgeY = -h / 2 + 188;
      ctx.fillStyle = 'rgba(5, 223, 149, 0.25)';
      ctx.strokeStyle = '#05df95';
      ctx.lineWidth = 1.2;
      ctx.fillRect(-w / 2 + 8, badgeY, w - 16, 20);
      ctx.strokeRect(-w / 2 + 8, badgeY, w - 16, 20);

      ctx.fillStyle = '#05df95';
      ctx.font = 'bold 10px JetBrains Mono, monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`📌 Đã ghim: ${countVal} tờ`, 0, badgeY + 13.5);

      ctx.fillStyle = '#05df95';
      ctx.font = 'bold 9px Inter, sans-serif';
      ctx.fillText('✨ Vừa ghim đè (+1)', 0, -h / 2 + 221);

      // Chiếc đinh ghim cắm từ trên xuống vào đúng vị trí đỉnh tờ giấy!
      const p = simState === 'done' ? 1.0 : inputSheet.pinAnim;
      const pinY = -h / 2 + 11 - (1 - p) * 45;
      const pinScale = 1.15 + (1 - p) * 0.9;
      drawThumbtack(0, pinY, '#05df95', pinScale);
    } else {
      // Khi đang ở trạm Input hoặc đang bay đi so sánh
      ctx.fillStyle = '#00c8ff';
      ctx.fillRect(-w / 2, -h / 2, w, 20);

      ctx.fillStyle = '#042f2e';
      ctx.font = 'bold 9.5px JetBrains Mono, monospace';
      ctx.textAlign = 'center';
      ctx.fillText('PHIẾU INPUT MỚI', 0, -h / 2 + 13.5);

      // Lưới bit của tờ Input
      drawBitMatrix(inputSheet.bits, -w / 2 + 10, -h / 2 + 28, w - 20, 74, inputSheet.color, true);

      // Nhãn dữ liệu của tờ Input
      ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
      ctx.fillRect(-w / 2 + 8, -h / 2 + 110, w - 16, 32);
      ctx.strokeStyle = inputSheet.color;
      ctx.lineWidth = 1.4;
      ctx.strokeRect(-w / 2 + 8, -h / 2 + 110, w - 16, 32);

      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 11.5px Inter, sans-serif';
      ctx.fillText(`${inputSheet.icon} ${inputSheet.name}`, 0, -h / 2 + 130);
    }

    ctx.restore();
  }

  function drawShockwaves() {
    shockwaves.forEach((sw) => {
      ctx.save();
      ctx.beginPath();
      ctx.arc(sw.x, sw.y, sw.radius, 0, Math.PI * 2);
      ctx.strokeStyle = sw.color;
      ctx.lineWidth = 2.5;
      ctx.globalAlpha = Math.max(0, sw.alpha);
      ctx.stroke();
      ctx.restore();
    });
  }

  function drawSparks() {
    sparks.forEach((s) => {
      ctx.save();
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.radius, 0, Math.PI * 2);
      ctx.fillStyle = s.color;
      ctx.globalAlpha = Math.max(0, s.alpha);
      ctx.fill();
      ctx.restore();
    });
  }

  function drawFloatingTexts() {
    floatingTexts.forEach((ft) => {
      ctx.save();
      ctx.font = 'bold 11.5px JetBrains Mono, monospace';
      ctx.fillStyle = ft.color;
      ctx.globalAlpha = Math.max(0, ft.alpha);
      ctx.textAlign = 'center';
      ctx.fillText(ft.text, ft.x, ft.y);
      ctx.restore();
    });
  }

  return {
    init,
    spawnAndCompare,
    spawnRandom,
    resetAndStamp,
  };
})();

window.HDCSurveySim = HDCSurveySim;


