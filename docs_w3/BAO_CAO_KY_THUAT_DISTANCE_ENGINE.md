# Báo Cáo Kỹ Thuật: Module `distance_engine.sv` (Hamming Distance Datapath Engine)

> [!NOTE]
> **Thông tin Kiểm chứng (Xác nhận từ ModelSim & Quartus Prime 20.1):**
> - **Mã nguồn RTL:** `distance_engine.sv` (266 dòng).
> - **Mô phỏng đơn thể (`tb_distance_engine_full.sv`):** **23 / 23 TESTS PASSED (0 FAILED, Errors: 0, Warnings: 0)**.
> - **Tổng hợp thực đo trong `kmeans_core` (Intel Cyclone V `5CSEBA6U23I7`):** **218.9 ALMs**, **328 ALUTs**, **21 Registers**, **0 M10K**, **0 DSP**.

---

## 1. Mô tả Chức năng Module

<div class="module-datasheet-fn" data-teaser="Động cơ tính khoảng cách Hamming SIMD 128-bit (0 DSP): XOR song song, cây Wallace PopCount 7 tầng và bộ tích lũy qua 79 word (128-bit).">
<p class="module-role-lead">Module <code>distance_engine.sv</code> đóng vai trò động cơ tính khoảng cách Hamming SIMD 128-bit (0 DSP) bên trong <code>kmeans_core.sv</code>.</p>
<div class="module-spec-strip">
<div class="module-spec-cell"><span class="spec-k">Độ rộng xử lý SIMD</span><span class="spec-v">128 bit/clk (XOR)</span></div>
<div class="module-spec-cell"><span class="spec-k">Kiến trúc PopCount</span><span class="spec-v">Wallace Tree 7 tầng</span></div>
<div class="module-spec-cell"><span class="spec-k">Chu kỳ tích lũy</span><span class="spec-v">79 word (128-bit) / mẫu</span></div>
<div class="module-spec-cell"><span class="spec-k">Tài nguyên Cyclone V</span><span class="spec-v">218.9 ALMs · 21 Regs · 0 DSP</span></div>
</div>
<div class="module-pipeline-steps">
<div class="pipeline-step-row"><span class="pipeline-step-num">01</span><div class="pipeline-step-content"><div class="pipeline-step-title">So khớp XOR &amp; Khóa mặt nạ Word 78</div><p class="pipeline-step-desc">Mỗi chu kỳ 50 MHz, Tầng 1 thực hiện XOR 128-bit giữa <code>sample_word</code> và <code>centroid_word</code> thành <code>diff_bits</code>; khi <code>is_last_word = 1</code>, ép 112 bit đệm cao [127:16] về 0.</p></div></div>
<div class="pipeline-step-row"><span class="pipeline-step-num">02</span><div class="pipeline-step-content"><div class="pipeline-step-title">Nén PopCount 7 tầng không dùng DSP</div><p class="pipeline-step-desc">Cây cộng nén nhị phân Wallace Tree 7 tầng (Tầng 2) đếm nhanh tổng số bit 1 trong <code>diff_bits</code>, xuất khoảng cách cục bộ <code>word_dist</code> (0..128) hoàn toàn tổ hợp.</p></div></div>
<div class="pipeline-step-row"><span class="pipeline-step-num">03</span><div class="pipeline-step-content"><div class="pipeline-step-title">Tích lũy nối tiếp suốt 79 word (128-bit)</div><p class="pipeline-step-desc">Tầng 3 nạp đè <code>word_dist</code> tại Word 0 (<code>accum_clr = 1</code>), rồi cộng dồn qua Word 1..78 (<code>accum_en = 1</code>) thành tổng khoảng cách <code>total_dist</code> (0..10.000).</p></div></div>
</div>
<div class="module-guard-callout"><div class="guard-callout-title">Ưu tiên nạp đầu vector &amp; Che bit đệm 10.000 chiều</div><p class="guard-callout-body">Tín hiệu <code>accum_clr</code> có mức ưu tiên cao hơn <code>accum_en</code> để nạp thẳng Word 0 không tốn chu kỳ xóa đệm; đồng thời mặt nạ <code>is_last_word</code> đảm bảo 112 bit padding tại Word 78 (128-bit) không bao giờ làm sai lệch tổng khoảng cách 10.000 bit.</p></div>
</div>

---

## 2. Sơ đồ Khối Kiến trúc

![Sơ đồ khối module distance_engine](./distance_engine_schematic.svg)

---

## 3. Bảng Giải thích Tín hiệu & Tham số

### 3.1. Các Cổng Giao Tiếp (7 Input / 1 Output)

| Tên tín hiệu | Hướng | Độ rộng | Khối liên kết | Giải thích chức năng |
| :--- | :---: | :---: | :---: | :--- |
| `clk` | Input | 1 bit | `Tầng 3.B` | Xung nhịp hệ thống (50 MHz, chu kỳ 20 ns). |
| `rst_n` | Input | 1 bit | `Tầng 3.B` | Tín hiệu Reset bất đồng bộ tích cực mức thấp (0), đưa thanh ghi `total_dist` về `16'd0`. |
| `accum_clr` | Input | 1 bit | `Tầng 3.B` | Xóa & nạp đè đầu vector (mức 1: chốt thẳng `{8'd0, word_dist}` vào `total_dist` ở Word 0, ưu tiên cao hơn `accum_en`). |
| `accum_en` | Input | 1 bit | `Tầng 3.B` | Cho phép cộng dồn tiếp `total_dist <= next_accum` ở mỗi word kế tiếp; mức 0 giữ nguyên giá trị hiện tại (*Hold*). |
| `is_last_word` | Input | 1 bit | `Tầng 1` | Cờ báo word (128-bit) cuối cùng Word 78 (`word_idx == 7'd78`): giữ [15:0], triệt tiêu 112 bit đệm [127:16] về 0. |
| `sample_word` | Input | `[127:0]` | `Tầng 1` | Word (128-bit) dữ liệu của vector mẫu đọc từ `u_sample_ram`. |
| `centroid_word` | Input | `[127:0]` | `Tầng 1` | Word (128-bit) dữ liệu của vector tâm cụm đọc từ `u_centroid_ram`. |
| `total_dist` | Output | `[15:0]` | Từ `Tầng 3.B` | Tổng khoảng cách Hamming tích lũy của vector 10.000 bit (0..10.000), cấp về `u_kmeans_fsm` / `u_min_comparator` và phản hồi về `Tầng 3.A`. |

### 3.2. Tín hiệu Nội bộ & Tham số Chính

| Nhóm | Tên | Độ rộng / Giá trị | Giải thích |
| :--- | :--- | :---: | :--- |
| Nội bộ | `diff_bits` | `[127:0]` | Vector 128-bit đánh dấu các vị trí bit khác nhau sau 128 cổng XOR và mặt nạ Word 78 (`Tầng 1` → `Tầng 2`). |
| Nội bộ | `word_dist` | `[7:0]` | Số bit 1 (khoảng cách Hamming cục bộ 0..128) của word (128-bit) hiện tại từ đầu ra Tầng 7 của Wallace Tree (`Tầng 2` → `Tầng 3.A` & `3.B`). |
| Nội bộ | `next_accum` | `[15:0]` | Giá trị tổng tổ hợp `total_dist + {8'd0, word_dist}` chuẩn bị chốt vào thanh ghi `total_dist` (`Tầng 3.A` → `Tầng 3.B`). |
| Tham số | `BUS_WIDTH` / `D_WIDTH` | 128 / 10000 | Độ rộng bus SIMD và tổng số chiều đặc trưng của mỗi vector nhị phân. |
| Tham số | `N_WORDS` / `VALID_BITS_LAST` | 79 / 16 | Số word (128-bit) trên 1 vector (Word 0..78) và số bit dữ liệu thực ở word (128-bit) cuối cùng Word 78. |
| Tham số | `WORD_DIST_WIDTH` / `ACCUM_WIDTH` | 8 / 16 | Độ rộng bus đếm từng word (0..128) và độ rộng thanh ghi tổng tích lũy (0..10.000). |
