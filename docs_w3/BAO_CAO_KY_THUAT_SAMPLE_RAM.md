# Báo Cáo Kỹ Thuật: Module `sample_ram.sv` (Single-Bank Simple Dual-Port BRAM)

> [!NOTE]
> **Thông tin Kiểm chứng (Xác nhận từ ModelSim & Quartus Prime 20.1):**
> - **Mã nguồn RTL:** `sample_ram.sv` (300 dòng).
> - **Mô phỏng đơn thể (`tb_sample_ram.sv`):** **19 / 19 PASSED (0 FAILED, 36.717 điểm kiểm tra chu kỳ liên tục, Errors: 0, Warnings: 0)**.
> - **Tổng hợp thực đo trong `top_kmeans` (`kmeans_core` — Intel Cyclone V 5CSEBA6U23I7):** **17.6 ALMs**, **35 ALUTs**, **1 Register**, **128 M10K (647.168 bits)**, **0 DSP**.

---

## 1. Mô tả Chức năng Module

<div class="module-datasheet-fn" data-teaser="Bộ đệm đơn ngân hàng Simple Dual-Port BRAM lưu tối đa 64 mẫu 10.000-bit (5.056 word (128-bit)), đọc đồng bộ trễ +1 clk.">
<p class="module-role-lead">Module <code>sample_ram.sv</code> đóng vai trò bộ đệm lưu trữ mẫu đầu vào đơn ngân hàng (Simple Dual-Port Synchronous BRAM) cho tối đa 64 vector 10.000-bit trong <code>top_kmeans.sv</code>.</p>
<div class="module-spec-strip">
<div class="module-spec-cell"><span class="spec-k">Dung lượng lưu trữ</span><span class="spec-v">64 mẫu × 79 word (128-bit)</span></div>
<div class="module-spec-cell"><span class="spec-k">Tổng không gian nhớ</span><span class="spec-v">5.056 word (128-bit)</span></div>
<div class="module-spec-cell"><span class="spec-k">Độ trễ đọc đồng bộ</span><span class="spec-v">+1 clk khớp rd_valid</span></div>
<div class="module-spec-cell"><span class="spec-k">Tài nguyên Cyclone V</span><span class="spec-v">128 M10K · 17.6 ALMs · 0 DSP</span></div>
</div>
<div class="module-pipeline-steps">
<div class="pipeline-step-row"><span class="pipeline-step-num">01</span><div class="pipeline-step-content"><div class="pipeline-step-title">Ghi tuyến tính Burst DMA</div><p class="pipeline-step-desc">Cổng ghi tiếp nhận tuần tự 1 word (128-bit) mỗi chu kỳ qua địa chỉ 1D <code>wr_addr</code> (dải hợp lệ 0..5055) vào mảng <code>ram_samples</code>.</p></div></div>
<div class="pipeline-step-row"><span class="pipeline-step-num">02</span><div class="pipeline-step-content"><div class="pipeline-step-title">Ánh xạ tọa độ đọc 2D $\to$ 1D</div><p class="pipeline-step-desc">Khối K2 quy đổi tổ hợp cặp (<code>rd_sample_id</code>, <code>rd_word_idx</code>) sang địa chỉ tuyến tính <code>bram_rd_addr</code> trong 0 chu kỳ.</p></div></div>
<div class="pipeline-step-row"><span class="pipeline-step-num">03</span><div class="pipeline-step-content"><div class="pipeline-step-title">Xuất đồng pha &amp; phân phối đa đích</div><p class="pipeline-step-desc">Mảng <code>ram_samples</code> xuất <code>sample_word</code> trễ đúng +1 chu kỳ clock, khớp cờ <code>rd_valid</code> tới <code>distance_engine.sv</code>, <code>majority_accum_bank.sv</code> và <code>kmeans_fsm.sv</code>.</p></div></div>
</div>
<div class="module-guard-callout"><div class="guard-callout-title">Khóa biên địa chỉ &amp; Cách ly Reset M10K</div><p class="guard-callout-body">Tầng bảo vệ K2 tạo <code>bram_wr_en</code> chặn ghi tràn ở dải 5056..8191, đồng thời cách ly tín hiệu <code>rst_n</code> khỏi <code>ram_samples</code> để Quartus suy diễn chuẩn M10K vật lý và giữ nguyên mẫu đã nạp khi reset FSM.</p></div>
</div>

---

## 2. Sơ đồ Khối Kiến trúc

![Sơ đồ khối module sample_ram](./sample_ram_schematic.svg)

---

## 3. Bảng Giải thích Tín hiệu & Tham số

### 3.1. Các Cổng Giao Tiếp (8 Input / 2 Output)

| Tên tín hiệu | Hướng | Độ rộng | Khối liên kết | Giải thích chức năng |
| :--- | :---: | :---: | :---: | :--- |
| `clk` | Input | 1 bit | `K1`, `K3` | Xung nhịp hệ thống (50 MHz, chu kỳ 20 ns). |
| `rst_n` | Input | 1 bit | Chỉ `K1` | Reset bất đồng bộ tích cực mức thấp (0), chỉ đưa `rd_valid` về 0; cách ly khỏi `K3` để suy diễn M10K. |
| `wr_en` | Input | 1 bit | `K2` | Tín hiệu cho phép ghi từ kênh nạp mẫu DMA/Host (`sample_wr_en`), qua khóa biên `K2` thành `bram_wr_en`. |
| `wr_addr` | Input | `[12:0]` | `K2`, `K3` | Địa chỉ ghi tuyến tính 1D (0..5055 hợp lệ; 5056..8191 bị `K2` chặn ghi tràn). |
| `wr_data` | Input | `[127:0]` | `K3` | Word (128-bit) dữ liệu mẫu nạp trực tiếp vào cổng ghi đồng bộ của `ram_samples`. |
| `rd_en` | Input | 1 bit | `K1` | Yêu cầu đọc từ `u_kmeans_fsm`; đi qua 1 tầng thanh ghi `K1` để xuất `rd_valid` trễ 1 chu kỳ. |
| `rd_sample_id` | Input | `[5:0]` | `K2` | Mã định danh mẫu cần đọc (0..63) từ bộ đếm mẫu của `u_kmeans_fsm`. |
| `rd_word_idx` | Input | `[6:0]` | `K2` | Chỉ số word (0..78) cần đọc trong mẫu từ bộ đếm của `u_kmeans_fsm`. |
| `sample_word` | Output | `[127:0]` | Từ `K3` | Word (128-bit) dữ liệu mẫu đọc đồng bộ trễ +1 clk, cấp cho `distance_engine`, `majority_accum_bank` và `kmeans_fsm`. |
| `rd_valid` | Output | 1 bit | Từ `K1` | Cờ xác nhận `sample_word` hợp lệ ở ngõ ra (đồng pha chính xác với độ trễ +1 clk của `K3`). |

### 3.2. Tín hiệu Nội bộ & Tham số Chính

| Nhóm | Tên | Độ rộng / Giá trị | Giải thích |
| :--- | :--- | :---: | :--- |
| Bộ nhớ BRAM | `ram_samples` | 5.056 × 128-bit | Mảng nhớ Simple Dual-Port (`[TOTAL_WORDS-1:0]`) ánh xạ vào M10K (647.168 bits, không reset). |
| Nội bộ (`K2`) | `bram_rd_addr` | `[12:0]` | Địa chỉ đọc 1D tính tổ hợp theo công thức `rd_sample_id * N_WORDS + rd_word_idx` (0..5055). |
| Nội bộ (`K2`) | `bram_wr_en` | 1 bit | Cờ ghi thực sự vào `ram_samples`: chỉ bằng 1 khi `wr_en && (wr_addr <= TOTAL_WORDS - 1)`. |
| Tham số | `BUS_WIDTH` / `D_WIDTH` | 128 / 10000 | Độ rộng bus SIMD và tổng số chiều đặc trưng nhị phân trên mỗi mẫu. |
| Tham số | `N_WORDS` / `WORD_IDX_WIDTH` | 79 / 7 | Số word (128-bit) trên 1 mẫu (Word 0..78) và độ rộng chỉ số word. |
| Tham số | `MAX_SAMPLES` / `SAMPLE_ID_WIDTH` | 64 / 6 | Số mẫu tối đa bộ nhớ chứa được và độ rộng mã định danh mẫu (0..63). |
| Tham số cục bộ | `TOTAL_WORDS` / `BRAM_ADDR_WIDTH` | 5056 / 13 | Tổng số word (128-bit) (`MAX_SAMPLES * N_WORDS`) và độ rộng bus địa chỉ tuyến tính 13-bit. |
