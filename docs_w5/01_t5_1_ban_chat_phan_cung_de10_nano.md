# Task T5.1 — Bản chất Phần cứng: Latency, Throughput, PE & Đánh đổi Area–Delay trên DE10-Nano

Thiết kế phần cứng FPGA không thể bắt đầu bằng việc viết mã RTL cảm tính. Trước khi xây dựng lưu đồ toàn tuyến *ImageHD* (Task T5.4), báo cáo này xác lập mối quan hệ định lượng giữa tần số xung thực tế ($f_{\text{clk}}$), ngưỡng chịu tải ($F_{\max}$), khoảng khởi tạo mẫu ($\text{II}$), cấu trúc phần tử xử lý (PE), bộ nhớ BRAM M10K và diện tích silicon trên chip Intel Cyclone V DE10-Nano (50 MHz), đối chiếu trực tiếp với lõi `top_kmeans.sv` (Tuần 3) cùng công trình *ImageHD* (USC 2024).

---

## 1. Phân biệt tần số xung thực tế ($f_{\text{clk}}$) với ngưỡng chịu tải ($F_{\max}$) và thí nghiệm Pipeline 4 tầng

Sai lầm phổ biến nhất khi mới đọc báo cáo tổng hợp mạch tĩnh (STA) là đồng nhất tần số tối đa do công cụ công bố ($F_{\max}$) với tần số mạch đang chạy thực tế trên bo mạch ($f_{\text{clk}}$). Hai đại lượng này thuộc hai bản chất vật lý tách biệt:

$$F_{\max} = \frac{1}{t_{\text{clk-q}} + t_{\text{comb,max}} + t_{\text{setup}}}, \qquad \text{Latency}_{\text{clk}} = N_{\text{cycles}} \times T_{\text{clk}}$$

| Đại lượng | Bản chất vật lý trên Silicon | Có đổi khi chèn thêm D-FF (Pipeline)? |
| :--- | :--- | :--- |
| **$f_{\text{clk}}$ *(System Clock)*** | **Xung thật đang cấp** vào chân `CLK` của toàn bộ thanh ghi từ bộ dao động thạch anh hoặc PLL ngoài (ví dụ **50 MHz**, $T_{\text{clk}} = 20\text{ ns}$ trên DE10-Nano). | **Không đổi.** Chèn thêm thanh ghi không tự tăng tần số dao động thạch anh (chỉ đổi khi lập trình lại PLL). |
| **$F_{\max}$ *(Max Frequency)*** | **Ngưỡng chịu tải tối đa** cho phép chạy kiểu 1 chu kỳ/mẫu mà không vi phạm *Setup Time* trên đường tổ hợp dài nhất giữa hai thanh ghi. | **Có tăng.** Cắt ngắn đường tổ hợp $t_{\text{comb,max}}$ giúp từng tầng chịu tải cao hơn, nâng trần $F_{\max}$. |

- **Thực chứng trên `top_kmeans.sv` (Tuần 3):** Kit DE10-Nano cấp xung cố định **50 MHz**; Quartus TimeQuest báo **$F_{\max} = 60.74\text{ MHz}$**. Các thanh ghi vẫn chạy đúng ở **50 MHz** ($f_{\text{clk}} \le F_{\max}$, dư **+10.74 MHz** biên dự trữ an toàn), chứ không tự động nhảy lên 60.74 MHz.
- **Phân biệt Latency và Critical Path:**
  - **Critical Path** là độ trễ của **1 tầng tổ hợp chậm nhất giữa 2 thanh ghi liền kề** (quyết định $F_{\max}$; trên `top_kmeans.sv` khoảng **16.5 ns**).
  - **Latency** là **tổng thời gian 1 mẫu $X_i$ đi từ ngõ vào tới khi $Y_i$ xuất hiện ở ngõ ra** (tính đủ pin-to-pin `FF_in.D -> FF_out.Q` cộng thêm $t_{\text{setup}}$ đầu vào và $t_{\text{clk-q}}$ đầu ra, với $t_{\text{FF}} \approx 0.5\text{ ns}$ trên Cyclone V). Ví dụ `distance_engine.sv` xử lý 1 mẫu 10.000-bit mất **79 chu kỳ × 20 ns = 1.58 µs**.

### 1.1. Thí nghiệm cắt khối tổ hợp 40 ns thành Pipeline 4 tầng (10 ns/tầng, chèn `Reg1..Reg3`)

Xét hai chế độ vận hành định lượng với tổng chi phí thanh ghi $t_{\text{FF}} = t_{\text{clk-q}} + t_{\text{setup}} = 0.5\text{ ns}$:

- **Chế độ A — Giữ nguyên xung cố định $f_{\text{clk}} = 50\text{ MHz}$ ($T_{\text{clk}} = 20\text{ ns}$):**
  - **Chưa Pipeline (2 FF, $F_{\max} = \frac{1}{40 + 0.5} = 24.69\text{ MHz} < 50\text{ MHz}$):** Không kịp tính trong 20 ns nên buộc phải khóa `en_in` / `en_out` chạy *Multicycle Path 3* (60 ns/mẫu). Kết quả: **$\text{II} = 3$**, **Throughput = 16.67 MS/s**, **Latency = 60.5 ns**.
  - **Pipeline 4 tầng (5 FF, $F_{\max} = \frac{1}{10 + 0.5} = 95.24\text{ MHz} > 50\text{ MHz}$):** Vẫn dùng đúng xung **50 MHz** đó, các thanh ghi `Reg1..Reg3` cho phép 4 mẫu chạy gối đầu song song. Kết quả: **$\text{II} = 1$**, **Throughput = 50.0 MS/s** (**tăng gấp 3× thông lượng ngay tại xung 50 MHz**), **Latency = 80.5 ns**.
- **Chế độ B — Chủ động cấu hình PLL lên sát trần $F_{\max}$ ($\text{II} = 1$):**
  - **Chưa Pipeline:** $f_{\text{clk}} = 24.69\text{ MHz}$, Throughput = 24.69 MS/s, Latency (`FF_in.D -> FF_out.Q`) **= 41.0 ns**.
  - **Pipeline 4 tầng:** $f_{\text{clk}} = 95.24\text{ MHz}$ (ngưỡng $F_{\max}$ tăng **3.86× < 4×** do chi phí $t_{\text{FF}}$), Latency (`FF0.D -> FF_out.Q`) **= 42.5 ns** (tăng đúng **$+3\,t_{\text{FF}} = +1.5\text{ ns}$**).
- **Quy luật cốt lõi:** Kỹ thuật Pipeline không tự đẩy xung $f_{\text{clk}}$ và không rút ngắn độ trễ của một mẫu đơn lẻ; nó đánh đổi thêm thanh ghi để nâng $F_{\max}$ và giảm $\text{II}$, từ đó nhân mạnh thông lượng.

![Hình 1. Giải phẫu mạch Pipeline 4 tầng ở f_clk = 50 MHz — Phân biệt f_clk vs F_max, Latency và Throughput](./figures/fig_t5_1_pipeline4_latency_explained.png)

### 1.2. Kiểm chứng dạng sóng chu kỳ (WaveDrom — cùng xung 50 MHz)

- **Dạng sóng (a) — Mạch chưa Pipeline (*Multicycle Path 3*, $\text{II} = 3$, 16.67 MS/s):** Khóa `en_in` giữ mẫu `X0` ổn định qua `T0..T2` (60 ns > 40.5 ns) để khối tổ hợp tính xong $f(X_0)$, chỉ bật `en_out` ở `T2` chốt `Y0` tại `T3` *(nguồn WaveDrom: `t5_1_timing_unpipelined_1clk.json`)*.

![Hình 2a. Giản đồ Timing WaveDrom — Mạch chưa Pipeline chạy Multicycle ở xung 50 MHz](./figures/t5_1_timing_unpipelined_1clk.png)

- **Dạng sóng (b) — Mạch Pipeline 4 tầng ($\text{II} = 1$, 50.0 MS/s):** Lần theo đường chéo `X0 (T0) -> S1:X0 (T1) -> S2:X0 (T2) -> S3:X0 (T3) -> Y0 (T4)` thấy độ trễ 4 chu kỳ (80 ns), nhưng ngõ ra `Y_out` giao đều kết quả mỗi 20 ns — **gấp 3× thông lượng trên cùng nguồn xung 50 MHz** *(nguồn WaveDrom: `t5_1_timing_pipelined_4clk.json`)*.

![Hình 2b. Giản đồ Timing WaveDrom — Mạch Pipeline 4 tầng đạt II = 1 ở xung 50 MHz](./figures/t5_1_timing_pipelined_4clk.png)

---

## 2. Chuẩn đo $\text{II}$ (Avalon-ST) và đối chiếu công thức Throughput với *ImageHD*

Trong giao thức bắt tay hai chiều Avalon-ST / AXI4-Stream (`readyLatency = 0`), dữ liệu chỉ được chốt tại sườn lên xung nhịp khi đồng thời thỏa mãn `valid && ready == 1`. Khoảng cách tại cửa vào xác định $\text{II}$ gốc, còn khoảng cách tại cửa ra xác định thông lượng thực tế của hệ thống:

$$\text{Throughput}_{\text{khối}} = \frac{P \times f_{\text{clk}}}{\text{II}}, \qquad \text{Throughput}_{\text{hệ thống (Batch-1)}} = \frac{1}{L_{\text{avg}}}$$

### 2.1. Quy tắc đo $\text{II}$ (Đầu vào vs. Đầu ra) và bắt tay hai chiều

- **Đo ở Đầu vào (`X0 -> X1` khi `in_valid && in_ready == 1`):** Cho biết sau bao nhiêu chu kỳ cửa vào sẵn sàng nhận một tác vụ mới — đây là định nghĩa gốc của **$\text{II}$ (*Initiation Interval*)**.
- **Đo ở Đầu ra (`Y0 -> Y1` khi `out_valid && out_ready == 1`):** Đo nhịp hệ thống bàn giao một kết quả hoàn chỉnh. Hai số đo chỉ trùng nhau ở mạch `1:1`; còn mạch `1 vào -> N ra` (như Upsampling) có Input $\text{II} = N$ dù đầu ra giao mỗi nhịp, và mạch `M vào -> 1 ra` (như `distance_engine.sv` nhận 79 word 128-bit để xuất 1 khoảng cách) có Input $\text{II} = 1$ nhưng Output Interval bằng 79 chu kỳ.
- **Cơ chế chống tràn ngược (*Backpressure*):** Nếu khối nhận kéo `out_ready = 0`, khối phát bắt buộc giữ nguyên dữ liệu ra và kéo `in_ready = 0` khi bộ đệm đầy để không mất mẫu. Chuẩn hóa Avalon-ST với `readyLatency = 0` trên DE10-Nano giúp toàn bộ IP tương thích trực tiếp với AXI4-Stream (`TVALID`, `TREADY`, `TDATA`).

| Cửa giao tiếp | Vai trò | Tín hiệu chuẩn (`readyLatency = 0`) | Ý nghĩa khi đo |
| :--- | :---: | :--- | :--- |
| **Input (Sink)** | Nhận mẫu $X$ | `in_valid` (vào), `in_ready` (ra) | Khoảng cách giữa 2 cạnh `in_valid && in_ready == 1` xác định **$\text{II}$ gốc**. |
| **Output (Source)** | Trả kết quả $Y$ | `out_valid` (ra), `out_ready` (vào) | Khoảng cách giữa 2 cạnh `out_valid && out_ready == 1` xác định **nhịp đầu ra / Throughput**. |

### 2.2. Chốt kiến trúc liên tầng Non-Overlapped Batch-1 cho hệ thống Radar DE10-Nano

Với cảm biến Radar FMCW 5.8 GHz của Đại học Glasgow (quét 1.000 chirp/s × 128 mẫu I/Q = 128 kS/s, tốc độ đẩy cửa sổ đặc trưng 512 chiều từ **10–20 FPS**), ba thông số kiến trúc giữ ba vai trò độc lập: Critical Path đảm bảo $f_{\text{clk}} \le F_{\max}$ để chạy **đúng**; Latency bảo đảm phản ứng **kịp thời** (< 200 ms khi té ngã); còn Throughput giúp xếp mạch **tiết kiệm tài nguyên** (mỗi khung 20 FPS ở 50 MHz có quỹ tới **2.500.000 chu kỳ**).

<div class="table-responsive">
<table class="dse-table">
<thead>
<tr>
<th>Phương án liên tầng (Grid512 DSP → HDC Encoder → K-Means / Adapt)</th>
<th>Thông lượng ước tính</th>
<th>Chi phí BRAM M10K</th>
<th>Phụ thuộc dữ liệu cụm</th>
<th>Quyết định kiến trúc</th>
</tr>
</thead>
<tbody>
<tr class="dse-win-row">
<td><strong>Trường hợp 1: Non-Overlapped Batch-1</strong> (Xử lý trọn khung $t$ mới nhận khung $t+1$; nội bộ từng tầng vẫn pipeline)</td>
<td><strong>~290 FPS</strong> (dư <strong>14.5×–29×</strong> thời gian thực)</td>
<td><strong>Tối thiểu</strong> (không cần đệm Ping-Pong liên tầng)</td>
<td><strong>Sạch tuyệt đối</strong> (không xung đột đọc/ghi tâm cụm)</td>
<td><strong>Chốt áp dụng</strong> ($\text{Throughput} = 1 / L_{\text{avg}}$)</td>
</tr>
<tr>
<td><strong>Trường hợp 2: Inter-Stage Ping-Pong</strong> (Ba tầng chạy gối đầu song song)</td>
<td>~390 FPS (chỉ tăng ~1.34× do tầng DSP chiếm &gt;72%)</td>
<td>Tốn thêm nhiều khối M10K nhân đôi bộ đệm</td>
<td>Phải kiểm soát hazard cập nhật tâm phức tạp</td>
<td>Loại bỏ (lãng phí BRAM)</td>
</tr>
</tbody>
</table>
</div>

### 2.3. Đối chiếu văn bản gốc Section VII-D và kiểm chứng cột Throughput tại Table VII của *ImageHD*

Kiểm tra toàn văn bài báo gốc *ImageHD* cho thấy mục *Section VII-D (Evaluation Metrics, trang 6)* chỉ định nghĩa bốn đại lượng đánh giá ở chế độ *batch size 1* (gồm độ chính xác phân cụm, độ trễ $L$, công suất $P$, và hiệu quả năng lượng $P \times L$) mà chưa nhắc tới từ khóa *Throughput*:

<figure class="literature-quote">
<blockquote>
“(ii) Latency (ms/img): average per-image end-to-end training latency during continual learning at batch size 1, including feature extraction, HDC encoding, cluster prototype update, and cluster merging. We use the integrated analyzer in the AMD Vitis Unified IDE v2024.2 toolchain for FPGA measurements and PyTorch’s built-in timing library for CPU/GPU measurements; (iii) Power (W): average device power during steady-state continual learning at batch size 1, including static and dynamic components... (iv) Energy Efficiency (mJ/img): average energy consumed per image during continual learning, computed as the product of measured power and per-image latency.”
</blockquote>
<figcaption>— Arockiaraj et al., <em>ImageHD</em> (University of Southern California, 2024), Section VII-D, trang 6.</figcaption>
</figure>

Sang tới *Table VII (trang 8)* — vị trí duy nhất xuất hiện cột **Throughput (img/s)** trong toàn bộ bài báo — phép kiểm chứng ngược trên cả ba tập dữ liệu xác nhận 100% con số công bố đều tuân theo quan hệ nghịch đảo $\text{Throughput} = 1000 / L_{\text{ms}}$ của chế độ *Non-Overlapped Batch-1*:

| Tập dữ liệu (Table VII) | Nền tảng thiết bị | Latency $L$ (ms) | Throughput công bố (img/s) | Kiểm chứng $1000 / L$ (img/s) | Năng lượng $P \times L$ |
| :--- | :---: | :---: | :---: | :---: | :---: |
| **CIFAR-10** | FPGA (ZCU104) | 0.27 | **3,703.70** | 1000 / 0.27 = 3,703.70 *(khớp 100%)* | 3.6 × 0.27 = 0.97 mJ/img |
| **CIFAR-10** | CPU (EPYC 7763) | 7.60 | **131.58** | 1000 / 7.60 = 131.58 *(khớp 100%)* | 33 × 7.60 = 250.80 mJ/img |
| **CIFAR-10** | GPU (RTX A4000) | 0.96 | **1,041.67** | 1000 / 0.96 = 1,041.67 *(khớp 100%)* | 78 × 0.96 = 74.88 mJ/img |
| **CIFAR-100** | FPGA (ZCU104) | 0.34 *(0.33718)* | **2,965.77** | 1000 / 0.33718 = 2,965.77 *(khớp 100%)* | 3.6 × 0.3372 = 1.21 mJ/img |
| **CORe50** | FPGA (ZCU104) | 0.48 *(0.4769)* | **2,097.05** | 1000 / 0.47686 = 2,097.05 *(khớp 100%)* | 3.7 × 0.4769 = 1.76 mJ/img |

Quy ước đo cho hệ thống Radar DE10-Nano đồng bộ hoàn toàn với chuẩn trên: $L_{\text{avg}}$ tính đủ chi phí gom cụm `kmeans_core` định kỳ phân bổ theo số khung, đồng thời báo cáo riêng độ trễ đỉnh tại khung kích hoạt gộp cụm.

---

## 3. Thiết kế xuống Silicon thật trên Cyclone V: PE nhân ma trận 4×4 INT8 và BRAM M10K

Khi ánh xạ phép nhân ma trận $\mathbf{C} = \mathbf{A} \times \mathbf{B}$ kích thước $4 \times 4$ (số nguyên có dấu INT8 trong miền $[-128, +127]$, gồm 64 phép nhân–cộng MAC) xuống Cyclone V ở xung 50 MHz, quy tắc mở rộng độ rộng bit quyết định tính đúng đắn số học trước khi xét tới tốc độ.

### 3.1. Khảo sát không gian thiết kế (DSE) cho PE nhân ma trận 4×4 INT8

- **Đầu bài ràng buộc:** Chạy cố định $f_{\text{clk}} = 50\text{ MHz}$ ($20\text{ ns}$); ngân sách tối đa 4 khối nhân cứng DSP; tối đa 2 cổng đọc BRAM ($\le 32\text{-bit}$/cổng); mục tiêu **Throughput $\ge 1.000.000$ ma trận/s ($\text{II} \le 50\text{ clk}$)** và **$F_{\max} \ge 50\text{ MHz}$**.
- **Quy tắc chống tràn số học (*Bit-Growth*):**
  - Một tích biên $(-128) \times (-128) = +16{,}384$ vượt quá trần biểu diễn của số có dấu 15-bit ($+16{,}383$), do đó ngõ ra bộ nhân bắt buộc dùng đủ **16-bit có dấu**.
  - Cộng dồn 4 tích cho một phần tử $c_{ij}$ đạt cực đại **$+65{,}536$**. Thanh ghi 17-bit có dấu chỉ biểu diễn tối đa $+65{,}535$ — **vượt đúng 1 đơn vị và gây lật bit dấu thành $-65{,}536$**. Thanh ghi tích lũy `acc` bắt buộc khai báo `logic signed [17:0]` (**18-bit**) theo công thức $16 + \lceil \log_2 4 \rceil = 18\text{ bit}$.
- **Mô hình định thời Cyclone V `-7` (Slow 85 °C):** $t_{\text{MUL}} = 3.0\text{ ns}$, $t_{\text{ADD}} = 1.8\text{ ns}$, $t_{\text{route}} = 2.0\text{ ns}$, $t_{\text{FF}} = 0.5\text{ ns}$, với $F_{\max} = 1 / T_{\text{crit}}$ tính trên đường găng của 1 tầng đơn lẻ.

<div class="table-responsive">
<table class="dse-table">
<thead>
<tr>
<th>Chỉ số ($f_{\text{clk}} = 50\text{ MHz}$, $T_{\text{clk}} = 20\text{ ns}$)</th>
<th>1 × Dot-4 PE (Bung theo $k$)</th>
<th>1 × Dot-2 PE (Gấp 2×)</th>
<th>2 × Scalar MAC PE (Bung theo $j$)</th>
</tr>
</thead>
<tbody>
<tr>
<td><strong>Số bộ nhân cứng DSP</strong></td>
<td>4 (kịch trần ngân sách)</td>
<td><strong>2</strong> (giảm 50%)</td>
<td><strong>2</strong> (giảm 50%)</td>
</tr>
<tr>
<td><strong>Bộ cộng &amp; Thanh ghi <code>acc</code></strong></td>
<td>3 ADD (cây 2 tầng), 0 <code>acc</code></td>
<td>2 ADD (2 tầng ở chu kỳ 2), 1 <code>acc</code> (18-bit)</td>
<td>2 ADD (1 tầng song song), 2 <code>acc</code> (18-bit)</td>
</tr>
<tr>
<td><strong>Đường găng $T_{\text{crit}} \rightarrow F_{\max}$</strong></td>
<td>9.1 ns → 109.9 MHz</td>
<td>9.1 ns → 109.9 MHz</td>
<td><strong>7.3 ns → 136.9 MHz</strong></td>
</tr>
<tr>
<td><strong>$\text{II}$ &amp; Throughput @ 50 MHz</strong></td>
<td>16 clk → <strong>3,125,000</strong> ma trận/s</td>
<td>32 clk → <strong>1,562,500</strong> ma trận/s</td>
<td>32 clk → <strong>1,562,500</strong> ma trận/s</td>
</tr>
<tr>
<td><strong>Độ trễ ra $c_{00}$ / Trọn ma trận</strong></td>
<td><strong>20 ns</strong> (1 clk) / <strong>320 ns</strong> (16 clk)</td>
<td>40 ns (2 clk) / 640 ns (32 clk)</td>
<td>80 ns (4 clk, ra 2 ô) / 640 ns (32 clk)</td>
</tr>
<tr>
<td><strong>Băng thông đọc BRAM / chu kỳ</strong></td>
<td>64 bit (4A + 4B, lưu B theo cột)</td>
<td>32 bit (2A + 2B, lưu B theo cột)</td>
<td><strong>24 bit</strong> (1A broadcast + 2B cùng hàng, không chuyển vị)</td>
</tr>
<tr class="dse-win-row">
<td><strong>Đánh giá nghiệm thu PPA</strong></td>
<td><strong>Đạt</strong> (Ưu tiên thông lượng tối đa)</td>
<td><strong>Đạt</strong> (Tiết kiệm DSP, ra $c_{00}$ sớm)</td>
<td><strong>Đạt tối ưu</strong> (Tiết kiệm DSP, dễ cấp BRAM nhất)</td>
</tr>
</tbody>
</table>
</div>

### 3.2. Giải phẫu 3 chế độ hoạt động của BRAM M10K trên Cyclone V (SP, SDP, TDP)

- **Giới hạn phần cứng 40 + 40 dây trên mỗi khối M10K:** Mỗi khối M10K (10,240 bit; Cyclone V DE10-Nano có 553 khối) sở hữu cố định **40 dây dữ liệu vào và 40 dây dữ liệu ra** (32 bit dữ liệu + 8 bit parity/ECC). Khi cần bus rộng 128-bit như trong `top_kmeans.sv`, trình tổng hợp Quartus tự động ghép song song nhiều khối M10K.
- **Lý do chế độ Single-Port (SP) không thể vừa đọc vừa ghi:** Mạng định tuyến nội bộ FPGA không dùng bus hai chiều `inout` nên đường `din` và `dout` tách riêng, nhưng chế độ SP chỉ mở **1 bus địa chỉ duy nhất (`addr[7:0]`)** với 1 bộ giải mã hàng — mỗi chu kỳ chỉ chọn được 1 ô nhớ.
- **Đối chiếu thực tế FPGA và ASIC:** Trên Cyclone V, mỗi khối M10K đã đúc sẵn hai bộ giải mã địa chỉ độc lập nên chế độ **Simple Dual-Port (SDP)** là cấu hình mặc định tối ưu cho mọi luồng đệm Streaming; ngược lại trên ASIC, bộ nhớ Single-Port (6T-SRAM) tiết kiệm từ **35% – 70%** diện tích silicon so với Dual-Port (8T-SRAM).

<div class="table-responsive">
<table class="dse-table">
<thead>
<tr>
<th>Chế độ vận hành 1 khối M10K</th>
<th>Cấu hình tối đa (10,240 bit)</th>
<th>Số bus địa chỉ</th>
<th>Thao tác đồng thời / chu kỳ</th>
<th>Ứng dụng chuẩn trên DE10-Nano</th>
</tr>
</thead>
<tbody>
<tr>
<td><strong>Single-Port (SP)</strong></td>
<td>256 × 40-bit <em>(chẵn 256 × 32)</em></td>
<td>1 (<code>addr[7:0]</code>)</td>
<td><strong>Đọc hoặc Ghi</strong> tại 1 địa chỉ</td>
<td>Bảng tra cứu hằng số, bộ nhớ làm việc tách pha</td>
</tr>
<tr class="dse-win-row">
<td><strong>Simple Dual-Port (SDP)</strong></td>
<td>256 × 40-bit <em>(chẵn 256 × 32)</em></td>
<td>2 (<code>wr_addr</code>, <code>rd_addr</code>)</td>
<td><strong>Đồng thời 1 Ghi + 1 Đọc</strong> (hỗ trợ 2 miền xung)</td>
<td><strong>FIFO, Ping-Pong Buffer, Window Buffer, Streaming DSP / K-Means (Mặc định)</strong></td>
</tr>
<tr>
<td><strong>True Dual-Port (TDP)</strong></td>
<td>512 × 20-bit <em>(chẵn 512 × 16)</em></td>
<td>2 (<code>addr_a</code>, <code>addr_b</code>)</td>
<td><strong>Đồng thời 2 thao tác bất kỳ</strong> (2R / 2W / 1R+1W)</td>
<td>Hai nhánh PE đọc song song hai địa chỉ độc lập</td>
</tr>
</tbody>
</table>
</div>

![Hình 3. So sánh cấu trúc Single-Port (SP) và Simple Dual-Port (SDP) trên một khối BRAM M10K (256 × 40-bit)](./figures/fig_t5_1_bram_sp_vs_sdp.png)

![Hình 4. Cấu trúc chế độ True Dual-Port (TDP) trên một khối BRAM M10K Cyclone V (512 × 20-bit)](./figures/fig_t5_1_bram_tdp.png)

---

## 4. Đánh đổi Area–Delay cho biểu thức $h = a + b + 5$ và quy trình Sign-Off hệ thống lớn

Khảo sát ba phương án mạch cho biểu thức số nguyên 16-bit $h = a + b + 5$ ($t_{\text{ADD}} = 1.8\text{ ns}$, $t_{\text{MUX}} = 0.6\text{ ns}$, $t_{\text{FF}} = 0.5\text{ ns}$) ở xung cố định 50 MHz minh họa rõ ranh giới khi nào kỹ thuật chia sẻ tài nguyên phản tác dụng.

### 4.1. Đối chiếu định lượng 3 phương án kiến trúc cho $h = a + b + 5$

![Hình 5. Sơ đồ mạch ba phương án kiến trúc cho h = a + b + 5 trên Cyclone V](./figures/fig_t5_1_h_ab5_3_architectures.png)

<div class="table-responsive">
<table class="dse-table">
<thead>
<tr>
<th>Phương án kiến trúc</th>
<th>Tài nguyên tiêu thụ (Area)</th>
<th>Đường găng $T_{\text{crit}} \rightarrow F_{\max}$</th>
<th>Độ trễ (@ 50 MHz)</th>
<th>Thông lượng (@ 50 MHz / Trần)</th>
</tr>
</thead>
<tbody>
<tr class="dse-win-row">
<td><strong>1. Tổ hợp 1 chu kỳ</strong> (2 ADD nối tiếp)</td>
<td><strong>2 ADD</strong> <em>(nhỏ nhất thực tế trên Cyclone V)</em></td>
<td>4.1 ns → 243.9 MHz (dư gần 5×)</td>
<td><strong>1 clk (20 ns)</strong></td>
<td><strong>50.0 MS/s ($\text{II} = 1$, tối ưu nhất @ 50 MHz)</strong></td>
</tr>
<tr>
<td><strong>2. Pipeline 2 tầng</strong> (chèn <code>DFF_mid</code>)</td>
<td>2 ADD + 1 D-FF (17-bit)</td>
<td><strong>2.3 ns → 434.8 MHz</strong></td>
<td>2 clk (40 ns)</td>
<td>50.0 MS/s ($\text{II} = 1$, trần 434.8 MS/s)</td>
</tr>
<tr>
<td><strong>3. Resource Sharing</strong> (1 ADD + 2 MUX + <code>Reg_tmp</code> + FSM)</td>
<td>1 ADD + 2 MUX + Reg + FSM <em>(tốn ALM hơn)</em></td>
<td>2.9 ns → 344.8 MHz</td>
<td>2 clk (40 ns)</td>
<td>25.0 MS/s ($\text{II} = 2$, giảm 50% tốc độ)</td>
</tr>
</tbody>
</table>
</div>

- **Kết luận nghiệm thu thiết kế (*Design Sign-Off*):**
  - **Phương án 1 thắng tuyệt đối ở xung 50 MHz:** Diện tích nhỏ nhất (2 bộ cộng), độ trễ thấp nhất (20 ns), đạt trọn thông lượng 50.0 MS/s với biên tần số $F_{\max} = 243.9\text{ MHz}$ dư gần 5 lần.
  - **Phương án 2 (Pipeline 2 tầng)** giữ nguyên $\text{II} = 1$ và nâng trần chịu tải lên 434.8 MHz, chỉ cần thiết khi hệ thống chủ động đẩy PLL vượt quá 244 MHz.
  - **Cạm bẫy của Phương án 3 (Resource Sharing):** Dù nâng $F_{\max}$ lên 344.8 MHz nhưng bị khóa $\text{II} = 2$ làm mất 50% thông lượng (còn 25.0 MS/s), đồng thời phần cứng phụ trợ (`2 MUX + Reg_tmp + FSM`) tiêu tốn nhiều ALM hơn chính bộ cộng 16-bit tiết kiệm được. Chia sẻ tài nguyên chỉ hiệu quả khi khối tính toán thực sự đắt đỏ (bộ nhân DSP, khối FFT hoặc cây cộng Wallace Tree 128-bit).

### 4.2. Liên hệ quy trình thiết kế hệ thống vi mạch quy mô lớn

Trên các dự án FPGA và ASIC công nghiệp hàng triệu cổng logic, công việc chốt định thời và diện tích chính xác thuộc về công cụ **Quartus TimeQuest STA / Synopsys PrimeTime**. Phép phân tích định lượng trong Task T5.1 đóng vai trò nền tảng ở hai bước:

1. **Ước lượng ngân sách kiến trúc trước khi viết mã RTL (*Architectural Budgeting*):** Phân rã toàn hệ thống thành chuỗi các trạm ghép nối qua giao diện chuẩn Avalon-ST (`valid / ready`), trong đó mỗi trạm là mảng $P$ phần tử xử lý kết hợp BRAM (SP/SDP/TDP). Tính chuẩn 1 PE, nhân theo hệ số song song $P$ và lấy $\min(\text{Throughput})$ toàn tuyến giúp dự báo chính xác 85% – 95% hiệu năng, loại bỏ sớm các phương án tràn tài nguyên ngay trên giấy.
2. **Định hướng đóng định thời (*Timing Closure*) khi gặp vi phạm Slack âm:** Khi trình phân tích STA báo đường găng vượt chu kỳ xung nhịp, kỹ sư chẩn đoán đúng nguyên nhân vật lý để chọn giải pháp phù hợp — bẻ chuỗi cộng thành cây nhị phân cân bằng, chèn thanh ghi Pipeline giữ $\text{II} = 1$ hoặc khai báo Multicycle Path có kiểm soát, chuyển BRAM sang chế độ SDP và tránh lạm dụng Resource Sharing trên các phép toán đơn giản.
