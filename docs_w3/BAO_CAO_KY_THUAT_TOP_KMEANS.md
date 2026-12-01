# Báo Cáo Kỹ Thuật: Module `top_kmeans.sv` (Tích Hợp Top-Level & Lõi IP `kmeans_core`)

> [!NOTE]
> **Thông tin Kiểm chứng (Xác nhận từ ModelSim & Quartus Prime 20.1):**
> - **Tên tệp & Module RTL thực tế:** `top_kmeans.sv` (`module top_kmeans`, 456 dòng — đảm nhiệm vai trò Lõi IP `kmeans_core`, tích hợp 7 module RTL thành phần).
> - **Mô phỏng kiểm chứng RTL (`tb_kmeans_core.sv` & 6 Unit Testbenches):** **803 Unit Tests (6 module Datapath) + 38 Assertions (18 FSM + 20 Top-Level) PASS** · **24/24 Co-Sim Prototypes Bit-Exact (0 Errors, 0 Warnings)**.
> - **Tổng hợp & Fit toàn khối (Intel Cyclone V 5CSEBA6U23I7):** **2.487 ALMs (6%)**, **594 Registers (< 1%)**, **187 M10K (34%, 1.011.200 bits)**, **0 DSP**; $F_{\max}$ = **60.74 MHz** (Slow 1100mV 100°C, Slack +3.536 ns) / **57.92 MHz** (Slow 1100mV -40°C, Slack +2.735 ns).

---

## 1. Mô tả Chức năng Tầng Đỉnh `top_kmeans.sv`

<div class="module-datasheet-fn" data-teaser="Lõi IP top_kmeans.sv (kmeans_core) đóng gói kín 7 module RTL qua 19 cổng giao tiếp ngoài, chạy 50 MHz và 0 DSP.">
<p class="module-role-lead">Module <code>top_kmeans.sv</code> (vai trò Lõi IP <code>kmeans_core</code>) là tầng đỉnh tăng tốc phần cứng Binary K-Means độc lập, kết nối khép kín <code>u_kmeans_fsm</code> với 6 khối nhớ/datapath qua 19 cổng giao tiếp ngoài.</p>
<div class="module-spec-strip">
<div class="module-spec-cell"><span class="spec-k">Cấu trúc phân cấp</span><span class="spec-v">7 module con · 456 dòng</span></div>
<div class="module-spec-cell"><span class="spec-k">Giao tiếp ngoài</span><span class="spec-v">9 Input / 10 Output</span></div>
<div class="module-spec-cell"><span class="spec-k">Thông lượng nạp/xuất</span><span class="spec-v">1 word (128-bit)/clk</span></div>
<div class="module-spec-cell"><span class="spec-k">Fit &amp; Định thời STA</span><span class="spec-v">2.487 ALMs · 60.74 MHz · 0 DSP</span></div>
</div>
<div class="module-pipeline-steps">
<div class="pipeline-step-row"><span class="pipeline-step-num">01</span><div class="pipeline-step-content"><div class="pipeline-step-title">Nạp Burst DMA 64 mẫu</div><p class="pipeline-step-desc">Tiếp nhận tối đa 64 mẫu 10.000-bit (5.056 word (128-bit)) vào <code>u_sample_ram</code> với tốc độ 1 word (128-bit) mỗi chu kỳ qua kênh DMA/Host.</p></div></div>
<div class="pipeline-step-row"><span class="pipeline-step-num">02</span><div class="pipeline-step-content"><div class="pipeline-step-title">Phân cụm K = 4 không dùng DSP</div><p class="pipeline-step-desc">Khởi tạo 4 tâm tất định, lặp tối đa 10 vòng bằng cây XOR + Wallace và biểu quyết đa số trên đường dữ liệu 128-bit tới khi hội tụ.</p></div></div>
<div class="pipeline-step-row"><span class="pipeline-step-num">03</span><div class="pipeline-step-content"><div class="pipeline-step-title">Streaming AXI-Stream &amp; Ngắt IRQ</div><p class="pipeline-step-desc">Xuất tuần tự 316 word (128-bit) (4 tâm × 79 word (128-bit)) qua giao diện Valid/Ready kèm xung <code>done</code> và <code>irq_done</code> báo về CPU.</p></div></div>
</div>
<div class="module-guard-callout"><div class="guard-callout-title">Cơ chế Bảo vệ &amp; Ép 0 DSP</div><p class="guard-callout-body">Hỗ trợ giữ dữ liệu khi nhận backpressure (<code>proto_stream_ready</code> = 0) và gắn thuộc tính <code>AUTO_DSP_RECOGNITION OFF</code> ép Quartus ánh xạ toàn bộ phép tính sang ALM/LUT để bảo đảm <strong>0 khối DSP</strong>.</p></div>
</div>

---

## 2. Sơ đồ Khối Kiến trúc RTL Top-Level (`Pin-Box Schematic`)

Sơ đồ dưới đây chuẩn **Pin-to-Pin Top-Level RTL** (trái = Input, phải = Output; dây **xanh dương** = Data Bus kèm độ rộng `[N:0]`, dây **cam** = Control / Clock / Reset), đối chiếu 1-đối-1 với toàn bộ dây nối thực tế bên trong `top_kmeans.sv`:

![Sơ đồ khối RTL Top-Level Pin-Box module top_kmeans (kmeans_core)](./top_kmeans_pinbox.svg)

---

## 3. Bảng Giải thích Tín hiệu & Tham số

### 3.1. Các Cổng Giao Tiếp Ngoài (9 Input / 10 Output)

| Tên tín hiệu | Hướng | Độ rộng | Khối liên kết | Giải thích chức năng |
| :--- | :---: | :---: | :--- | :--- |
| `clk` | Input | 1 bit | 5 khối tuần tự | Xung nhịp đồng bộ toàn IP Core (50 MHz, chu kỳ 20 ns). |
| `rst_n` | Input | 1 bit | 5 khối tuần tự | Reset bất đồng bộ tích cực mức thấp (0); cách ly khỏi các mảng BRAM M10K. |
| `start` | Input | 1 bit | `u_kmeans_fsm` | Xung 1 chu kỳ kích hoạt một phiên phân cụm mới từ CPU / Host. |
| `num_samples` | Input | `[7:0]` | `u_kmeans_fsm` | Số mẫu thực tế cần gom cụm trong phiên (4..64). |
| `auto_reseed_en` | Input | 1 bit | `u_kmeans_fsm` | Chính sách xử lý cụm rỗng (1: nạp mẫu xa nhất; 0: giữ nguyên tâm cũ). |
| `sample_wr_en` | Input | 1 bit | `u_sample_ram` | Cho phép ghi word (128-bit) qua kênh nạp DMA/Host. |
| `sample_wr_addr` | Input | `[12:0]` | `u_sample_ram` | Địa chỉ ghi tuyến tính 1D (0..5055 hợp lệ) cấp thẳng vào `u_sample_ram`. |
| `sample_wr_data` | Input | `[127:0]` | `u_sample_ram` | Word (128-bit) dữ liệu mẫu nạp từ DMA/CPU SoC vào `u_sample_ram`. |
| `proto_stream_ready` | Input | 1 bit | `u_kmeans_fsm` | Tín hiệu sẵn sàng từ bên nhận trên kênh AXI-Stream (0: Backpressure tạm dừng truyền). |
| `busy` | Output | 1 bit | Từ `u_kmeans_fsm` | Cờ báo hiệu IP Core đang bận thực thi thuật toán hoặc đang xuất dòng tâm cụm. |
| `done` | Output | 1 bit | Từ `u_kmeans_fsm` | Xung 1 chu kỳ báo hoàn tất phiên gom cụm và xuất xong 316 word (128-bit). |
| `irq_done` | Output | 1 bit | Từ `u_kmeans_fsm` | Xung ngắt phần cứng 1 chu kỳ đồng pha `done` nối tới bộ điều khiển ngắt GIC/CPU. |
| `empty_cluster_flag` | Output | 1 bit | Từ `u_kmeans_fsm` | Cờ báo có cụm rỗng xuất hiện trong phiên chạy. |
| `iter_count` | Output | `[3:0]` | Từ `u_kmeans_fsm` | Số vòng lặp thực tế đã chạy (1..10) trước khi dừng. |
| `final_inertia` | Output | `[31:0]` | Từ `u_kmeans_fsm` | Tổng quán tính nội cụm (tổng khoảng cách Hamming cực tiểu) của vòng lặp cuối. |
| `proto_stream_valid` | Output | 1 bit | Từ `u_kmeans_fsm` | Cờ báo word (128-bit) đang xuất trên kênh AXI-Stream hợp lệ (Valid). |
| `proto_id` | Output | `[4:0]` | Từ `u_kmeans_fsm` | Mã định danh tâm cụm 5-bit (0..3) tương ứng word (128-bit) đang truyền ra ngoài. |
| `proto_word_idx` | Output | `[6:0]` | Từ `u_kmeans_fsm` | Chỉ số word (0..78) trong vector tâm cụm đang xuất ra ngoài. |
| `proto_word_data` | Output | `[127:0]` | Từ `u_kmeans_fsm` | Word (128-bit) tâm cụm đã hội tụ (ở Word 78 (128-bit), `[127:16]` luôn bằng 0). |

### 3.2. Tín hiệu Nội bộ, Phân hệ & Tham số Chính

| Nhóm | Tên | Độ rộng / Giá trị | Giải thích |
| :--- | :--- | :---: | :--- |
| 7 Module con | `u_sample_ram`, `u_centroid_ram`, `u_distance_engine`, `u_min_comparator`, `u_majority_accum_bank`, `u_majority_voter`, `u_kmeans_fsm` | 7 thực thể | Kết nối khép kín trong `top_kmeans.sv` (`AUTO_DSP_RECOGNITION OFF` giữ 0 DSP). |
| Kênh nội bộ A (5 dây) | `sample_rd_en`, `sample_rd_id`, `sample_rd_word_idx`, `sample_word`, `sample_rd_valid` | 1b..128b | Liên kết đọc mẫu từ `u_kmeans_fsm` $\leftrightarrow$ `u_sample_ram` và cấp `sample_word` tới `distance_engine` / `majority_accum_bank`. |
| Kênh nội bộ B (12 dây) | `centroid_bank_swap`, `centroid_wr_en`, `centroid_wr_cluster_id`, `centroid_wr_word_idx`, `centroid_wr_data`, `centroid_rd_en`, `centroid_rd_cluster_id`, `centroid_rd_word_idx`, `active_bank`, `centroid_word`, `standby_rd_data`, `centroid_rd_valid` | 1b..128b | Giao tiếp Ping-Pong giữa `u_kmeans_fsm` $\leftrightarrow$ `u_centroid_ram` và cấp `centroid_word` tới `distance_engine`. |
| Kênh nội bộ C (10 dây) | `dist_accum_en`, `dist_accum_clr`, `dist_is_last_word`, `total_dist`, `dist_0..dist_3`, `winner_id`, `min_dist` | 1b..16b | Đường dữ liệu tính khoảng cách Hamming và tìm cực tiểu giữa `u_kmeans_fsm` $\leftrightarrow$ `u_distance_engine` $\leftrightarrow$ `u_min_comparator`. |
| Kênh nội bộ D (14 dây) | `accum_clear_start`, `accum_clear_done`, `accum_en`, `accum_target_cluster_id`, `accum_word_idx`, `accum_read_en`, `accum_read_cluster_id`, `accum_read_valid`, `bit_counts_bus`, `cluster_sample_count`, `voter_is_last_word`, `new_centroid_word`, `new_centroid_valid`, `empty_cluster` | 1b..896b | Đường dữ liệu tích lũy và biểu quyết đa số giữa `u_kmeans_fsm` $\leftrightarrow$ `u_majority_accum_bank` $\leftrightarrow$ `u_majority_voter`. |
| Tham số chính (5) | `D_WIDTH` / `BUS_WIDTH` / `MAX_SAMPLES` / `K_CLUSTERS` / `MAX_ITER` | 10000 / 128 / 64 / 4 / 10 | Năm tham số kiến trúc lõi của hệ thống phân cụm nhị phân. |
| Tham số dẫn xuất (13 `parameter int`) | `N_WORDS` / `VALID_BITS_LAST` / `WORD_IDX_WIDTH` / `SAMPLE_ID_WIDTH` / `SAMPLE_ADDR_WIDTH` / `CLUSTER_ID_WIDTH` / `ITER_WIDTH` / `DIST_WIDTH` / `INERTIA_WIDTH` / `PROTO_ID_WIDTH` / `WORD_DIST_WIDTH` / `SAMPLE_CNT_WIDTH` / `BIT_CNT_WIDTH` | 79 / 16 / 7 / 6 / 13 / 2 / 4 / 16 / 32 / 5 / 8 / 7 / 7 | Khai báo `parameter int` trong `#(...)` truyền đồng bộ xuống 7 module con, tương thích Quartus 20.1. |

---

## 4. Tổng hợp Tài nguyên, Định thời STA & Độ trễ Thực đo (Cyclone V)

### 4.1. Phân bổ BRAM M10K & Logic ALMs (2.318 đơn lẻ vs 2.487 khi Fit toàn khối)

| Module thành phần | Hình thái nhớ BRAM | Số bit logic RAM | Số khối M10K | Logic ALMs (đo trong hệ thống) | Registers |
| :--- | :--- | :---: | :---: | :---: | :---: |
| `sample_ram.sv` | 5.056 word (128-bit) (làm tròn 8.192 × 128) | 647.168 bits | 128 M10K | 17.6 ALMs | 1 |
| `centroid_ram.sv` | 2 × 316 word (128-bit) (làm tròn 2 × 512 × 128) | 80.896 bits | 14 M10K (7+7) | 58.3 ALMs | 3 |
| `majority_accum_bank.sv` | 316 word (896-bit) (làm tròn 512 × 896) | 283.136 bits | 45 M10K | 962.9 ALMs | 191 |
| `distance_engine.sv` | Tổ hợp + thanh ghi pipeline | 0 | 0 | 218.9 ALMs | 21 |
| `min_comparator.sv` | Thuần tổ hợp 2 tầng | 0 | 0 | 49.2 ALMs | 0 |
| `majority_voter.sv` | Thuần tổ hợp 128 làn | 0 | 0 | 257.0 ALMs | 0 |
| `kmeans_fsm.sv` | FSM 11 trạng thái (`K1..K6`) | 0 | 0 | 754.1 ALMs | 378 |
| **Tổng cộng dồn (7 module)** | — | **1.011.200 bits** | **187 M10K (34%)** | **2.318.0 ALMs** | **594** |
| **Top-Level Fitter (`top_kmeans.sv`)** | **Quartus Cyclone V 5CSEBA6U23I7** | **1.011.200 bits** | **187 M10K (34%)** | **2.487 ALMs (6%)** | **594 (<1%)** |

> [!IMPORTANT]
> **Giải thích vật lý hai chênh lệch trọng yếu trên Quartus Fitter:**
> 1. **Tại sao BRAM thực tế là 187 khối M10K (1.011.200 bits)?** Phần cứng BRAM M10K của Intel Cyclone V làm tròn độ sâu địa chỉ lên lũy thừa của 2 (5.056 $\to$ 8.192; 316 $\to$ 512) và cố định port aspect ratio tối đa 32-bit/40-bit trên mỗi khối M10K (bus 128-bit = 4 khối song song theo chiều rộng), dẫn đến tổng M10K đúng bằng 128 + 14 + 45 = 187 khối (1.011.200 bits).
> 2. **Tại sao tổng Fit toàn khối (2.487 ALMs) cao hơn tổng cộng dồn (2.318 ALMs) +169 ALMs?** Quartus Fitter tính thêm ALM packing và logic ghép/định tuyến liên khối trên 5CSEBA6U23I7, vẫn chỉ chiếm 6% tổng chip (41.910 ALMs) với **0 DSP**.

### 4.2. Định thời Tĩnh Multi-Corner STA, Độ trễ Chu kỳ & Công suất

| Thông số Phân tích | Kết quả Đo / Tham số | Chi tiết Kỹ thuật |
| :--- | :---: | :--- |
| **STA Slow Corner (100°C, 1.1V)** | **Fmax = 60.74 MHz** | Setup Slack **WNS = +3.536 ns** · Hold Slack **WHS = +0.248 ns** (vượt mục tiêu 50 MHz). |
| **STA Cold Corner (-40°C, 1.1V)** | **Fmax = 57.92 MHz** | Setup Slack **WNS = +2.735 ns**. |
| **Critical Path (Đường găng định thời)** | **Nhánh `kmeans_fsm` / RMW** | Đường tổ hợp điều phối từ `kmeans_fsm` qua đường ống RMW `majority_accum_bank` và mạng định tuyến liên khối (trễ < 16.5 ns). |
| **Độ trễ pha `S_ACCUM_VOTE`** | **81 chu kỳ / mẫu** | Pipeline đọc-cộng-ghi 79 + 2 = 81 clk/mẫu $\longrightarrow$ gộp cả bước tính khoảng cách 4 tâm là **406 chu kỳ / mẫu**. |
| **Tổng thời gian phiên chạy (50 MHz)** | **0.960 ms (`A01`) / 5.41 ms (Max)** | Thực đo ModelSim `A01` ($N=36$, 3 vòng) = **47.978 chu kỳ (0.960 ms)**; trường hợp xấu nhất ($N=64, I=10$) $\approx$ **270.300 chu kỳ (5.41 ms)**. |
| **Công suất PowerPlay (Quartus)** | **TBD** | Chưa chạy Quartus PowerPlay Power Analyzer sau Place & Route (sẽ bổ sung từ tệp `.pow.rpt` thực tế). |
