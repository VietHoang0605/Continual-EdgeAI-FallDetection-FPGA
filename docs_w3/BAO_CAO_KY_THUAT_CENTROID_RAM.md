# Báo Cáo Kỹ Thuật: Module `centroid_ram.sv` (Ping-Pong Dual-Bank BRAM)

> [!NOTE]
> **Thông tin Kiểm chứng (Xác nhận từ ModelSim & Quartus Prime 20.1):**
> - **Mã nguồn RTL:** `centroid_ram.sv` (422 dòng).
> - **Mô phỏng đơn thể (`tb_centroid_ram.sv`):** **21 / 21 PASSED (0 FAILED, 5.928 điểm kiểm tra chu kỳ liên tục, Errors: 0, Warnings: 0)**.
> - **Tổng hợp thực đo trong `kmeans_core` (Intel Cyclone V `5CSEBA6U23I7`):** **58.3 ALMs**, **158 ALUTs**, **3 Registers**, **14 (7+7) M10K (80.896 bits)**, **0 DSP**.

---

## 1. Mô tả Chức năng Module

<div class="module-datasheet-fn" data-teaser="Bộ nhớ tâm cụm Ping-Pong 2 ngân hàng (316 × 128-bit mỗi bank) hỗ trợ ghi tâm mới không stall và đối chiếu hội tụ song song.">
<p class="module-role-lead">Module <code>centroid_ram.sv</code> là bộ nhớ tâm cụm kiến trúc Ping-Pong 2 ngân hàng (<code>ram_bank0</code> và <code>ram_bank1</code>) lưu giữ đồng bộ 4 tâm cụm 10.000-bit (C0..C3) của lõi K-Means.</p>
<div class="module-spec-strip">
<div class="module-spec-cell"><span class="spec-k">Cấu trúc Ping-Pong</span><span class="spec-v">2 Bank × 316 word (128-bit)</span></div>
<div class="module-spec-cell"><span class="spec-k">Sức chứa cụm</span><span class="spec-v">4 cụm × 79 word (128-bit)</span></div>
<div class="module-spec-cell"><span class="spec-k">Đọc kép &amp; Hoán đổi</span><span class="spec-v">+1 clk · 0-stall Swap</span></div>
<div class="module-spec-cell"><span class="spec-k">Tài nguyên Cyclone V</span><span class="spec-v">14 M10K · 58.3 ALMs · 0 DSP</span></div>
</div>
<div class="module-pipeline-steps">
<div class="pipeline-step-row"><span class="pipeline-step-num">01</span><div class="pipeline-step-content"><div class="pipeline-step-title">Đọc đồng thời trên cả 2 ngân hàng</div><p class="pipeline-step-desc">Khối K2 ánh xạ địa chỉ tuyến tính <code>bram_rd_addr</code> cho cả hai bank, xuất song song <code>centroid_word</code> (Active Bank) và <code>standby_rd_data</code> (Standby Bank) trễ 1 clk khớp <code>rd_valid</code>.</p></div></div>
<div class="pipeline-step-row"><span class="pipeline-step-num">02</span><div class="pipeline-step-content"><div class="pipeline-step-title">Ghi tâm mới không stall vào Bank đối diện</div><p class="pipeline-step-desc">Bộ phân luồng ghi <code>bank0_wr_en</code> / <code>bank1_wr_en</code> ép mọi thao tác cập nhật từ <code>majority_voter.sv</code> hoặc sao chép cụm rỗng đi vào ngân hàng <code>~active_bank</code>.</p></div></div>
<div class="pipeline-step-row"><span class="pipeline-step-num">03</span><div class="pipeline-step-content"><div class="pipeline-step-title">Kiểm hội tụ &amp; Đảo Bank trong 1 chu kỳ</div><p class="pipeline-step-desc"><code>kmeans_fsm.sv</code> đối chiếu trọn 316 word (128-bit) giữa hai ngõ ra song song chỉ trong một lượt quét, rồi kích xung <code>bank_swap</code> đảo vai trò đọc/ghi.</p></div></div>
</div>
<div class="module-guard-callout"><div class="guard-callout-title">Cách ly Reset M10K &amp; An toàn Ping-Pong</div><p class="guard-callout-body">Tín hiệu <code>rst_n</code> chỉ đặt lại khối điều khiển K1 (<code>active_bank</code>, <code>rd_valid</code>) và được cách ly khỏi <code>ram_bank0</code> / <code>ram_bank1</code> để Quartus tổng hợp thành 14 khối M10K vật lý; đồng thời xung <code>bank_swap</code> chỉ kích khi đường ống đọc đã rỗng.</p></div>
</div>

---

## 2. Sơ đồ Khối Kiến trúc

![Sơ đồ khối module centroid_ram](./centroid_ram_schematic.svg)

---

## 3. Bảng Giải thích Tín hiệu & Tham số

### 3.1. Các Cổng Giao Tiếp (10 Input / 4 Output)

| Tên tín hiệu | Hướng | Độ rộng | Khối liên kết | Giải thích chức năng |
| :--- | :---: | :---: | :---: | :--- |
| `clk` | Input | 1 bit | `K1`, `K3`, `K4` | Xung nhịp hệ thống (50 MHz, chu kỳ 20 ns). |
| `rst_n` | Input | 1 bit | Chỉ `K1` | Reset bất đồng bộ mức thấp (0), đưa `active_bank` và `rd_valid` về 0; cách ly khỏi `K3/K4` để suy diễn M10K. |
| `bank_swap` | Input | 1 bit | `K1` | Xung 1 chu kỳ đảo `active_bank <= ~active_bank` khi hết pha khởi tạo hoặc chuyển vòng lặp mới (kích khi pipeline đọc rỗng). |
| `wr_en` | Input | 1 bit | `K2` | Cho phép ghi đồng bộ dữ liệu tâm mới vào **Bank Ghi** (`~active_bank`). |
| `wr_cluster_id` | Input | `[1:0]` | `K2` | Mã cụm đích cần ghi (0..3) trên Bank Ghi. |
| `wr_word_idx` | Input | `[6:0]` | `K2` | Chỉ số word (128-bit) cần ghi (0..78) bên trong tâm cụm trên Bank Ghi. |
| `wr_data` | Input | `[127:0]` | `K3`, `K4` | Word (128-bit) dữ liệu tâm cụm ghi vào Bank Ghi (khởi tạo vòng 0, tâm mới từ `majority_voter`, hoặc sao chép cụm rỗng). |
| `rd_en` | Input | 1 bit | `K1` | Kích hoạt đọc đồng bộ tại (`rd_cluster_id`, `rd_word_idx`) trên cả hai ngân hàng và tạo `rd_valid` trễ 1 clk. |
| `rd_cluster_id` | Input | `[1:0]` | `K2` | Mã cụm cần đọc (0..3) cho pha tính khoảng cách, xử lý cụm rỗng, kiểm hội tụ và xuất dòng. |
| `rd_word_idx` | Input | `[6:0]` | `K2` | Chỉ số word (128-bit) cần đọc (0..78) trong tâm cụm. |
| `active_bank` | Output | 1 bit | Từ `K1` | Trạng thái Ping-Pong hiện tại (0: đọc Bank 0 / ghi Bank 1; 1: đọc Bank 1 / ghi Bank 0). |
| `centroid_word` | Output | `[127:0]` | Từ `K5` | Word (128-bit) tâm cụm đọc từ **Bank Đọc** (trễ 1 clk), cấp cho `distance_engine` và `kmeans_fsm`. |
| `standby_rd_data` | Output | `[127:0]` | Từ `K5` | Word (128-bit) tâm cụm đọc song song cùng địa chỉ từ **Bank Ghi** (trễ 1 clk), cấp cho `kmeans_fsm` kiểm tra hội tụ. |
| `rd_valid` | Output | 1 bit | Từ `K1` | Cờ báo hiệu cặp `centroid_word` và `standby_rd_data` đồng thời hợp lệ ở chu kỳ hiện tại (trễ 1 clk). |

### 3.2. Tín hiệu Nội bộ & Tham số Chính

| Nhóm | Tên | Độ rộng / Giá trị | Giải thích |
| :--- | :--- | :---: | :--- |
| Bộ nhớ BRAM | `ram_bank0` / `ram_bank1` | 316 × 128b (×2) | Hai mảng nhớ Simple Dual-Port (`[TOTAL_WORDS-1:0]`), không nối `rst_n` để tổng hợp M10K. |
| Thanh ghi đọc | `bank0_rd_data` / `bank1_rd_data` | `[127:0]` (×2) | Thanh ghi chốt ngõ ra cổng đọc đồng bộ trễ 1 clk tương ứng của Bank 0 (`K3`) và Bank 1 (`K4`). |
| Nội bộ (`K2`) | `bram_wr_addr` / `bram_rd_addr` | `[8:0]` (×2) | Địa chỉ tuyến tính 1D (`cluster_id * 79 + word_idx`, dải sử dụng 0..315) cho cổng ghi và đọc. |
| Nội bộ (`K2`) | `bank0_wr_en` / `bank1_wr_en` | 1 bit (×2) | Cờ cho phép ghi phân luồng theo `active_bank`, bảo đảm luôn chỉ ghi vào ngân hàng đối diện. |
| Tham số | `BUS_WIDTH` / `D_WIDTH` | 128 / 10000 | Độ rộng bus SIMD 128-bit và số chiều vector tâm cụm nhị phân. |
| Tham số | `N_WORDS` / `WORD_IDX_WIDTH` | 79 / 7 | Số word (128-bit) mỗi tâm cụm (Word 0..78) và độ rộng chỉ số word. |
| Tham số | `K_CLUSTERS` / `CLUSTER_ID_WIDTH` | 4 / 2 | Số tâm cụm lưu trên mỗi ngân hàng (C0..C3) và độ rộng mã cụm. |
| Tham số cục bộ | `TOTAL_WORDS` / `BRAM_ADDR_WIDTH` | 316 / 9 | Số word (128-bit) trên mỗi ngân hàng (`4 * 79`) và độ rộng địa chỉ BRAM 9-bit. |
