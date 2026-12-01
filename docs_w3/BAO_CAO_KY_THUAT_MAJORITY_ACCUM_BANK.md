# Báo Cáo Kỹ Thuật: Module `majority_accum_bank.sv` (128-Lane Parallel Bit-Frequency Accumulator)

> [!NOTE]
> **Thông tin Kiểm chứng (Xác nhận từ ModelSim & Quartus Prime 20.1):**
> - **Mã nguồn RTL:** `majority_accum_bank.sv` (515 dòng).
> - **Mô phỏng đơn thể (`tb_majority_accum_bank.sv`):** **158 / 158 TESTS PASSED (0 FAILED, Errors: 0, Warnings: 0)**.
> - **Tổng hợp thực đo trong `kmeans_core` (Intel Cyclone V `5CSEBA6U23I7`):** **962.9 ALMs**, **1.888 ALUTs**, **191 Registers**, **45 M10K (283.136 bits)**, **0 DSP**.

---

## 1. Mô tả Chức năng Module

<div class="module-datasheet-fn" data-teaser="Ngân hàng tích lũy tần suất bit 128 làn 7-bit song song (316 word (896-bit) BRAM) dùng pipeline RMW 2 nhịp clock không stall và tự xóa 316 chu kỳ.">
<p class="module-role-lead">Module <code>majority_accum_bank.sv</code> đóng vai trò ngân hàng tích lũy tần suất bit theo từng cụm (K = 4 cụm, 128 làn bộ đếm 7-bit song song) cho pha cập nhật tâm cụm không dùng bộ chia của lõi Binary K-Means.</p>
<div class="module-spec-strip">
<div class="module-spec-cell"><span class="spec-k">Cấu trúc BRAM 896-bit</span><span class="spec-v">316 word (896-bit)</span></div>
<div class="module-spec-cell"><span class="spec-k">Độ rộng tích lũy</span><span class="spec-v">128 làn × 7-bit/clk</span></div>
<div class="module-spec-cell"><span class="spec-k">Đường ống RMW &amp; Clear</span><span class="spec-v">2 clk/word · 316 clk Clear</span></div>
<div class="module-spec-cell"><span class="spec-k">Tài nguyên Cyclone V</span><span class="spec-v">45 M10K · 962.9 ALMs · 0 DSP</span></div>
</div>
<div class="module-pipeline-steps">
<div class="pipeline-step-row"><span class="pipeline-step-num">01</span><div class="pipeline-step-content"><div class="pipeline-step-title">Quét xóa trắng tự động đầu vòng lặp</div><p class="pipeline-step-desc">Khối quét xóa K1 (<code>clear_start</code>) tự động xóa tuần tự toàn bộ 316 word (896-bit) trong <code>ram_block</code> cùng 4 thanh ghi sĩ số <code>cluster_counts[0..3]</code> trong đúng 316 chu kỳ trước khi bật <code>clear_done</code>.</p></div></div>
<div class="pipeline-step-row"><span class="pipeline-step-num">02</span><div class="pipeline-step-content"><div class="pipeline-step-title">Tích lũy Read-Modify-Write 128 làn 0-stall</div><p class="pipeline-step-desc">Đường ống RMW 2 chu kỳ (<code>K4A → K6 → K2 → K5 → K4B → K6</code>) đọc giá trị cũ, cộng song song 128 làn với bit của <code>sample_word_d1</code> và ghi trả BRAM; tại Word 78 (128-bit) tự tăng sĩ số <code>cluster_counts[target_cluster_id]</code>.</p></div></div>
<div class="pipeline-step-row"><span class="pipeline-step-num">03</span><div class="pipeline-step-content"><div class="pipeline-step-title">Xuất đồng pha sang Majority Voter</div><p class="pipeline-step-desc">Ở pha <code>S_UPDATE_CENTROIDS</code>, khối xuất đồng thời 128 bộ đếm <code>bit_counts_out</code> (896-bit) và sĩ số cụm <code>cluster_sample_count</code> trễ +1 clk khớp <code>read_valid</code> sang <code>majority_voter.sv</code>.</p></div></div>
</div>
<div class="module-guard-callout"><div class="guard-callout-title">Ưu tiên Clear tuyệt đối &amp; Cách ly Reset M10K</div><p class="guard-callout-body">Tín hiệu <code>clear_start</code> có mức ưu tiên cao nhất để xả tức thời các thanh ghi đường ống K2/K3/K7 và chặn ghi sai trong khi <code>clearing = 1</code>; đồng thời mảng <code>ram_block</code> không nối <code>rst_n</code> để Quartus ánh xạ trọn vào 45 khối M10K.</p></div>
</div>

---

## 2. Sơ đồ Khối Kiến trúc

![Sơ đồ khối module majority_accum_bank](./majority_accum_bank_schematic.svg)

---

## 3. Bảng Giải thích Tín hiệu & Tham số

### 3.1. Các Cổng Giao Tiếp (9 Input / 4 Output)

| Tên tín hiệu | Hướng | Độ rộng | Khối liên kết | Giải thích chức năng |
| :--- | :---: | :---: | :---: | :--- |
| `clk` | Input | 1 bit | `K1..K3`, `K6`, `K7` | Xung nhịp hệ thống (50 MHz, chu kỳ 20 ns). |
| `rst_n` | Input | 1 bit | `K1`, `K2`, `K3`, `K7` | Reset bất đồng bộ mức thấp (0) cho FSM/pipeline/bộ đếm; cách ly khỏi BRAM `K6`. |
| `clear_start` | Input | 1 bit | `K1`, `K2`, `K3`, `K7` | Xung kích hoạt quét xóa 316 word (896-bit) BRAM & 4 thanh ghi sĩ số; ưu tiên cao nhất (xả tức thời `K2/K3/K7`). |
| `accum_en` | Input | 1 bit | `K2`, `K3` | Cho phép kích hoạt RMW cộng các bit 1 của `sample_word` vào (`target_cluster_id`, `word_idx`) (bị bỏ qua khi đang Clear). |
| `target_cluster_id` | Input | `[1:0]` | `K3`, `K4A` | Mã cụm thắng cuộc (0..3) nhận phiếu bầu của mẫu hiện hành. |
| `word_idx` | Input | `[6:0]` | `K3`, `K4A` | Chỉ số word (128-bit) hiện hành (0..78), dùng chung cho cả pha Tích lũy và pha Đọc biểu quyết. |
| `sample_word` | Input | `[127:0]` | `K2` | Word (128-bit) dữ liệu mẫu đọc từ `u_sample_ram`, được giữ trễ 1 clk sang `sample_word_d1` ở `K2`. |
| `read_en` | Input | 1 bit | `K4A`, `K7` | Yêu cầu đọc 128 bộ đếm của cụm `read_cluster_id` tại `word_idx` sang `majority_voter`. |
| `read_cluster_id` | Input | `[1:0]` | `K4A`, `K7` | Mã cụm (0..3) cần đọc dữ liệu phiếu trong pha `S_UPDATE_CENTROIDS`. |
| `clear_done` | Output | 1 bit | Từ `K1` | Xung 1 chu kỳ báo vừa xóa xong ô cuối 315 (`clear_cnt == 315`). |
| `bit_counts_out` | Output | `[127:0][6:0]` | Từ `K8` | Mảng 128 bộ đếm phiếu 7-bit (896-bit) nối trực tiếp ra từ `bram_rd_data` (trễ 1 clk sau `read_en`). |
| `read_valid` | Output | 1 bit | Từ `K7` | Cờ báo hiệu `bit_counts_out` và `cluster_sample_count` đang hợp lệ ở chu kỳ hiện tại (trễ 1 clk). |
| `cluster_sample_count` | Output | `[6:0]` | Từ `K7` | Sĩ số mẫu N_k (0..64) của `read_cluster_id`, đồng pha với `read_valid` (0 khi `read_valid = 0`). |

### 3.2. Tín hiệu Nội bộ & Tham số Chính

| Nhóm | Tên | Độ rộng / Giá trị | Giải thích |
| :--- | :--- | :---: | :--- |
| Bộ nhớ BRAM (`K6`) | `ram_block` | 316 × 896b | Mảng `[TOTAL_WORDS-1:0]` gồm 316 word (896-bit) = 128 làn 7-bit (M10K, không nối `rst_n`). |
| Thanh ghi (`K3`) | `cluster_counts` | 4 × `[6:0]` | Mảng 4 thanh ghi sĩ số mẫu N_0..N_3, tăng +1 tại Word 78 (128-bit) khi `accum_en = 1`. |
| Clear Engine (`K1`) | `clear_cnt` / `clearing` | `[8:0]` / 1 bit | Bộ đếm địa chỉ quét xóa (0..315) và cờ trạng thái đang trong chu trình Sweep Clear. |
| Pipeline RMW (`K2`) | `accum_en_d1` / `sample_word_d1` / `bram_wr_addr_accum_d1` | 1b / `[127:0]` / `[8:0]` | Tập thanh ghi giữ trễ 1 clk từ địa chỉ đọc `bram_rd_addr` và dữ liệu mẫu để ghi lại sau khi BRAM xuất dữ liệu. |
| Dây tổ hợp (`K4/K5/K6`) | `bram_rd_addr` / `bram_wr_addr` / `bram_wr_en` | `[8:0]` / `[8:0]` / 1b | Bus địa chỉ đọc/ghi 9-bit (`cluster_id * 79 + word_idx`) và cờ cho phép ghi ưu tiên `clearing > accum_en_d1`. |
| Bus 896-bit (`K4..K6`) | `bram_rd_data` / `bram_wr_data` / `accum_modified_data` | `[127:0][6:0]` (×3) | Word (896-bit) đọc BRAM, dữ liệu ghi sau MUX và kết quả 128 bộ cộng làn `bram_rd_data[i] + sample_word_d1[i]`. |
| Tham số chính | `BUS_WIDTH` / `D_WIDTH` / `N_WORDS` / `K_CLUSTERS` / `MAX_SAMPLES` | 128 / 10000 / 79 / 4 / 64 | Các tham số cấu hình kích thước bus, vector 79 word (128-bit), 4 cụm và ngưỡng tối đa 64 mẫu. |
| Tham số độ rộng & cục bộ | `WORD_IDX_WIDTH` / `CLUSTER_ID_WIDTH` / `SAMPLE_CNT_WIDTH` / `BIT_CNT_WIDTH` / `TOTAL_WORDS` / `BRAM_ADDR_WIDTH` / `BRAM_DATA_WIDTH` | 7 / 2 / 7 / 7 / 316 / 9 / 896 | Các độ rộng địa chỉ, bộ đếm 0..64 và kích thước vật lý BRAM (316 word × 896-bit). |
