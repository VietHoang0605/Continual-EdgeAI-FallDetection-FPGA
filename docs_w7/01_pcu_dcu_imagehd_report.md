# Báo Cáo Tổng Hợp Tuần — Thiết Kế & Kiểm Chứng `PCU 1×1` & `DCU 3×3` Theo Kiến Trúc `ImageHD`

> **Dự án:** Continual-EdgeAI-FallDetection-FPGA (`D:\NCKH`)
> **Mục tiêu tái hiện:** **`ImageHD`** (`arXiv:2604.21280`, FCCM 2026) — cấu hình song song chuẩn **`p = 2, m = 4, n = 4`**
> **FPGA đích:** Intel Cyclone V SE **DE10-Nano (`5CSEBA6U23I7`)**
> **Dữ liệu kiểm chứng thực tế:** Ảnh thật **CIFAR-10 (`32×32×3`)** lượng tử hóa `INT8` (Conv-BN Folding, từ `layer_config.json`)
> **Trạng thái nghiệm thu:** ModelSim ASE **`0` Errors / `0` Warnings** · `cocotb` **`52,224 / 52,224` đầu ra bit-exact (`0` sai lệch `INT32/INT8`)**

---

![Sơ đồ khối Inverted Residual theo ImageHD Fig. 2 (PCU – DCU – PCU)](images/w7/imagehd_fig2_inverted_residual.png)

> File nguồn gốc chỉnh sửa trực tiếp: `D:\NCKH\Drive_ImageHD_Project\Docs\imagehd_fig2_inverted_residual.drawio`

## Tóm Tắt Điều Hành (KPI Trong Tuần)

| Hạng mục | `PCU 1×1` (`p = 2`) | `DCU 3×3` (`n = 4`) | Tổng hợp |
| :--- | :---: | :---: | :---: |
| **Cấu trúc tính toán** | `2 × 4 = 8 PPE` (`ppe_mac4`) | `4 DPE` (`dpe_mac9`) | Khớp chuẩn ImageHD **`p=2, m=4, n=4`** |
| **Thông lượng đỉnh** | **`32 MAC/clk`** | **`36 MAC/clk`** | **`68 MAC/clk`** |
| **Bộ nhớ trọng số / 1 lượt** | `4 Bank M10K` (`max 3,840 B`) | `4 × 9 B = 36 B` (FF) | Không tràn BRAM ở cả 52 lớp |
| **Kiểm chứng `cocotb` (CIFAR-10)** | **`36,864 / 36,864` (`0` err)** | **`15,360 / 15,360` (`0` err)** | **`52,224 / 52,224` (`100.0%` Bit-Exact)** |
| **Hiệu suất pipeline thực đo** | **`98.97% – 99.83%`** | `85.33%` (`s=1`) / `23.27%` (`s=2`) | ModelSim ASE: **`0` err / `0` warn** |

---

## Phần 1 — Bảng Tra Cứu Chi Tiết 52 Lớp MobileNetV2 (Backbone của `ImageHD`)

Backbone MobileNetV2 (đã bỏ lớp FC `1280 → 1000`) gồm **`S0`** (`3×3` chuẩn) + **17 khối Inverted Residual (`B1..B17`)** + **`S8`** (`1×1` cuối) = **tổng cộng `52` lớp tích chập**.

Mỗi khối Inverted Residual chuẩn chạy theo đúng chuỗi streaming của `ImageHD`:
**`PCU Expand (1×1)` → `DCU (3×3)` → `PCU Project (1×1)` + `Residual Adder`** (`Y = X + F(X)` chỉ bật khi `stride = 1` và `InCh == OutCh`).

* **Chuỗi phân bổ 17 khối (`[X]` = tắt Residual `7` khối, `[+]` = bật Residual `10` khối):**
  `[X] → [X] → [+] → [X] → [+][+] → [X] → [+][+][+] → [X] → [+][+] → [X] → [+][+] → [X]`

![Toàn bộ 17 khối MobileNetV2](images/w7/mobilenetv2_17blocks_full.png?v=w7upd2)

> File nguồn gốc chỉnh sửa trực tiếp: `mobilenetv2_17blocks_full.drawio` · `mobilenetv2_residual_vs_plain.drawio` · `layer_config.json`

### 1.1 Bảng Tra Cứu Đầy Đủ Từng Khối & Từng Lớp (CIFAR-10 `32×32×3`, đối chiếu 1-1 từ `layer_config.json`)

| Khối | Res | `s` | Số lớp (`#STT`) | Input (`H×W×C`) | Output (`H×W×C`) | Luồng Kênh (`Exp → DCU → Proj`) | Trọng số `INT8` (`Exp \| DCU \| Proj`) | `Weight Buf` / 1 lượt (`4 Bank`) |
| :---: | :---: | :---: | :---: | :---: | :---: | :--- | :--- | :--- |
| **`S0`** | `[X]` | `2` | `1` (`#1`) | `32×32×3` | `16×16×32` | `std_conv3x3 (3→32)` | `864` | `—` *(Conv `3×3` riêng)* |
| **`B1`** | `[X]` | `1` | `2` (`#2–#3`) | `16×16×32` | `16×16×16` | `DCU(32→32) → Proj(32→16)` *(bỏ Exp)* | `— \| 288 \| 512` | `— \| 36 B \| 128 B` |
| **`B2`** ⭐ | `[X]` | `2` | `3` (`#4–#6`) | `16×16×16` | `8×8×24` | `Exp(16→96) → DCU(96→96) → Proj(96→24)` | `1,536 \| 864 \| 2,304` | `64 B \| 36 B \| 384 B` |
| **`B3`** ⭐ | `[+]` | `1` | `3` (`#7–#9`) | `8×8×24` | `8×8×24` | `Exp(24→144) → DCU(144→144) → Proj(144→24)` | `3,456 \| 1,296 \| 3,456` | `96 B \| 36 B \| 576 B` |
| **`B4`** | `[X]` | `2` | `3` (`#10–#12`) | `8×8×24` | `4×4×32` | `Exp(24→144) → DCU(144→144) → Proj(144→32)` | `3,456 \| 1,296 \| 4,608` | `96 B \| 36 B \| 576 B` |
| **`B5`** | `[+]` | `1` | `3` (`#13–#15`) | `4×4×32` | `4×4×32` | `Exp(32→192) → DCU(192→192) → Proj(192→32)` | `6,144 \| 1,728 \| 6,144` | `128 B \| 36 B \| 768 B` |
| **`B6`** | `[+]` | `1` | `3` (`#16–#18`) | `4×4×32` | `4×4×32` | `Exp(32→192) → DCU(192→192) → Proj(192→32)` | `6,144 \| 1,728 \| 6,144` | `128 B \| 36 B \| 768 B` |
| **`B7`** | `[X]` | `2` | `3` (`#19–#21`) | `4×4×32` | `2×2×64` | `Exp(32→192) → DCU(192→192) → Proj(192→64)` | `6,144 \| 1,728 \| 12,288` | `128 B \| 36 B \| 768 B` |
| **`B8`** | `[+]` | `1` | `3` (`#22–#24`) | `2×2×64` | `2×2×64` | `Exp(64→384) → DCU(384→384) → Proj(384→64)` | `24,576 \| 3,456 \| 24,576` | `256 B \| 36 B \| 1,536 B` |
| **`B9`** | `[+]` | `1` | `3` (`#25–#27`) | `2×2×64` | `2×2×64` | `Exp(64→384) → DCU(384→384) → Proj(384→64)` | `24,576 \| 3,456 \| 24,576` | `256 B \| 36 B \| 1,536 B` |
| **`B10`** | `[+]` | `1` | `3` (`#28–#30`) | `2×2×64` | `2×2×64` | `Exp(64→384) → DCU(384→384) → Proj(384→64)` | `24,576 \| 3,456 \| 24,576` | `256 B \| 36 B \| 1,536 B` |
| **`B11`** | `[X]` | `1` | `3` (`#31–#33`) | `2×2×64` | `2×2×96` | `Exp(64→384) → DCU(384→384) → Proj(384→96)` | `24,576 \| 3,456 \| 36,864` | `256 B \| 36 B \| 1,536 B` |
| **`B12`** | `[+]` | `1` | `3` (`#34–#36`) | `2×2×96` | `2×2×96` | `Exp(96→576) → DCU(576→576) → Proj(576→96)` | `55,296 \| 5,184 \| 55,296` | `384 B \| 36 B \| 2,304 B` |
| **`B13`** | `[+]` | `1` | `3` (`#37–#39`) | `2×2×96` | `2×2×96` | `Exp(96→576) → DCU(576→576) → Proj(576→96)` | `55,296 \| 5,184 \| 55,296` | `384 B \| 36 B \| 2,304 B` |
| **`B14`** | `[X]` | `2` | `3` (`#40–#42`) | `2×2×96` | `1×1×160` | `Exp(96→576) → DCU(576→576) → Proj(576→160)` | `55,296 \| 5,184 \| 92,160` | `384 B \| 36 B \| 2,304 B` |
| **`B15`** | `[+]` | `1` | `3` (`#43–#45`) | `1×1×160` | `1×1×160` | `Exp(160→960) → DCU(960→960) → Proj(960→160)` | `153,600 \| 8,640 \| 153,600` | `640 B \| 36 B \| 3,840 B` |
| **`B16`** | `[+]` | `1` | `3` (`#46–#48`) | `1×1×160` | `1×1×160` | `Exp(160→960) → DCU(960→960) → Proj(960→160)` | `153,600 \| 8,640 \| 153,600` | `640 B \| 36 B \| 3,840 B` |
| **`B17`** | `[X]` | `1` | `3` (`#49–#51`) | `1×1×160` | `1×1×320` | `Exp(160→960) → DCU(960→960) → Proj(960→320)` | `153,600 \| 8,640 \| 307,200` | `640 B \| 36 B \| 3,840 B` |
| **`S8`** | `[X]` | `1` | `1` (`#52`) | `1×1×320` | `1×1×1280` | `pcu_final (320→1280)` *(tái dùng PCU)* | `409,600` | `1,280 B` |
| **Tổng** | `10 [+]` / `7 [X]` | — | **`52` lớp** | — | — | `1 S0` + `17 DCU` + `34 PCU` (`16 Exp + 17 Proj + 1 Final`) | **`2,189,760 B` (`2.09 MiB`)** | **Max PCU: `3,840 B ≤ 4 KB`** · **DCU: `36 B`** |

> [!NOTE]
> * ⭐ **`B2`** (không skip, `s=2`) và **`B3`** (có skip, `s=1`) là 2 khối đại diện đã dùng để kiểm chứng bit-exact `PCU` và `DCU` trong tuần này.
> * Phân bổ dung lượng trọng số `INT8` (`2,189,760 B`): **`34 PCU` chiếm `97.03%` (`2,124,672 B`)**, **`17 DCU` chỉ chiếm `2.93%` (`64,224 B`)**, **`S0` chiếm `0.04%` (`864 B`)**.
> * Với tập **CORe50 (`128×128×3`)**, mọi số kênh và trọng số **giữ nguyên 100%**, chỉ kích thước không gian `H×W` nhân `4×` (từ `64×64` ở `S0` xuống `4×4×1280` ở `S8` trước `GAP`).

---

## Phần 2 — Khối `PCU 1×1` (Pointwise Convolution Unit, `p = 2`)

### 2.1 Bản chất hoạt động & Lý do chọn `p = 2, m = 4, c_in = 4`
* **Tác vụ:** Thực hiện tích vô hướng xuyên kênh (`1×1 Conv`) tại từng tọa độ `(r, c)` — hình dung như **1 "cây kim trọng số"** dài `InCh` phần tử xỏ xuyên qua toàn bộ kênh đầu vào để tổng hợp thành **1 giá trị pixel** của kênh mới.
  * **`PCU Expand` (đầu khối):** Mở rộng kênh (`×6`, ví dụ `16 → 96`, `24 → 144`) để `DCU 3×3` lọc giàu đặc trưng mà không bị `ReLU6` cắt cụt.
  * **`PCU Project` (cuối khối):** Tổng hợp chéo toàn bộ đặc trưng sau `DCU` *(ví dụ nét ngang + nét chéo = số `7`)* và nén số kênh về bằng đầu vào để khớp phép cộng **`Residual Skip` (`Y = X + F(X)`)**.
* **Song song hóa khớp `ImageHD` (`p = 2, m = 4, c_in = 4`):**
  * **`8 PPE` (`ppe_mac4`)** chia làm **2 nhóm pixel** (`P0` và `P1`, mỗi nhóm `4 PPE` phụ trách `4` kênh đầu ra khác nhau).
  * Mỗi `PPE` làm `4 MAC/clk` theo chiều sâu kênh → tổng đỉnh **`8 × 4 = 32 MAC/clk`**.

### 2.2 Băng thông, `Weight Buffer` & Lý do xuất `INT32`
* **Băng thông đầu vào:** **`64 bit/clk`**, tách thành 2 bus độc lập từ 2 Bank Chẵn/Lẻ của bộ đệm trước:
  * `in_data_p0 [31:0]` (`4` kênh `INT8` của pixel chẵn `P0`) → nối cứng vào `u_ppe_p0_0..3`.
  * `in_data_p1 [31:0]` (`4` kênh `INT8` của pixel lẻ `P1`) → nối cứng vào `u_ppe_p1_0..3`.
* **`Weight Buffer` (`4 Bank M10K × 256×32b = 4 KB`):**
  * Do **1 khối M10K** trên Cyclone V chỉ đọc tối đa **`32 bit/clk` (`4 B/clk`)**, bắt buộc tách thành **4 Bank độc lập** để đạt băng thông **`128 bit/clk`** nuôi đồng thời 4 cây kim.
  * **Dùng chung cho `P0 & P1`:** Đọc **1 lần duy nhất** mỗi chu kỳ rồi phát tán song song (*broadcast*) sang cả 2 nhóm PPE — **nâng lên `p = 2` tốn `0` thêm bit BRAM!**
* **Nhịp xuất & chuẩn `INT32`:**
  * `in_first = 1`: `MUX 2:1` chọn **`B_eff`** (xóa tổng cũ) và bắt đầu cộng dồn.
  * `in_last = 1`: báo đã xuyên hết `InCh` kênh của cặp `(P0, P1)` → kích `out_valid = 1` xuất đồng thời **`8 × INT32` (`256 bit`)**.
  * Lý do giữ **`INT32`**: phép nhân `INT8 × INT8` đã ra `16 bit`, cộng dồn tối đa tới `960` kênh (+ `B_eff`) có thể chạm `~15.7 triệu` (vượt xa `INT16 = 32,767`). Chỉ sau khi xong kênh cuối mới qua `Requant + ReLU6` ép về `INT8`.

### 2.3 Ví dụ tính toán chuẩn — `B2_pcu_exp` (`16 → 96`, ảnh `16×16 = 256 px`)
* `1` cặp pixel xuyên `16` kênh: **`16 ÷ 4 = 4 clk/cặp`**.
* Số cặp pixel trên ảnh `16×16`: **`256 ÷ 2 = 128 cặp`**.
* Số lượt (`96` kênh ra ÷ `4` PPE độc lập): **`96 ÷ 4 = 24 lượt`**.
* **Tổng chu kỳ lý thuyết:** **`4 clk/cặp × 128 cặp × 24 lượt = 12,288 clk`** *(thực đo `12,336 clk` do `2 clk` trễ pipeline mỗi lượt → hiệu suất **`99.61%`**)*.
* **Trọng số:** `16 B/kim × 4 kim = 64 B/lượt` → `64 B/lượt × 24 lượt = 1,536 B` cả tầng.

### 2.4 Sơ đồ minh họa 3D & Sơ đồ khối RTL Pin-Box của `PCU 1×1 (p = 2)`

![Minh họa 3D PCU p=2 trên B2_pcu_exp](images/w7/pcu_1x1_concept_b2.png)

![Sơ đồ Fig. 2 phóng to Weight Buffer PCU (Expand) — 4 cây kim trọng số song song](images/w7/imagehd_fig2_pcu_wbuf_zoom.png?v=w7upd2)

![Sơ đồ khối RTL Pin-Box Top-Level PCU 1x1 p=2](images/w7/pcu_1x1_pinbox_top.png?v=w7upd3)

![Phóng to mạch chi tiết ppe_mac4 (4-Lane MAC)](images/w7/pcu_1x1_pinbox_ppe_zoom.png)

> **Mã nguồn & tài liệu gốc `PCU`:** `ppe_mac4.sv` · `pcu_1x1.sv` · `pcu_1x1_concept_b2.drawio` · `imagehd_fig2_pcu_wbuf_zoom.drawio` · `pcu_1x1_pinbox.drawio` (`top` · `ppe_zoom`) · `pcu_1x1_timing.wavedrom.json`

### 2.5 Kết quả kiểm chứng thực tế (`cocotb` trên dữ liệu thật CIFAR-10)

| Tầng kiểm thử | Kích thước (`C_in → C_out`, `H×W`) | Số đầu ra | `pair_II` (clk) | Beat vào / Active clk | `Eff. MAC/clk` | Hiệu suất | Lỗi `INT32 / INT8` |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **`B2_pcu_exp`** | `16 → 96`, `16×16` (`128` cặp) | `24,576` | `4` | `12,288 / 12,336` | `31.8755` | **`99.61%`** | **`0 / 0`** |
| **`B2_pcu_proj`** | `96 → 24`, `8×8` (`32` cặp) | `1,536` | `24` | `4,608 / 4,620` | `31.9169` | **`99.74%`** | **`0 / 0`** |
| **`B3_pcu_exp`** | `24 → 144`, `8×8` (`32` cặp) | `9,216` | `6` | `6,912 / 6,984` | `31.6701` | **`98.97%`** | **`0 / 0`** |
| **`B3_pcu_proj`** | `144 → 24`, `8×8` (`32` cặp) | `1,536` | `36` | `6,912 / 6,924` | `31.9445` | **`99.83%`** | **`0 / 0`** |
| **Tổng cộng** | **4 tầng (`B2` & `B3`)** | **`36,864`** | — | **`30,720 / 30,864`** | — | **`> 98.9%`** | **`0 / 0` (PASS)** |

*(Nguồn số liệu: `pcu_1x1_metrics.json` · ModelSim ASE 20.1: `Errors: 0, Warnings: 0`.)*

---

## Phần 3 — Khối `DCU 3×3` (Depthwise Convolution Unit, `n = 4`)

### 3.1 Nguyên lý "Hộp 4 Ngăn `32-bit`" & `Row Buffer 3 Bank` xoay vòng Modulo-3
* **Đóng gói 4 kênh song hành:** Tại mỗi tọa độ `(r, c)`, 4 giá trị `INT8` của 4 kênh liền kề xếp cạnh nhau trong **1 từ `32-bit` `{ch3, ch2, ch1, ch0}`** (`[31:24] Tím | [23:16] Vàng | [15:8] Xanh | [7:0] Đỏ`) — **đi chung bộ đệm nhưng tuyệt đối không trộn lẫn**.
* **Xoay vòng `wr_bank = row % 3` (`0 → 1 → 2 → 0`):** Không copy dịch hàng! Khi hàng mới ghi vào `wr_bank`:
  * `Mid (r)` = `(s1_wr_bank + 2) % 3` *(chính là tâm cửa sổ `3×3` → quyết định `out_r`!)*
  * `Top (r−1)` = `(s1_wr_bank + 1) % 3` *(hoặc `PAD = -128` khi `out_r == 0`)*
  * `Bot (r+1)` = `in_data` (*bypass* trực tiếp, hoặc `PAD = -128` ở trạng thái **`ST_FLUSH_ROW`** vét biên dưới).
* Chỉ tốn đúng **3 khối `M10K` (`3 × 64 × 32b`)** để phục vụ đồng thời cả 4 kênh.

### 3.2 Cơ chế đệm 4 viền tự động (`6×6` ảo) & Mạch "2 Trong 1" chèn Trái/Phải
* **Chiều dọc (Trên–Dưới):** Do `Row Buffer` gạt `MUX` hằng số `PAD = {-128 × 4}` ở hàng đầu (`out_r == 0`) và hàng ảo cuối (`ST_FLUSH_ROW`).
* **Chiều ngang (Trái–Phải):** Do `Window Buffer` chỉ gồm **2 thanh ghi cột (`w_col0`, `w_col1`)** + **1 cột tổ hợp (`win_right`)** qua `2 MUX 2:1`:
  * Ngay tại nhịp **`s1_col == 0`** của hàng kế tiếp (khi `w_col0, w_col1` vẫn giữ `c2, c3` của hàng cũ):
    1. **Pha 1 (Tổ hợp):** `MUX Phải` gạt sang **`PAD (−128)`** → chốt luôn **`[c2 | c3 | PAD]` (`out_c = W−1`, biên phải hàng cũ)**.
    2. **Pha 2 (Cạnh lên `clk`):** `MUX Trái` gạt sang **`PAD (−128)`** → nạp sẵn **`w_col0 ← PAD, w_col1 ← c0`** (**biên trái hàng mới**) — **`0` chu kỳ trống giữa 2 hàng!** *(Riêng góc cuối ảnh dùng `ST_FLUSH_EMIT`.)*

### 3.3 Bản chất vật lý: `BRAM` chỉ đọc `32b` — Tại sao `Window Buffer` xuất song song `4 × 72 = 288 bit`?
* **`Row Buffer` (`BRAM M10K`):** Có đúng 1 cửa đọc `32 bit/clk` tại 1 địa chỉ `col_cnt` → mỗi chu kỳ chỉ cấp được **1 cột mới** (`Top, Mid, Bot = 96 bit`).
* **`Window Buffer 3×3` (`Flip-Flop / Registers`):** Chứa **3 cột (`w_col0`: `96 DFF`, `w_col1`: `96 DFF`, `win_right`: `96b` tổ hợp)** → **phơi sẵn toàn bộ `288` chân `Q`/wire song song cùng lúc!** Nhờ vậy ta **chẻ dây đồng (`Bit Slicing · 0 LUT · 0 clk`)** tách thẳng 4 lớp bit `[7:0]`, `[15:8]`, `[23:16]`, `[31:24]` thành **`win_ch_0..3 [71:0]`** đưa thẳng vào **`u_dpe0..3`**, kết hợp **`Weight Buffer`** (`4 × 9 B = 36 B` bằng `FF`) → **`4 DPE × 9 MAC = 36 MAC/clk`**.
* **Điều kiện `stride = 1 / 2`:** Khớp nguyên văn ImageHD **`(r % stride == 0) && (c % stride == 0)`**.

### 3.4 Bộ Sơ Đồ Khối Đầy Đủ của `DCU 3×3`

#### (a) Sơ đồ `ImageHD Fig. 2` phóng to 2 tầng `Window Buffer` (3 cột × `96 FF` → 4 × `8 FF`)
![Sơ đồ Fig. 2 phóng to 2 tầng Window Buffer](images/w7/imagehd_fig2_window_zoom.png)

#### (b) Sơ đồ khối cấp RTL `Pin-Box` (`dcu_3x3` & phóng to `dpe_mac9`)
![Sơ đồ khối RTL Pin-Box Top-Level DCU 3x3](images/w7/dcu_3x3_pinbox_top.png?v=w7upd3)

![Phóng to mạch chi tiết dpe_mac9 (9-Tap Depthwise MAC)](images/w7/dcu_3x3_pinbox_dpe_zoom.png)

#### (c) Sơ đồ phóng to mạch `Window Buffer 3×3` (192 DFF + 2 MUX 2:1 + Chẻ dây đồng 4×72b)
![Phóng to mạch chi tiết Window Buffer 3x3](images/w7/dcu_window_buffer_zoomin.png)

> **Mã nguồn & tài liệu gốc `DCU`:** `dpe_mac9.sv` · `dcu_3x3.sv` · `imagehd_fig2_window_zoom.drawio` · `dcu_3x3_pinbox.drawio` (`top` · `dpe_zoom`) · `dcu_window_buffer_zoomin.drawio` · `dcu_3x3_timing.wavedrom.json`
> *(Cả 5 sơ đồ `.drawio` đều đã vượt kiểm định hình học **`error_count = 0, PASS`**.)*

### 3.5 Video Hoạt Ảnh 3Blue1Brown Minh Họa `DCU 3×3` (`1080p60` — 6 Phân Cảnh, Không Vietsub)

* **Video trình chiếu nhúng trực tiếp:** `DCU_3x3_ImageHD_Explained_3B1B_1080p60.mp4` (`136.48s`, `1920×1080 @ 60fps`, `8,189 frames`, `15.72 MiB`, `H.264 High`)
* **Mã nguồn Manim gốc:** `dcu_3x3_explained.py` (`package_dcu_3x3_deep_dive_3b1b`)

<div style="margin: 18px 0 22px 0; text-align: center;">
  <video id="w7-dcu-video" controls preload="metadata" playsinline poster="images/w7/qa_contact_sheet_dcu_3x3.png?v=w7upd2" style="width: 100%; max-width: 960px; border-radius: 12px; background: #000; box-shadow: 0 8px 28px rgba(15, 23, 42, 0.14); display: block; margin: 0 auto;">
    <source src="videos/w7/DCU_3x3_ImageHD_Explained_3B1B_1080p60.mp4?v=w7upd2" type="video/mp4" />
    Trình duyệt không hỗ trợ phát video HTML5 MP4.
  </video>
  <div style="margin-top: 8px; font-size: 0.88rem; color: #475569;">Video hoạt ảnh 3Blue1Brown (1080p60 · 136.48s · 6 phân cảnh) — Bấm Play để xem trực tiếp trên web.</div>
</div>

| Cảnh | Mốc thời gian | Nội dung chính để thuyết minh trực tiếp |
| :---: | :---: | :--- |
| **1** | `0.00s → 14.25s` | **Hộp 4 ngăn `32-bit`:** `{ch3, ch2, ch1, ch0}` (Tím / Vàng / Xanh / Đỏ), không trộn kênh |
| **2** | `14.25s → 47.08s` | **`Row Buffer 3 Bank` xoay vòng Modulo-3:** nhãn rõ `r0..r3`, `wr_bank = row % 3`, `ST_FLUSH_ROW` *(nhịp chậm `~1.4×`)* |
| **3** | `47.08s → 70.03s` | **Chèn Trái & Phải — Mạch 2 FF + 2 `MUX`:** `s1_col = 0→1→2→3→0` khoảnh khắc **2 trong 1** (`0` chu kỳ trống!) |
| **4** | `70.03s → 103.53s` | **`Window Buffer 3×3` đủ 3 lát cắt `3×6` (`6×6` ảo):** Biên trên (`out_r=0`) → Giữa ảnh (`out_r=1`) → Biên dưới (`out_r=3`), **trượt đủ `c = 0 → 1 → 2 → 3`** ở cả 3 hàng (`r0,c0 … r3,c3`) |
| **5** | `103.53s → 123.48s` | **Chẻ dây đồng (`Bit Slicing`) → `4 DPE` song song:** `4 × 9B = 36 B/lượt`, `36 MAC/clk`, `INT32` |
| **6** | `123.48s → 136.48s` | **Lọc `Stride = 1 / 2` & kết quả thực đo:** `B3_dcu` (`85.33%`) vs `B2_dcu` (`s=2`), `15,360 / 15,360 Bit-Exact` |

### 3.6 Kết quả kiểm chứng thực tế (`cocotb` trên dữ liệu thật CIFAR-10)

| Tầng kiểm thử | Kích thước (`C`, `H×W → H_out×W_out`, `s`) | Số đầu ra | Active clk | `Eff. MAC/clk` | Hiệu suất | Lỗi `INT32 / INT8` |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| **`B2_dcu`** | `96`, `16×16 → 8×8`, **`s = 2`** | `6,144` | `6,600` | `8.3782` | `23.27%` *(loại hàng/cột lẻ)* | **`0 / 0`** |
| **`B3_dcu`** | `144`, `8×8 → 8×8`, **`s = 1`** | `9,216` | `2,700` | `30.7200` | **`85.33%`** | **`0 / 0`** |
| **Tổng cộng** | **2 tầng (`B2` & `B3`)** | **`15,360`** | **`9,300`** | — | — | **`0 / 0` (PASS)** |

*(Nguồn số liệu: `dcu_3x3_metrics.json` · ModelSim ASE 20.1: `Errors: 0, Warnings: 0`.)*

---

## Phần 4 — So Sánh Tổng Hợp `PCU 1×1` vs `DCU 3×3` & Đối Chiếu `ImageHD`

| Tiêu chí | `PCU 1×1` (`pcu_1x1.sv`) | `DCU 3×3` (`dcu_3x3.sv`) |
| :--- | :--- | :--- |
| **Phép toán** | Tích vô hướng xuyên kênh `1×1` | Lọc không gian từng kênh `3×3` (Depthwise) |
| **Hệ số song song (ImageHD)** | **`p = 2, m = 4, c_in = 4`** (`8 PPE`) | **`n = 4`** (`4 DPE`) |
| **Thông lượng đỉnh** | **`32 MAC/clk`** | **`36 MAC/clk`** |
| **Bus dữ liệu vào** | `64 bit/clk` (`2 × 32b` cho `P0, P1`) | `32 bit/clk` (`{ch3, ch2, ch1, ch0}`) |
| **Bus dữ liệu ra (trước Requant)** | `8 × INT32 = 256 bit` *(mỗi `InCh/4` clk)* | `4 × INT32 = 128 bit` *(theo `stride_ok`)* |
| **Bộ nhớ trọng số / 1 lượt** | `4 Bank M10K` (`128b/clk`, max `3,840 B`, shared `P0/P1`) | `4 × 9 B = 36 B` bằng `FF` (`4 × 72b/clk`) |
| **Bộ đệm ảnh nội bộ** | Không cần (`Input Buf` cấp thẳng `P0/P1`) | `Row Buffer` **3 Bank `M10K`** + `Window Buffer` **`192 DFF` + `96b` comb** |
| **Đệm biên tự động** | Không có padding | Đủ 4 viền `PAD = -128` (`0` thêm BRAM) |
| **Tỷ trọng trọng số 52 lớp** | **`97.03%`** (`2,124,672 B`) | **`2.93%`** (`64,224 B`) |
| **Kiểm chứng `cocotb` (CIFAR-10)** | **`36,864 / 36,864` (`0` err)** | **`15,360 / 15,360` (`0` err)** |
| **Biên dịch ModelSim ASE 20.1** | **`0` Errors / `0` Warnings** | **`0` Errors / `0` Warnings** |
