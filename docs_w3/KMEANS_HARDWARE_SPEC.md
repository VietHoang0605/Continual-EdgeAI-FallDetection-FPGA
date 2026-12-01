# BẢN ĐẶC TẢ KỸ THUẬT PHẦN CỨNG (HARDWARE ARCHITECTURE SPECIFICATION - V3.1)
## LÕI TĂNG TỐC BINARY K-MEANS ĐỘC LẬP (`top_kmeans.sv` / Lõi IP `kmeans_core`)
**Nền tảng mục tiêu:** FPGA Intel Cyclone V SoC (`5CSEBA6U23I7`) trên kit Terasic DE10-Nano  
**Tần số thiết kế:** `50 MHz` ($T_{\text{clk}} = 20\text{ ns}$) — đạt thực đo TimeQuest `$F_{\max} = 60.74\text{ MHz}$` (`100°C`) / `$57.92\text{ MHz}$` (`-40°C`)  
**Ngôn ngữ triển khai:** SystemVerilog / Verilog HDL  
**Mục tiêu thiết kế:** Độc lập hoàn toàn với nguồn dữ liệu ứng dụng, tham số hóa linh hoạt, `0 DSP`, đạt chuẩn đóng gói IP Core (`module top_kmeans`, vai trò Lõi IP `kmeans_core`).

---

### PHẦN I: TÔN CHỈ THIẾT KẾ, PHÂN TÁCH 2 GIAI ĐOẠN & ĐỐI CHUẨN 6 LỚP GLASGOW

> [!IMPORTANT]
> **ĐỊNH VỊ KIẾN TRÚC & PHÂN TÁCH 2 GIAI ĐOẠN:**
> Lõi **`top_kmeans.sv`** (vai trò Lõi IP `kmeans_core`) được thiết kế như một **khối tính toán IP Core độc lập (Black-Box IP Core)** nhận $N$ vector nhị phân trong không gian $\{0, 1\}^D$, tự động phân cụm và tìm ra $K$ tâm đại diện tối ưu rồi kích hoạt `done` / `irq_done`. Trong toàn bộ hệ thống ImageHD, nhiệm vụ được phân tách thành 2 giai đoạn rõ ràng:
> 1. **Giai đoạn 1 (`Lab Pre-training` — Lõi K-Means `top_kmeans.sv`):** Gom cụm theo lô có nhãn cho từng lớp hành động $\longrightarrow$ Sinh ra **`24` tâm cụm nền (`4` tâm/lớp $\times$ `6` lớp)** làm tri thức khởi tạo ban đầu.
> 2. **Giai đoạn 2 (`Field Deployment` — Lõi Streaming HDC):** Nhận diện trực tuyến từng khung hình tại biên trong **`1` chu kỳ/mẫu** bằng phép so khớp Hamming và cập nhật thích nghi (`Refine` / `Spawn`), không phải chạy lại toàn bộ K-Means.

#### 1. Tại sao chọn Binary K-Means trên FPGA?
* **Standard K-Means (Số thực / Dấu phẩy tĩnh):** Đo khoảng cách Euclid $\sqrt{\sum (x_j - c_j)^2}$ tiêu tốn bộ nhân DSP và căn bậc hai; cập nhật tâm $c_j = \frac{1}{N} \sum x_j$ đòi hỏi bộ chia phần cứng phức tạp, chu kỳ trễ lớn.
* **Binary K-Means (Chuỗi bit nhị phân trong `top_kmeans.sv`):**
  * Đo bằng **Khoảng cách Hamming**: $d_{\text{H}}(x, c) = \text{PopCount}(x \oplus c)$ chỉ dùng mảng cổng logic `XOR` và cây cộng Wallace Tree (`0 DSP`).
  * Cập nhật tâm bằng **Biểu quyết đa số (Majority Voting)**: Đếm số bit `'1'` tại từng vị trí, so sánh dịch trái $2 \cdot C_{k,j} \ge N_k$ không dùng bộ chia.

#### 2. Kết quả Thực nghiệm 6 Lớp Hành Động Radar FMCW Glasgow (`A01..A06`)
Khi chạy lõi Binary K-Means độc lập cho `6` lớp hành động chuẩn của Đại học Glasgow (đầy đủ cơ chế `Word 78 Masking` và phát hiện cụm rỗng), toàn bộ `24` tâm cụm hội tụ chỉ sau `2–3` vòng lặp với **`0` cụm rỗng**:

| Mã Lớp | Hành động | Số mẫu ($N$) | Vòng lặp hội tụ | Quán tính Hamming cuối | Độ tương đồng TB nội cụm | Phân bổ phần tử vào 4 cụm ($N_0, N_1, N_2, N_3$) |
| :---: | :--- | :---: | :---: | :---: | :---: | :---: |
| **A01** | Đi bộ (Walking) | `36` | `3` vòng | `79,934` | `77.80%` | `[9, 17, 5, 5]` (`0` cụm rỗng) |
| **A02** | Ngồi xuống (Sitting Down) | `16` | `3` vòng | `31,518` | `80.30%` | `[6, 3, 4, 3]` (`0` cụm rỗng) |
| **A03** | Đứng lên (Standing Up) | `12` | `2` vòng | `16,058` | `86.62%` | `[5, 3, 2, 2]` (`0` cụm rỗng) |
| **A04** | Cúi người (Bending Down) | `12` | `2` vòng | `21,306` | `82.25%` | `[3, 3, 4, 2]` (`0` cụm rỗng) |
| **A05** | Uống nước (Drinking Water) | `12` | `2` vòng | `18,769` | `84.36%` | `[2, 2, 6, 2]` (`0` cụm rỗng) |
| **A06** | Té ngã (Fall Event) | `12` | `2` vòng | `23,526` | `80.39%` | `[3, 6, 1, 2]` (`0` cụm rỗng) |

---

### PHẦN II: THAM SỐ HÓA RTL (SYSTEMVERILOG PARAMETERS)

Toàn bộ kích thước phần cứng, độ rộng bus và độ sâu bộ nhớ trong `top_kmeans.sv` đều được cấu hình qua `parameter int`:

```systemverilog
parameter int D_WIDTH             = 10000; // Tổng số chiều của 1 vector nhị phân
parameter int BUS_WIDTH           = 128;   // Độ rộng bus dữ liệu SIMD xử lý mỗi chu kỳ
parameter int MAX_SAMPLES         = 64;    // Số lượng mẫu tối đa bộ đệm BRAM có thể chứa
parameter int K_CLUSTERS          = 4;     // Số cụm con cần phân chia (K)
parameter int MAX_ITER            = 10;    // Số vòng lặp tối đa của FSM để chống treo

// Các tham số dẫn xuất truyền đồng bộ xuống 7 module con
parameter int N_WORDS             = (D_WIDTH + BUS_WIDTH - 1) / BUS_WIDTH; // 79 từ
parameter int VALID_BITS_LAST     = D_WIDTH % BUS_WIDTH;                   // 16 bit
parameter int UNUSED_BITS_LAST    = BUS_WIDTH - VALID_BITS_LAST;           // 112 bit
```

#### Quy chuẩn Đóng gói Dữ liệu & Khóa Mặt nạ (`Word 78 Masking`):
* Với $D = 10.000\text{ bits}$ và bus `128-bit`, mỗi vector chiếm đúng **`79` từ `128-bit`**:
  * **Từ `Word 0` đến `Word 77` (`78` từ đầu):** $78 \times 128 = 9.984\text{ bits}$ dữ liệu thật.
  * **`Word 78` (Từ cuối cùng):** `16` bit thấp `[15:0]` chứa dữ liệu thật; **`112` bit cao `[127:16]` bắt buộc ép về `0` (Zero-Padding)** bằng mặt nạ phần cứng:
    $$\text{MASK\_LAST\_WORD} = 128\text{'h0000\_0000\_0000\_0000\_0000\_0000\_0000\_FFFF}$$
  * *Mục đích vi mạch:* Ngăn ngừa bit đệm làm sai lệch phép đếm PopCount trong `distance_engine.sv` và phép biểu quyết đa số trong `majority_voter.sv`.

---

### PHẦN III: ĐẶC TẢ GIAO DIỆN CHÂN TÍN HIỆU (`top_kmeans.sv` — 19 CỔNG)

Giao diện vật lý chi tiết được trực quan hóa tại sơ đồ Pin-Box Top-Level trong [Chuyên đề 09 · top_kmeans.sv](./BAO_CAO_KY_THUAT_TOP_KMEANS.md), gồm `9` Input và `10` Output chia thành `3` nhóm:

1. **Kênh Xung nhịp & Điều khiển (`Control & Status Interface`):**
   * **Input:** `clk` (`50 MHz`), `rst_n` (Asynchronous active-low reset), `start` (`1` xung kích hoạt phiên phân cụm), `num_samples[7:0]` (số mẫu thực tế $K \le N \le 64$), `auto_reseed_en` (`1`: tái khởi tạo tâm bằng mẫu xa nhất khi cụm rỗng; `0`: giữ nguyên tâm cũ).
   * **Output:** `busy`, `done`, `irq_done` (xung ngắt nối bộ điều khiển GIC/CPU), `empty_cluster_flag`, `iter_count[3:0]`, `final_inertia[31:0]`.
2. **Kênh Nạp Dữ liệu Mẫu (`Sample Ingestion — Burst DMA`):**
   * `sample_wr_en`, `sample_wr_addr[12:0]` (`0..5055` hợp lệ), `sample_wr_data[127:0]` nạp tuần tự `1` từ/chu kỳ vào `sample_ram.sv`.
3. **Kênh Xuất Tâm Cụm (`Centroid Streaming Out — AXI-Stream Handshake`):**
   * `proto_stream_valid`, `proto_stream_ready`, `proto_id[4:0]` (`0..3`), `proto_word_idx[6:0]` (`0..78`), `proto_word_data[127:0]` (`316` từ tâm cụm hội tụ).

---

### PHẦN IV: GIẢI PHẪU VI MẠCH NỘI VI, CÂY WALLACE TREE & ĐỘ TRỄ RTL

#### IV.1. Sơ đồ Dòng chảy Dữ liệu Đầu - Cuối Khép Kín (Closed-Loop Datapath)

Sơ đồ dưới đây bố trí theo chiều ngang (`Left → Right`), thể hiện liên kết tín hiệu trực tiếp giữa các khối chức năng từ lúc đọc BRAM mẫu tới khi cập nhật tâm cụm mới:

![Sơ đồ Khối Datapath Khép Kín Lõi Binary K-Means (Bố cục Ngang)](./kmeans_closed_loop_datapath_horizontal.svg)

> [!NOTE]
> **Bản chất liên kết tín hiệu cốt lõi:**
> 1. **Đầu vào kép của `distance_engine`:** Luôn cần `sample_word[127:0]` (`sample_ram`) và `centroid_word[127:0]` (`centroid_ram`) đi qua 128 cổng `XOR` (Tầng 1) để tạo `diff_bits[127:0]` trước khi vào Cây Wallace 7 tầng (Tầng 2).
> 2. **Đệm `dist_reg[0..3]` và Bộ tích lũy `total_dist[15:0]`:** Sau 79 từ cộng dồn, `kmeans_fsm` chốt tuần tự 4 lượt vào `dist_reg[0..3]`, sau đó đẩy đồng thời 4 kênh `dist_0..dist_3` vào `min_comparator`.
> 3. **Cập nhật RMW & Ping-Pong:** `majority_accum_bank` thực thi pipeline `S_ACCUM_VOTE` mất **`79 + 2 = 81` chu kỳ/mẫu** (`406` chu kỳ/mẫu gộp cả bước tính khoảng cách 4 tâm). Với $N=64, I=10$ (trường hợp xấu nhất), toàn phiên tốn $\approx 270.300$ chu kỳ (`5.41 ms` @ `50 MHz`); thực đo ModelSim trên `A01` ($N=36$, `3` vòng) đạt **`47.978` chu kỳ (`0.960 ms`)**.

#### IV.2. Động cơ Tính Khoảng cách & Cây Cộng Wallace Tree 7 Tầng (`0 DSP`)

* **Tương phản kiến trúc đếm bit:** Bộ đếm tuần tự mất `128` chu kỳ để đếm `128` bit. Cây nén **Wallace Tree 7 tầng** trải phẳng toàn bộ `128` bit ra tổ hợp không gian và nén song song trong **đúng `1` chu kỳ clock** ($\log_2 128 = 7$ tầng Full Adder / Compressor, trễ tổ hợp $\approx 2\text{ ns}$).
* **Lợi ích hiệu năng:** Với `36` mẫu $\times$ `4` tâm $\times$ `79` từ = `11.376` lượt đếm `128-bit`, kiến trúc Wallace 7 tầng rút thời gian tính PopCount xuống còn **`11.376` chu kỳ (`0.228 ms` @ `50 MHz`)**, nhanh hơn `128×` so với đếm từng bit và dùng **`0` bộ nhân DSP**.

![Sơ đồ nguyên lý Động cơ Khoảng cách Tầng 1 và Tầng 2](./xor_wallace_datapath_schematic.svg)

![Sơ đồ nguyên lý Tế bào Bộ nén Wallace Tree 7:3](./wallace_tree_schematic.svg)

##### Cơ chế Thác nước 7:3 (`Cascaded Carry-Save Flow`):
* **Tầng 1:** `FA1(x0, x1, x2) → s0(2^0), c0(2^1)`; `FA2(x3, x4, x5) → s1(2^0), c1(2^1)`; `x6` đi thẳng xuống Tầng 2.
* **Tầng 2:** `FA3(s0, s1, x6) → S0 (MSB 2^0), c2(2^1)`; `FA4(c0, c1, c2) → S1(2^1), S2(2^2)`.
* **Kết quả:** Nén trọn `7` dây đồng trọng số thành số nhị phân `3-bit` $[S_2, S_1, S_0] \in [0..7]$ chỉ qua `2` tầng Full Adder, hoàn toàn không có dây phản hồi ngược.

#### IV.3. Các Khối Vi Mạch Phối Hợp
* **`min_comparator.sv`:** Cây nhị phân 2 tầng so sánh đồng thời `dist_0..dist_3[15:0]` trong `0` chu kỳ, phá hòa cứng ưu tiên chỉ số cụm nhỏ hơn (`C0 < C1 < C2 < C3`).
* **`majority_accum_bank.sv`:** Lưu trữ `316 × 896-bit` trên `45` khối M10K (`128` làn đếm `7-bit`), cộng dồn Đọc-Sửa-Ghi 2 nhịp (`RMW`) với `0-stall`.
* **`majority_voter.sv`:** So sánh tổ hợp `0` chu kỳ `2 · bit_counts_in[i] >= N_k`, ưu tiên bit `1` khi hòa và khóa `[127:16] = 0` tại `Word 78`.
* **`centroid_ram.sv`:** Đệm kép Ping-Pong 2 ngân hàng (`14` M10K), đọc tâm cũ ở Bank A và ghi tâm mới vào Bank B song song, kiểm tra hội tụ 316 từ rồi đảo bank bằng `bank_swap`.

---

### PHẦN V: CHIẾN LƯỢC KIỂM THỬ ĐỘC LẬP & NGHIỆM THU RTL

1. **Khởi tạo dữ liệu nhân tạo phân cụm rõ (`Synthetic Vectors`):** Tạo 4 nhóm vector có vùng bit `'1'` phân tách trên các dải `[0..2499]`, `[2500..4999]`, `[5000..7499]`, `[7500..9999]`.
2. **4 Kịch bản Kiểm chứng Cốt lõi (`tb_kmeans_core.sv`):**
   * **Test 1 — Basic Functionality:** Nạp $N=16$ mẫu, phát `start`, kiểm tra `busy → done` và xung ngắt `irq_done`.
   * **Test 2 — Convergence Check:** Xác nhận FSM dừng khi `standby_rd_data == centroid_word` trên toàn bộ `316` từ.
   * **Test 3 — Zero-Padding Integrity:** Kiểm tra `proto_word_data[127:16] === 112'd0` tại `Word 78`.
   * **Test 4 — Empty Cluster Resilience:** Đưa dữ liệu lệch khiến 1 cụm rỗng, xác nhận `empty_cluster_flag = 1` và FSM không treo ở cả 2 chế độ `auto_reseed_en = 0/1`.
3. **Tiêu chuẩn Nghiệm thu Phần cứng:** `0` inferred latches, TimeQuest STA `WNS > 0` tại `50 MHz` trên cả hai góc `100°C` và `-40°C`, `803` Unit Tests + `38` Assertions + `24/24` Co-Sim Prototypes đạt `0` lỗi.
