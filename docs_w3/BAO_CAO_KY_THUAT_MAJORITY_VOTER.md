# Báo Cáo Kỹ Thuật: Module `majority_voter.sv` (128-Lane Combinational Majority Voter)

> [!NOTE]
> **Thông tin Kiểm chứng (Xác nhận từ ModelSim & Quartus Prime 20.1):**
> - **Mã nguồn RTL:** `majority_voter.sv` (277 dòng).
> - **Mô phỏng đơn thể (`tb_majority_voter.sv`):** **465 / 465 TESTS PASSED (0 FAILED, Errors: 0, Warnings: 0)**.
> - **Tổng hợp thực đo trong `kmeans_core` (Intel Cyclone V `5CSEBA6U23I7`):** **257.0 ALMs**, **514 ALUTs**, **0 Registers**, **0 M10K**, **0 DSP**.

---

## 1. Mô tả Chức năng Module

<div class="module-datasheet-fn" data-teaser="Bộ biểu quyết đa số tổ hợp 128 làn song song (0 chu kỳ trễ), thay bộ chia bằng dịch trái 8-bit, tách cờ cụm rỗng và khóa mặt nạ Word 78 (128-bit).">
<p class="module-role-lead">Module <code>majority_voter.sv</code> là bộ biểu quyết đa số tổ hợp 128 làn song song (<code>always_comb</code>, 0 Registers, độ trễ 0 chu kỳ) nằm ngay sau <code>majority_accum_bank.sv</code> để tái tạo vector tâm cụm mới.</p>
<div class="module-spec-strip">
<div class="module-spec-cell"><span class="spec-k">Biểu quyết song song</span><span class="spec-v">128 làn / chu kỳ</span></div>
<div class="module-spec-cell"><span class="spec-k">Toán tử không chia</span><span class="spec-v">(C &lt;&lt; 1) &gt;= N_k trên 8-bit</span></div>
<div class="module-spec-cell"><span class="spec-k">Tách cờ &amp; Phá hòa</span><span class="spec-v">empty_cluster · hòa ưu tiên 1</span></div>
<div class="module-spec-cell"><span class="spec-k">Tài nguyên Cyclone V</span><span class="spec-v">257.0 ALMs · 0 Regs · 0 DSP</span></div>
</div>
<div class="module-pipeline-steps">
<div class="pipeline-step-row"><span class="pipeline-step-num">01</span><div class="pipeline-step-content"><div class="pipeline-step-title">Kiểm tra sĩ số cụm &amp; Định tuyến cờ rỗng</div><p class="pipeline-step-desc">Khối K1 kiểm tra <code>cluster_sample_count == '0</code> (<code>is_empty_cluster</code>); nếu cụm rỗng khi <code>valid_in = 1</code> thì hạ <code>new_centroid_valid = 0</code> và dựng cờ <code>empty_cluster = 1</code> cho FSM xử lý.</p></div></div>
<div class="pipeline-step-row"><span class="pipeline-step-num">02</span><div class="pipeline-step-content"><div class="pipeline-step-title">So sánh dịch trái 8-bit thay bộ chia</div><p class="pipeline-step-desc">Khối K2 thực hiện đồng thời 128 phép so sánh <code>(CMP_WIDTH'(C) &lt;&lt; 1) &gt;= CMP_WIDTH'(N_k)</code> trên 8-bit (chống tràn khi N_k = 64), ưu tiên chốt bit 1 nếu hòa.</p></div></div>
<div class="pipeline-step-row"><span class="pipeline-step-num">03</span><div class="pipeline-step-content"><div class="pipeline-step-title">Khóa mặt nạ Word 78 (128-bit) xuất tâm mới</div><p class="pipeline-step-desc">Khi <code>is_last_word = 1</code>, khối K3 áp <code>LAST_WORD_MASK</code> để giữ 16 bit dữ liệu thật [15:0] và ép sạch 112 bit padding [127:16] về 0 trên <code>new_centroid_word</code>.</p></div></div>
</div>
<div class="module-guard-callout"><div class="guard-callout-title">Chống tràn ngưỡng N_k = 64 &amp; Ngăn ghi nhầm cụm rỗng</div><p class="guard-callout-body">Mở rộng độ rộng phép so sánh lên <code>CMP_WIDTH = 8</code> bit giúp 2 × 64 = 128 không bị tràn 7-bit; đồng thời cơ chế tách đôi hai cờ <code>new_centroid_valid</code> và <code>empty_cluster</code> ngăn <code>centroid_ram.sv</code> ghi đè rác vào Standby Bank khi một cụm không có mẫu.</p></div>
</div>

---

## 2. Sơ đồ Khối Kiến trúc

![Sơ đồ khối module majority_voter](./majority_voter_schematic.svg)

---

## 3. Bảng Giải thích Tín hiệu & Tham số

### 3.1. Các Cổng Giao Tiếp (4 Input / 3 Output)

| Tên tín hiệu | Hướng | Độ rộng | Khối liên kết | Giải thích chức năng |
| :--- | :---: | :---: | :---: | :--- |
| `valid_in` | Input | 1 bit | `K1`, `K3` | Cờ báo dữ liệu đầu vào hợp lệ nhận từ `read_valid` của `u_majority_accum_bank`. |
| `is_last_word` | Input | 1 bit | `K3` | Cờ báo word (128-bit) cuối cùng Word 78 (`voter_is_last_word` đã căn trễ 1 clk từ `u_kmeans_fsm`), kích hoạt mặt nạ `[127:16] = 0`. |
| `bit_counts_in` | Input | `[127:0][6:0]` | `K2` | Mảng 128 bộ đếm số phiếu bit 1 (7-bit/làn, 896-bit) nối thẳng từ `bit_counts_out` của `u_majority_accum_bank`. |
| `cluster_sample_count` | Input | `[6:0]` | `K1`, `K2` | Sĩ số mẫu thực tế N_k (0..64) của cụm đang đọc, dùng làm ngưỡng so sánh và kiểm tra rỗng. |
| `new_centroid_word` | Output | `[127:0]` | Từ `K3` | Word (128-bit) tâm cụm mới đã biểu quyết và lọc mặt nạ Word 78 (128-bit), nối sang `centroid_wr_data` qua `u_kmeans_fsm`. |
| `new_centroid_valid` | Output | 1 bit | Từ `K1` | Cờ xác nhận tâm mới hợp lệ (`valid_in && !is_empty_cluster`) để cho phép ghi vào `centroid_ram`. |
| `empty_cluster` | Output | 1 bit | Từ `K1` | Cờ cảnh báo cụm rỗng (`valid_in && is_empty_cluster`) báo về `u_kmeans_fsm` ghi nhận `empty_cluster_map`. |

### 3.2. Tín hiệu Nội bộ & Tham số Chính

| Nhóm | Tên | Độ rộng / Giá trị | Giải thích |
| :--- | :--- | :---: | :--- |
| Nội bộ (`K1`) | `is_empty_cluster` | 1 bit | Cờ tổ hợp xác nhận `cluster_sample_count == '0`, tách điều kiện rỗng dùng chung cho `K1`, `K2` và `K3`. |
| Nội bộ (`K2`) | `voted_word_raw` | `[127:0]` | Kết quả biểu quyết thô 128-bit trước khi đi qua tầng lọc mặt nạ `LAST_WORD_MASK` ở `K3`. |
| Tham số | `BUS_WIDTH` / `D_WIDTH` | 128 / 10000 | Độ rộng bus SIMD (128 làn so sánh song song) và tổng số chiều đặc trưng. |
| Tham số | `VALID_BITS_LAST` / `UNUSED_BITS_LAST` | 16 / 112 | Số bit dữ liệu thật [15:0] và số bit đệm cần ép 0 (`[127:16]`, localparam) tại Word 78 (128-bit). |
| Tham số | `MAX_SAMPLES` / `SAMPLE_CNT_WIDTH` / `BIT_CNT_WIDTH` | 64 / 7 / 7 | Sĩ số mẫu tối đa và độ rộng bus bộ đếm sĩ số / phiếu (0..64). |
| Tham số cục bộ | `LAST_WORD_MASK` | `128'h0000...FFFF` | Hằng số mặt nạ bit giữ [15:0] bằng 1 và xóa [127:16] về 0 khi `is_last_word = 1`. |
| Tham số cục bộ | `CMP_WIDTH` | 8 | Độ rộng phép so sánh mở rộng `max(7, 7) + 1 = 8` bit nhằm tránh tràn khi tính 2 × 64 = 128. |
