// ==============================================================================
// pe_mac · Interactive Water-Pipe RTL Visualizer (V3 4-DFF & Systolic Array 2x2)
// Matches D:\NCKH\FPGA\pe_mac\rtl\pe_mac.sv & docs\pe_mac_ui_mockup_v2.jpg
// ==============================================================================
(function () {
  const WAVE_SCENARIO = [
    { cycle: 0, rst_n: 0, in_valid: 0, in_first: 0, in_last: 0, a_in: 0, b_in: 0, label: 'Reset (rst_n=0)' },
    { cycle: 1, rst_n: 1, in_valid: 0, in_first: 0, in_last: 0, a_in: 0, b_in: 0, label: 'Idle sau Reset' },
    { cycle: 2, rst_n: 1, in_valid: 1, in_first: 1, in_last: 0, a_in: 2, b_in: 3, label: 'c00[0]: in_first=1 (2×3=6)' },
    { cycle: 3, rst_n: 1, in_valid: 1, in_first: 0, in_last: 0, a_in: -3, b_in: 2, label: 'c00[1]: 6 + (-3×2) = 0' },
    { cycle: 4, rst_n: 1, in_valid: 0, in_first: 0, in_last: 0, a_in: 99, b_in: 99, label: 'STALL (in_valid=0): đóng băng FF' },
    { cycle: 5, rst_n: 1, in_valid: 1, in_first: 0, in_last: 0, a_in: 4, b_in: -1, label: 'c00[2]: 0 + (4×-1) = -4' },
    { cycle: 6, rst_n: 1, in_valid: 1, in_first: 0, in_last: 1, a_in: 5, b_in: 2, label: 'c00[3]: -4 + (5×2) = 6 (in_last=1)' },
    { cycle: 7, rst_n: 1, in_valid: 1, in_first: 1, in_last: 0, a_in: 1, b_in: 7, label: 'Back-to-back II=1: c01[0] (1×7=7)' },
    { cycle: 8, rst_n: 1, in_valid: 1, in_first: 0, in_last: 0, a_in: -2, b_in: 3, label: 'c01[1]: 7 + (-2×3) = 1' },
    { cycle: 9, rst_n: 1, in_valid: 0, in_first: 0, in_last: 0, a_in: 0, b_in: 0, label: 'Idle (out_valid=0)' },
    { cycle: 10, rst_n: 1, in_valid: 0, in_first: 0, in_last: 0, a_in: 0, b_in: 0, label: 'Hold cuối chu kỳ 10' }
  ];

  // Systolic 2x2: A=[[1,2],[3,4]] x B=[[5,6],[7,8]] = [[19,22],[43,50]]
  const SYSTOLIC_STEPS = [
    { cycle: 0, label: 'Reset 4 PE (acc=0, a_out=0, b_out=0)', a00: 0, b00: 0, a10_raw: 0, b01_raw: 0, pe: { p00: { a: 0, b: 0, acc: 0, ov: 0 }, p01: { a: 0, b: 0, acc: 0, ov: 0 }, p10: { a: 0, b: 0, acc: 0, ov: 0 }, p11: { a: 0, b: 0, acc: 0, ov: 0 } } },
    { cycle: 1, label: 'Cycle 1: Nạp A[0,0]=1, B[0,0]=5 vào PE00 → c00=5', a00: 1, b00: 5, a10_raw: 3, b01_raw: 6, pe: { p00: { a: 1, b: 5, acc: 5, ov: 0 }, p01: { a: 0, b: 0, acc: 0, ov: 0 }, p10: { a: 0, b: 0, acc: 0, ov: 0 }, p11: { a: 0, b: 0, acc: 0, ov: 0 } } },
    { cycle: 2, label: 'Cycle 2: PE00 xong c00=19; chuyền a=1→PE01 (c01=6), b=5→PE10 (c10=15)', a00: 2, b00: 7, a10_raw: 4, b01_raw: 8, pe: { p00: { a: 2, b: 7, acc: 19, ov: 1 }, p01: { a: 1, b: 6, acc: 6, ov: 0 }, p10: { a: 3, b: 5, acc: 15, ov: 0 }, p11: { a: 0, b: 0, acc: 0, ov: 0 } } },
    { cycle: 3, label: 'Cycle 3: PE01 xong c01=22, PE10 xong c10=43; PE11 nhận a=3,b=6 → c11=18', a00: 0, b00: 0, a10_raw: 0, b01_raw: 0, pe: { p00: { a: 2, b: 7, acc: 19, ov: 0 }, p01: { a: 2, b: 8, acc: 22, ov: 1 }, p10: { a: 4, b: 7, acc: 43, ov: 1 }, p11: { a: 3, b: 6, acc: 18, ov: 0 } } },
    { cycle: 4, label: 'Cycle 4: PE11 nhận a=4,b=8 từ PE10 & PE01 → c11 = 18 + 32 = 50 (Hoàn tất C!)', a00: 0, b00: 0, a10_raw: 0, b01_raw: 0, pe: { p00: { a: 2, b: 7, acc: 19, ov: 0 }, p01: { a: 2, b: 8, acc: 22, ov: 0 }, p10: { a: 4, b: 7, acc: 43, ov: 0 }, p11: { a: 4, b: 8, acc: 50, ov: 1 } } }
  ];

  function computeSingleStepTrace() {
    const trace = [];
    let acc_out = 0, out_valid = 0, a_out = 0, b_out = 0;
    for (let i = 0; i < WAVE_SCENARIO.length; i++) {
      const s = WAVE_SCENARIO[i];
      const prod = s.a_in * s.b_in;
      const acc_fb = s.in_first ? 0 : acc_out;
      const acc_next = acc_fb + prod;
      const last_fire = s.in_valid && s.in_last ? 1 : 0;
      const pre = { acc_out, out_valid, a_out, b_out, prod, acc_fb, acc_next, last_fire };
      if (!s.rst_n) {
        acc_out = 0; out_valid = 0; a_out = 0; b_out = 0;
      } else {
        out_valid = last_fire;
        if (s.in_valid) {
          acc_out = acc_next;
          a_out = s.a_in;
          b_out = s.b_in;
        }
      }
      trace.push({ ...s, pre, post: { acc_out, out_valid, a_out, b_out } });
    }
    return trace;
  }

  function mount(root) {
    if (!root || root.dataset.pemacInit === 'true') return;
    root.dataset.pemacInit = 'true';

    const trace = computeSingleStepTrace();
    let activeTab = 'single'; // 'single' | 'systolic'
    let cycleIdx = 6; // Default highlight Cycle 6 (matches mockup!)
    let sysCycleIdx = 4;
    let isPlaying = false;
    let playTimer = null;
    let speed = 1;
    let phase = 2; // 1: combinational flow, 2: clk latch

    // Editable custom overrides for Cycle view
    let inputs = { ...WAVE_SCENARIO[cycleIdx] };
    let regs = { ...trace[cycleIdx].pre };

    function syncFromScenario(idx) {
      cycleIdx = Math.max(0, Math.min(WAVE_SCENARIO.length - 1, idx));
      inputs = { ...WAVE_SCENARIO[cycleIdx] };
      regs = { ...trace[cycleIdx].pre };
    }

    function stepForward() {
      if (activeTab === 'single') {
        if (cycleIdx < WAVE_SCENARIO.length - 1) {
          const nextIdx = cycleIdx + 1;
          // Apply clock edge to current regs, then load next scenario inputs
          const cur = evalComb();
          if (!inputs.rst_n) {
            regs = { acc_out: 0, out_valid: 0, a_out: 0, b_out: 0 };
          } else {
            regs.out_valid = cur.last_fire;
            if (inputs.in_valid) {
              regs.acc_out = cur.acc_next;
              regs.a_out = inputs.a_in;
              regs.b_out = inputs.b_in;
            }
          }
          cycleIdx = nextIdx;
          inputs = { ...WAVE_SCENARIO[cycleIdx] };
        } else {
          syncFromScenario(0);
        }
        triggerTwoPhase();
      } else {
        sysCycleIdx = (sysCycleIdx + 1) % SYSTOLIC_STEPS.length;
        triggerTwoPhase();
      }
    }

    function evalComb() {
      const prod = inputs.a_in * inputs.b_in;
      const acc_fb = inputs.in_first ? 0 : regs.acc_out;
      const acc_next = acc_fb + prod;
      const last_fire = inputs.in_valid && inputs.in_last ? 1 : 0;
      return { prod, acc_fb, acc_next, last_fire };
    }

    function triggerTwoPhase() {
      phase = 1;
      render();
      setTimeout(() => {
        phase = 2;
        render();
      }, Math.max(180, Math.round(380 / speed)));
    }

    function togglePlay() {
      if (isPlaying) {
        clearInterval(playTimer);
        playTimer = null;
        isPlaying = false;
        render();
        return;
      }
      isPlaying = true;
      render();
      playTimer = setInterval(() => {
        stepForward();
      }, Math.max(550, Math.round(1350 / speed)));
    }

    function renderSingleSvg() {
      const c = evalComb();
      const post = !inputs.rst_n
        ? { acc_out: 0, out_valid: 0, a_out: 0, b_out: 0 }
        : {
            acc_out: inputs.in_valid ? c.acc_next : regs.acc_out,
            out_valid: c.last_fire,
            a_out: inputs.in_valid ? inputs.a_in : regs.a_out,
            b_out: inputs.in_valid ? inputs.b_in : regs.b_out
          };
      const disp = phase === 2 ? post : regs;
      const enColor = inputs.in_valid ? '#15803D' : '#DC2626';
      const enText = inputs.in_valid ? 'EN=1 (Mở)' : 'EN=0 (Khóa)';
      const p1Cls = phase === 1 ? 'pemac-flow-active' : '';
      const p2Cls = phase === 2 ? 'pemac-clk-active' : '';

      return `
        <svg viewBox="0 0 980 430" class="pemac-svg" role="img" aria-label="Sơ đồ ống nước 4-DFF bên trong khối pe_mac">
          <defs>
            <linearGradient id="pmWater" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stop-color="#93C5FD" stop-opacity="0.78"/>
              <stop offset="100%" stop-color="#2563EB" stop-opacity="0.92"/>
            </linearGradient>
            <linearGradient id="pmCtrl" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stop-color="#FDBA74" stop-opacity="0.85"/>
              <stop offset="100%" stop-color="#EA580C" stop-opacity="0.92"/>
            </linearGradient>
          </defs>

          <!-- Data Pipes (#1D4ED8) -->
          <path d="M 35 66 H 748" class="pm-pipe-data ${p1Cls}" />
          <path d="M 190 66 V 132 H 242" class="pm-pipe-data ${p1Cls}" />
          <path d="M 35 150 H 242" class="pm-pipe-data ${p1Cls}" />
          <path d="M 140 150 V 274 H 748" class="pm-pipe-data ${p1Cls}" />
          <path d="M 278 150 H 492" class="pm-pipe-data ${p1Cls}" />
          <path d="M 528 150 H 748" class="pm-pipe-data ${p1Cls}" />
          <!-- Feedback acc_out -> MUX(0) -> Adder -->
          <path d="M 826 150 H 860 V 196 H 286 V 230 H 386" class="pm-pipe-data" />
          <path d="M 442 242 H 510 V 168" class="pm-pipe-data ${p1Cls}" />
          <!-- Outputs Q -->
          <path d="M 826 66 H 945" class="pm-pipe-data" />
          <path d="M 826 150 H 945" class="pm-pipe-data" />
          <path d="M 826 274 H 945" class="pm-pipe-data" />

          <!-- Control & Clock Pipes (#EA580C) -->
          <path d="M 35 352 H 410" class="pm-pipe-ctrl ${p1Cls}" />
          <path d="M 35 376 H 410" class="pm-pipe-ctrl ${p1Cls}" />
          <path d="M 456 364 H 748" class="pm-pipe-ctrl ${p1Cls}" />
          <path d="M 826 364 H 945" class="pm-pipe-ctrl" />
          <!-- in_first -> MUX select -->
          <path d="M 340 278 H 414 V 262" class="pm-pipe-ctrl" />
          <!-- in_valid -> EN valves -->
          <path d="M 240 352 V 322 H 696 V 84 H 748" class="pm-pipe-ctrl-thin" />
          <path d="M 696 168 H 748" class="pm-pipe-ctrl-thin" />
          <path d="M 696 290 H 748" class="pm-pipe-ctrl-thin" />
          <!-- Clock bus -->
          <path d="M 35 410 H 716 V 95 H 748" class="pm-pipe-ctrl ${p2Cls}" />
          <path d="M 716 179 H 748" class="pm-pipe-ctrl ${p2Cls}" />
          <path d="M 716 301 H 748" class="pm-pipe-ctrl ${p2Cls}" />
          <path d="M 716 394 H 748" class="pm-pipe-ctrl ${p2Cls}" />

          <!-- Operators with Live Math Labels on Top -->
          <g transform="translate(260, 150)">
            <rect x="-56" y="-44" width="112" height="22" rx="6" class="pm-math-pill"/>
            <text x="0" y="-29" text-anchor="middle" class="pm-math-txt">${inputs.a_in} × ${inputs.b_in} = ${c.prod}</text>
            <circle r="18" class="pm-op-circle"/>
            <text x="0" y="6" text-anchor="middle" class="pm-op-sym">×</text>
          </g>

          <g transform="translate(510, 150)">
            <rect x="-66" y="-44" width="132" height="22" rx="6" class="pm-math-pill"/>
            <text x="0" y="-29" text-anchor="middle" class="pm-math-txt">${c.acc_fb} + ${c.prod} = ${c.acc_next}</text>
            <circle r="18" class="pm-op-circle"/>
            <text x="0" y="6" text-anchor="middle" class="pm-op-sym">+</text>
          </g>

          <!-- MUX 2:1 -->
          <g transform="translate(414, 242)">
            <rect x="-48" y="-42" width="96" height="20" rx="6" class="pm-math-pill"/>
            <text x="0" y="-28" text-anchor="middle" class="pm-math-txt">sel=${inputs.in_first} → ${c.acc_fb}</text>
            <polygon points="-28,-20 28,-12 28,12 -28,20" class="pm-mux-shape"/>
            <text x="-18" y="-7" class="pm-mux-pin">0</text>
            <text x="-18" y="13" class="pm-mux-pin">1</text>
            <text x="4" y="4" text-anchor="middle" class="pm-mux-lbl">MUX</text>
            <text x="-42" y="13" text-anchor="end" class="pm-const-zero">0</text>
          </g>

          <!-- AND Gate -->
          <g transform="translate(432, 364)">
            <rect x="-54" y="-38" width="108" height="20" rx="6" class="pm-math-pill-ctrl"/>
            <text x="0" y="-24" text-anchor="middle" class="pm-math-txt-ctrl">${inputs.in_valid} &amp; ${inputs.in_last} = ${c.last_fire}</text>
            <path d="M -22,-15 H 4 A 18,15 0 0,1 4,15 H -22 Z" class="pm-and-shape"/>
            <text x="-2" y="4" text-anchor="middle" class="pm-and-lbl">AND</text>
          </g>

          <!-- 4 Glass-Tank DFFs -->
          ${[
            { id: 'DFF_A', y: 42, val: disp.a_out, hasEn: true, isCtrl: false },
            { id: 'DFF_ACC', y: 126, val: disp.acc_out, hasEn: true, isCtrl: false },
            { id: 'DFF_B', y: 248, val: disp.b_out, hasEn: true, isCtrl: false },
            { id: 'DFF_VALID', y: 344, val: disp.out_valid, hasEn: false, isCtrl: true }
          ].map((d) => `
            <g transform="translate(748, ${d.y})">
              <text x="39" y="-6" text-anchor="middle" class="pm-dff-title">${d.id}</text>
              <rect x="0" y="0" width="78" height="58" rx="8" class="pm-dff-tank"/>
              <rect x="4" y="22" width="70" height="32" rx="5" fill="${d.isCtrl ? 'url(#pmCtrl)' : 'url(#pmWater)'}"/>
              <text x="39" y="44" text-anchor="middle" class="pm-dff-val">${d.val}</text>
              <text x="7" y="16" class="pm-dff-pin">D</text>
              <text x="71" y="16" text-anchor="end" class="pm-dff-pin">Q</text>
              ${d.hasEn ? `<circle cx="-11" cy="42" r="5.5" fill="${enColor}"/><text x="-11" y="56" text-anchor="middle" fill="${enColor}" class="pm-en-lbl">${enText}</text>` : ''}
            </g>
          `).join('')}

          <!-- Live Value Labels on Pipes -->
          ${[
            [110, 66, `a_in = ${inputs.a_in}`, false],
            [108, 150, `b_in = ${inputs.b_in}`, false],
            [385, 150, `prod = ${c.prod}`, false],
            [625, 150, `acc_next = ${c.acc_next}`, false],
            [595, 196, `acc_reg = ${regs.acc_out}`, false],
            [495, 242, `acc_fb = ${c.acc_fb}`, false],
            [610, 274, `b_in = ${inputs.b_in}`, false],
            [200, 352, `in_valid = ${inputs.in_valid}`, true],
            [200, 376, `in_last = ${inputs.in_last}`, true],
            [595, 364, `last_fire = ${c.last_fire}`, true],
            [310, 278, `in_first = ${inputs.in_first}`, true],
            [890, 66, `a_out = ${disp.a_out}`, false],
            [890, 150, `acc_out = ${disp.acc_out}`, false],
            [890, 274, `b_out = ${disp.b_out}`, false],
            [890, 364, `out_valid = ${disp.out_valid}`, true]
          ].map(([x, y, txt, isCtrl]) => `
            <g transform="translate(${x}, ${y})">
              <rect x="-54" y="-11" width="108" height="22" rx="11" class="${isCtrl ? 'pm-tag-ctrl' : 'pm-tag-data'}"/>
              <text x="0" y="4" text-anchor="middle" class="${isCtrl ? 'pm-tag-txt-ctrl' : 'pm-tag-txt-data'}">${txt}</text>
            </g>
          `).join('')}

          <text x="16" y="414" class="pm-clk-lbl">clk</text>
        </svg>
      `;
    }

    function renderSystolicSvg() {
      const s = SYSTOLIC_STEPS[sysCycleIdx];
      const tiles = [
        { id: 'PE00', x: 185, y: 56, d: s.pe.p00, c: 'c00' },
        { id: 'PE01', x: 525, y: 56, d: s.pe.p01, c: 'c01' },
        { id: 'PE10', x: 185, y: 226, d: s.pe.p10, c: 'c10' },
        { id: 'PE11', x: 525, y: 226, d: s.pe.p11, c: 'c11' }
      ];
      return `
        <svg viewBox="0 0 920 398" class="pemac-svg" role="img" aria-label="Mảng Systolic Array 2x2 nhân ma trận tái sử dụng a_out và b_out">
          <!-- Horizontal A pipes -->
          <path d="M 35 110 H 185" class="pm-pipe-data"/>
          <path d="M 375 110 H 525" class="pm-pipe-data"/>
          <path d="M 35 280 H 185" class="pm-pipe-data"/>
          <path d="M 375 280 H 525" class="pm-pipe-data"/>
          <!-- Vertical B pipes -->
          <path d="M 280 24 V 56" class="pm-pipe-data"/>
          <path d="M 280 174 V 226" class="pm-pipe-data"/>
          <path d="M 620 24 V 56" class="pm-pipe-data"/>
          <path d="M 620 174 V 226" class="pm-pipe-data"/>

          <!-- Skew FFs -->
          <rect x="80" y="260" width="66" height="38" rx="6" class="pm-skew-box"/>
          <text x="113" y="284" text-anchor="middle" class="pm-skew-txt">Skew FF</text>
          <rect x="572" y="14" width="96" height="24" rx="6" class="pm-skew-box"/>
          <text x="620" y="30" text-anchor="middle" class="pm-skew-txt">Skew FF (1 clk)</text>

          ${tiles.map((t) => `
            <g transform="translate(${t.x}, ${t.y})">
              <rect x="0" y="0" width="190" height="118" rx="10" class="pm-sys-tile ${t.d.ov ? 'is-done' : ''}"/>
              <text x="12" y="22" class="pm-sys-name">${t.id} (${t.c})</text>
              <rect x="132" y="8" width="48" height="18" rx="9" fill="${t.d.ov ? '#DCFCE7' : '#F1F5F9'}" stroke="${t.d.ov ? '#16A34A' : '#CBD5E1'}"/>
              <text x="156" y="21" text-anchor="middle" font-size="10" font-weight="700" fill="${t.d.ov ? '#15803D' : '#64748B'}">${t.d.ov ? 'VALID' : 'RUN'}</text>
              <text x="95" y="64" text-anchor="middle" class="pm-sys-acc">${t.d.acc}</text>
              <text x="95" y="84" text-anchor="middle" class="pm-sys-sub">a_out=${t.d.a} · b_out=${t.d.b}</text>
              <text x="95" y="102" text-anchor="middle" class="pm-sys-sub2">${t.id === 'PE11' ? 'Tái sử dụng 100% từ PE10 &amp; PE01' : 'Chuyền tay 1 clk'}</text>
            </g>
          `).join('')}

          <!-- Live Handoff Pills -->
          ${[
            [95, 110, `A[0,*]=${s.a00}`],
            [450, 110, `a_out=${s.pe.p00.a}`],
            [450, 280, `a_out=${s.pe.p10.a}`],
            [280, 38, `B[*,0]=${s.b00}`],
            [280, 200, `b_out=${s.pe.p00.b}`],
            [620, 200, `b_out=${s.pe.p01.b}`]
          ].map(([x, y, txt]) => `
            <g transform="translate(${x}, ${y})">
              <rect x="-46" y="-11" width="92" height="22" rx="11" class="pm-tag-data"/>
              <text x="0" y="4" text-anchor="middle" class="pm-tag-txt-data">${txt}</text>
            </g>
          `).join('')}

          <!-- Output Matrix C = A x B Summary -->
          <g transform="translate(755, 86)">
            <rect x="0" y="0" width="145" height="195" rx="10" fill="#F8FAFC" stroke="#CBD5E1"/>
            <text x="72" y="24" text-anchor="middle" class="pm-sys-name">C = A × B</text>
            <text x="72" y="46" text-anchor="middle" class="pm-sys-sub">[[1,2],[3,4]] × [[5,6],[7,8]]</text>
            <text x="42" y="96" text-anchor="middle" class="pm-mat-cell">${s.pe.p00.acc}</text>
            <text x="104" y="96" text-anchor="middle" class="pm-mat-cell">${s.pe.p01.acc}</text>
            <text x="42" y="148" text-anchor="middle" class="pm-mat-cell">${s.pe.p10.acc}</text>
            <text x="104" y="148" text-anchor="middle" class="pm-mat-cell">${s.pe.p11.acc}</text>
            <text x="72" y="178" text-anchor="middle" class="pm-sys-sub2">Kỳ vọng: [19,22; 43,50]</text>
          </g>
        </svg>
      `;
    }

    function renderWaveformStrip() {
      if (activeTab === 'single') {
        const cols = trace.map((t, idx) => `
          <button type="button" class="pm-wave-col ${idx === cycleIdx ? 'is-active' : ''}" data-cyc="${idx}">
            <span class="pm-wc-hdr">C${idx}</span>
            <span class="pm-wc-bit ${t.in_valid ? 'hi' : 'lo'}">${t.in_valid}</span>
            <span class="pm-wc-bit ${t.in_last ? 'hi' : 'lo'}">${t.in_last}</span>
            <span class="pm-wc-val">${t.post.acc_out}</span>
            <span class="pm-wc-bit ${t.post.out_valid ? 'hi-ok' : 'lo'}">${t.post.out_valid}</span>
          </button>
        `).join('');
        return `
          <div class="pm-wave-strip">
            <div class="pm-wave-labels">
              <span>Cycle</span><span>in_valid</span><span>in_last</span><span>acc_out</span><span>out_valid</span>
            </div>
            <div class="pm-wave-cols">${cols}</div>
          </div>
        `;
      }
      const cols = SYSTOLIC_STEPS.map((st, idx) => `
        <button type="button" class="pm-wave-col ${idx === sysCycleIdx ? 'is-active' : ''}" data-scyc="${idx}">
          <span class="pm-wc-hdr">C${idx}</span>
          <span class="pm-wc-val">${st.pe.p00.acc}</span>
          <span class="pm-wc-val">${st.pe.p01.acc}</span>
          <span class="pm-wc-val">${st.pe.p10.acc}</span>
          <span class="pm-wc-val">${st.pe.p11.acc}</span>
        </button>
      `).join('');
      return `
        <div class="pm-wave-strip">
          <div class="pm-wave-labels">
            <span>Cycle</span><span>PE00 (c00)</span><span>PE01 (c01)</span><span>PE10 (c10)</span><span>PE11 (c11)</span>
          </div>
          <div class="pm-wave-cols">${cols}</div>
        </div>
      `;
    }

    function render() {
      const badgeTxt = activeTab === 'single'
        ? `Cycle ${cycleIdx} / 10 · 50 MHz`
        : `Cycle ${sysCycleIdx} / 4 · Systolic 2×2`;
      const descTxt = activeTab === 'single'
        ? WAVE_SCENARIO[cycleIdx].label
        : SYSTOLIC_STEPS[sysCycleIdx].label;

      root.innerHTML = `
        <div class="pemac-shell">
          <div class="pemac-header">
            <div class="pemac-brand">
              <span class="pemac-brand-title">pe_mac · Interactive Water-Pipe RTL Visualizer</span>
            </div>
            <div class="pemac-tabs" role="tablist">
              <button type="button" class="pemac-tab ${activeTab === 'single' ? 'active' : ''}" data-tab="single">1. Bên trong 1 PE (4-DFF)</button>
              <button type="button" class="pemac-tab ${activeTab === 'systolic' ? 'active' : ''}" data-tab="systolic">2. Mảng Systolic 2×2</button>
            </div>
            <div class="pemac-status-pill">${badgeTxt}</div>
          </div>

          <div class="pemac-toolbar">
            <div class="pemac-ctrl-group">
              <button type="button" class="pemac-btn" id="pm-play-btn">${isPlaying ? '⏸ Pause' : '▶ Play'}</button>
              <button type="button" class="pemac-btn pemac-btn-primary" id="pm-step-btn">▶ Step +1 clk</button>
              <button type="button" class="pemac-btn" id="pm-reset-btn">↺ Reset</button>
              <label class="pemac-speed-wrap">
                <input type="range" id="pm-speed" min="0.5" max="2" step="0.5" value="${speed}"/>
                <span>${speed}×</span>
              </label>
            </div>
            ${activeTab === 'single' ? `
              <div class="pemac-inputs-bar">
                <button type="button" class="pemac-bit-btn ${inputs.in_valid ? 'on' : ''}" data-bit="in_valid">in_valid=${inputs.in_valid}</button>
                <button type="button" class="pemac-bit-btn ${inputs.in_first ? 'on' : ''}" data-bit="in_first">in_first=${inputs.in_first}</button>
                <button type="button" class="pemac-bit-btn ${inputs.in_last ? 'on' : ''}" data-bit="in_last">in_last=${inputs.in_last}</button>
                <label class="pemac-num-wrap">a_in=<input type="number" id="pm-a-in" min="-128" max="127" value="${inputs.a_in}"/></label>
                <label class="pemac-num-wrap">b_in=<input type="number" id="pm-b-in" min="-128" max="127" value="${inputs.b_in}"/></label>
              </div>
            ` : `<div class="pemac-step-note">${descTxt}</div>`}
          </div>

          <div class="pemac-stage">
            ${activeTab === 'single' ? renderSingleSvg() : renderSystolicSvg()}
          </div>

          ${renderWaveformStrip()}
        </div>
      `;

      // Bind events
      root.querySelectorAll('.pemac-tab').forEach((b) => {
        b.onclick = () => {
          activeTab = b.dataset.tab;
          if (isPlaying) togglePlay();
          render();
        };
      });
      root.querySelector('#pm-play-btn').onclick = togglePlay;
      root.querySelector('#pm-step-btn').onclick = stepForward;
      root.querySelector('#pm-reset-btn').onclick = () => {
        if (isPlaying) togglePlay();
        if (activeTab === 'single') syncFromScenario(0);
        else sysCycleIdx = 0;
        phase = 2;
        render();
      };
      root.querySelector('#pm-speed').oninput = (e) => {
        speed = parseFloat(e.target.value || '1');
        render();
      };
      root.querySelectorAll('.pemac-bit-btn').forEach((b) => {
        b.onclick = () => {
          const k = b.dataset.bit;
          inputs[k] = inputs[k] ? 0 : 1;
          phase = 1;
          render();
        };
      });
      const aEl = root.querySelector('#pm-a-in');
      const bEl = root.querySelector('#pm-b-in');
      if (aEl) aEl.onchange = () => { inputs.a_in = Math.max(-128, Math.min(127, parseInt(aEl.value || '0', 10))); phase = 1; render(); };
      if (bEl) bEl.onchange = () => { inputs.b_in = Math.max(-128, Math.min(127, parseInt(bEl.value || '0', 10))); phase = 1; render(); };

      root.querySelectorAll('.pm-wave-col[data-cyc]').forEach((col) => {
        col.onclick = () => {
          if (isPlaying) togglePlay();
          syncFromScenario(parseInt(col.dataset.cyc, 10));
          phase = 2;
          render();
        };
      });
      root.querySelectorAll('.pm-wave-col[data-scyc]').forEach((col) => {
        col.onclick = () => {
          if (isPlaying) togglePlay();
          sysCycleIdx = parseInt(col.dataset.scyc, 10);
          phase = 2;
          render();
        };
      });
    }

    render();
  }

  window.PeMacWaterSim = { mount };
})();
