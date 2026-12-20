// ==============================================================================
// pe_mac · Interactive Water-Pipe RTL Visualizer V2
// Glass-pipe 2-layer rendering, cylindrical DFF tanks, handwheel EN valves,
// WaveDrom-style SVG waveform strip, and slow 4-stage sequential animation.
// ==============================================================================
(function () {
  const WAVE_SCENARIO = [
    { cycle: 0, rst_n: 0, in_valid: 0, in_first: 0, in_last: 0, a_in: 0, b_in: 0, label: 'Reset (rst_n=0)' },
    { cycle: 1, rst_n: 1, in_valid: 0, in_first: 0, in_last: 0, a_in: 0, b_in: 0, label: 'Idle sau Reset' },
    { cycle: 2, rst_n: 1, in_valid: 1, in_first: 1, in_last: 0, a_in: 2, b_in: 3, label: 'c00[0]: in_first=1 (2×3=6)' },
    { cycle: 3, rst_n: 1, in_valid: 1, in_first: 0, in_last: 0, a_in: -3, b_in: 2, label: 'c00[1]: 6 + (-3×2) = 0' },
    { cycle: 4, rst_n: 1, in_valid: 0, in_first: 0, in_last: 0, a_in: 99, b_in: 99, label: 'STALL (in_valid=0): khóa van EN, giữ nguyên FF' },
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

  // Helper: 2-layer transparent glass pipe with specular highlight & optional RAF stage fill
  function glassPipe(d, type, cls = '', animAttr = '') {
    const isCtrl = type === 'ctrl';
    const outerCls = isCtrl ? 'pm-glass-outer-ctrl' : 'pm-glass-outer-data';
    const innerCls = isCtrl ? 'pm-glass-inner-ctrl' : 'pm-glass-inner-data';
    return `
      <path d="${d}" class="${outerCls}"/>
      <path d="${d}" class="${innerCls} ${cls}" ${animAttr}/>
      <path d="${d}" class="pm-glass-gloss"/>
    `;
  }

  // Helper: Mechanical handwheel valve icon
  function valveIcon(x, y, isOpen) {
    const col = isOpen ? '#16A34A' : '#DC2626';
    const bg = isOpen ? '#DCFCE7' : '#FEE2E2';
    const txt = isOpen ? 'EN=1 (Mở)' : 'EN=0 (Khóa)';
    return `
      <g transform="translate(${x}, ${y})" class="pm-valve ${isOpen ? 'is-open' : 'is-locked'}">
        <line x1="0" y1="-12" x2="0" y2="2" stroke="${col}" stroke-width="2.6"/>
        <ellipse cx="0" cy="-14" rx="11" ry="4" fill="${bg}" stroke="${col}" stroke-width="2"/>
        <line x1="-11" y1="-14" x2="11" y2="-14" stroke="${col}" stroke-width="1.8"/>
        <rect x="-5" y="-2" width="10" height="8" rx="2" fill="${bg}" stroke="${col}" stroke-width="1.6"/>
        <text x="0" y="21" text-anchor="middle" fill="${col}" class="pm-en-lbl">${txt}</text>
      </g>
    `;
  }

  // Helper: Cylindrical glass-tank DFF
  function dffTank(id, x, y, val, isCtrl, isWait, isLatch, isLocked) {
    const fillGrad = isCtrl ? 'url(#pmCtrlWater)' : 'url(#pmBlueWater)';
    const rimStroke = isLatch ? '#EA580C' : (isWait ? '#2563EB' : '#475569');
    const waterY = isLatch ? 18 : 24;
    const waterH = 66 - waterY - 4;
    const cls = isLatch ? 'is-latching' : (isLocked ? 'is-locked-shake' : '');
    return `
      <g transform="translate(${x}, ${y})" class="pm-tank-grp ${cls}">
        <text x="44" y="-10" text-anchor="middle" class="pm-dff-title">${id}</text>
        <rect x="0" y="0" width="88" height="66" rx="10" class="pm-dff-tank" style="stroke:${rimStroke}"/>
        <ellipse cx="44" cy="4" rx="43" ry="5" fill="#F8FAFC" stroke="${rimStroke}" stroke-width="1.5"/>
        <rect x="4" y="${waterY}" width="80" height="${waterH}" rx="7" fill="${fillGrad}"/>
        <ellipse cx="44" cy="${waterY}" rx="40" ry="4" fill="${isCtrl ? '#FDBA74' : '#93C5FD'}" opacity="0.85"/>
        <text x="44" y="49" text-anchor="middle" class="pm-dff-val">${val}</text>
        <text x="8" y="20" class="pm-dff-pin ${isWait ? 'is-wait' : ''}">D</text>
        <text x="80" y="20" text-anchor="end" class="pm-dff-pin">Q</text>
        <polygon points="39,66 44,58 49,66" fill="#FFFFFF" stroke="#EA580C" stroke-width="1.5"/>
      </g>
    `;
  }

  function mount(root) {
    if (!root || root.dataset.pemacInit === 'true') return;
    root.dataset.pemacInit = 'true';

    const trace = computeSingleStepTrace();
    let activeTab = 'single'; // 'single' | 'systolic'
    let cycleIdx = 6; // Default Cycle 6 (matches mockup)
    let sysCycleIdx = 4;
    let isPlaying = false;
    let stageTimer = null;
    let rafId = null;
    let speed = 1; // 0.5, 1, 2
    // Single PE: stage 0 = settled/steady, 1..4 = 4 sequential stages
    let stage = 0;
    let latchedInStage4 = false;
    let sysStage = 0; // 0 = settled, 1..3 = sequential handoff stages

    let inputs = { ...WAVE_SCENARIO[cycleIdx] };
    // Displayed latched register state DURING cycleIdx = trace[cycleIdx].pre (Latency = 1 clk!)
    let regs = { ...trace[cycleIdx].pre };
    // Target post state for current step animation
    let pendingTarget = null;

    function clearTimers() {
      if (stageTimer) { clearTimeout(stageTimer); stageTimer = null; }
      if (rafId) { cancelAnimationFrame(rafId); rafId = null; }
    }

    function stopPlay() {
      isPlaying = false;
      clearTimers();
    }

    function stageDurationMs() {
      const map = { 0.5: 4500, 1: 2400, 2: 1200 };
      return map[speed] || 2400;
    }

    function isNodeVisible(revealStage) {
      if (stage === 0 || stage === 4) return true;
      return stage > revealStage;
    }

    function revealAttr(revealStage, revealAt) {
      const vis = isNodeVisible(revealStage);
      return `class="pm-reveal ${vis ? 'is-shown' : 'is-hidden'}" data-reveal-stage="${revealStage}" data-reveal-at="${revealAt}"`;
    }

    // Smooth requestAnimationFrame droplet + trailing water-fill + progressive reveal
    function runStageRaf(activeStageNum, durationMs, fillRatio = 0.85) {
      if (rafId) { cancelAnimationFrame(rafId); rafId = null; }
      const svg = root.querySelector('.pemac-svg');
      const layer = root.querySelector('#pm-raf-droplets');
      if (!svg || !layer) return;

      const paths = Array.from(svg.querySelectorAll(`path[data-anim-stage="${activeStageNum}"]`));
      const reveals = Array.from(svg.querySelectorAll(`[data-reveal-stage="${activeStageNum}"]`));
      if (!paths.length && !reveals.length) return;

      const items = paths.map((p) => {
        const len = p.getTotalLength();
        p.style.strokeDasharray = `${len}`;
        p.style.strokeDashoffset = `${len}`;
        const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
        g.setAttribute('class', 'pm-droplet');
        const isCtrl = p.dataset.animCtrl === '1';
        const c = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
        c.setAttribute('r', '13');
        c.setAttribute('fill', isCtrl ? '#EA580C' : '#1D4ED8');
        c.setAttribute('stroke', '#FFFFFF');
        c.setAttribute('stroke-width', '2');
        const t = document.createElementNS('http://www.w3.org/2000/svg', 'text');
        t.setAttribute('x', '0');
        t.setAttribute('y', '4');
        t.setAttribute('text-anchor', 'middle');
        t.setAttribute('fill', '#FFFFFF');
        t.setAttribute('font-family', 'var(--font-mono)');
        t.setAttribute('font-size', '10');
        t.setAttribute('font-weight', '800');
        t.textContent = p.dataset.animVal || '';
        g.appendChild(c);
        g.appendChild(t);
        layer.appendChild(g);
        return { p, len, g };
      });

      const t0 = performance.now();
      const fillDur = Math.max(200, durationMs * fillRatio);

      function tick(now) {
        const raw = Math.min(1, (now - t0) / fillDur);
        const ease = raw < 0.5 ? 2 * raw * raw : 1 - Math.pow(-2 * raw + 2, 2) / 2;
        for (const it of items) {
          it.p.style.strokeDashoffset = `${it.len * (1 - ease)}`;
          const pt = it.p.getPointAtLength(ease * it.len);
          it.g.setAttribute('transform', `translate(${pt.x.toFixed(1)}, ${pt.y.toFixed(1)})`);
        }
        for (const el of reveals) {
          const thr = parseFloat(el.dataset.revealAt || '0.85');
          if (raw >= thr) {
            el.classList.remove('is-hidden');
            el.classList.add('is-shown');
          }
        }
        if (raw < 1) {
          rafId = requestAnimationFrame(tick);
        } else {
          rafId = null;
        }
      }
      rafId = requestAnimationFrame(tick);
    }

    function evalComb(inp, r) {
      const prod = inp.a_in * inp.b_in;
      const acc_fb = inp.in_first ? 0 : r.acc_out;
      const acc_next = acc_fb + prod;
      const last_fire = inp.in_valid && inp.in_last ? 1 : 0;
      return { prod, acc_fb, acc_next, last_fire };
    }

    function jumpToCycle(idx) {
      stopPlay();
      cycleIdx = Math.max(0, Math.min(WAVE_SCENARIO.length - 1, idx));
      inputs = { ...WAVE_SCENARIO[cycleIdx] };
      regs = { ...trace[cycleIdx].pre };
      stage = 0;
      pendingTarget = null;
      render();
    }

    function jumpToSysCycle(idx) {
      stopPlay();
      sysCycleIdx = Math.max(0, Math.min(SYSTOLIC_STEPS.length - 1, idx));
      sysStage = 0;
      render();
    }

    function computeNextRegs(inp, r) {
      const c = evalComb(inp, r);
      if (!inp.rst_n) return { acc_out: 0, out_valid: 0, a_out: 0, b_out: 0 };
      return {
        out_valid: c.last_fire,
        acc_out: inp.in_valid ? c.acc_next : r.acc_out,
        a_out: inp.in_valid ? inp.a_in : r.a_out,
        b_out: inp.in_valid ? inp.b_in : r.b_out
      };
    }

    function startSingleStepAnimation(fromUserEdit) {
      clearTimers();
      if (!fromUserEdit) {
        if (cycleIdx >= WAVE_SCENARIO.length - 1) {
          jumpToCycle(0);
          if (isPlaying) startSingleStepAnimation(false);
          return;
        }
      }
      // Stages 1..3 animate the combinational logic of the CURRENT cycleIdx while DFFs hold regs (pre)
      pendingTarget = computeNextRegs(inputs, regs);
      latchedInStage4 = false;
      stage = 1;
      render();

      const d = stageDurationMs();
      stageTimer = setTimeout(() => {
        stage = 2;
        render();
        stageTimer = setTimeout(() => {
          stage = 3;
          render();
          stageTimer = setTimeout(() => {
            // Stage 4a: orange clk pulse travels to >clk first; at 70% it hits >clk and latches!
            stage = 4;
            latchedInStage4 = false;
            render();
            const clkTravel = Math.round(d * 0.65);
            stageTimer = setTimeout(() => {
              regs = { ...pendingTarget };
              pendingTarget = null;
              if (!fromUserEdit && cycleIdx < WAVE_SCENARIO.length - 1) {
                cycleIdx += 1;
                inputs = { ...WAVE_SCENARIO[cycleIdx] };
              }
              latchedInStage4 = true;
              render();
              stageTimer = setTimeout(() => {
                stage = 0;
                latchedInStage4 = false;
                render();
                if (isPlaying) startSingleStepAnimation(false);
              }, Math.round(d * 0.55));
            }, clkTravel);
          }, d);
        }, d);
      }, d);
    }

    function startSysStepAnimation() {
      clearTimers();
      sysCycleIdx = (sysCycleIdx + 1) % SYSTOLIC_STEPS.length;
      sysStage = 1;
      render();
      const d = stageDurationMs();
      stageTimer = setTimeout(() => {
        sysStage = 2;
        render();
        stageTimer = setTimeout(() => {
          sysStage = 3;
          render();
          stageTimer = setTimeout(() => {
            sysStage = 0;
            render();
            if (isPlaying) startSysStepAnimation();
          }, d);
        }, d);
      }, d);
    }

    function togglePlay() {
      if (isPlaying) {
        stopPlay();
        render();
        return;
      }
      isPlaying = true;
      render();
      if (activeTab === 'single') {
        startSingleStepAnimation(false);
      } else {
        startSysStepAnimation();
      }
    }

    function stageBannerText() {
      if (activeTab === 'single') {
        const c = evalComb(inputs, regs);
        if (stage === 1) return `Chặng 1/4: Nạp a_in=${inputs.a_in}, b_in=${inputs.b_in} → Bộ nhân (×) & hồi tiếp acc_reg=${regs.acc_out} → MUX, in_valid/in_last → AND`;
        if (stage === 2) return `Chặng 2/4: Tích prod=${c.prod} & acc_fb=${c.acc_fb} hội tụ tại Bộ cộng (+) → acc_next=${c.acc_next}`;
        if (stage === 3) return `Chặng 3/4: Dữ liệu acc_next=${c.acc_next}, last_fire=${c.last_fire} DỪNG CHỜ ngay trước cửa D của 4 bể DFF (FF vẫn giữ giá trị cũ!)`;
        if (stage === 4) return inputs.in_valid
          ? `Chặng 4/4: Sườn lên posedge clk! Van EN=1 (Mở) → Chốt đồng loạt vào 4 bể DFF & đẩy ra Q!`
          : `Chặng 4/4: Sườn lên posedge clk! STALL (EN=0 Khóa) → Chặn rác (${inputs.a_in}), giữ nguyên giá trị cũ trong bể!`;
        return inputs.label;
      } else {
        const s = SYSTOLIC_STEPS[sysCycleIdx];
        if (sysStage === 1) return `Chặng 1/3: Dữ liệu A, B và a_out, b_out từ PE hàng xóm đang chảy qua ống kính tới cửa D`;
        if (sysStage === 2) return `Chặng 2/3: Các PE nhân cộng tổ hợp tại cửa D, chuẩn bị sườn lên posedge clk`;
        if (sysStage === 3) return `Chặng 3/3: Sườn lên posedge clk chốt giá trị acc mới vào PE00..PE11!`;
        return s.label;
      }
    }

    function renderSingleSvg() {
      const c = evalComb(inputs, regs);
      const enOpen = inputs.in_valid === 1 && inputs.rst_n === 1;

      const s1Act = stage === 1 ? 'pm-flow-active' : '';
      const s2Act = stage === 2 ? 'pm-flow-active' : '';
      const s3Act = stage === 3 ? 'pm-flow-active' : '';
      const s4Clk = stage === 4 ? 'pm-clk-active' : '';
      const holdBypass = stage === 2 || stage === 3 || (stage === 4 && !latchedInStage4);
      const bypassCls = stage === 1 ? 'pm-flow-active' : (holdBypass ? 'pm-flow-hold' : '');
      const isWaitD = stage === 3 || (stage === 4 && !latchedInStage4);
      const isLatch = stage === 4 && latchedInStage4;
      const isLockedLatch = isLatch && !enOpen;

      // Droplet positions per stage
      const droplets = [];
      if (stage === 1) {
        droplets.push({ x: 185, y: 72, txt: `${inputs.a_in}`, ctrl: false });
        droplets.push({ x: 205, y: 126, txt: `${inputs.a_in}`, ctrl: false });
        droplets.push({ x: 195, y: 178, txt: `${inputs.b_in}`, ctrl: false });
        droplets.push({ x: 355, y: 292, txt: `${regs.acc_out}`, ctrl: false });
        droplets.push({ x: 320, y: 472, txt: `${inputs.in_valid}`, ctrl: true });
        droplets.push({ x: 320, y: 504, txt: `${inputs.in_last}`, ctrl: true });
      } else if (stage === 2) {
        droplets.push({ x: 460, y: 178, txt: `${c.prod}`, ctrl: false });
        droplets.push({ x: 554, y: 245, txt: `${c.acc_fb}`, ctrl: false });
      } else if (stage === 3) {
        droplets.push({ x: 782, y: 72, txt: `${inputs.a_in}`, ctrl: false });
        droplets.push({ x: 782, y: 178, txt: `${c.acc_next}`, ctrl: false });
        droplets.push({ x: 782, y: 388, txt: `${inputs.b_in}`, ctrl: false });
        droplets.push({ x: 782, y: 488, txt: `${c.last_fire}`, ctrl: true });
      } else if (stage === 4) {
        droplets.push({ x: 784, y: 300, txt: '↑CLK', ctrl: true });
        droplets.push({ x: 945, y: 72, txt: `${regs.a_out}`, ctrl: false });
        droplets.push({ x: 945, y: 178, txt: `${regs.acc_out}`, ctrl: false });
        droplets.push({ x: 945, y: 388, txt: `${regs.b_out}`, ctrl: false });
        droplets.push({ x: 945, y: 488, txt: `${regs.out_valid}`, ctrl: true });
      }

      return `
        <svg viewBox="0 0 1040 572" class="pemac-svg" role="img" aria-label="Sơ đồ ống dẫn nước RTL 4-DFF bên trong 1 khối pe_mac">
          <defs>
            <linearGradient id="pmBlueWater" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stop-color="#93C5FD" stop-opacity="0.9"/>
              <stop offset="100%" stop-color="#2563EB" stop-opacity="0.95"/>
            </linearGradient>
            <linearGradient id="pmCtrlWater" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stop-color="#FED7AA" stop-opacity="0.92"/>
              <stop offset="100%" stop-color="#EA580C" stop-opacity="0.95"/>
            </linearGradient>
          </defs>

          <!-- Data Glass Pipes (#3B82F6) -->
          ${glassPipe('M 46 72 H 804', 'data', bypassCls, `data-anim-stage="1" data-anim-val="${inputs.a_in}" data-anim-ctrl="0"`)}
          ${glassPipe('M 205 72 V 160 H 264', 'data', s1Act, `data-anim-stage="1" data-anim-val="${inputs.a_in}" data-anim-ctrl="0"`)}
          ${glassPipe('M 46 178 H 264', 'data', s1Act, `data-anim-stage="1" data-anim-val="${inputs.b_in}" data-anim-ctrl="0"`)}
          ${glassPipe('M 156 178 V 388 H 804', 'data', bypassCls, `data-anim-stage="1" data-anim-val="${inputs.b_in}" data-anim-ctrl="0"`)}
          ${glassPipe('M 308 178 H 532', 'data', s2Act, `data-anim-stage="2" data-anim-val="${c.prod}" data-anim-ctrl="0"`)}
          ${glassPipe('M 576 178 H 804', 'data', s3Act, `data-anim-stage="3" data-anim-val="${c.acc_next}" data-anim-ctrl="0"`)}
          <!-- Feedback acc_out -> MUX(0) -> Adder -->
          ${glassPipe('M 892 178 H 926 V 226 H 316 V 292 H 408', 'data', s1Act, `data-anim-stage="1" data-anim-val="${regs.acc_out}" data-anim-ctrl="0"`)}
          ${glassPipe('M 464 304 H 554 V 200', 'data', s2Act, `data-anim-stage="2" data-anim-val="${c.acc_fb}" data-anim-ctrl="0"`)}
          <!-- Outputs Q -->
          ${glassPipe('M 892 72 H 1004', 'data', isLatch ? 'pm-flow-active' : '', isLatch ? `data-anim-stage="4b" data-anim-val="${regs.a_out}" data-anim-ctrl="0"` : '')}
          ${glassPipe('M 892 178 H 1004', 'data', isLatch ? 'pm-flow-active' : '', isLatch ? `data-anim-stage="4b" data-anim-val="${regs.acc_out}" data-anim-ctrl="0"` : '')}
          ${glassPipe('M 892 388 H 1004', 'data', isLatch ? 'pm-flow-active' : '', isLatch ? `data-anim-stage="4b" data-anim-val="${regs.b_out}" data-anim-ctrl="0"` : '')}

          <!-- Control Glass Pipes (#EA580C) -->
          ${glassPipe('M 46 472 H 414', 'ctrl', s1Act, `data-anim-stage="1" data-anim-val="${inputs.in_valid}" data-anim-ctrl="1"`)}
          ${glassPipe('M 46 504 H 414', 'ctrl', s1Act, `data-anim-stage="1" data-anim-val="${inputs.in_last}" data-anim-ctrl="1"`)}
          ${glassPipe('M 468 488 H 804', 'ctrl', s3Act, `data-anim-stage="3" data-anim-val="${c.last_fire}" data-anim-ctrl="1"`)}
          ${glassPipe('M 892 488 H 1004', 'ctrl', isLatch ? 'pm-flow-active' : '', isLatch ? `data-anim-stage="4b" data-anim-val="${regs.out_valid}" data-anim-ctrl="1"` : '')}
          <!-- in_first -> MUX select -->
          <path d="M 270 354 H 436 V 324" class="pm-wire-ctrl-solid"/>
          <!-- in_valid -> EN bus (x=706, completely clear of clk x=784) -->
          <path d="M 270 472 V 426 H 706 V 92 H 804" class="pm-wire-en-dashed"/>
          <path d="M 706 198 H 804" class="pm-wire-en-dashed"/>
          <path d="M 706 408 H 804" class="pm-wire-en-dashed"/>
          <!-- Clock Spine (y=546, spine x=784, taps to bottom >clk of each tank at x=848) -->
          ${glassPipe('M 58 546 H 784 V 114 H 848 V 106', 'ctrl', s4Clk, (stage === 4 && !latchedInStage4) ? `data-anim-stage="4a" data-anim-val="↑CLK" data-anim-ctrl="1"` : '')}
          <path d="M 784 220 H 848 V 212" class="pm-clk-tap ${s4Clk}"/>
          <path d="M 784 430 H 848 V 422" class="pm-clk-tap ${s4Clk}"/>
          <path d="M 784 530 H 848 V 522" class="pm-clk-tap ${s4Clk}"/>

          <!-- Operators with Progressive-Reveal Math Badges -->
          <g transform="translate(286, 178)" class="${stage === 1 ? 'pm-op-glow' : ''}">
            <g ${revealAttr(1, '0.85')}>
              <rect x="-58" y="-52" width="116" height="24" rx="7" class="pm-math-pill"/>
              <text x="0" y="-36" text-anchor="middle" class="pm-math-txt">${inputs.a_in} × ${inputs.b_in} = ${c.prod}</text>
            </g>
            <circle r="22" class="pm-op-circle"/>
            <text x="0" y="7" text-anchor="middle" class="pm-op-sym">×</text>
          </g>

          <g transform="translate(554, 178)" class="${stage === 2 ? 'pm-op-glow' : ''}">
            <g ${revealAttr(2, '0.85')}>
              <rect x="-68" y="-52" width="136" height="24" rx="7" class="pm-math-pill"/>
              <text x="0" y="-36" text-anchor="middle" class="pm-math-txt">${c.acc_fb} + ${c.prod} = ${c.acc_next}</text>
            </g>
            <circle r="22" class="pm-op-circle"/>
            <text x="0" y="7" text-anchor="middle" class="pm-op-sym">+</text>
          </g>

          <!-- MUX 2:1 -->
          <g transform="translate(436, 304)" class="${stage === 1 ? 'pm-op-glow' : ''}">
            <g ${revealAttr(1, '0.85')}>
              <rect x="-54" y="-52" width="108" height="22" rx="7" class="pm-math-pill"/>
              <text x="0" y="-37" text-anchor="middle" class="pm-math-txt">sel=${inputs.in_first} → ${c.acc_fb}</text>
            </g>
            <polygon points="-28,-24 28,-14 28,14 -28,24" class="pm-mux-shape"/>
            <text x="-18" y="-9" class="pm-mux-pin">0</text>
            <text x="-18" y="15" class="pm-mux-pin">1</text>
            <text x="4" y="4" text-anchor="middle" class="pm-mux-lbl">MUX 2:1</text>
            <text x="-44" y="16" text-anchor="end" class="pm-const-zero">0</text>
          </g>

          <!-- AND Gate -->
          <g transform="translate(440, 488)" class="${stage === 1 ? 'pm-op-glow' : ''}">
            <g ${revealAttr(1, '0.85')}>
              <rect x="-56" y="-44" width="112" height="22" rx="7" class="pm-math-pill-ctrl"/>
              <text x="0" y="-29" text-anchor="middle" class="pm-math-txt-ctrl">${inputs.in_valid} &amp; ${inputs.in_last} = ${c.last_fire}</text>
            </g>
            <path d="M -26,-18 H 4 A 22,18 0 0,1 4,18 H -26 Z" class="pm-and-shape"/>
            <text x="-3" y="5" text-anchor="middle" class="pm-and-lbl">AND</text>
          </g>

          <!-- 4 Cylindrical Glass-Tank DFFs -->
          ${dffTank('DFF_A', 804, 40, regs.a_out, false, isWaitD, isLatch && enOpen, isLockedLatch)}
          ${dffTank('DFF_ACC', 804, 146, regs.acc_out, false, isWaitD, isLatch && enOpen, isLockedLatch)}
          ${dffTank('DFF_B', 804, 356, regs.b_out, false, isWaitD, isLatch && enOpen, isLockedLatch)}
          ${dffTank('DFF_VALID', 804, 456, regs.out_valid, true, isWaitD, isLatch, false)}

          <!-- 3 Mechanical Handwheel EN Valves (DFF_VALID has NO EN!) -->
          ${valveIcon(746, 92, enOpen)}
          ${valveIcon(746, 198, enOpen)}
          ${valveIcon(746, 408, enOpen)}

          <!-- Live Value Pills (with progressive reveal for downstream stages!) -->
          ${[
            [116, 72, `a_in = ${inputs.a_in}`, false, 0, 0],
            [116, 178, `b_in = ${inputs.b_in}`, false, 0, 0],
            [420, 178, `prod = ${c.prod}`, false, 2, 0.35],
            [670, 178, `acc_next = ${c.acc_next}`, false, 3, 0.35],
            [640, 226, `acc_reg = ${regs.acc_out}`, false, 0, 0],
            [554, 252, `acc_fb = ${c.acc_fb}`, false, 2, 0.35],
            [600, 388, `b_in = ${inputs.b_in}`, false, 0, 0],
            [332, 354, `in_first = ${inputs.in_first}`, true, 0, 0],
            [190, 472, `in_valid = ${inputs.in_valid}`, true, 0, 0],
            [190, 504, `in_last = ${inputs.in_last}`, true, 0, 0],
            [600, 488, `last_fire = ${c.last_fire}`, true, 3, 0.35],
            [952, 72, `a_out = ${regs.a_out}`, false, 0, 0],
            [952, 178, `acc_out = ${regs.acc_out}`, false, 0, 0],
            [952, 388, `b_out = ${regs.b_out}`, false, 0, 0],
            [952, 488, `out_valid = ${regs.out_valid}`, true, 0, 0]
          ].map(([x, y, txt, isCtrl, rStg, rAt]) => `
            <g transform="translate(${x}, ${y})">
              <g ${rStg ? revealAttr(rStg, rAt) : ''}>
                <rect x="-54" y="-11" width="108" height="22" rx="11" class="${isCtrl ? 'pm-tag-ctrl' : 'pm-tag-data'}"/>
                <text x="0" y="4" text-anchor="middle" class="${isCtrl ? 'pm-tag-txt-ctrl' : 'pm-tag-txt-data'}">${txt}</text>
              </g>
            </g>
          `).join('')}

          <!-- Static Parked Droplets at DFF_A / DFF_B during Stages 2 & 3 -->
          ${holdBypass ? `
            <g class="pm-droplet" transform="translate(792, 72)">
              <circle r="13" fill="#1D4ED8" stroke="#FFFFFF" stroke-width="2"/>
              <text x="0" y="4" text-anchor="middle" fill="#FFFFFF" font-family="var(--font-mono)" font-size="10" font-weight="800">${inputs.a_in}</text>
            </g>
            <g class="pm-droplet" transform="translate(792, 388)">
              <circle r="13" fill="#1D4ED8" stroke="#FFFFFF" stroke-width="2"/>
              <text x="0" y="4" text-anchor="middle" fill="#FFFFFF" font-family="var(--font-mono)" font-size="10" font-weight="800">${inputs.b_in}</text>
            </g>
          ` : ''}
          <!-- Animated Traveling Droplets (driven by requestAnimationFrame) -->
          <g id="pm-raf-droplets"></g>

          <text x="18" y="550" class="pm-clk-lbl">clk</text>
        </svg>
      `;
    }

    function renderSystolicSvg() {
      const s = SYSTOLIC_STEPS[sysCycleIdx];
      const prev = SYSTOLIC_STEPS[Math.max(0, sysCycleIdx - 1)];
      const disp = (sysStage === 1 || sysStage === 2) ? prev : s;
      const flowCls = sysStage === 1 ? 'pm-flow-active' : '';
      const tiles = [
        { id: 'PE00', x: 195, y: 66, d: disp.pe.p00, c: 'c00' },
        { id: 'PE01', x: 540, y: 66, d: disp.pe.p01, c: 'c01' },
        { id: 'PE10', x: 195, y: 246, d: disp.pe.p10, c: 'c10' },
        { id: 'PE11', x: 540, y: 246, d: disp.pe.p11, c: 'c11' }
      ];
      return `
        <svg viewBox="0 0 960 415" class="pemac-svg" role="img" aria-label="Mảng Systolic Array 2x2 nhân ma trận tái sử dụng a_out và b_out">
          <!-- Horizontal A Glass Pipes -->
          ${glassPipe('M 35 125 H 195', 'data', flowCls, `data-anim-stage="1" data-anim-val="${s.a00}" data-anim-ctrl="0"`)}
          ${glassPipe('M 390 125 H 540', 'data', flowCls, `data-anim-stage="1" data-anim-val="${disp.pe.p00.a}" data-anim-ctrl="0"`)}
          ${glassPipe('M 35 305 H 195', 'data', flowCls, `data-anim-stage="1" data-anim-val="${s.a10_raw}" data-anim-ctrl="0"`)}
          ${glassPipe('M 390 305 H 540', 'data', flowCls, `data-anim-stage="1" data-anim-val="${disp.pe.p10.a}" data-anim-ctrl="0"`)}
          <!-- Vertical B Glass Pipes -->
          ${glassPipe('M 292 24 V 66', 'data', flowCls, `data-anim-stage="1" data-anim-val="${s.b00}" data-anim-ctrl="0"`)}
          ${glassPipe('M 292 186 V 246', 'data', flowCls, `data-anim-stage="1" data-anim-val="${disp.pe.p00.b}" data-anim-ctrl="0"`)}
          ${glassPipe('M 637 24 V 66', 'data', flowCls, `data-anim-stage="1" data-anim-val="${s.b01_raw}" data-anim-ctrl="0"`)}
          ${glassPipe('M 637 186 V 246', 'data', flowCls, `data-anim-stage="1" data-anim-val="${disp.pe.p01.b}" data-anim-ctrl="0"`)}

          <!-- Skew FFs -->
          <rect x="78" y="286" width="68" height="38" rx="7" class="pm-skew-box"/>
          <text x="112" y="309" text-anchor="middle" class="pm-skew-txt">Skew FF</text>
          <rect x="588" y="14" width="98" height="24" rx="7" class="pm-skew-box"/>
          <text x="637" y="30" text-anchor="middle" class="pm-skew-txt">Skew FF (1 clk)</text>

          ${tiles.map((t) => `
            <g transform="translate(${t.x}, ${t.y})">
              <rect x="0" y="0" width="195" height="120" rx="11" class="pm-sys-tile ${t.d.ov ? 'is-done' : ''} ${sysStage === 3 ? 'is-latch' : ''}"/>
              <text x="12" y="22" class="pm-sys-name">${t.id} (${t.c})</text>
              <rect x="135" y="8" width="50" height="18" rx="9" fill="${t.d.ov ? '#DCFCE7' : '#F1F5F9'}" stroke="${t.d.ov ? '#16A34A' : '#CBD5E1'}"/>
              <text x="160" y="21" text-anchor="middle" font-size="10" font-weight="700" fill="${t.d.ov ? '#15803D' : '#64748B'}">${t.d.ov ? 'VALID' : 'RUN'}</text>
              <text x="97" y="66" text-anchor="middle" class="pm-sys-acc">${t.d.acc}</text>
              <text x="97" y="86" text-anchor="middle" class="pm-sys-sub">a_out=${t.d.a} · b_out=${t.d.b}</text>
              <text x="97" y="104" text-anchor="middle" class="pm-sys-sub2">${t.id === 'PE11' ? 'Tái sử dụng 100% từ PE10 &amp; PE01' : 'Chuyền tay 1 clk'}</text>
            </g>
          `).join('')}

          <!-- Live Handoff Pills -->
          ${[
            [95, 125, `A[0,*]=${s.a00}`],
            [465, 125, `a_out=${disp.pe.p00.a}`],
            [465, 305, `a_out=${disp.pe.p10.a}`],
            [292, 42, `B[*,0]=${s.b00}`],
            [292, 216, `b_out=${disp.pe.p00.b}`],
            [637, 216, `b_out=${disp.pe.p01.b}`]
          ].map(([x, y, txt]) => `
            <g transform="translate(${x}, ${y})">
              <rect x="-46" y="-11" width="92" height="22" rx="11" class="pm-tag-data"/>
              <text x="0" y="4" text-anchor="middle" class="pm-tag-txt-data">${txt}</text>
            </g>
          `).join('')}

          <!-- Output Matrix C = A x B -->
          <g transform="translate(775, 108)">
            <rect x="0" y="0" width="155" height="200" rx="11" fill="#F8FAFC" stroke="#CBD5E1"/>
            <text x="77" y="25" text-anchor="middle" class="pm-sys-name">C = A × B</text>
            <text x="77" y="47" text-anchor="middle" class="pm-sys-sub">[[1,2],[3,4]] × [[5,6],[7,8]]</text>
            <text x="44" y="98" text-anchor="middle" class="pm-mat-cell">${disp.pe.p00.acc}</text>
            <text x="110" y="98" text-anchor="middle" class="pm-mat-cell">${disp.pe.p01.acc}</text>
            <text x="44" y="150" text-anchor="middle" class="pm-mat-cell">${disp.pe.p10.acc}</text>
            <text x="110" y="150" text-anchor="middle" class="pm-mat-cell">${disp.pe.p11.acc}</text>
            <text x="77" y="182" text-anchor="middle" class="pm-sys-sub2">Kỳ vọng: [19,22; 43,50]</text>
          </g>
          <g id="pm-raf-droplets"></g>
        </svg>
      `;
    }

    // Real WaveDrom-style SVG waveform strip (11 signals, true 1-clk pipeline latency!)
    function renderWaveformSvg() {
      const lw = 104;
      if (activeTab === 'single') {
        const n = trace.length;
        const cw = 80;
        const w = lw + n * cw;
        const rh = 26;
        const topY = 22;
        const rowY = Array.from({ length: 11 }, (_, k) => topY + k * rh);
        const h = topY + 11 * rh + 6;

        const sqPath = (vals, yBase) => {
          const hi = yBase + 4, lo = yBase + 20;
          let d = `M ${lw} ${vals[0] ? hi : lo}`;
          for (let i = 0; i < n; i++) {
            const x0 = lw + i * cw, x1 = x0 + cw;
            const y = vals[i] ? hi : lo;
            if (i > 0 && (vals[i] ? 1 : 0) !== (vals[i - 1] ? 1 : 0)) d += ` V ${y}`;
            d += ` H ${x1}`;
          }
          return d;
        };

        let clkPath = `M ${lw} ${rowY[0] + 20}`;
        for (let i = 0; i < n; i++) {
          const x0 = lw + i * cw, xm = x0 + cw / 2, x1 = x0 + cw;
          clkPath += ` V ${rowY[0] + 4} H ${xm} V ${rowY[0] + 20} H ${x1}`;
        }

        const busRow = (yBase, getter, isOutValidHighlight = false) => trace.map((t, i) => {
          const x0 = lw + i * cw, x1 = x0 + cw;
          const y0 = yBase + 2, ym = yBase + 13, y1 = yBase + 24;
          const val = getter(t, i);
          const isX = val === 'x';
          const isHiOk = isOutValidHighlight && t.pre.out_valid === 1;
          const fill = isHiOk ? '#DCFCE7' : (isX ? '#F1F5F9' : (i === cycleIdx ? '#EFF6FF' : '#FFFFFF'));
          const stroke = isHiOk ? '#16A34A' : '#64748B';
          const txtCol = isHiOk ? '#15803D' : (isX ? '#94A3B8' : '#1D4ED8');
          return `
            <polygon points="${x0 + 4},${y0} ${x1 - 4},${y0} ${x1},${ym} ${x1 - 4},${y1} ${x0 + 4},${y1} ${x0},${ym}"
              fill="${fill}" stroke="${stroke}" stroke-width="1.2"/>
            <text x="${x0 + cw / 2}" y="${yBase + 17}" text-anchor="middle" class="pm-wd-bus-txt" style="fill:${txtCol}">${val}</text>
          `;
        }).join('');

        const hitCols = trace.map((_, i) => `
          <rect x="${lw + i * cw}" y="0" width="${cw}" height="${h}" fill="transparent" class="pm-wd-hit" data-cyc="${i}"/>
          <text x="${lw + i * cw + cw / 2}" y="15" text-anchor="middle" class="pm-wd-cyc ${i === cycleIdx ? 'is-act' : ''}">C${i}</text>
          <line x1="${lw + i * cw}" y1="0" x2="${lw + i * cw}" y2="${h}" stroke="#E2E8F0" stroke-width="1"/>
        `).join('');

        const rowDefs = [
          { lbl: 'clk', cls: '' },
          { lbl: 'rst_n', cls: 'is-ctrl' },
          { lbl: 'in_valid', cls: 'is-ctrl' },
          { lbl: 'in_first', cls: 'is-ctrl' },
          { lbl: 'in_last', cls: 'is-ctrl' },
          { lbl: 'a_in[7:0]', cls: 'is-data' },
          { lbl: 'b_in[7:0]', cls: 'is-data' },
          { lbl: 'acc_out[31:0]', cls: 'is-data' },
          { lbl: 'out_valid', cls: 'is-ok' },
          { lbl: 'a_out[7:0]', cls: 'is-data' },
          { lbl: 'b_out[7:0]', cls: 'is-data' }
        ];

        const actX = lw + cycleIdx * cw;
        return `
          <div class="pm-wd-wrap">
            <svg viewBox="0 0 ${w} ${h}" class="pm-wd-svg" role="img" aria-label="Đồ thị sóng WaveDrom 11 tín hiệu từ C0 đến C10">
              <rect x="${actX}" y="0" width="${cw}" height="${h}" fill="#FFF7ED"/>
              <line x1="${actX}" y1="0" x2="${actX + cw}" y2="0" stroke="#EA580C" stroke-width="3"/>
              ${rowY.map((y) => `<line x1="0" y1="${y}" x2="${w}" y2="${y}" stroke="#EDF1F5" stroke-width="1"/>`).join('')}
              ${hitCols}
              ${rowDefs.map((r, idx) => `<text x="10" y="${rowY[idx] + 17}" class="pm-wd-lbl ${r.cls}">${r.lbl}</text>`).join('')}
              <path d="${clkPath}" fill="none" stroke="#475569" stroke-width="1.6"/>
              <path d="${sqPath(trace.map((t) => t.rst_n), rowY[1])}" fill="none" stroke="#64748B" stroke-width="1.7"/>
              <path d="${sqPath(trace.map((t) => t.in_valid), rowY[2])}" fill="none" stroke="#EA580C" stroke-width="1.8"/>
              <path d="${sqPath(trace.map((t) => t.in_first), rowY[3])}" fill="none" stroke="#EA580C" stroke-width="1.8"/>
              <path d="${sqPath(trace.map((t) => t.in_last), rowY[4])}" fill="none" stroke="#EA580C" stroke-width="1.8"/>
              ${busRow(rowY[5], (t) => (t.in_valid ? t.a_in : 'x'))}
              ${busRow(rowY[6], (t) => (t.in_valid ? t.b_in : 'x'))}
              ${busRow(rowY[7], (t) => t.pre.acc_out, true)}
              <path d="${sqPath(trace.map((t) => t.pre.out_valid), rowY[8])}" fill="none" stroke="#16A34A" stroke-width="2"/>
              ${busRow(rowY[9], (t) => t.pre.a_out)}
              ${busRow(rowY[10], (t) => t.pre.b_out)}
              <line x1="${actX + cw / 2}" y1="20" x2="${actX + cw / 2}" y2="${h}" stroke="#EA580C" stroke-width="1.4" stroke-dasharray="3 2"/>
            </svg>
          </div>
        `;
      } else {
        const n = SYSTOLIC_STEPS.length;
        const cw = 158;
        const w = lw + n * cw;
        const h = 140;
        const keys = ['p00', 'p01', 'p10', 'p11'];
        const labels = ['PE00 (c00)', 'PE01 (c01)', 'PE10 (c10)', 'PE11 (c11)'];
        const rowY = [24, 52, 80, 108];
        const actX = lw + sysCycleIdx * cw;

        const busRows = keys.map((k, rIdx) => SYSTOLIC_STEPS.map((st, i) => {
          const x0 = lw + i * cw, x1 = x0 + cw;
          const y0 = rowY[rIdx] + 3, ym = rowY[rIdx] + 13, y1 = rowY[rIdx] + 23;
          const ov = st.pe[k].ov;
          return `
            <polygon points="${x0 + 5},${y0} ${x1 - 5},${y0} ${x1},${ym} ${x1 - 5},${y1} ${x0 + 5},${y1} ${x0},${ym}"
              fill="${ov ? '#DCFCE7' : (i === sysCycleIdx ? '#EFF6FF' : '#FFFFFF')}" stroke="${ov ? '#16A34A' : '#64748B'}" stroke-width="1.2"/>
            <text x="${x0 + cw / 2}" y="${rowY[rIdx] + 17}" text-anchor="middle" class="pm-wd-bus-txt" style="fill:${ov ? '#15803D' : '#1D4ED8'}">${st.pe[k].acc}${ov ? ' ✓' : ''}</text>
          `;
        }).join('')).join('');

        return `
          <div class="pm-wd-wrap">
            <svg viewBox="0 0 ${w} ${h}" class="pm-wd-svg" role="img" aria-label="Đồ thị sóng Systolic 2x2 từ C0 đến C4">
              <rect x="${actX}" y="0" width="${cw}" height="${h}" fill="#FFF7ED"/>
              <line x1="${actX}" y1="0" x2="${actX + cw}" y2="0" stroke="#EA580C" stroke-width="3"/>
              ${SYSTOLIC_STEPS.map((_, i) => `
                <rect x="${lw + i * cw}" y="0" width="${cw}" height="${h}" fill="transparent" class="pm-wd-hit" data-syscyc="${i}"/>
                <text x="${lw + i * cw + cw / 2}" y="16" text-anchor="middle" class="pm-wd-cyc ${i === sysCycleIdx ? 'is-act' : ''}">Cycle ${i}</text>
                <line x1="${lw + i * cw}" y1="0" x2="${lw + i * cw}" y2="${h}" stroke="#E2E8F0" stroke-width="1"/>
              `).join('')}
              ${labels.map((lb, rIdx) => `<text x="10" y="${rowY[rIdx] + 17}" class="pm-wd-lbl">${lb}</text>`).join('')}
              ${busRows}
            </svg>
          </div>
        `;
      }
    }

    function render() {
      const statusText = activeTab === 'single'
        ? `Cycle ${cycleIdx} / 10 · 50 MHz`
        : `Cycle ${sysCycleIdx} / 4 · Systolic 2×2`;

      root.innerHTML = `
        <div class="pemac-shell">
          <div class="pemac-header">
            <div class="pemac-brand-title">pe_mac · Interactive Water-Pipe RTL Visualizer</div>
            <div class="pemac-tabs" role="tablist">
              <button type="button" class="pemac-tab ${activeTab === 'single' ? 'active' : ''}" data-tab="single">1. Bên trong 1 PE (4-DFF)</button>
              <button type="button" class="pemac-tab ${activeTab === 'systolic' ? 'active' : ''}" data-tab="systolic">2. Mảng Systolic 2×2</button>
            </div>
            <div class="pemac-status-pill">${statusText}</div>
          </div>

          <div class="pemac-toolbar">
            <div class="pemac-ctrl-group">
              <button type="button" class="pemac-btn" id="pm-play-btn">${isPlaying ? '⏸ Pause' : '▶ Play'}</button>
              <button type="button" class="pemac-btn pemac-btn-primary" id="pm-step-btn">▶ Step +1 clk</button>
              <button type="button" class="pemac-btn" id="pm-reset-btn">↺ Reset</button>
              <div class="pemac-speed-pills" role="group" aria-label="Tốc độ mô phỏng">
                ${[0.5, 1, 2].map((sp) => `<button type="button" class="pemac-sp-btn ${speed === sp ? 'active' : ''}" data-sp="${sp}">${sp}x</button>`).join('')}
              </div>
            </div>
            ${activeTab === 'single' ? `
              <div class="pemac-inputs-bar">
                <button type="button" class="pemac-bit-btn ${inputs.in_valid ? 'on' : ''}" data-bit="in_valid">in_valid=${inputs.in_valid}</button>
                <button type="button" class="pemac-bit-btn ${inputs.in_first ? 'on' : ''}" data-bit="in_first">in_first=${inputs.in_first}</button>
                <button type="button" class="pemac-bit-btn ${inputs.in_last ? 'on' : ''}" data-bit="in_last">in_last=${inputs.in_last}</button>
                <label class="pemac-num-wrap">a_in=<input type="number" id="pm-a-in" min="-128" max="127" value="${inputs.a_in}"></label>
                <label class="pemac-num-wrap">b_in=<input type="number" id="pm-b-in" min="-128" max="127" value="${inputs.b_in}"></label>
              </div>
            ` : ''}
          </div>

          <div class="pemac-stage-banner">
            <span class="pemac-stage-dot ${stage > 0 || sysStage > 0 ? 'is-live' : ''}"></span>
            <span>${stageBannerText()}</span>
          </div>

          <div class="pemac-stage">
            ${activeTab === 'single' ? renderSingleSvg() : renderSystolicSvg()}
          </div>

          ${renderWaveformSvg()}
        </div>
      `;

      // Bind events
      root.querySelectorAll('.pemac-tab').forEach((btn) => {
        btn.addEventListener('click', () => {
          stopPlay();
          stage = 0;
          sysStage = 0;
          activeTab = btn.dataset.tab;
          render();
        });
      });

      root.querySelector('#pm-play-btn').addEventListener('click', togglePlay);
      root.querySelector('#pm-step-btn').addEventListener('click', () => {
        stopPlay();
        if (activeTab === 'single') startSingleStepAnimation(false);
        else startSysStepAnimation();
      });
      root.querySelector('#pm-reset-btn').addEventListener('click', () => {
        if (activeTab === 'single') jumpToCycle(0);
        else jumpToSysCycle(0);
      });

      root.querySelectorAll('.pemac-sp-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          speed = parseFloat(btn.dataset.sp);
          render();
        });
      });

      root.querySelectorAll('.pemac-bit-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          stopPlay();
          const k = btn.dataset.bit;
          inputs[k] = inputs[k] ? 0 : 1;
          inputs.rst_n = 1;
          inputs.label = 'Chế độ tự chỉnh tay';
          startSingleStepAnimation(true);
        });
      });

      const aInput = root.querySelector('#pm-a-in');
      const bInput = root.querySelector('#pm-b-in');
      if (aInput) {
        aInput.addEventListener('change', () => {
          stopPlay();
          inputs.a_in = Math.max(-128, Math.min(127, parseInt(aInput.value || '0', 10)));
          inputs.rst_n = 1;
          startSingleStepAnimation(true);
        });
      }
      if (bInput) {
        bInput.addEventListener('change', () => {
          stopPlay();
          inputs.b_in = Math.max(-128, Math.min(127, parseInt(bInput.value || '0', 10)));
          inputs.rst_n = 1;
          startSingleStepAnimation(true);
        });
      }

      root.querySelectorAll('.pm-wd-hit[data-cyc]').forEach((el) => {
        el.addEventListener('click', () => jumpToCycle(parseInt(el.dataset.cyc, 10)));
      });
      root.querySelectorAll('.pm-wd-hit[data-syscyc]').forEach((el) => {
        el.addEventListener('click', () => jumpToSysCycle(parseInt(el.dataset.syscyc, 10)));
      });

      if (activeTab === 'single' && stage > 0) {
        if (stage === 4) {
          if (!latchedInStage4) runStageRaf('4a', Math.round(stageDurationMs() * 0.65), 0.95);
          else runStageRaf('4b', Math.round(stageDurationMs() * 0.55), 0.85);
        } else {
          runStageRaf(stage, stageDurationMs());
        }
      } else if (activeTab === 'systolic' && sysStage === 1) {
        runStageRaf(1, stageDurationMs());
      }
    }

    render();
  }

  const WAVEDROM_SOURCES = {
    single: {
      title: 'pe_mac_timing.wavedrom.json (1 PE V3 4-DFF · Latency = 1 clk)',
      json: {
        signal: [
          ['CLK/RST', { name: 'clk', wave: 'p..........' }, { name: 'rst_n', wave: '01.........' }],
          {},
          [
            'INPUT',
            { name: 'in_valid', wave: '0.1.01...0.' },
            { name: 'in_first', wave: '0.10...10..' },
            { name: 'in_last', wave: '0.....10...' },
            { name: 'a_in[7:0]', wave: 'x.==x====x.', data: ['2', '-3', '4', '5', '1', '-2'] },
            { name: 'b_in[7:0]', wave: 'x.==x====x.', data: ['3', '2', '-1', '2', '7', '3'] }
          ],
          {},
          [
            'OUTPUT (DFF_ACC / VALID / SYSTOLIC)',
            { name: 'acc_out[31:0]', wave: '=..==.=34=.', data: ['0', '6', '0', '-4', '6', '7', '1'] },
            { name: 'out_valid', wave: '0......10..' },
            { name: 'a_out[7:0]', wave: '=..==.====.', data: ['0', '2', '-3', '4', '5', '1', '-2'] },
            { name: 'b_out[7:0]', wave: '=..==.====.', data: ['0', '3', '2', '-1', '2', '7', '3'] }
          ]
        ],
        head: { text: 'pe_mac V3 (PPA-Optimized 4-DFF, 1-Stage Pipeline, Latency = 1 clk)' },
        foot: { tock: 0 },
        config: { hscale: 2 }
      }
    },
    systolic: {
      title: 'systolic_2x2_reuse.wavedrom.json (Mảng Systolic 2×2 · Tái sử dụng a_out/b_out)',
      json: {
        signal: [
          { name: 'clk', wave: 'p....' },
          {},
          [
            'BRAM -> Mép Mảng (Skew 1 clk)',
            { name: 'A[0,*] -> PE00.a_in', wave: '==x..', data: ['1', '2'] },
            { name: 'B[*,0] -> PE00.b_in', wave: '==x..', data: ['5', '7'] },
            { name: 'A[1,*] -> PE10.a_in', wave: 'x==x.', data: ['3', '4'] },
            { name: 'B[*,1] -> PE01.b_in', wave: 'x==x.', data: ['6', '8'] }
          ],
          {},
          [
            'Tái sử dụng nội mảng (a_out / b_out)',
            { name: 'PE00.a_out -> PE01.a_in', wave: '=44..', data: ['0', '1', '2'] },
            { name: 'PE00.b_out -> PE10.b_in', wave: '=55..', data: ['0', '5', '7'] },
            { name: 'PE10.a_out -> PE11.a_in', wave: '=.44.', data: ['0', '3', '4'] },
            { name: 'PE01.b_out -> PE11.b_in', wave: '=.55.', data: ['0', '6', '8'] }
          ],
          {},
          [
            'Kết quả tích lũy C = A x B',
            { name: 'PE00.acc (c00)', wave: '==3..', data: ['0', '5', '19'] },
            { name: 'PE01.acc (c01)', wave: '=.=3.', data: ['0', '6', '22'] },
            { name: 'PE10.acc (c10)', wave: '=.=3.', data: ['0', '15', '43'] },
            { name: 'PE11.acc (c11)', wave: '=..=3', data: ['0', '18', '50'] }
          ]
        ],
        head: { text: 'Systolic Array 2x2: A=[[1,2],[3,4]] x B=[[5,6],[7,8]] -> Tái sử dụng a_out & b_out' },
        foot: { tock: 0 },
        config: { hscale: 2 }
      }
    }
  };

  function mountWaveDrom(root) {
    if (!root || root.dataset.wdInit === 'true') return;
    root.dataset.wdInit = 'true';
    let activeKey = 'single';

    function renderWdv() {
      const entry = WAVEDROM_SOURCES[activeKey];
      const jsonStr = JSON.stringify(entry.json, null, 2);
      root.innerHTML = `
        <div class="pemac-wdv-card">
          <div class="pemac-wdv-hdr">
            <div class="pemac-wdv-title">Giản đồ Timing WaveDrom Gốc (1 PE &amp; Mảng Systolic 2×2)</div>
            <div class="pemac-tabs" role="tablist">
              <button type="button" class="pemac-tab ${activeKey === 'single' ? 'active' : ''}" data-wdk="single">1. 1 PE (4-DFF)</button>
              <button type="button" class="pemac-tab ${activeKey === 'systolic' ? 'active' : ''}" data-wdk="systolic">2. Mảng Systolic 2×2</button>
            </div>
          </div>
          <div class="pemac-wdv-bar">
            <span class="pemac-wdv-file">${entry.title}</span>
            <div class="pemac-wdv-actions">
              <button type="button" class="pemac-btn" id="pm-wdv-zoom">🔍 Phóng to Lightbox</button>
              <button type="button" class="pemac-btn pemac-btn-primary" id="pm-wdv-copy">📋 Copy JSON</button>
              <a class="pemac-btn pemac-wdv-link" href="https://wavedrom.com/editor.html" target="_blank" rel="noopener noreferrer">Mở WaveDrom Editor ↗</a>
            </div>
          </div>
          <div class="pemac-wdv-stage" title="Nhấp để phóng to Lightbox">
            <div id="pm_wd_render_0"></div>
          </div>
          <details class="pemac-wdv-details">
            <summary>Xem / đối chiếu mã nguồn JSON gốc (${activeKey === 'single' ? 'pe_mac_timing.wavedrom.json' : 'systolic_2x2_reuse.wavedrom.json'})</summary>
            <pre class="pemac-wdv-pre"><code>${jsonStr.replace(/</g, '&lt;')}</code></pre>
          </details>
        </div>
      `;

      // Render crisp SVG via local WaveDrom library
      if (window.WaveDrom && typeof window.WaveDrom.RenderWaveForm === 'function') {
        try {
          window.WaveDrom.RenderWaveForm(0, JSON.parse(jsonStr), 'pm_wd_render_');
        } catch (err) {
          console.error('WaveDrom render error:', err);
        }
      }

      root.querySelectorAll('.pemac-tab[data-wdk]').forEach((btn) => {
        btn.addEventListener('click', () => {
          activeKey = btn.dataset.wdk;
          renderWdv();
        });
      });

      const stageEl = root.querySelector('.pemac-wdv-stage');
      const openZoom = () => {
        const svg = stageEl && stageEl.querySelector('svg');
        if (svg && window.WebReport && typeof window.WebReport.openSvgLightbox === 'function') {
          window.WebReport.openSvgLightbox(svg);
        }
      };
      if (stageEl) stageEl.addEventListener('click', openZoom);
      const zoomBtn = root.querySelector('#pm-wdv-zoom');
      if (zoomBtn) zoomBtn.addEventListener('click', openZoom);

      const copyBtn = root.querySelector('#pm-wdv-copy');
      if (copyBtn) {
        copyBtn.addEventListener('click', () => {
          navigator.clipboard.writeText(jsonStr).then(() => {
            copyBtn.textContent = '✓ Đã copy JSON';
            setTimeout(() => { copyBtn.textContent = '📋 Copy JSON'; }, 1800);
          }).catch(() => {});
        });
      }
    }

    renderWdv();
  }

  window.PeMacWaterSim = { mount, mountWaveDrom };
})();
