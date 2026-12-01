# Báo Cáo Kỹ Thuật: Module `top_kmeans.sv` (Tích Hợp Top-Level & Lõi IP `kmeans_core`)

> [!NOTE]
> **Thông tin Kiểm chứng (Xác nhận từ ModelSim & Quartus Prime 20.1):**
> - **Tên tệp & Module RTL thực tế:** `top_kmeans.sv` (`module top_kmeans`, `456` dòng — đảm nhiệm vai trò **Lõi IP `kmeans_core`**, tích hợp `7` module RTL thành phần).
> - **Mô phỏng kiểm chứng RTL (`tb_kmeans_core.sv` & 6 Unit Testbenches):** **`803` Unit Tests (`6` module Datapath) + `38` Assertions (`18` FSM + `20` Top-Level) PASS** · **`24/24` Co-Sim Prototypes Bit-Exact (`0 Errors, 0 Warnings`)**.
> - **Tổng hợp & Fit toàn khối (Intel Cyclone V `5CSEBA6U23I7`):** **`2.487` ALMs (`6%`)**, **`594` Registers (`< 1%`)**, **`187` M10K (`34%`, `1.011.200` bits)**, **`0` DSP**; **$F_{\max}$ = `60.74 MHz`** (`Slow 1100mV 100°C`, Slack `+3.536 ns`) / **`57.92 MHz`** (`Slow 1100mV -40°C`, Slack `+2.735 ns`).

---

## 1. Mô tả Chức năng Tầng Đỉnh `top_kmeans.sv`

Module **`top_kmeans.sv`** (`module top_kmeans`, vai trò Lõi IP **`kmeans_core`**) là **lõi IP tăng tốc phần cứng Binary K-Means tầng đỉnh** (`50 MHz`, `0 DSP`) đóng gói khép kín toàn bộ `7` khối con (`u_sample_ram`, `u_centroid_ram`, `u_distance_engine`, `u_min_comparator`, `u_majority_accum_bank`, `u_majority_voter`, `u_kmeans_fsm`) qua `19` cổng giao tiếp ngoài. Khối tiếp nhận tối đa `64` mẫu `10.000-bit` từ DMA/Host vào `u_sample_ram`, thực hiện khởi tạo `4` tâm cụm tất định, lặp tối đa `10` vòng gom cụm và cập nhật tâm bằng biểu quyết đa số không dùng bộ chia cho tới khi hội tụ, cuối cùng đẩy tuần tự `4 × 79 = 316` từ tâm cụm ra giao diện AXI-Stream (`Valid/Ready`) kèm xung ngắt `done` / `irq_done`. Thuộc tính tổng hợp `(* altera_attribute = "-name AUTO_DSP_RECOGNITION OFF" *)` bảo đảm mọi phép nhân chỉ số đều ánh xạ sang ALM/LUT, giữ **`Total DSP Blocks = 0`**.

---

## 2. Sơ đồ Khối Kiến trúc RTL Top-Level (`Pin-Box Schematic`)

Sơ đồ dưới đây chuẩn **Pin-to-Pin Top-Level RTL** (trái = Input, phải = Output; dây **xanh dương** = Data Bus kèm độ rộng `[N:0]`, dây **cam** = Control / Clock / Reset), đối chiếu 1-đối-1 với toàn bộ dây nối thực tế bên trong `top_kmeans.sv`:

![Sơ đồ khối RTL Top-Level Pin-Box module top_kmeans (kmeans_core)](./top_kmeans_pinbox.svg)

---

## 3. Bảng Giải thích Tín hiệu & Tham số

### 3.1. Các Cổng Giao Tiếp Ngoài (`9 Input / 10 Output`)

| Tên tín hiệu | Hướng | Độ rộng | Khối liên kết | Giải thích chức năng |
| :--- | :---: | :---: | :--- | :--- |
| `clk` | Input | `1` bit | `5` khối tuần tự | Xung nhịp đồng bộ toàn IP Core (`50 MHz`, chu kỳ `20 ns`). |
| `rst_n` | Input | `1` bit | `5` khối tuần tự | Reset bất đồng bộ tích cực mức thấp (`0`); cách ly khỏi các mảng BRAM M10K. |
| `start` | Input | `1` bit | `u_kmeans_fsm` | Xung `1` chu kỳ kích hoạt một phiên phân cụm mới từ CPU / Host. |
| `num_samples` | Input | `[7:0]` | `u_kmeans_fsm` | Số mẫu thực tế cần gom cụm trong phiên (`4..64`). |
| `auto_reseed_en` | Input | `1` bit | `u_kmeans_fsm` | Chính sách xử lý cụm rỗng (`1`: nạp mẫu xa nhất; `0`: giữ nguyên tâm cũ). |
| `sample_wr_en` | Input | `1` bit | `u_sample_ram` | Cho phép ghi từ mẫu `128-bit` qua kênh nạp DMA/Host. |
| `sample_wr_addr` | Input | `[12:0]` | `u_sample_ram` | Địa chỉ ghi tuyến tính `1D` (`0..5055` hợp lệ) cấp thẳng vào `u_sample_ram`. |
| `sample_wr_data` | Input | `[127:0]` | `u_sample_ram` | Từ dữ liệu mẫu `128-bit` nạp từ DMA/CPU SoC vào `u_sample_ram`. |
| `proto_stream_ready` | Input | `1` bit | `u_kmeans_fsm` | Tín hiệu sẵn sàng từ bên nhận trên kênh AXI-Stream (`0`: Backpressure tạm dừng truyền). |
| `busy` | Output | `1` bit | Từ `u_kmeans_fsm` | Cờ báo hiệu IP Core đang bận thực thi thuật toán hoặc đang xuất dòng tâm cụm. |
| `done` | Output | `1` bit | Từ `u_kmeans_fsm` | Xung `1` chu kỳ báo hoàn tất toàn bộ phiên gom cụm và xuất xong `316` từ tâm cụm. |
| `irq_done` | Output | `1` bit | Từ `u_kmeans_fsm` | Xung ngắt phần cứng `1` chu kỳ đồng pha `done` nối tới bộ điều khiển ngắt GIC/CPU. |
| `empty_cluster_flag` | Output | `1` bit | Từ `u_kmeans_fsm` | Cờ báo có cụm rỗng xuất hiện trong phiên chạy. |
| `iter_count` | Output | `[3:0]` | Từ `u_kmeans_fsm` | Số vòng lặp thực tế đã chạy (`1..10`) trước khi dừng. |
| `final_inertia` | Output | `[31:0]` | Từ `u_kmeans_fsm` | Tổng quán tính nội cụm (tổng khoảng cách Hamming cực tiểu) của vòng lặp cuối. |
| `proto_stream_valid` | Output | `1` bit | Từ `u_kmeans_fsm` | Cờ báo từ tâm cụm đang xuất trên kênh AXI-Stream hợp lệ (`Valid`). |
| `proto_id` | Output | `[4:0]` | Từ `u_kmeans_fsm` | Mã định danh tâm cụm `5-bit` (`0..3`) tương ứng từ đang truyền ra ngoài. |
| `proto_word_idx` | Output | `[6:0]` | Từ `u_kmeans_fsm` | Chỉ số từ (`0..78`) trong vector tâm cụm đang xuất ra ngoài. |
| `proto_word_data` | Output | `[127:0]` | Từ `u_kmeans_fsm` | Dữ liệu tâm cụm `128-bit` cuối cùng đã hội tụ (ở `Word 78`, `[127:16]` luôn bằng `0`). |

### 3.2. Tín hiệu Nội bộ, Phân hệ & Tham số Chính

| Nhóm | Tên | Độ rộng / Giá trị | Giải thích |
| :--- | :--- | :---: | :--- |
| `7` Module con | `u_sample_ram`, `u_centroid_ram`, `u_distance_engine`, `u_min_comparator`, `u_majority_accum_bank`, `u_majority_voter`, `u_kmeans_fsm` | `7` thực thể | Kết nối khép kín trong `top_kmeans.sv` (`AUTO_DSP_RECOGNITION OFF` giữ `0 DSP`). |
| Kênh nội bộ A (`5` dây) | `sample_rd_en`, `sample_rd_id[5:0]`, `sample_rd_word_idx[6:0]`, `sample_word[127:0]`, `sample_rd_valid` | `1b..128b` | Liên kết đọc mẫu từ `u_kmeans_fsm` ↔ `u_sample_ram` và cấp `sample_word` tới `distance_engine` / `majority_accum_bank`. |
| Kênh nội bộ B (`12` dây) | `centroid_bank_swap`, `centroid_wr_en`, `centroid_wr_cluster_id[1:0]`, `centroid_wr_word_idx[6:0]`, `centroid_wr_data[127:0]`, `centroid_rd_en`, `centroid_rd_cluster_id[1:0]`, `centroid_rd_word_idx[6:0]`, `active_bank`, `centroid_word[127:0]`, `standby_rd_data[127:0]`, `centroid_rd_valid` | `1b..128b` | Giao tiếp Ping-Pong giữa `u_kmeans_fsm` ↔ `u_centroid_ram` và cấp `centroid_word` tới `distance_engine`. |
| Kênh nội bộ C (`10` dây) | `dist_accum_en`, `dist_accum_clr`, `dist_is_last_word`, `total_dist[15:0]`, `dist_0..dist_3[15:0]`, `winner_id[1:0]`, `min_dist[15:0]` | `1b..16b` | Đường dữ liệu tính khoảng cách Hamming và tìm cực tiểu giữa `u_kmeans_fsm` ↔ `u_distance_engine` ↔ `u_min_comparator`. |
| Kênh nội bộ D (`14` dây) | `accum_clear_start`, `accum_clear_done`, `accum_en`, `accum_target_cluster_id[1:0]`, `accum_word_idx[6:0]`, `accum_read_en`, `accum_read_cluster_id[1:0]`, `accum_read_valid`, `bit_counts_bus[127:0][6:0]`, `cluster_sample_count[6:0]`, `voter_is_last_word`, `new_centroid_word[127:0]`, `new_centroid_valid`, `empty_cluster` | `1b..896b` | Đường dữ liệu tích lũy và biểu quyết đa số giữa `u_kmeans_fsm` ↔ `u_majority_accum_bank` ↔ `u_majority_voter`. |
| Tham số chính (`5`) | `D_WIDTH` / `BUS_WIDTH` / `MAX_SAMPLES` / `K_CLUSTERS` / `MAX_ITER` | `10000` / `128` / `64` / `4` / `10` | Năm tham số kiến trúc lõi của hệ thống phân cụm nhị phân. |
| Tham số dẫn xuất (`13` `parameter int`) | `N_WORDS` / `VALID_BITS_LAST` / `WORD_IDX_WIDTH` / `SAMPLE_ID_WIDTH` / `SAMPLE_ADDR_WIDTH` / `CLUSTER_ID_WIDTH` / `ITER_WIDTH` / `DIST_WIDTH` / `INERTIA_WIDTH` / `PROTO_ID_WIDTH` / `WORD_DIST_WIDTH` / `SAMPLE_CNT_WIDTH` / `BIT_CNT_WIDTH` | `79` / `16` / `7` / `6` / `13` / `2` / `4` / `16` / `32` / `5` / `8` / `7` / `7` | Khai báo `parameter int` trong `#(...)` truyền đồng bộ xuống `7` module con, tương thích Quartus 20.1. |

---

## 4. Tổng hợp Tài nguyên, Định thời STA & Độ trễ Thực đo (Cyclone V)

### 4.1. Phân bổ BRAM M10K & Logic ALMs (`2.318` đơn lẻ vs `2.487` khi Fit toàn khối)

| Module thành phần | Hình thái nhớ BRAM | Số bit logic RAM | Số khối M10K | Logic ALMs (đo trong hệ thống) | Registers |
| :--- | :--- | :---: | :---: | :---: | :---: |
| `sample_ram.sv` | `5.056 × 128-bit` (làm tròn `8.192 × 128`) | `647.168` bits | `128` M10K | `17.6` ALMs | `1` |
| `centroid_ram.sv` | `2 × (316 × 128-bit)` (làm tròn `2 × 512 × 128`) | `80.896` bits | `14` M10K (`7+7`) | `58.3` ALMs | `3` |
| `majority_accum_bank.sv` | `316 × 896-bit` (làm tròn `512 × 896`) | `283.136` bits | `45` M10K | `962.9` ALMs | `191` |
| `distance_engine.sv` | Tổ hợp + thanh ghi pipeline | `0` | `0` | `218.9` ALMs | `21` |
| `min_comparator.sv` | Thuần tổ hợp 2 tầng | `0` | `0` | `49.2` ALMs | `0` |
| `majority_voter.sv` | Thuần tổ hợp `128` làn | `0` | `0` | `257.0` ALMs | `0` |
| `kmeans_fsm.sv` | FSM 11 trạng thái (`K1..K6`) | `0` | `0` | `754.1` ALMs | `378` |
| **Tổng cộng dồn (`7` module)** | — | **`1.011.200` bits** | **`187` M10K (`34%`)** | **`2.318.0` ALMs** | **`594`** |
| **Top-Level Fitter (`top_kmeans.sv`)** | **Quartus Cyclone V `5CSEBA6U23I7`** | **`1.011.200` bits** | **`187` M10K (`34%`)** | **`2.487` ALMs (`6%`)** | **`594` (`<1%`)** |

> [!IMPORTANT]
> **Giải thích vật lý hai chênh lệch trọng yếu trên Quartus Fitter:**
> 1. **Tại sao BRAM thực tế là `187` khối M10K (`1.011.200` bits)?** Phần cứng BRAM M10K của Intel Cyclone V làm tròn độ sâu địa chỉ lên lũy thừa của `2` (`5.056 → 8.192` ô; `316 → 512` ô) và cố định port aspect ratio tối đa `32-bit`/`40-bit` trên mỗi khối M10K (`128-bit = 4` khối song song theo chiều rộng), dẫn đến tổng M10K đúng bằng `128 + 14 + 45 = 187` khối (`1.011.200` bits).
> 2. **Tại sao tổng Fit toàn khối (`2.487` ALMs) cao hơn tổng cộng dồn (`2.318` ALMs) `+169` ALMs?** Quartus Fitter tính thêm `ALM packing` và logic ghép/định tuyến liên khối trên `5CSEBA6U23I7`, vẫn chỉ chiếm `6%` tổng chip (`41.910` ALMs) với **`0` DSP**.

### 4.2. Định thời Tĩnh Multi-Corner STA, Độ trễ Chu kỳ & Công suất

| Thông số Phân tích | Kết quả Đo / Tham số | Chi tiết Kỹ thuật |
| :--- | :---: | :--- |
| **STA Slow Corner (`100°C`, `1.1V`)** | **`Fmax = 60.74 MHz`** | Setup Slack **`WNS = +3.536 ns`** · Hold Slack **`WHS = +0.248 ns`** (vượt mục tiêu `50 MHz`). |
| **STA Cold Corner (`-40°C`, `1.1V`)** | **`Fmax = 57.92 MHz`** | Setup Slack **`WNS = +2.735 ns`**. |
| **Critical Path (Đường găng định thời)** | **Nhánh `kmeans_fsm` / RMW** | Đường tổ hợp điều phối từ `kmeans_fsm` qua đường ống RMW `majority_accum_bank` và mạng định tuyến liên khối (`tổ hợp < 16.5 ns`). |
| **Độ trễ pha `S_ACCUM_VOTE`** | **`81` chu kỳ / mẫu** | Pipeline đọc-cộng-ghi `79 + 2 = 81` clk/mẫu $\longrightarrow$ gộp cả bước tính khoảng cách 4 tâm là **`406` chu kỳ / mẫu**. |
| **Tổng thời gian phiên chạy (`50 MHz`)** | **`0.960 ms` (`A01`) / `5.41 ms` (Max)** | Thực đo ModelSim `A01` ($N=36$, `3` vòng) = **`47.978` chu kỳ (`0.960 ms`)**; trường hợp xấu nhất ($N=64, I=10$) $\approx \mathbf{270.300}$ chu kỳ (`5.41 ms`). |
| **Công suất PowerPlay (`Quartus`)** | **`TBD`** | Chưa chạy Quartus PowerPlay Power Analyzer sau Place & Route (`sẽ bổ sung từ tệp .pow.rpt thực tế`). |
