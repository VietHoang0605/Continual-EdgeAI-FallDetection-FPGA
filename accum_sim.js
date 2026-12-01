/* ============================================================================
 * MÔ PHỎNG BỘ CỘNG TÍCH LŨY BIT (10.000 BIT: bit 0 ... bit 9999)
 * Minh họa trực quan phép cộng từng làn bit trong majority_accum_bank.sv
 * ============================================================================ */
(function () {
  const INDICES = [0, 1, 2, 3, 4, -1, 9995, 9996, 9997, 9998, 9999];
  const MAX_SAMPLES = 64;

  let sampleCount = 2;
  let sumVec = [2, 0, 1, 2, 1, 0, 1, 0, 2, 1, 2];
  let inVec = [1, 1, 0, 1, 0, 0, 1, 1, 0, 0, 1];
  let justCommitted = false;

  function render() {
    const root = document.getElementById('accum-vector-sim');
    if (!root) return;

    const nextCount = Math.min(sampleCount + 1, MAX_SAMPLES);
    const isFull = sampleCount >= MAX_SAMPLES;

    const headerCells = INDICES.map((bitIdx) => {
      if (bitIdx < 0) {
        return `<div class="avsim-cell avsim-ellipsis">•••</div>`;
      }
      return `<div class="avsim-cell avsim-idx">${bitIdx}</div>`;
    }).join('');

    const sumCells = INDICES.map((bitIdx, i) => {
      if (bitIdx < 0) {
        return `<div class="avsim-cell avsim-ellipsis">•••</div>`;
      }
      const flashCls = justCommitted && inVec[i] === 1 ? ' is-flashed' : '';
      return `<div class="avsim-cell avsim-sum-box${flashCls}">${sumVec[i]}</div>`;
    }).join('');

    const inCells = INDICES.map((bitIdx, i) => {
      if (bitIdx < 0) {
        return `<div class="avsim-cell avsim-ellipsis">•••</div>`;
      }
      const val = inVec[i];
      const oneCls = val === 1 ? ' is-one' : ' is-zero';
      return `<button type="button" class="avsim-cell avsim-in-btn${oneCls}" data-pos="${i}" title="Nhấn để đảo bit ${bitIdx} (0 ↔ 1)">${val}</button>`;
    }).join('');

    const outCells = INDICES.map((bitIdx, i) => {
      if (bitIdx < 0) {
        return `<div class="avsim-cell avsim-ellipsis">•••</div>`;
      }
      const nextVal = sumVec[i] + inVec[i];
      const incCls = inVec[i] === 1 ? ' is-inc' : '';
      const deltaBadge = inVec[i] === 1 ? `<span class="avsim-delta">+1</span>` : '';
      return `<div class="avsim-cell avsim-out-box${incCls}">${nextVal}${deltaBadge}</div>`;
    }).join('');

    root.innerHTML = `
      <div class="avsim-card">
        <div class="avsim-topbar">
          <div class="avsim-title">
            <span class="avsim-badge">MÔ PHỎNG BỘ CỘNG TÍCH LŨY BIT</span>
            <span class="avsim-range">Vector 10.000 bit (bit[0] … bit[9999])</span>
          </div>
          <div class="avsim-nk-pill">Đang lưu trong RAM: <strong>N<sub>k</sub> = ${sampleCount}</strong> / ${MAX_SAMPLES} mẫu</div>
        </div>

        <p style="font-size: 0.875rem; color: #526075; margin: 0 0 10px 0;">
          Minh họa ý niệm: rút gọn hiển thị 10/10.000 bit để quan sát phép cộng từng làn; phần cứng RTL <code>majority_accum_bank.sv</code> thực thi song song 128 làn 7-bit qua pipeline RMW 2 chu kỳ trên 79 word (128-bit)/mẫu.
        </p>

        <div class="avsim-grid-scroll">
          <div class="avsim-grid">
            <div class="avsim-row avsim-row-idx">
              <div class="avsim-label avsim-label-idx">Vị trí bit</div>
              ${headerCells}
            </div>

            <div class="avsim-row">
              <div class="avsim-label">Vector tổng <span class="avsim-nk-cur">(N<sub>k</sub>=${sampleCount})</span></div>
              ${sumCells}
            </div>

            <div class="avsim-row">
              <div class="avsim-label avsim-label-in"><span class="avsim-op">+</span> ${isFull ? 'Đã đủ 64 mẫu' : `Mẫu thứ ${nextCount}`}</div>
              ${inCells}
            </div>

            <div class="avsim-divider"></div>

            <div class="avsim-row">
              <div class="avsim-label avsim-label-out"><span class="avsim-op">=</span> Tổng mới <span class="avsim-nk-next">(N<sub>k</sub>=${isFull ? MAX_SAMPLES : nextCount})</span></div>
              ${outCells}
            </div>
          </div>
        </div>

        <div class="avsim-actions">
          <button type="button" class="avsim-btn avsim-btn-primary" id="avsim-btn-add" ${isFull ? 'disabled' : ''}>
            ${isFull ? 'Đã đạt tối đa 64 mẫu' : `+ Cộng mẫu thứ ${nextCount} vào tổng`}
          </button>
          <button type="button" class="avsim-btn" id="avsim-btn-rand">Đổi vector đầu vào</button>
          <button type="button" class="avsim-btn avsim-btn-clear" id="avsim-btn-clear">Clear về 0</button>
        </div>
      </div>
    `;

    justCommitted = false;

    root.querySelectorAll('.avsim-in-btn').forEach((btn) => {
      btn.onclick = () => {
        const idx = parseInt(btn.getAttribute('data-pos'), 10);
        inVec[idx] = inVec[idx] === 1 ? 0 : 1;
        render();
      };
    });

    const addBtn = root.querySelector('#avsim-btn-add');
    if (addBtn) {
      addBtn.onclick = () => {
        if (sampleCount >= MAX_SAMPLES) return;
        for (let i = 0; i < INDICES.length; i++) {
          if (INDICES[i] >= 0) {
            sumVec[i] += inVec[i];
          }
        }
        sampleCount += 1;
        justCommitted = true;
        render();
      };
    }

    const randBtn = root.querySelector('#avsim-btn-rand');
    if (randBtn) {
      randBtn.onclick = () => {
        for (let i = 0; i < INDICES.length; i++) {
          if (INDICES[i] >= 0) {
            inVec[i] = Math.random() < 0.5 ? 1 : 0;
          }
        }
        render();
      };
    }

    const clearBtn = root.querySelector('#avsim-btn-clear');
    if (clearBtn) {
      clearBtn.onclick = () => {
        sampleCount = 0;
        sumVec = sumVec.map(() => 0);
        render();
      };
    }
  }

  window.AccumVectorSim = {
    init: render
  };
})();
