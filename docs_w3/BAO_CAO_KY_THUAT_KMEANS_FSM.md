# Báo Cáo Kỹ Thuật: Module `kmeans_fsm.sv` (11-State Central Controller FSM)

> [!NOTE]
> **Thông tin Kiểm chứng (Xác nhận từ ModelSim & Quartus Prime 20.1):**
> - **Mã nguồn RTL:** `kmeans_fsm.sv` (1.743 dòng).
> - **Mô phỏng khép kín 7 module (`tb_kmeans_fsm.sv`):** **18 / 18 Assertions PASS (0 FAIL, 128.683 chu kỳ giám sát giao thức 0 vi phạm, Errors: 0, Warnings: 0)**.
> - **Tổng hợp thực đo trong `kmeans_core` (Intel Cyclone V `5CSEBA6U23I7`):** **754.1 ALMs**, **1.011 ALUTs**, **378 Registers**, **0 M10K**, **0 DSP**.

---

## 1. Mô tả Chức năng Module

<div class="module-datasheet-fn" data-teaser="Bộ điều khiển trung tâm 11 trạng thái (S_IDLE → S_DONE) điều phối 6 khối Datapath, căn pha BRAM +1 clk, xử lý cụm rỗng kép và xuất AXI-Stream.">
<p class="module-role-lead">Module <code>kmeans_fsm.sv</code> là bộ điều khiển trung tâm 11 trạng thái (<code>S_IDLE</code> đến <code>S_DONE</code>, kiến trúc 6 khối K1–K6) điều phối toàn bộ 6 khối nhớ và đường dữ liệu bên trong <code>kmeans_core.sv</code>.</p>
<div class="module-spec-strip">
<div class="module-spec-cell"><span class="spec-k">Máy trạng thái</span><span class="spec-v">11 trạng thái · 6 khối K1–K6</span></div>
<div class="module-spec-cell"><span class="spec-k">Khởi tạo &amp; Điều phối</span><span class="spec-v">linspace 9-bit · sub_step</span></div>
<div class="module-spec-cell"><span class="spec-k">Giao thức đầu ra</span><span class="spec-v">AXI-Stream · 316 word (128-bit)</span></div>
<div class="module-spec-cell"><span class="spec-k">Tài nguyên Cyclone V</span><span class="spec-v">754.1 ALMs · 378 Regs · 0 DSP</span></div>
</div>
<div class="module-pipeline-steps">
<div class="pipeline-step-row"><span class="pipeline-step-num">01</span><div class="pipeline-step-content"><div class="pipeline-step-title">Khởi tạo tâm &amp; Đồng bộ đường ống +1 clk</div><p class="pipeline-step-desc">Khối K5 tính tổ hợp <code>init_sample_id</code> theo tỷ lệ 9-bit (171/512, 342/512, không dùng bộ chia), đồng thời <code>rd_pipe_*</code> và bộ đếm <code>sub_step</code> hấp thụ trễ BRAM và xả ống dẫn RMW an toàn.</p></div></div>
<div class="pipeline-step-row"><span class="pipeline-step-num">02</span><div class="pipeline-step-content"><div class="pipeline-step-title">Quét vòng lặp gán cụm &amp; biểu quyết đa số</div><p class="pipeline-step-desc">Điều phối tuần tự <code>S_DIST_CALC</code>, <code>S_MIN_ASSIGN</code> và <code>S_ACCUM_VOTE</code> qua từng mẫu, cộng dồn <code>inertia_accum</code> và lưu <code>furthest_sample_id</code> dự phòng cho <code>S_HANDLE_EMPTY</code>.</p></div></div>
<div class="pipeline-step-row"><span class="pipeline-step-num">03</span><div class="pipeline-step-content"><div class="pipeline-step-title">Đối chiếu hội tụ Ping-Pong &amp; Xuất AXI-Stream</div><p class="pipeline-step-desc">Khối K4 đối chiếu song song 2 bank qua 316 word (128-bit) ở <code>S_CHECK_CONVERGE</code>; khi hội tụ hoặc chạm trần <code>MAX_ITER</code>, khối K6 xuất AXI-Stream kèm xung <code>done</code> / <code>irq_done</code>.</p></div></div>
</div>
<div class="module-guard-callout"><div class="guard-callout-title">Chống Latch tổ hợp &amp; Căn pha giao dịch Ping-Pong</div><p class="guard-callout-body">Khối K2 luôn gán mặc định <code>next_state = current_state</code> để triệt tiêu nguy cơ suy diễn Latch; mọi lệnh <code>centroid_bank_swap</code> chỉ phát tại <code>sub_step == 3'd2</code> sau khi toàn bộ giao dịch đọc-ghi BRAM đã xả rỗng hoàn toàn.</p></div>
</div>

---

## 2. Sơ đồ Kiến trúc & Dịch chuyển Trạng thái

### 2.1. Sơ đồ Khối Kiến trúc

![Sơ đồ khối module kmeans_fsm](./kmeans_fsm_schematic.svg)

### 2.2. Sơ đồ Dịch chuyển Trạng thái

![Sơ đồ dịch chuyển trạng thái module kmeans_fsm](./kmeans_fsm_state_diagram.svg)

---

## 3. Bảng Giải thích Tín hiệu & Tham số

### 3.1. Các Cổng Giao Tiếp (20 Input / 35 Output)

| Tên tín hiệu | Hướng | Độ rộng | Khối liên kết | Giải thích chức năng |
| :--- | :---: | :---: | :---: | :--- |
| `clk` | Input | 1 bit | `K1`, `K3`, `K4`, `K6` | Xung nhịp hệ thống (50 MHz, chu kỳ 20 ns). |
| `rst_n` | Input | 1 bit | `K1`, `K3`, `K4`, `K6` | Reset bất đồng bộ tích cực mức thấp (0) toàn bộ thanh ghi FSM. |
| `start` | Input | 1 bit | `K1`, `K2` | Xung 1 chu kỳ từ Host khởi động phiên phân cụm mới tại `S_IDLE`. |
| `num_samples` | Input | `[7:0]` | `K1` | Số mẫu thực tế (4..64) trong phiên, được chốt giữ vào `num_samples_reg` lúc `start = 1`. |
| `auto_reseed_en` | Input | 1 bit | `K1` | Chính sách xử lý cụm rỗng (1: nạp mẫu xa tâm nhất; 0: sao chép giữ tâm cũ). |
| `busy` | Output | 1 bit | Từ `K4` | Cờ báo lõi đang bận xử lý (0 tại `S_IDLE` và ngay sau `S_DONE`). |
| `done` | Output | 1 bit | Từ `K4` | Xung mức 1 đúng 1 chu kỳ tại `S_DONE` báo hoàn tất gom cụm và xuất dòng. |
| `irq_done` | Output | 1 bit | Từ `K4` | Xung ngắt phần cứng 1 chu kỳ đồng pha `done` cấp tới CPU / GIC. |
| `empty_cluster_flag` | Output | 1 bit | Từ `K4` | Cờ báo trong phiên đã phát hiện ít nhất 1 cụm rỗng (N_k = 0). |
| `iter_count` | Output | `[3:0]` | Từ `K4` | Số vòng lặp thực tế đã thực thi (1..10) trước khi hội tụ hoặc chạm `MAX_ITER`. |
| `final_inertia` | Output | `[31:0]` | Từ `K4` | Tổng quán tính nội cụm (∑ min_dist) của vòng lặp cuối cùng. |
| `sample_rd_en` | Output | 1 bit | Từ `K5` | Lệnh đọc `u_sample_ram` trong `S_INIT_CENTROIDS`, `S_DIST_CALC`, `S_ACCUM_VOTE`, `S_HANDLE_EMPTY`. |
| `sample_rd_id` | Output | `[5:0]` | Từ `K5` | Mã mẫu cần đọc (0..63) xuất tới `u_sample_ram` (từ `init_sample_id`, `sample_idx` hoặc reseed). |
| `sample_rd_word_idx` | Output | `[6:0]` | Từ `K5` | Chỉ số word (128-bit) cần đọc (0..78) từ `u_sample_ram`. |
| `sample_word` | Input | `[127:0]` | `K5` | Word (128-bit) dữ liệu mẫu đọc về từ `u_sample_ram` (trễ 1 clk), dùng khi init/reseed tâm. |
| `sample_rd_valid` | Input | 1 bit | `K5` | Cờ hợp lệ trễ 1 clk từ `u_sample_ram`, đồng bộ điều khiển `dist_accum_*` và ghi khởi tạo/reseed. |
| `centroid_bank_swap` | Output | 1 bit | Từ `K5` | Xung 1 clk điều khiển `u_centroid_ram` đảo hai ngân hàng Ping-Pong khi hết init hoặc cuối vòng lặp. |
| `centroid_wr_en` | Output | 1 bit | Từ `K5` | Cho phép ghi tâm cụm mới vào **Standby Bank** của `u_centroid_ram`. |
| `centroid_wr_cluster_id` | Output | `[1:0]` | Từ `K5` | Mã cụm đích ghi (0..3) sang `u_centroid_ram` (căn pha theo `cluster_idx` / `rd_pipe_cluster_id`). |
| `centroid_wr_word_idx` | Output | `[6:0]` | Từ `K5` | Chỉ số word đích ghi (0..78) sang `u_centroid_ram` (căn pha trễ 1 clk theo `rd_pipe_word_idx`). |
| `centroid_wr_data` | Output | `[127:0]` | Từ `K5` | MUX word (128-bit) ghi sang `u_centroid_ram`: chọn `sample_word` (init/reseed), `new_centroid_word` (update) hoặc `centroid_word` (giữ tâm cũ). |
| `centroid_rd_en` | Output | 1 bit | Từ `K5` | Lệnh đọc đồng bộ `u_centroid_ram` ở `S_DIST_CALC`, `S_HANDLE_EMPTY`, `S_CHECK_CONVERGE` và `S_STREAM_OUT`. |
| `centroid_rd_cluster_id` | Output | `[1:0]` | Từ `K5` | Mã cụm cần đọc (0..3) cấp tới `u_centroid_ram`. |
| `centroid_rd_word_idx` | Output | `[6:0]` | Từ `K5` | Chỉ số word (0..78) cần đọc cấp tới `u_centroid_ram`. |
| `active_bank` | Input | 1 bit | Ngõ vào giám sát | Trạng thái Ping-Pong hiện tại từ `u_centroid_ram` (0: Bank 0 đọc; 1: Bank 1 đọc). |
| `centroid_word` | Input | `[127:0]` | `K4`, `K5`, `K6` | Word (128-bit) tâm cụm từ Active Bank của `u_centroid_ram` (dùng đối chiếu hội tụ, chép rỗng, stream out). |
| `standby_rd_data` | Input | `[127:0]` | `K4` | Word (128-bit) tâm cụm mới đọc song song từ Standby Bank của `u_centroid_ram` để kiểm tra hội tụ tại `K4`. |
| `centroid_rd_valid` | Input | 1 bit | `K4`, `K5`, `K6` | Cờ báo cặp dữ liệu đọc từ `u_centroid_ram` hợp lệ (trễ 1 clk). |
| `dist_accum_en` | Output | 1 bit | Từ `K5` | Cho phép `u_distance_engine` cộng dồn các word (128-bit) từ Word 1..78. |
| `dist_accum_clr` | Output | 1 bit | Từ `K5` | Xung nạp khởi tạo Word 0 (128-bit) của cặp `(sample, centroid)` mới vào `u_distance_engine`. |
| `dist_is_last_word` | Output | 1 bit | Từ `K5` | Báo word đang vào `u_distance_engine` là Word 78 (`rd_pipe_word_idx == 78`) để áp mặt nạ [15:0]. |
| `total_dist` | Input | `[15:0]` | `K3` | Tổng khoảng cách Hamming của 79 word (128-bit) từ `u_distance_engine`, được `K3` chốt vào `dist_reg[cluster_idx]`. |
| `dist_0` | Output | `[15:0]` | Từ `K5` | Khoảng cách từ mẫu hiện tại tới Tâm 0 (`dist_reg[0]`) đưa sang `u_min_comparator`. |
| `dist_1` | Output | `[15:0]` | Từ `K5` | Khoảng cách từ mẫu hiện tại tới Tâm 1 (`dist_reg[1]`) đưa sang `u_min_comparator`. |
| `dist_2` | Output | `[15:0]` | Từ `K5` | Khoảng cách từ mẫu hiện tại tới Tâm 2 (`dist_reg[2]`) đưa sang `u_min_comparator`. |
| `dist_3` | Output | `[15:0]` | Từ `K5` | Khoảng cách từ mẫu hiện tại tới Tâm 3 (`dist_reg[3]`) đưa sang `u_min_comparator`. |
| `winner_id` | Input | `[1:0]` | `K3` | Cụm thắng cuộc từ `u_min_comparator`, chốt vào `winner_id_reg` tại `S_MIN_ASSIGN`. |
| `min_dist` | Input | `[15:0]` | `K3` | Khoảng cách cực tiểu từ `u_min_comparator`, chốt vào `min_dist_reg` tại `S_MIN_ASSIGN`. |
| `accum_clear_start` | Output | 1 bit | Từ `K5` | Xung 1 chu kỳ kích hoạt `u_majority_accum_bank` xóa sạch 316 word (896-bit) ở `S_CLEAR_ACCUM`. |
| `accum_en` | Output | 1 bit | Từ `K5` | Cho phép `u_majority_accum_bank` tích lũy phiếu ở `S_ACCUM_VOTE` (khớp pha `sample_rd_valid`). |
| `accum_target_cluster_id` | Output | `[1:0]` | Từ `K5` | Chỉ số cụm thắng `winner_id_reg` gửi tới `u_majority_accum_bank`. |
| `accum_word_idx` | Output | `[6:0]` | Từ `K5` | Chỉ số word (0..78) dùng chung cho tích lũy phiếu (`rd_pipe_word_idx`) và đọc biểu quyết (`word_idx`). |
| `accum_read_en` | Output | 1 bit | Từ `K5` | Lệnh đọc `u_majority_accum_bank` trong `S_UPDATE_CENTROIDS`. |
| `accum_read_cluster_id` | Output | `[1:0]` | Từ `K5` | Mã cụm (0..3) đang đọc phiếu để biểu quyết sang `u_majority_voter`. |
| `accum_clear_done` | Input | 1 bit | `K1`, `K2` | Xung báo `u_majority_accum_bank` đã xóa xong 316 ô, chuyển từ `S_CLEAR_ACCUM` sang `S_DIST_CALC`. |
| `accum_read_valid` | Input | 1 bit | `K4` | Cờ hợp lệ trễ 1 clk từ `u_majority_accum_bank` báo dữ liệu biểu quyết sẵn sàng. |
| `voter_is_last_word` | Output | 1 bit | Từ `K5` | Báo word đang biểu quyết là Word 78 (`rd_pipe_word_idx == 78`), kích mặt nạ ở `u_majority_voter`. |
| `new_centroid_word` | Input | `[127:0]` | `K5` | Word (128-bit) tâm mới từ `u_majority_voter` đưa qua MUX ghi vào `u_centroid_ram`. |
| `new_centroid_valid` | Input | 1 bit | `K5` | Cờ cho phép ghi tâm mới từ `u_majority_voter` dùng làm `centroid_wr_en` ở `S_UPDATE_CENTROIDS`. |
| `empty_cluster` | Input | 1 bit | `K4` | Cờ phát hiện cụm đang đọc có `N_k == 0`, để `K4` bật bit tương ứng trong `empty_cluster_map`. |
| `proto_stream_ready` | Input | 1 bit | `K1`, `K2`, `K6` | Tín hiệu sẵn sàng nhận từ bên ngoài trên giao diện AXI-Stream (0: Backpressure giữ dữ liệu). |
| `proto_stream_valid` | Output | 1 bit | Từ `K6` | Cờ báo word (128-bit) dữ liệu tâm cụm đang giữ hợp lệ trên bus xuất `S_STREAM_OUT`. |
| `proto_id` | Output | `[4:0]` | Từ `K6` | Mã định danh tâm cụm 5-bit (0..3) của word đang xuất ra ngoài. |
| `proto_word_idx` | Output | `[6:0]` | Từ `K6` | Chỉ số word (0..78) của tâm cụm đang xuất ra ngoài. |
| `proto_word_data` | Output | `[127:0]` | Từ `K6` | Nội dung word (128-bit) tâm cụm chốt ổn định suốt chu kỳ chờ `proto_stream_ready`. |

### 3.2. Tín hiệu Nội bộ & Tham số Chính

| Nhóm | Tên | Độ rộng / Giá trị | Giải thích |
| :--- | :--- | :---: | :--- |
| Kiểu trạng thái | `fsm_state_e` (11 trạng thái) | 4 bit (`S_IDLE..S_DONE`) | `S_IDLE (0)`, `S_INIT_CENTROIDS (1)`, `S_CLEAR_ACCUM (2)`, `S_DIST_CALC (3)`, `S_MIN_ASSIGN (4)`, `S_ACCUM_VOTE (5)`, `S_UPDATE_CENTROIDS (6)`, `S_HANDLE_EMPTY (7)`, `S_CHECK_CONVERGE (8)`, `S_STREAM_OUT (9)`, `S_DONE (10)`. |
| Khối 1 (`always_ff`) | `current_state`, `sub_step`, `iter_cnt_reg`, `sample_idx`, `cluster_idx`, `word_idx`, `num_samples_reg`, `auto_reseed_en_reg` | 4b, 3b, 4b, 6b, 2b, 7b, 8b, 1b | Thanh ghi trạng thái hiện hành, bước con xả ống dẫn, các bộ đếm quét vòng/mẫu/cụm/word và cấu hình phiên đã chốt. |
| Khối 2 (`always_comb`) | `next_state` | `fsm_state_e` (4b) | Đường dây xác định trạng thái kế tiếp thuần tổ hợp (`next_state = current_state` mặc định chống Latch). |
| Khối 3 (`always_ff`) | `rd_pipe_valid`, `rd_pipe_cluster_id`, `rd_pipe_word_idx`, `dist_reg[0..3]`, `winner_id_reg`, `min_dist_reg` | 1b, 2b, 7b, 4×16b, 2b, 16b | Thanh ghi trễ địa chỉ đọc +1 clk khớp BRAM, 4 thanh ghi tổng khoảng cách C0..C3, cụm thắng & khoảng cách nhỏ nhất. |
| Khối 4 (`always_ff`) | `inertia_accum`, `max_min_dist`, `furthest_sample_id`, `empty_cluster_map`, `centroid_changed` | 32b, 16b, 6b, 4b, 1b | Thanh ghi tích lũy quán tính, khoảng cách/mã mẫu xa nhất phục vụ reseed, bản đồ cụm rỗng và cờ đổi tâm. |
| Khối 5 (`always_comb`) | `init_sample_id` | `[5:0]` | Chỉ số mẫu khởi tạo `linspace` tính tổ hợp không chia (0, `((N-1)*171)>>9`, `((N-1)*342)>>9`, N-1). |
| Khối 6 (`always_ff`) | `stream_rd_pending` | 1 bit | Cờ theo dõi lệnh đọc `u_centroid_ram` đang chờ dữ liệu trả về để điều phối bắt tay Valid/Ready. |
| Tham số (13 `parameter int`) | `D_WIDTH` / `BUS_WIDTH` / `N_WORDS` / `WORD_IDX_WIDTH` / `MAX_SAMPLES` / `SAMPLE_ID_WIDTH` / `K_CLUSTERS` / `CLUSTER_ID_WIDTH` / `MAX_ITER` / `ITER_WIDTH` / `DIST_WIDTH` / `INERTIA_WIDTH` / `PROTO_ID_WIDTH` | 10000 / 128 / 79 / 7 / 64 / 6 / 4 / 2 / 10 / 4 / 16 / 32 / 5 | Toàn bộ tham số cấu hình vector, dung lượng mẫu/cụm, trần vòng lặp và độ rộng các giao diện nối dây tầng đỉnh. |

---

## 4. Giải thích Chi tiết Quy trình Vận hành theo Sơ đồ Trạng thái (11 Trạng thái)

Toàn bộ máy trạng thái trong `kmeans_fsm.sv` vận hành theo **2 vòng lặp lồng nhau** (vòng lặp trong quét qua từng mẫu dữ liệu; vòng lặp ngoài quét qua từng chu kỳ lặp K-Means) kết hợp cơ chế bộ đệm kép **Ping-Pong** trên `centroid_ram` (*Active Bank* = ngân hàng đang đọc, *Standby Bank* = ngân hàng đang ghi).

### 4.1. Quy ước chung trên sơ đồ (Cơ chế `sub_step` & Màu mũi tên)

- **Ý nghĩa bộ đếm bước con `sub_step` (0, 1, 2):** Vì các khối nhớ BRAM (`sample_ram`, `centroid_ram`, `majority_accum_bank`) đều có độ trễ đọc đồng bộ **1 chu kỳ clock**, các trạng thái cần quét word (128-bit) dữ liệu đều dùng `sub_step`:
  - `sub_step = 0`: Phát lệnh đọc liên tiếp 79 word (128-bit) (`word_idx = 0..78` cho vector 10.000 bit), đồng thời dữ liệu đọc về trễ 1 clk được căn pha bằng đường ống `rd_pipe_valid`, `rd_pipe_cluster_id`, `rd_pipe_word_idx`.
  - `sub_step = 1`: **Chu kỳ xả đường ống (*Drain Cycle*)** — chờ word cuối cùng (`Word 78 (128-bit)`) hoàn tất đi qua BRAM / bộ cộng.
  - `sub_step = 2` (`sub_step == 3'd2`): **Nhịp chốt kết quả / hoán đổi ngân hàng Ping-Pong / chuyển trạng thái** an toàn sau khi mọi giao dịch đọc-ghi đã dừng hẳn.
- **Ý nghĩa màu sắc luồng chuyển:** **Xanh dương** = luồng đi thẳng | **Cam nhỏ** = lặp qua từng mẫu | **Tím** = rẽ nhánh xử lý cụm rỗng | **Cam lớn** = lặp sang vòng K-Means mới | **Xanh lá** = hội tụ hoặc chạm trần → xuất kết quả.

### 4.2. Trình tự thực thi từng bước từ đầu đến cuối

1. **Khởi động & Nạp tâm ban đầu (`S_IDLE` → `S_INIT_CENTROIDS` → `S_CLEAR_ACCUM`):**
   - **`S_IDLE` (`4'd0`):** Khi `!rst_n`, toàn bộ thanh ghi, bộ đếm và cờ trạng thái (`busy`, `done`, `irq_done`) ở mức 0. Khi có xung `start`, FSM chốt cố định cấu hình phiên (`num_samples_reg` được giới hạn an toàn trong `[1, MAX_SAMPLES]` với `MAX_SAMPLES = 64`, `auto_reseed_en_reg`), bật `busy = 1` rồi chuyển sang `S_INIT_CENTROIDS`.
   - **`S_INIT_CENTROIDS` (`4'd1`):** Tính tổ hợp `init_sample_id` theo hàm rải đều tất định `linspace(0, N-1, 4)` (không dùng bộ chia phần cứng), đọc 4 × 79 = 316 word (128-bit) từ `sample_ram` ghi vào **Standby Bank** của `centroid_ram` (tự chèn 0 vào 112 bit cao tại Word 78). Sau 1 nhịp xả ghi (`sub_step = 1`), đến `sub_step == 3'd2`, FSM phát xung `centroid_bank_swap = 1` trong 1 chu kỳ để đẩy 4 tâm vừa khởi tạo sang **Active Bank**, rồi sang `S_CLEAR_ACCUM`.
   - **`S_CLEAR_ACCUM` (`4'd2`):** Đặt lại toàn bộ biến thống kê đầu vòng (`inertia_accum`, `max_min_dist`, `furthest_sample_id`, `empty_cluster_map`, `centroid_changed = 0`), phát xung `accum_clear_start = 1` đúng 1 chu kỳ để `majority_accum_bank` xóa trắng 316 word (896-bit) phiếu và 4 bộ đếm sĩ số N_k. Khi nhận cờ **`accum_clear_done`**, chuyển sang `S_DIST_CALC`.

2. **Vòng lặp trong (Đường màu cam nhỏ) — Đánh giá & Bỏ phiếu cho từng mẫu `sample_idx = 0 .. num_samples_reg - 1`:**
   - **`S_DIST_CALC` (`4'd3`):** Với mẫu `sample_idx` hiện hành, lần lượt quét từng cụm `cluster_idx = 0..3`. Ở mỗi cụm, đọc song song 79 word (128-bit) của mẫu (`sample_ram`) và tâm cụm (`Active Bank` của `centroid_ram`) đưa qua `distance_engine` (tại Word 0 bật `dist_accum_clr` nạp mới; Word 1..78 bật `dist_accum_en` cộng dồn; Word 78 bật `dist_is_last_word` che 112 bit đệm). Sau 1 nhịp chờ cộng xong (`sub_step = 1`), đến `sub_step = 2` chốt `dist_reg[cluster_idx] <= total_dist`. Khi đủ cả 4 cụm (`sub_step == 3'd2 && cluster_idx == K_CLUSTERS-1`), chuyển sang `S_MIN_ASSIGN`.
   - **`S_MIN_ASSIGN` (`4'd4`):** `dist_reg[0..3]` được nối thường trực vào mạch tổ hợp `min_comparator`, nên `winner_id` và `min_dist` đã có sẵn ngay tức thì. Trong đúng **1 clk**, FSM chốt `winner_id_reg <= winner_id`, `min_dist_reg <= min_dist`, cộng dồn quán tính `inertia_accum <= inertia_accum + min_dist`, đồng thời cập nhật `max_min_dist` và `furthest_sample_id` (lưu lại mẫu kém đại diện / xa tâm nhất trong vòng lặp để dự phòng cho pha xử lý cụm rỗng), rồi đi thẳng sang `S_ACCUM_VOTE`.
   - **`S_ACCUM_VOTE` (`4'd5`):** Đọc lại 79 word (128-bit) của mẫu `sample_idx` từ `sample_ram`, kích `accum_en = 1` ghi đồng pha vào đúng thùng phiếu `winner_id_reg` trong `majority_accum_bank`. Sau **2 nhịp xả đường ống** Đọc–Sửa–Ghi (*Read-Modify-Write*) ở `sub_step = 1, 2`, tại `sub_step == 3'd2` FSM rẽ nhánh:
     - Nếu `(sample_idx + 1) < num_samples_reg` (**mũi tên cam nhỏ**): Chưa hết mẫu → tăng `sample_idx` và quay lại `S_DIST_CALC` cho mẫu kế tiếp.
     - Nếu `(sample_idx + 1) >= num_samples_reg` (**mũi tên xanh đi xuống**): Đã duyệt hết toàn bộ mẫu → chuyển sang `S_UPDATE_CENTROIDS`.

3. **Cập nhật tâm mới, Xử lý cụm rỗng & Kiểm tra hội tụ:**
   - **`S_UPDATE_CENTROIDS` (`4'd6`):** Quét đọc 4 × 79 = 316 word (896-bit) từ `majority_accum_bank` đi qua bộ biểu quyết đa số tổ hợp `majority_voter` (quy tắc `2 * count_1 >= N_k` → bit 1, xóa 112 bit cao tại Word 78). Cụm có mẫu (`new_centroid_valid = 1`) được ghi vào **Standby Bank** của `centroid_ram`; cụm không có mẫu (`empty_cluster = 1`) được đánh dấu vào `empty_cluster_map` và dựng cờ `empty_cluster_flag = 1`. Tại `sub_step == 3'd2`:
     - Nếu `empty_cluster_map != '0` (**nhánh tím**): Có ít nhất 1 cụm bị rỗng → rẽ sang `S_HANDLE_EMPTY`.
     - Nếu `empty_cluster_map == '0` (**nhánh xanh dương**): Mọi cụm đều hợp lệ → bỏ qua `S_HANDLE_EMPTY`, đi thẳng tới `S_CHECK_CONVERGE`.
   - **`S_HANDLE_EMPTY` (`4'd7`):** Duyệt qua 4 cụm; cụm không rỗng thì bỏ qua ngay, cụm bị đánh dấu rỗng trong `empty_cluster_map` được điền lại tâm vào **Standby Bank**:
     - Nếu `auto_reseed_en_reg == 1`: Tái khởi tạo từ mẫu xa nhất `furthest_sample_id` (tự động dịch vòng chỉ số mẫu khác nhau modulo `num_samples_reg` nếu nhiều cụm cùng rỗng để tránh trùng tâm).
     - Nếu `auto_reseed_en_reg == 0`: Sao chép bảo toàn nguyên tâm cũ của chính cụm đó từ **Active Bank** sang **Standby Bank**.
     - Khi hoàn tất tại `sub_step == 3'd2` → nhập vào `S_CHECK_CONVERGE`.
   - **`S_CHECK_CONVERGE` (`4'd8`):** Đọc **song song cả 2 ngân hàng** của `centroid_ram` (`centroid_word` cũ ở *Active Bank* vs `standby_rd_data` mới ở *Standby Bank*) qua đủ 316 word (128-bit); nếu bất kỳ bit hợp lệ nào khác nhau thì bật cờ `centroid_changed <= 1`. Tại `sub_step = 1`, tăng `iter_cnt_reg` lên 1 và chốt báo cáo `iter_count`, `final_inertia`. Tại `sub_step == 3'd2`, phát xung `centroid_bank_swap = centroid_changed` (đảo tâm mới sang *Active Bank* nếu có thay đổi, kể cả ở vòng lặp chạm trần) rồi rẽ 2 nhánh:
     - Nếu `centroid_changed && iter_cnt_reg < MAX_ITER` (**mũi tên cam lớn ngoài cùng**): Tâm vẫn dịch chuyển và chưa chạm trần `MAX_ITER = 10` → quay về `S_CLEAR_ACCUM` bắt đầu vòng lặp K-Means mới.
     - Nếu `!centroid_changed || iter_cnt_reg >= MAX_ITER` (**mũi tên xanh lá đi xuống**): Thuật toán đã hội tụ hoàn toàn hoặc đạt số vòng lặp tối đa → sang `S_STREAM_OUT`.

4. **Xuất kết quả & Kết thúc phiên (`S_STREAM_OUT` → `S_DONE` → `S_IDLE`):**
   - **`S_STREAM_OUT` (`4'd9`):** Lần lượt đọc 4 × 79 = 316 word (128-bit) từ **Active Bank** của `centroid_ram` đưa ra kênh xuất `proto_word_data`, `proto_id`, `proto_word_idx` kèm cờ `proto_stream_valid`. Khối đệm xuất dòng sử dụng `stream_rd_pending` để hấp thụ độ trễ đọc BRAM 1 clk và tuân thủ giao thức bắt tay `proto_stream_valid && proto_stream_ready` (giữ nguyên dữ liệu khi bên nhận hạ `ready` gây *backpressure*). Khi truyền xong word (128-bit) cuối cùng của tâm cuối (`cluster_idx == K_CLUSTERS-1 && word_idx == N_WORDS-1` và bắt tay thành công) → sang `S_DONE`.
   - **`S_DONE` (`4'd10`):** Hạ cờ `busy = 0`, bật xung `done = 1` và ngắt phần cứng `irq_done = 1` đúng **1 clk** để đánh thức CPU / Testbench, sau đó quay về `S_IDLE` sẵn sàng nhận phiên mới.
