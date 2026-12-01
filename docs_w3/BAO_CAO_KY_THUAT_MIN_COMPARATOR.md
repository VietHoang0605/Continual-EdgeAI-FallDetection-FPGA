# Báo Cáo Kỹ Thuật: Module `min_comparator.sv` (4-Way Combinational Min Comparator Tree)

> [!NOTE]
> **Thông tin Kiểm chứng (Xác nhận từ ModelSim & Quartus Prime 20.1):**
> - **Mã nguồn RTL:** `min_comparator.sv` (129 dòng).
> - **Mô phỏng đơn thể (`tb_min_comparator.sv`):** **117 / 117 TESTS PASSED (0 FAILED, Errors: 0, Warnings: 0)**.
> - **Tổng hợp thực đo trong `kmeans_core` (Intel Cyclone V `5CSEBA6U23I7`):** **49.2 ALMs**, **112 ALUTs**, **0 Registers**, **0 M10K**, **0 DSP**.

---

## 1. Mô tả Chức năng Module

<div class="module-datasheet-fn" data-teaser="Cây so sánh cực tiểu 4 nhánh thuần tổ hợp (always_comb, 0 chu kỳ trễ), phá hòa cứng ưu tiên ID cụm nhỏ hơn (C0 > C1 > C2 > C3).">
<p class="module-role-lead">Module <code>min_comparator.sv</code> là cây so sánh cực tiểu 4 nhánh bằng mạch tổ hợp thuần túy (<code>always_comb</code>, 0 Registers, độ trễ 0 chu kỳ clock) tìm cụm gần nhất cho từng mẫu.</p>
<div class="module-spec-strip">
<div class="module-spec-cell"><span class="spec-k">Số nhánh đầu vào</span><span class="spec-v">4 cụm × 16-bit (C0..C3)</span></div>
<div class="module-spec-cell"><span class="spec-k">Độ sâu logic</span><span class="spec-v">2 tầng cây nhị phân</span></div>
<div class="module-spec-cell"><span class="spec-k">Độ trễ &amp; Phá hòa</span><span class="spec-v">0 clk · &lt;= ưu tiên ID nhỏ</span></div>
<div class="module-spec-cell"><span class="spec-k">Tài nguyên Cyclone V</span><span class="spec-v">49.2 ALMs · 0 Regs · 0 DSP</span></div>
</div>
<div class="module-pipeline-steps">
<div class="pipeline-step-row"><span class="pipeline-step-num">01</span><div class="pipeline-step-content"><div class="pipeline-step-title">Tiếp nhận đồng thời 4 khoảng cách cụm</div><p class="pipeline-step-desc">Khối nhận song song 4 giá trị khoảng cách Hamming 16-bit (0..10.000) từ thanh ghi <code>dist_reg[0..3]</code> của <code>kmeans_fsm.sv</code> cho các tâm cụm C0..C3.</p></div></div>
<div class="pipeline-step-row"><span class="pipeline-step-num">02</span><div class="pipeline-step-content"><div class="pipeline-step-title">Rút gọn qua 2 tầng so sánh cặp</div><p class="pipeline-step-desc">Tầng 1A/1B đấu cặp song song C0 vs C1 (<code>min_dist_01</code>, <code>winner_id_01</code>) và C2 vs C3 (<code>min_dist_23</code>, <code>winner_id_23</code>); Tầng 2 so sánh chung kết trong cùng chu kỳ.</p></div></div>
<div class="pipeline-step-row"><span class="pipeline-step-num">03</span><div class="pipeline-step-content"><div class="pipeline-step-title">Xuất tức thời ArgMin &amp; MinDist</div><p class="pipeline-step-desc">Xuất ngay <code>winner_id</code> cho pha tích lũy <code>majority_accum_bank.sv</code> và <code>min_dist</code> cho bộ cộng <code>final_inertia</code> tại trạng thái <code>S_MIN_ASSIGN</code>.</p></div></div>
</div>
<div class="module-guard-callout"><div class="guard-callout-title">Quy tắc phá hòa tất định (Deterministic Tie-Breaking)</div><p class="guard-callout-body">Cả 2 tầng so sánh đều dùng phép &lt;= (nhỏ hơn hoặc bằng) để bảo đảm tính tất định phần cứng tuyệt đối: khi khoảng cách bằng nhau, cụm có chỉ số nhỏ hơn luôn thắng theo thứ tự C0 &gt; C1 &gt; C2 &gt; C3.</p></div>
</div>

---

## 2. Sơ đồ Khối Kiến trúc

![Sơ đồ khối module min_comparator](./min_comparator_schematic.svg)

---

## 3. Bảng Giải thích Tín hiệu & Tham số

### 3.1. Các Cổng Giao Tiếp (4 Input / 2 Output)

| Tên tín hiệu | Hướng | Độ rộng | Khối liên kết | Giải thích chức năng |
| :--- | :---: | :---: | :---: | :--- |
| `dist_0` | Input | `[15:0]` | `Tầng 1A` | Khoảng cách Hamming (0..10.000) từ mẫu hiện hành tới Tâm cụm 0 (`C0`), cấp từ thanh ghi `dist_reg[0]` của FSM. |
| `dist_1` | Input | `[15:0]` | `Tầng 1A` | Khoảng cách Hamming (0..10.000) từ mẫu hiện hành tới Tâm cụm 1 (`C1`), cấp từ `dist_reg[1]` của FSM. |
| `dist_2` | Input | `[15:0]` | `Tầng 1B` | Khoảng cách Hamming (0..10.000) từ mẫu hiện hành tới Tâm cụm 2 (`C2`), cấp từ `dist_reg[2]` của FSM. |
| `dist_3` | Input | `[15:0]` | `Tầng 1B` | Khoảng cách Hamming (0..10.000) từ mẫu hiện hành tới Tâm cụm 3 (`C3`), cấp từ `dist_reg[3]` của FSM. |
| `min_dist` | Output | `[15:0]` | Từ `Tầng 2` | Giá trị khoảng cách Hamming cực tiểu tìm được (`min(dist_0..dist_3)`), nối về `u_kmeans_fsm` để tích lũy `final_inertia` và tìm mẫu xa nhất. |
| `winner_id` | Output | `[1:0]` | Từ `Tầng 2` | Mã định danh cụm thắng cuộc (`2'd0..2'd3` — ArgMin), nối về `u_kmeans_fsm` để chọn cụm đích tích lũy phiếu ở pha `S_ACCUM_VOTE`. |

### 3.2. Tín hiệu Nội bộ & Tham số Chính

| Nhóm | Tên | Độ rộng / Giá trị | Giải thích |
| :--- | :--- | :---: | :--- |
| Nội bộ | `min_dist_01` | `[15:0]` | Khoảng cách nhỏ hơn giữa cặp C0 và C1 sau Tầng 1A (`dist_0 <= dist_1 ? dist_0 : dist_1`). |
| Nội bộ | `winner_id_01` | `[1:0]` | Chỉ số cụm thắng của cặp C0 vs C1 (`2'd0` hoặc `2'd1`, ưu tiên C0 nếu hòa). |
| Nội bộ | `min_dist_23` | `[15:0]` | Khoảng cách nhỏ hơn giữa cặp C2 và C3 sau Tầng 1B (`dist_2 <= dist_3 ? dist_2 : dist_3`). |
| Nội bộ | `winner_id_23` | `[1:0]` | Chỉ số cụm thắng của cặp C2 vs C3 (`2'd2` hoặc `2'd3`, ưu tiên C2 nếu hòa). |
| Tham số | `K_CLUSTERS` | 4 | Số lượng cụm phân hoạch so sánh song song (C0..C3). |
| Tham số | `DIST_WIDTH` / `CLUSTER_ID_WIDTH` | 16 / 2 | Độ rộng bus khoảng cách Hamming đầu vào và độ rộng mã định danh cụm đầu ra (`$clog2(4) = 2`). |
