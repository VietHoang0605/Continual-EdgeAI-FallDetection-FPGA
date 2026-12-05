# Task T5.1 — Bản chất Phần cứng: Latency, Throughput, PE & Đánh đổi Area–Delay trên DE10-Nano

> **Ngữ cảnh chặng Tuần 5 (Nối tiếp Radar Grid512 & `top_kmeans.sv`):** Tài liệu xác lập khung tính toán phần cứng chuẩn trước khi thiết kế lưu đồ toàn tuyến `ImageHD` (Task T5.4) và kiểm chứng trên FPGA Cyclone V DE10-Nano (`f_clk = 50 MHz`). Mọi phân tích đối chiếu trực tiếp với `top_kmeans.sv` (Tuần 3) và số liệu công bố trong `baibao.pdf` (`ImageHD`, Section VII-D, Table IV & Table VII).

---

## 1. Nhịp 1 — Phân biệt `f_clk` vs. `F_max`, `Latency` & Thí nghiệm `Pipeline 4 tầng`

Sai lầm phổ biến nhất khi mới đọc báo cáo tổng hợp FPGA là đồng nhất tần số tối đa mà công cụ STA báo (`F_max`) với tần số mạch đang chạy thực tế trên board (`f_clk`). Hai đại lượng này khác nhau hoàn toàn về bản chất vật lý:

| Đại lượng | Bản chất vật lý trên Silicon | Có đổi khi chèn thêm D-FF (`Pipeline`)? |
| :--- | :--- | :--- |
| **$f_{\text{clk}}$ *(System Clock)*** | **Xung thật đang cấp** vào chân `CLK` của toàn bộ thanh ghi từ thạch anh / `PLL` ngoài (ví dụ **50 MHz**, $T_{\text{clk}} = 20\text{ ns}$ trên DE10-Nano). | **Không đổi.** Chèn thêm FF không tự tăng tần số dao động thạch anh (chỉ đổi khi lập trình lại `PLL`). |
| **$F_{\max}$ *(Max Frequency)*** | **Ngưỡng chịu tải tối đa** cho phép chạy kiểu 1 chu kỳ/mẫu mà không vi phạm *Setup Time*: $$F_{\max} = \frac{1}{t_{\text{clk-q}} + t_{\text{comb,max}} + t_{\text{setup}}}$$ | **Có tăng.** Cắt ngắn đường tổ hợp $t_{\text{comb,max}}$ giúp từng tầng chịu tải cao hơn, nâng trần $F_{\max}$. |

- **Thực chứng ngay trên `top_kmeans.sv` (Tuần 3):** DE10-Nano cấp xung cố định **50 MHz**; Quartus TimeQuest báo **$F_{\max} = 60.74\text{ MHz}$**. Các thanh ghi vẫn chạy đúng **50 MHz** (`f_clk ≤ F_max`, dư **10.74 MHz** biên an toàn), chứ không tự chạy lên `60.74 MHz`.
- **`Latency` vs. `Critical Path`:**
  - **`Critical Path`** là độ trễ của **1 tầng tổ hợp chậm nhất giữa 2 FF liền kề** (quyết định `F_max`; trên `top_kmeans.sv` khoảng **16.5 ns**).
  - **`Latency`** là **tổng thời gian 1 mẫu `X_i` đi từ ngõ vào tới khi `Y_i` xuất hiện ở ngõ ra**: $\text{Latency}_{\text{clk}} = N_{\text{cycles}} \times T_{\text{clk}}$ (tính đủ pin-to-pin `FF_in.D → FF_out.Q` cộng thêm $t_{\text{setup}}$ đầu vào + $t_{\text{clk-q}}$ đầu ra, với $t_{\text{FF}} \approx 0.5\text{ ns}$ trên Cyclone V). Ví dụ `distance_engine.sv` xử lý 1 mẫu `10.000-bit` mất **79 chu kỳ × 20 ns = 1.58 µs**.

### Thí nghiệm cắt khối tổ hợp 40 ns thành `Pipeline 4 tầng` (10 ns/tầng, chèn `Reg1..Reg3`)

Xét 2 chế độ vận hành rõ ràng với $t_{\text{FF}} = t_{\text{clk-q}} + t_{\text{setup}} = 0.5\text{ ns}$:

- **Chế độ A — Giữ nguyên đúng xung cố định `f_clk = 50 MHz` (không đổi `CLK`):**
  - **Chưa Pipeline (2 FF, $F_{\max} = \frac{1}{40 + 0.5} = 24.69\text{ MHz} < 50\text{ MHz}$):** Không kịp tính trong 20 ns nên phải khóa `en_in` / `en_out` chạy **`Multicycle Path 3`** (60 ns/mẫu). Kết quả: **`II = 3`**, **`Throughput = 16.67 MS/s`**, **`Latency = 60.5 ns`**.
  - **`Pipeline 4 tầng` (5 FF, $F_{\max} = \frac{1}{10 + 0.5} = 95.24\text{ MHz} > 50\text{ MHz}$):** Vẫn dùng đúng xung **50 MHz** đó, `Reg1..Reg3` cho phép 4 mẫu chạy gối đầu song song. Kết quả: **`II = 1`**, **`Throughput = 50.0 MS/s`** (**gấp 3× thông lượng ngay tại 50 MHz**), **`Latency = 80.5 ns`**.
- **Chế độ B — Chủ động chỉnh `PLL` lên sát trần `F_max` (`II = 1`):**
  - **Chưa Pipeline:** $f_{\text{clk}} = 24.69\text{ MHz}$, `Throughput = 24.69 MS/s`, `Latency` (`FF_in.D → FF_out.Q`) **= 41.0 ns**.
  - **`Pipeline 4 tầng`:** $f_{\text{clk}} = 95.24\text{ MHz}$ (ngưỡng $F_{\max}$ tăng **3.86× < 4×** do dính $t_{\text{FF}}$), `Latency` (`FF0.D → FF_out.Q`) **= 42.5 ns** (tăng đúng **$+3\,t_{\text{FF}} = +1.5\text{ ns}$**).
- **Quy luật chốt:** `Pipeline` không tự đẩy xung `f_clk` và không rút ngắn `Latency` của 1 mẫu đơn lẻ; nó đổi thêm thanh ghi để nâng `F_max` và giảm `II`, từ đó nhân mạnh `Throughput`.

![Hình 1: Giải phẫu mạch Pipeline 4 tầng ở f_clk = 50 MHz — Phân biệt f_clk vs F_max, Latency & Throughput](./figures/fig_t5_1_pipeline4_latency_explained.png)

### Kiểm chứng dạng sóng chu kỳ (`WaveDrom` — cùng xung `clk = 50 MHz`)

- **Dạng sóng (a) — Chưa Pipeline (`Multicycle Path 3`, `II = 3`, `16.67 MS/s`):** Khóa `en_in` giữ `X0` ổn định qua `T0..T2` (60 ns > 40.5 ns) để khối tổ hợp `CL` tính xong `f(X0)`, chỉ bật `en_out` ở `T2` chốt `Y0` tại `T3` *(nguồn WaveDrom: `t5_1_timing_unpipelined_1clk.json`)*.

![Hình 2a: Giản đồ Timing WaveDrom — Mạch Chưa Pipeline Multicycle ở f_clk = 50 MHz](./figures/t5_1_timing_unpipelined_1clk.png)

- **Dạng sóng (b) — `Pipeline 4 tầng` (`II = 1`, `50.0 MS/s`):** Lần theo đường chéo `X0 (T0) → S1:X0 (T1) → S2:X0 (T2) → S3:X0 (T3) → Y0 (T4)` thấy `Latency = 4 clk` (80 ns), nhưng ngõ ra `Y_out` giao đều `Y0, Y1, Y2, Y3` mỗi 20 ns — **gấp 3× thông lượng trên cùng 1 đồng hồ 50 MHz** *(nguồn WaveDrom: `t5_1_timing_pipelined_4clk.json`)*.

![Hình 2b: Giản đồ Timing WaveDrom — Mạch Pipeline 4 tầng ở f_clk = 50 MHz](./figures/t5_1_timing_pipelined_4clk.png)

---

## 2. Nhịp 2 — Chuẩn đo `II` (`Avalon-ST`), Chốt `Throughput = 1 / L_avg` & Đối chiếu `ImageHD`

### 2.1. Quy tắc đo `II` (Đầu vào vs. Đầu ra) và bắt tay `valid / ready`

- **Đo ở Đầu vào (`X0 → X1` khi `in_valid && in_ready == 1`):** Cho biết sau bao nhiêu chu kỳ cửa vào sẵn sàng nhận **tác vụ mới** — đây là định nghĩa gốc của **`II` (*Initiation Interval*)**:
  $$\text{Throughput}_{\text{khối}} = \frac{P \times f_{\text{clk}}}{\text{II}}$$
- **Đo ở Đầu ra (`Y0 → Y1` khi `out_valid && out_ready == 1`):** Đo nhịp hệ thống bàn giao **1 kết quả hoàn chỉnh**. Hai số đo chỉ trùng nhau ở mạch `1:1`; còn mạch `1 vào → N ra` (như Upsampling) có `Input II = N` dù đầu ra ra mỗi nhịp, và mạch `M vào → 1 ra` (như `distance_engine` ăn 79 word 128-bit để ra 1 khoảng cách) có `Input II = 1` nhưng `Output Interval = 79`.
- **Luật giao dịch 2 chiều (`Avalon-ST` / `AXI4-Stream`):** Chỉ chốt dữ liệu tại cạnh lên `posedge clk` khi đồng thời **`valid && ready == 1`**. Nếu Sink kéo `out_ready = 0` (*backpressure*), Source bắt buộc giữ nguyên dữ liệu ra và kéo `in_ready = 0` khi bộ đệm đầy để không mất mẫu. Trên DE10-Nano, chuẩn hóa **`Avalon-ST` với `readyLatency = 0`** giúp mọi IP tương thích trực tiếp với `AXI4-Stream` (`TVALID` / `TREADY` / `TDATA`).

| Cửa giao tiếp | Vai trò | Tín hiệu chuẩn (`readyLatency = 0`) | Ý nghĩa khi đo |
| :--- | :---: | :--- | :--- |
| **Input (`Sink`)** | Nhận mẫu `X` | `in_valid` (vào), `in_ready` (ra) | Khoảng cách giữa 2 cạnh `in_valid && in_ready == 1` = **`II` gốc**. |
| **Output (`Source`)** | Trả kết quả `Y` | `out_valid` (ra), `out_ready` (vào) | Khoảng cách giữa 2 cạnh `out_valid && out_ready == 1` = **nhịp đầu ra / `Throughput`**. |

### 2.2. Chốt kiến trúc liên tầng `Non-Overlapped Batch-1` cho hệ thống Radar DE10-Nano

Trong dự án Radar FMCW 5.8 GHz (Glasgow quét 1.000 chirp/s × 128 mẫu I/Q = 128 kS/s, đẩy cửa sổ 512D ở **10–20 FPS**), phân vai 3 thông số kiến trúc như sau: Critical Path giữ $f_{\text{clk}} \le F_{\max}$ để chạy **đúng**; Latency bảo đảm phản ứng **kịp** (< 200 ms khi té ngã); còn Throughput giúp gấp mạch **vừa vặn** (mỗi khung 20 FPS tại 50 MHz có quỹ tới **2.500.000 chu kỳ**, tránh bung thừa tài nguyên).

<div class="table-responsive">
<table class="dse-table">
<thead>
<tr>
<th>Phương án liên tầng (Grid512 DSP → HDC Encoder → K-Means / Adapt)</th>
<th>Tốc độ ước tính</th>
<th>Chi phí BRAM M10K</th>
<th>Phụ thuộc dữ liệu cụm <code>C</code></th>
<th>Quyết định</th>
</tr>
</thead>
<tbody>
<tr class="dse-win-row">
<td><strong>Trường hợp 1: Non-Overlapped Batch-1</strong> (Xong <code>Frame t</code> mới nhận <code>Frame t+1</code>; bên trong từng tầng vẫn pipeline)</td>
<td><strong>~290 FPS</strong> (dư <strong>14.5×–29×</strong> so với 10–20 FPS)</td>
<td><strong>Tối thiểu</strong> (không cần Ping-Pong lớn giữa 3 tầng)</td>
<td><strong>Sạch tuyệt đối</strong> (không hazard cập nhật cụm)</td>
<td><strong>CHỐT ÁP DỤNG (<code>Throughput = 1 / L_avg</code>)</strong></td>
</tr>
<tr>
<td><strong>Trường hợp 2: Inter-Stage Ping-Pong</strong> (3 tầng chạy gối đầu song song)</td>
<td>~390 FPS (chỉ nhanh hơn ~1.34× vì DSP chiếm &gt;72%)</td>
<td>Tốn thêm nhiều khối M10K nhân đôi đệm giữa các tầng</td>
<td>Cần quản lý đọc/ghi xen kẽ phức tạp trên <code>C</code></td>
<td>Không chọn (lãng phí BRAM)</td>
</tr>
</tbody>
</table>
</div>

### 2.3. Đối chiếu `ImageHD` (`baibao.pdf`): Đo `Batch-1` (Section VII-D) & Kiểm chứng `Throughput` tại `TABLE VII`

Để bảo đảm so sánh `1-đối-1` công bằng với công trình gốc `ImageHD` (*Arockiaraj et al., USC — `baibao.pdf`*):

- **Trong Section VII-D (*Evaluation Metrics*, trang 6):** Bài báo chỉ định nghĩa `4` chỉ số (`ACC/Purity/NMI`, **`Latency` ở chế độ `batch size 1`**, `Power`, và **`Energy = Power × Latency`**) — đoạn văn bản này **chưa nhắc tới `Throughput`**:

> **Nguyên văn `ImageHD` — Section VII-D (`Evaluation Metrics`, trang 6):**
> *"(ii) Latency (ms/img): average per-image end-to-end training latency during continual learning at batch size 1, including feature extraction, HDC encoding, cluster prototype update, and cluster merging. We use the integrated analyzer in the AMD Vitis Unified IDE v2024.2 toolchain for FPGA measurements and PyTorch’s built-in timing library for CPU/GPU measurements; (iii) Power (W): average device power during steady-state continual learning at batch size 1, including static and dynamic components... (iv) Energy Efficiency (mJ/img): average energy consumed per image during continual learning, computed as the product of measured power and per-image latency."*

- **Trong `TABLE VII` (trang 8 — vị trí duy nhất có `Throughput`):** Bảng tổng hợp hiệu năng bổ sung cột **`Throughput (img/s)`**. Đối chiếu số liệu cả `3` tập dữ liệu xác nhận tác giả tính cột này bằng đúng **`1000 / Latency (ms)`** (tức $\text{Throughput} = 1 / L_{\text{avg}}$ nhờ kiến trúc chạy **`batch size 1`**, `Non-Overlapped`):

| Tập dữ liệu (`ImageHD Table VII`) | Nền tảng | `Latency` công bố (ms) | `Throughput` công bố (img/s) | Kiểm chứng `1000 / L` (img/s) | `Energy` công bố (`P × L`) |
| :--- | :---: | :---: | :---: | :---: | :---: |
| **CIFAR-10** | FPGA (ZCU104) | 0.27 | **3703.70** | `1000 / 0.27 = 3703.70` *(khớp 100%)* | `3.6 × 0.27 = 0.97 mJ/img` |
| **CIFAR-10** | CPU (EPYC 7763) | 7.60 | **131.58** | `1000 / 7.60 = 131.58` *(khớp 100%)* | `33 × 7.60 = 250.80 mJ/img` |
| **CIFAR-10** | GPU (RTX A4000) | 0.96 | **1041.67** | `1000 / 0.96 = 1041.67` *(khớp 100%)* | `78 × 0.96 = 74.88 mJ/img` |
| **CIFAR-100** | FPGA (ZCU104) | 0.34 *(0.33718)* | **2965.77** | `1000 / 0.33718 = 2965.77` *(khớp 100%)* | `3.6 × 0.3372 = 1.21 mJ/img` |
| **CORe50** | FPGA (ZCU104) | 0.48 *(`Table IV`: 0.4769)* | **2097.05** | `1000 / 0.47686 = 2097.05` *(khớp 100%)* | `3.7 × 0.4769 = 1.76 mJ/img` |

- **Quy ước đo cho Radar DE10-Nano:** $L_{\text{avg}}$ bắt buộc tính đủ chi phí `kmeans_core.sv` định kỳ chia đều theo số khung, và công bố kèm độ trễ đỉnh tại khung kích hoạt Merge.

---

## 3. Nhịp 3 — Thiết kế xuống Silicon thật trên Cyclone V (`PE 4×4` & `BRAM M10K`)

### 3.1. Thực chiến `PE` cho Nhân ma trận `4 × 4` (`INT8`, DE10-Nano `f_clk = 50 MHz`)

- **Đầu bài ràng buộc:** Tính $\mathbf{C} = \mathbf{A} \times \mathbf{B}$ kích thước `4 × 4` (`INT8` có dấu `[-128..+127]`, 64 phép MAC/ma trận); chạy cố định `f_clk = 50 MHz` (`20 ns`); ngân sách ≤ 4 khối `DSP`; tối đa 2 cổng đọc `BRAM ≤ 32-bit/cổng`; mục tiêu **`Throughput ≥ 1.000.000` ma trận/s (`II ≤ 50 clk`)** và **`F_max ≥ 50 MHz`**.
- **Bài học sống còn về chống tràn bit (*Bit-Growth*):**
  - Một tích biên `(-128) × (-128) = +16.384` đã vượt ngưỡng `15-bit` có dấu (`+16.383`) → tích nhân cần **16-bit có dấu**.
  - Cộng dồn 4 tích cho $c_{ij}$ đạt cực đại **`+65.536`**. Thanh ghi **17-bit có dấu** chỉ chứa tối đa `+65.535` — **tràn đúng 1 đơn vị và lật bit dấu thành `-65.536`**! Thanh ghi tích lũy `acc` và đầu ra bắt buộc tối thiểu **18-bit có dấu (`logic signed [17:0]`)** theo công thức $16 + \lceil \log_2 4 \rceil = 18\text{ bit}$.
- **Thông số Timing mô phỏng Cyclone V `-7` (`Slow 85 °C`):** $t_{\text{MUL}} = 3.0\text{ ns}$, $t_{\text{ADD}} = 1.8\text{ ns}$, $t_{\text{route}} = 2.0\text{ ns}$, $t_{\text{FF}} = 0.5\text{ ns}$. Khi chèn FF giữa `MUL` và `ADD`, bộ nhân `MUL` luôn chặn trần tốc độ (`~285–287 MHz`). Lưu ý tính **$F_{\max} = 1 / T_{\text{crit}}$** (từ 1 tầng đường găng `9.1 ns` / `7.3 ns`), **không** lấy `1 / Latency`.

<div class="table-responsive">
<table class="dse-table">
<thead>
<tr>
<th>Chỉ số (<code>f_clk = 50 MHz</code>, <code>T_clk = 20 ns</code>)</th>
<th><code>1 × Dot-4 PE</code> (Bung theo k)</th>
<th><code>1 × Dot-2 PE</code> (Gấp 2×)</th>
<th><code>2 × Scalar MAC PE</code> (Bung theo j)</th>
</tr>
</thead>
<tbody>
<tr>
<td><strong>Số <code>DSP</code> (bộ nhân cứng)</strong></td>
<td>4 (kịch trần)</td>
<td><strong>2</strong> (giảm 50%)</td>
<td><strong>2</strong> (giảm 50%)</td>
</tr>
<tr>
<td><strong>Bộ cộng &amp; Thanh ghi <code>acc</code></strong></td>
<td>3 ADD (cây 2 tầng), 0 <code>acc</code></td>
<td>2 ADD (2 tầng ở chu kỳ 2), 1 <code>acc</code> (18b)</td>
<td>2 ADD (1 tầng song song), 2 <code>acc</code> (18b)</td>
</tr>
<tr>
<td><strong><code>T_crit</code> → <code>F_max = 1 / T_crit</code></strong></td>
<td>9.1 ns → 109.9 MHz</td>
<td>9.1 ns → 109.9 MHz</td>
<td><strong>7.3 ns → 136.9 MHz</strong></td>
</tr>
<tr>
<td><strong><code>II</code> &amp; <code>Throughput</code> @ 50 MHz</strong></td>
<td>16 clk → <strong>3.125.000</strong> ma trận/s</td>
<td>32 clk → <strong>1.562.500</strong> ma trận/s</td>
<td>32 clk → <strong>1.562.500</strong> ma trận/s</td>
</tr>
<tr>
<td><strong><code>Latency</code> ra <code>c_00</code> / Trọn ma trận</strong> <em>(chưa tính BRAM)</em></td>
<td><strong>20 ns</strong> (1 clk) / <strong>320 ns</strong> (16 clk)</td>
<td>40 ns (2 clk) / 640 ns (32 clk)</td>
<td>80 ns (4 clk, ra 2 ô) / 640 ns (32 clk)</td>
</tr>
<tr>
<td><strong>Băng thông đọc <code>BRAM</code> / chu kỳ</strong></td>
<td>64 bit (4A + 4B, <strong>lưu B theo cột</strong>)</td>
<td>32 bit (2A + 2B, <strong>lưu B theo cột</strong>)</td>
<td><strong>24 bit</strong> (1A broadcast + 2B <strong>cùng hàng</strong>, không cần chuyển vị B)</td>
</tr>
<tr class="dse-win-row">
<td><strong>Đánh giá nghiệm thu (<code>PPA</code>)</strong></td>
<td><strong>PASS</strong> (Max-Throughput)</td>
<td><strong>PASS</strong> (Min-Area + <code>c_00</code> nhanh)</td>
<td><strong>PASS — Dễ cấp BRAM nhất</strong> (Min-Area, không chuyển vị)</td>
</tr>
</tbody>
</table>
</div>

### 3.2. Giải phẫu 3 chế độ `BRAM M10K` trên Cyclone V DE10-Nano (`SP`, `SDP`, `TDP`)

- **Giới hạn `40 + 40` dây đúc cứng trên silicon:** Mỗi khối `M10K` (`10.240` bit; DE10-Nano có `553` khối) sở hữu cố định **40 dây dữ liệu vào + 40 dây dữ liệu ra** (32 bit dữ liệu + 8 bit parity/ECC). Muốn bus `128-bit` như trong `top_kmeans.sv`, Quartus tự ghép song song nhiều khối `M10K`.
- **Vì sao `SP` có cả `din` và `dout` nhưng không vừa Đọc vừa Ghi được?** Bên trong FPGA không có bus `inout` 2 chiều nên dữ liệu vào/ra phải tách dây, nhưng chế độ **`SP` chỉ mở đúng 1 bus địa chỉ (`addr[7:0]`)** với 1 bộ giải mã hàng → mỗi chu kỳ chỉ chọn được 1 ô nhớ.
- **Đối chiếu FPGA vs. ASIC:** Trên Cyclone V, `M10K` đã đúc sẵn 2 bộ giải mã nên luồng *Streaming* (`FIFO`, `Ping-Pong`, `Window Buffer`, `DSP/K-Means`) chọn **`Simple Dual-Port (SDP)`** làm mặc định; còn trên **ASIC**, `Single-Port` (`6T-SRAM`) tiết kiệm tới **35% – 70%** diện tích silicon so với `Dual-Port` (`8T-SRAM`).

<div class="table-responsive">
<table class="dse-table">
<thead>
<tr>
<th>Chế độ <code>1</code> khối <code>M10K</code></th>
<th>Cấu hình tối đa (<code>10.240 bit</code>)</th>
<th>Số bus địa chỉ</th>
<th>Thao tác đồng thời / 1 chu kỳ <code>clk</code></th>
<th>Ứng dụng chuẩn trên DE10-Nano</th>
</tr>
</thead>
<tbody>
<tr>
<td><strong><code>Single-Port (SP)</code></strong></td>
<td>256 × 40-bit <em>(chẵn 256 × 32)</em></td>
<td>1 (<code>addr[7:0]</code>)</td>
<td><strong>Đọc HOẶC Ghi</strong> tại 1 địa chỉ</td>
<td>Bảng tra cứu, RAM làm việc tách pha</td>
</tr>
<tr class="dse-win-row">
<td><strong><code>Simple Dual-Port (SDP)</code></strong></td>
<td>256 × 40-bit <em>(chẵn 256 × 32)</em></td>
<td>2 (<code>wr_addr</code>, <code>rd_addr</code>)</td>
<td><strong>Đồng thời 1 Ghi (X) + 1 Đọc (Y)</strong> (hỗ trợ 2 clock)</td>
<td><strong>FIFO, Ping-Pong Buffer, Window Buffer, Streaming DSP / K-Means (Mặc định)</strong></td>
</tr>
<tr>
<td><strong><code>True Dual-Port (TDP)</code></strong></td>
<td>512 × 20-bit <em>(chẵn 512 × 16)</em></td>
<td>2 (<code>addr_a</code>, <code>addr_b</code>)</td>
<td><strong>Đồng thời 2 thao tác bất kỳ</strong> (2R / 2W / 1R+1W; ghép 2 khối nếu cần 32b)</td>
<td>2 nhánh <code>PE</code> đọc cùng lúc 2 địa chỉ độc lập</td>
</tr>
</tbody>
</table>
</div>

![Hình 3: So sánh Single-Port (SP) vs Simple Dual-Port (SDP) trên 1 khối BRAM M10K (256 × 40-bit)](./figures/fig_t5_1_bram_sp_vs_sdp.png)

![Hình 4: Chế độ True Dual-Port (TDP) trên 1 khối BRAM M10K Cyclone V (512 × 20-bit)](./figures/fig_t5_1_bram_tdp.png)

---

## 4. Nhịp 4 — Đánh đổi `Area–Delay` thực chiến (`h = a + b + 5`) & Quy trình Sign-Off Hệ thống lớn

### 4.1. So sánh 3 kiến trúc cho `h = a + b + 5` (`16-bit`, Cyclone V `-7`, `f_clk = 50 MHz`)

Với bộ thông số vật lý $t_{\text{ADD}} = 1.8\text{ ns}$, $t_{\text{MUX}} = 0.6\text{ ns}$, $t_{\text{FF}} = 0.5\text{ ns}$ trên xung cố định `50 MHz`:

![Hình 5: Sơ đồ mạch 3 phương án kiến trúc cho h = a + b + 5](./figures/fig_t5_1_h_ab5_3_architectures.png)

<div class="table-responsive">
<table class="dse-table">
<thead>
<tr>
<th>Phương án cho <code>h = a + b + 5</code></th>
<th>Tài nguyên (<code>Area</code>)</th>
<th>Đường tới hạn (<code>T_crit → F_max</code>)</th>
<th><code>Latency</code> (@ 50 MHz)</th>
<th><code>Throughput</code> (50 MHz / Trần)</th>
</tr>
</thead>
<tbody>
<tr class="dse-win-row">
<td><strong>1. Tổ hợp 1 chu kỳ</strong> (2 ADD nối tiếp)</td>
<td><strong>2 ADD</strong> <em>(nhỏ nhất thực tế trên Cyclone V)</em></td>
<td>4.1 ns → 243.9 MHz (dư gần 5×)</td>
<td><strong>1 clk = 20 ns</strong></td>
<td><strong><code>II = 1</code> → 50 MS/s</strong> (thắng tuyệt đối @ 50 MHz)</td>
</tr>
<tr>
<td><strong>2. <code>Pipeline 2 tầng</code></strong> (2 ADD + 1 <code>DFF_mid</code>)</td>
<td>2 ADD + 1 DFF (17b)</td>
<td><strong>2.3 ns → 434.8 MHz</strong></td>
<td>2 clk = 40 ns</td>
<td><strong><code>II = 1</code> → 50 MS/s</strong> (trần <strong>434.8 MS/s</strong>)</td>
</tr>
<tr>
<td><strong>3. <code>Resource Sharing</code></strong> (1 ADD + 2 MUX + <code>Reg_tmp</code> + FSM)</td>
<td>1 ADD + 2 MUX + 1 Reg + FSM <em>(lỗ ALM vì ADD quá rẻ)</em></td>
<td>2.9 ns → 344.8 MHz</td>
<td>2 clk = 40 ns</td>
<td><code>II = 2</code> → 25 MS/s (tụt 50%, trần 172.4 MS/s)</td>
</tr>
</tbody>
</table>
</div>

- **Kết luận định lượng (`Design Sign-Off`):**
  - **Phương án 1 thắng tuyệt đối ở `f_clk = 50 MHz`:** Diện tích nhỏ nhất (`2 ADD`), độ trễ thấp nhất (`20 ns`), đạt trọn `50 MS/s` với biên `F_max = 243.9 MHz` dư gần 5×.
  - **Phương án 2 (`Pipeline 2 tầng`)** giữ nguyên `II = 1` và nâng trần lên `434.8 MHz`, chỉ xứng đáng khi chủ động nâng `PLL > 244 MHz`.
  - **Bẫy của Phương án 3 (`Resource Sharing`):** Tuy `F_max` tăng lên `344.8 MHz` nhưng bị khóa **`II = 2`** khiến thông lượng tụt còn `25 MS/s`, đồng thời trả thêm `2 MUX + Reg_tmp + FSM` làm **lỗ cả diện tích lẫn tốc độ** đối với phép cộng `16-bit` rẻ tiền. `Resource Sharing` chỉ có ý nghĩa khi **`PE` thực sự đắt** (`DSP`, `FFT`, `Wallace Tree 128-bit`).

### 4.2. Liên hệ quy trình thiết kế hệ thống lớn (hàng triệu cổng logic)

Trên FPGA/ASIC công nghiệp, **không ai cộng tay từng nano-giây cho hàng triệu đường dây** — việc chốt Timing và Area chính xác thuộc về **Quartus TimeQuest STA / Synopsys PrimeTime**. Tuy vậy, phép tính tay trong T5.1 giữ vai trò xương sống ở `2` tầng kết hợp:

1. **Tính tay 15 phút để lọc kiến trúc (*Architectural Budgeting*):** Phân rã hệ thống thành các khối nối nhau qua **`Avalon-ST` (`valid / ready`)**, mỗi khối là mảng $P$ bản sao của **`1 PE` + `BRAM` (`SP/SDP/TDP`)**. Chỉ cần tính chuẩn 1 `PE`, nhân $P$ lần và lấy $\min(\text{Throughput})$ toàn chuỗi là dự báo đúng **85% – 95%** hiệu năng để loại bỏ ngay `90%` phương án tràn chip trước khi viết Verilog.
2. **Để STA chốt Timing & Đọc đúng bệnh khi sửa lỗi (*Timing Closure*):** Khi `TimeQuest` báo vi phạm (`Negative Slack`), kỹ sư chẩn đoán đúng gốc thay vì sửa mù — bẻ chuỗi cộng thành cây nhị phân, chèn `Pipeline` giữ `II = 1` hay áp `Multicycle Path`, chuyển `BRAM` sang `SDP` / broadcast, và tránh `Resource Sharing` cho phép toán nhỏ.
