# TASK T5.1 — `LATENCY` · `THROUGHPUT` · `PE` · `AREA–DELAY`

---

## 0. `f_clk` vs. `F_max`

> **Trọng tâm:** **`f_clk`** là xung nhịp thật đang cấp vào mạch (**không đổi** khi thêm D-FF); **`F_max`** là ngưỡng tần số chịu tải tối đa của đường tổ hợp dài nhất (**tăng** khi chèn D-FF cắt ngắn đường găng). Điều kiện mạch chạy đúng: **`f_clk ≤ F_max`**.

| Đại lượng | Bản chất vật lý | Công thức / Nguồn gốc | Chèn D-FF (`Pipeline`) có đổi không? |
| :--- | :--- | :--- | :---: |
| **`f_clk`** | Xung nhịp thực tế cấp vào chân `CLK` | Do thạch anh / `PLL` quyết định (VD: `50 MHz`, $T_{\text{clk}} = 20\text{ ns}$) | **KHÔNG** |
| **`F_max`** | Ngưỡng chịu tải tối đa không vi phạm *Setup Time* | $$F_{\max} = \frac{1}{t_{\text{clk-q}} + t_{\text{comb,max}} + t_{\text{setup}}}$$ | **CÓ (Tăng)** |

### Kiến thức bổ trợ (Mục 0)
- **Kiểm chứng trên `top_kmeans.sv` (DE10-Nano):** Thạch anh board cấp cố định `f_clk = 50 MHz`; Quartus TimeQuest báo `F_max = 60.74 MHz`. Mạch thực tế vẫn chạy đúng ở `50 MHz` (`60.74 MHz` chỉ xác nhận biên chịu tải dư an toàn `+10.74 MHz`).

---

## 1. `Latency`

> **Trọng tâm:** **`Latency`** là tổng độ trễ từ lúc **1 mẫu `X_i` đi vào** đến khi **kết quả `Y_i` của chính mẫu đó đi ra**:
> $$\text{Latency}_{\text{clk}} = N_{\text{cycles}}\;\text{(chu kỳ clk)} \quad \Longleftrightarrow \quad \text{Latency}_{t} = N_{\text{cycles}} \times T_{\text{clk}}\;\text{(giây)}$$
> - **Cấm nhầm lẫn:** **`Critical Path` ($T_{\text{crit}}$)** là độ trễ của **1 tầng tổ hợp chậm nhất giữa 2 FF** (quyết định `F_max = 1 / T_crit`), còn **`Latency`** là tổng thời gian đi hết **toàn bộ $N_{\text{cycles}}$ tầng/chu kỳ** (chèn Pipeline làm giảm $T_{\text{crit}}$ nhưng làm **tăng nhẹ `Latency`**).

### Kiến thức bổ trợ (Mục 1)
- **Độ trễ pin-to-pin (`FF_in.D → FF_out.Q`):** Phải cộng thêm phụ phí chốt thanh ghi $t_{\text{FF}} = t_{\text{clk-q}} + t_{\text{setup}} \approx 0.5\text{ ns}$ (trên Cyclone V `28 nm`).
- **Số đo thực tế trong dự án:** Khối `distance_engine.sv` (`10.000-bit`, quét `128 bit/clk`) có `Critical Path ≈ 16.5 ns` (`F_max = 60.74 MHz`), nhưng `Latency` hoàn tất 1 mẫu là `79 clk` $= 79 \times 20\text{ ns} = 1.58\text{ }\mu\text{s}$ (ở `50 MHz`).

---

## 2. `Throughput`

> **Trọng tâm — Chuyển đổi trực tiếp từ `mẫu/s` sang đơn vị bản chất của mạch RTL (`mẫu/clk`):**
> $$\text{Throughput}\;(\text{mẫu/s}) = \frac{P \times f_{\text{clk}}}{\text{II}}$$
> $$\Longrightarrow \quad \mathbf{\text{Throughput}_{\text{clk}}\;(\text{mẫu/clk})} = \frac{\text{Throughput}}{f_{\text{clk}}} = \mathbf{\frac{P}{\text{II}}}$$
> - **$P$**: Số mẫu/kết quả xử lý song song mỗi lượt. **$\text{II}$** (*Initiation Interval*): Số chu kỳ `clk` phải chờ giữa 2 mẫu liên tiếp.
> - **Ý nghĩa đối với mạch:** Với 1 luồng đơn ($P = 1$), thông lượng thuần của mạch chính là **`1 / II` (mẫu/clk)** — chỉ phụ thuộc vào cấu trúc RTL (số `PE`, độ gấp mạch, `Pipeline`), hoàn toàn độc lập với thạch anh `f_clk`.
> - **Quy tắc đo nhanh trên sóng RTL:**
>   - **Đo `II` gốc tại cửa vào:** Khoảng cách chu kỳ `clk` giữa 2 lần `in_valid && in_ready == 1` (`X0 → X1`).
>   - **Đo `Throughput_clk` thực tế tại cửa ra:** Nghịch đảo khoảng cách chu kỳ `clk` giữa 2 lần `out_valid && out_ready == 1` (`Y0 → Y1`).

### Đối chiếu trực quan: Khối tổ hợp `40 ns` (`t_FF = 0.5 ns`) khi Chưa Pipeline vs. `Pipeline 4 tầng`

| Cấu hình mạch | Số FF | Ngưỡng `F_max` | Chạy cùng `f_clk = 50 MHz` (`T_clk = 20 ns`) | **`Throughput_clk` (`mẫu/clk`)** | Quy đổi ở `50 MHz` / Trần `F_max` | `Latency` (`50 MHz` / tại `F_max`) |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| **Chưa Pipeline** (`1 × 40 ns`) | `2` | `24.69 MHz` (`< 50 MHz`) | Phải khóa `Multicycle 3` (`II = 3 clk`) | **`1/3 ≈ 0.33` mẫu/clk** | `16.67 MS/s` *(trần `24.69 MS/s`)* | **`3 clk` (`60.5 ns`)** / `41.0 ns` |
| **`Pipeline 4 tầng`** (`4 × 10 ns`) | `5` | **`95.24 MHz`** (`> 50 MHz`) | Nạp gối đầu mỗi nhịp (`II = 1 clk`) | **`1` mẫu/clk (Gấp `3×`!)** | **`50.0 MS/s`** *(trần **`95.24 MS/s`**)* | `4 clk` (`80.5 ns`) / `42.5 ns` |

![Giải phẫu mạch Pipeline 4 tầng ở f_clk = 50 MHz](./figures/fig_t5_1_pipeline4_latency_explained.png)

1. **Giản đồ Timing Chưa Pipeline (`II = 3 clk` $\rightarrow$ `1/3 mẫu/clk`):** [t5_1_timing_unpipelined_1clk.json](./figures/t5_1_timing_unpipelined_1clk.json)

![Giản đồ Timing WaveDrom: Chưa Pipeline Multicycle ở f_clk = 50 MHz](./figures/t5_1_timing_unpipelined_1clk.png)

2. **Giản đồ Timing `Pipeline 4 tầng` (`II = 1 clk` $\rightarrow$ `1 mẫu/clk`):** [t5_1_timing_pipelined_4clk.json](./figures/t5_1_timing_pipelined_4clk.json)

![Giản đồ Timing WaveDrom: Pipeline 4 tầng ở f_clk = 50 MHz](./figures/t5_1_timing_pipelined_4clk.png)

### Kiến thức bổ trợ (Mục 2)
- **Mạch lệch tỉ lệ vào/ra:** Với mạch `M gói vào → 1 kết quả ra` (VD: quét Hamming `10.000-bit` theo lát `128-bit`, $M = 79$), cửa vào nhận `1 gói/clk` (`Input II = 1`), nhưng cửa ra đạt **`1 / M` kết quả hoàn chỉnh/clk** (`1/79 mẫu/clk`).
- **Chuẩn bắt tay `Avalon-ST` / `AXI4-Stream`:** Giao dịch chỉ xảy ra tại cạnh lên `clk` khi `valid && ready == 1`. Nếu khối sau bận (`out_ready = 0`), khối trước phải giữ nguyên dữ liệu và kéo `in_ready = 0` (*backpressure*). Trên DE10-Nano, thống nhất dùng `Avalon-ST` với `readyLatency = 0` (tương thích 1-đối-1 với `AXI4-Stream`).
- **Vai trò cấp hệ thống & Đối chiếu bài báo `ImageHD` (`baibao.pdf`):**
  - Chống tràn FIFO cảm biến yêu cầu: $\text{Throughput}_{\text{clk}} \times f_{\text{clk}} \ge R_{\text{cảm biến}}\;(\text{mẫu/s})$ (tránh thiết kế thừa `Over-design` làm tốn `ALM/DSP`).
  - Ở kiến trúc hệ thống học liên tục **`Batch-1 Non-Overlapped`** (xử lý xong `Frame t` mới nhận `Frame t+1` để sạch phụ thuộc vòng lặp bộ nhớ cụm $C$ và tiết kiệm `M10K` trên DE10-Nano): $\text{II}_{\text{frame}} = N_{\text{cycles,avg}} \implies \text{Throughput}_{\text{frame}} = \mathbf{1 / N_{\text{cycles,avg}}\;(\text{frame/clk})} \Longleftrightarrow \mathbf{1 / L_{\text{avg}}\;(\text{FPS})}$.
  - Kiểm chứng trên `Table VII` (trang 8 `baibao.pdf` — vị trí duy nhất xuất hiện cột `Throughput (img/s)`): nhóm tác giả tính chính xác bằng công thức nghịch đảo `Throughput = 1000 / Latency(ms)` và `Energy = Power × Latency`:

| Dataset (`ImageHD Table VII`) | Thiết bị | `Latency` (ms) | `Throughput` công bố (img/s) | Kiểm chứng $1000 / L$ | `Energy` (`P × L`) |
| :--- | :---: | :---: | :---: | :---: | :---: |
| **CIFAR-10** | FPGA (ZCU104) | `0.27` | **`3703.70`** | `1000 / 0.27 = 3703.70` | `0.97 mJ/img` |
| **CIFAR-10** | CPU / GPU | `7.60` / `0.96` | **`131.58`** / **`1041.67`** | Khớp `100%` | `250.8` / `74.88 mJ` |
| **CIFAR-100** | FPGA (ZCU104) | `0.34` *(`0.3372`)* | **`2965.77`** | `1000 / 0.33718 = 2965.77` | `1.21 mJ/img` |
| **CORe50** | FPGA (ZCU104) | `0.48` *(`0.4769`)* | **`2097.05`** | `1000 / 0.47686 = 2097.05` | `1.76 mJ/img` |

---

## 3. `PE`

> **Trọng tâm:** **`PE` (*Processing Element*)** là khối phần cứng nguyên tử thực hiện phép toán lõi lặp lại nhiều nhất (VD: `1` bộ nhân-cộng `MAC` trong tích chập/ma trận, hoặc `1` bộ `XOR + PopCount` trong HDC/BNN).
> - Nếu `1` tác vụ lớn cần tổng cộng **$W$ phép toán cơ sở**, và phần cứng đặt **$M$ phép toán chạy song song mỗi nhịp `clk`** (tương ứng số lượng/độ rộng `PE`), thì:
>   $$\text{II} = \frac{W}{M}\;\text{(clk / tác vụ)} \quad \Longrightarrow \quad \mathbf{\text{Throughput}_{\text{clk}} = \frac{1}{\text{II}} = \frac{M}{W}\;\text{(tác vụ / clk)}}$$

### Thực chiến: Phân tích từ phần tử $c_{11}$ đến `II` & `Throughput` cho Nhân ma trận `4 × 4` (`INT8`, ngân sách `≤ 4 DSP`, `f_clk = 50 MHz`, yêu cầu `≥ 10^6 ma trận/s`)

#### Bước 1. Khai triển tường minh 2 ma trận $\mathbf{A}, \mathbf{B}$ và `16` kết quả $\mathbf{C} = \mathbf{A} \times \mathbf{B}$
$$\mathbf{A} = \begin{bmatrix} a_{11} & a_{12} & a_{13} & a_{14} \\ a_{21} & a_{22} & a_{23} & a_{24} \\ a_{31} & a_{32} & a_{33} & a_{34} \\ a_{41} & a_{42} & a_{43} & a_{44} \end{bmatrix}, \quad \mathbf{B} = \begin{bmatrix} b_{11} & b_{12} & b_{13} & b_{14} \\ b_{21} & b_{22} & b_{23} & b_{24} \\ b_{31} & b_{32} & b_{33} & b_{34} \\ b_{41} & b_{42} & b_{43} & b_{44} \end{bmatrix} \quad \Longrightarrow \quad \mathbf{C} = \begin{bmatrix} c_{11} & c_{12} & c_{13} & c_{14} \\ c_{21} & c_{22} & c_{23} & c_{24} \\ c_{31} & c_{32} & c_{33} & c_{34} \\ c_{41} & c_{42} & c_{43} & c_{44} \end{bmatrix}$$

#### Bước 2. Đếm số phép `MAC` cho `1` phần tử $c_{11}$ và cho toàn bộ `16` phần tử
- Xét riêng phần tử đầu tiên **$c_{11}$** (lấy hàng `1` của $\mathbf{A}$ nhân vô hướng với cột `1` của $\mathbf{B}$):
  $$c_{11} = a_{11}b_{11} + a_{12}b_{21} + a_{13}b_{31} + a_{14}b_{41}$$
  $\implies$ Để tính xong **`1` phần tử $c_{11}$** cần đúng **`4` phép MAC** (`4` phép nhân + cộng dồn).
- Ma trận $\mathbf{C}$ có tất cả **`4 × 4 = 16` kết quả** ($c_{11}, c_{12}, \dots, c_{44}$), mỗi kết quả đều cần `4` phép MAC như $c_{11}$ $\implies$ Tổng khối lượng của **trọn `1` ma trận $\mathbf{C}$** là:
  $$W = 16 \text{ phần tử } c_{ij} \times 4 \text{ MAC/phần tử} = \mathbf{64\text{ phép MAC / ma trận}}$$

#### Bước 3. Chọn cấu hình `PE` $\rightarrow$ Suy ra số nhịp tính $c_{11}$ $\rightarrow$ Suy ra `II` và `Throughput`
*(Đổi ràng buộc đề bài sang đơn vị mạch tại `f_clk = 50 MHz`: $\text{Throughput}_{\text{clk}} \ge \frac{10^6}{50 \times 10^6} = \mathbf{\frac{1}{50}\text{ ma trận/clk}} \Longleftrightarrow \mathbf{\text{II} \le 50\text{ clk}}$, với trần tài nguyên **`≤ 4 DSP`**).*

1. **Phương án 0 — `1 PE` đơn (`1 × Scalar MAC PE`: `1 PE × 1 MAC/PE = 1 MAC/clk`, tốn `1 DSP`):**
   - Tính xong **$c_{11}$ (`4` MAC):** mất `4 / 1 =` **`4 clk`** (mỗi nhịp tính 1 tích rồi cộng dồn vào `acc`).
   - Tính đủ **`16` kết quả ($c_{11} \dots c_{44}$):** $\text{II} = 16 \times 4 = \mathbf{64\text{ clk / ma trận}}$ (`> 50 clk`).
   - **Suy ra `Throughput`:** $\text{Throughput}_{\text{clk}} = \mathbf{\dfrac{1}{64}\text{ ma trận/clk}}$ (`0.25` ô $c_{ij}$/clk) $\xrightarrow{\times 50\text{ MHz}} 781.250\text{ ma trận/s}$ $\implies$ **LOẠI (Không đạt tốc độ)**.
   - *Sơ đồ mạch gốc:* [fig_t5_1_pe_pa0_scalar_mac.drawio](./figures/fig_t5_1_pe_pa0_scalar_mac.drawio)

   ![Sơ đồ mạch Phương án 0 — 1 × Scalar MAC PE](./figures/fig_t5_1_pe_pa0_scalar_mac.png)

2. **Phương án 1 — Tổng `2 MAC/clk` (`2 DSP`, tiết kiệm 50% DSP — có 2 cách chia `PE`):**
   - *Cách 1A — `1 PE` ghép đôi (`1 × Dot-2 PE`: `1 PE × 2 MAC/PE = 2 MAC/clk`):* Cùng dồn vào tính $c_{11}$ — nhịp 1 tính $(a_{11}b_{11} + a_{12}b_{21})$, nhịp 2 cộng tiếp $(a_{13}b_{31} + a_{14}b_{41})$ $\implies$ xong **$c_{11}$ sau `2 clk`** $\implies$ đủ `16` kết quả mất $\text{II} = 16 \times 2 = \mathbf{32\text{ clk}}$. *(Sơ đồ gốc: [fig_t5_1_pe_pa1a_dot2.drawio](./figures/fig_t5_1_pe_pa1a_dot2.drawio))*

   ![Sơ đồ mạch Phương án 1 (Cách 1A) — 1 × Dot-2 PE](./figures/fig_t5_1_pe_pa1a_dot2.png)

   - *Cách 1B — `2 PE` đơn chạy song song (`2 × Scalar MAC PE`: `2 PE × 1 MAC/PE = 2 MAC/clk`):* `PE0` tính $c_{11}$, đồng thời `PE1` tính $c_{12}$ (phát chung *broadcast* $a_{1k}$) $\implies$ sau **`4 clk`** xuất cùng lúc **`2` kết quả** ($c_{11}, c_{12}$); để xong `16` kết quả cần `8` cặp $\times 4\text{ clk} \implies$ cũng đúng $\text{II} = \mathbf{32\text{ clk}}$ (và không cần chuyển vị ma trận $\mathbf{B}$ trong `BRAM`!). *(Sơ đồ gốc: [fig_t5_1_pe_pa1b_2scalar.drawio](./figures/fig_t5_1_pe_pa1b_2scalar.drawio))*

   ![Sơ đồ mạch Phương án 1 (Cách 1B) — 2 × Scalar MAC PE Song Song](./figures/fig_t5_1_pe_pa1b_2scalar.png)

   - **Suy ra `Throughput` (cả Cách 1A & 1B):** $\text{Throughput}_{\text{clk}} = \mathbf{\dfrac{1}{32}\text{ ma trận/clk}}$ (`0.5` ô $c_{ij}$/clk) $\xrightarrow{\times 50\text{ MHz}} \mathbf{1.562.500\text{ ma trận/s}}$ $\implies$ **ĐẠT (Tối ưu diện tích)**.

3. **Phương án 2 — Tổng `4 MAC/clk` (`1 × Dot-4 PE`: `1 PE × 4 MAC/PE = 4 MAC/clk`, tốn kịch trần `4 DSP`):**
   - Tính xong **$c_{11}$ (`4` MAC):** Nhân đồng thời cả 4 tích $a_{11}b_{11}, a_{12}b_{21}, a_{13}b_{31}, a_{14}b_{41}$ và cộng cây nhị phân 2 tầng ngay trong **`1 clk`** (`0` vòng hồi tiếp tích lũy).
   - Tính đủ **`16` kết quả ($c_{11} \dots c_{44}$):** Mỗi nhịp nhả 1 kết quả $\implies \text{II} = 16 \times 1 = \mathbf{16\text{ clk / ma trận}}$.
   - **Suy ra `Throughput`:** $\text{Throughput}_{\text{clk}} = \mathbf{\dfrac{1}{16}\text{ ma trận/clk}}$ (**`1` ô $c_{ij}$/clk**) $\xrightarrow{\times 50\text{ MHz}} \mathbf{3.125.000\text{ ma trận/s}}$ $\implies$ **ĐẠT (Tối đa tốc độ)**.
   - *Sơ đồ mạch gốc:* [fig_t5_1_pe_pa2_dot4.drawio](./figures/fig_t5_1_pe_pa2_dot4.drawio)

   ![Sơ đồ mạch Phương án 2 — 1 × Dot-4 PE Cây Cộng Nhị Phân](./figures/fig_t5_1_pe_pa2_dot4.png)

| Tổng hợp cấu hình | Số `PE` × `MAC/PE` = `M` (`DSP`) | Số `clk` xong $c_{11}$ | **`II` (`16` kết quả $\mathbf{C}$)** | **`Throughput_clk` (`ma trận/clk`)** | Quy đổi tại `50 MHz` | `T_crit → F_max` | Đánh giá (`II ≤ 50`) |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **`1 × Scalar MAC PE`** | `1 PE × 1 MAC = 1` (`1 DSP`) | `4 clk` | `64 clk` | `1/64` *(`0.25` ô/clk)* | `0.781M` ma trận/s | `7.3 ns → 136.9 MHz` | **FAIL** *(Chậm)* |
| **`1 × Dot-2 PE`** | `1 PE × 2 MAC = 2` (**`2 DSP`**) | `2 clk` | **`32 clk`** | **`1/32`** *(`0.5` ô/clk)* | **`1.563M` ma trận/s** | `9.1 ns → 109.9 MHz` | **PASS** *(Ít DSP)* |
| **`2 × Scalar MAC PE`** | `2 PE × 1 MAC = 2` (**`2 DSP`**) | `4 clk` *(ra $c_{11}, c_{12}$)* | **`32 clk`** | **`1/32`** *(`0.5` ô/clk)* | **`1.563M` ma trận/s** | **`7.3 ns → 136.9 MHz`** | **PASS** *(Dễ BRAM nhất)* |
| **`1 × Dot-4 PE`** | `1 PE × 4 MAC = 4` (`4 DSP`) | **`1 clk`** | **`16 clk`** | **`1/16`** *(`1` ô/clk)* | **`3.125M` ma trận/s** | `9.1 ns → 109.9 MHz` | **PASS** *(Nhanh nhất)* |

### Kiến thức bổ trợ (Mục 3): Chống tràn bit `18-bit`, `DSP Packing` & Bộ nhớ `BRAM M10K`
- **Chống tràn bit bắt buộc (*Bit-Growth* cho $c_{11} \dots c_{44}$):** `1` tích `INT8 × INT8` cực đại tại `(-128) × (-128) = +16.384` (bắt buộc **`16-bit` có dấu**); cộng dồn `4` tích cho $c_{11}$ đạt cực đại `+65.536` (làm tràn thanh ghi `17-bit` có dấu `+65.535` đúng 1 đơn vị!) $\implies$ thanh ghi tích lũy `acc` và ngõ ra $c_{ij}$ bắt buộc tối thiểu **`18-bit` có dấu (`signed [17:0]`)**, khớp công thức $16 + \lceil \log_2 4 \rceil = 18\text{ bit}$.
- **Timing nội bộ & Băng thông `BRAM` Cyclone V `-7`:** $t_{\text{MUL}} = 3.0\text{ ns}$, $t_{\text{ADD}} = 1.8\text{ ns}$, $t_{\text{route}} = 2.0\text{ ns}$, $t_{\text{FF}} = 0.5\text{ ns}$, $L_{\text{BRAM}} = 1\text{ clk}$. Riêng phương án `2 × Scalar MAC PE` chỉ cần đọc **`24 bit/clk`** (`1` phần tử $a_{1k}$ phát chung *broadcast* + `2` phần tử $b_{k1}, b_{k2}$ nằm **cùng hàng** trong `BRAM`, không cần lưu chuyển vị $\mathbf{B}$ theo cột như `Dot-2 / Dot-4`). Một khối `Variable-Precision DSP` Cyclone V hỗ trợ `1×(27×27)`, `2×(18×18)` hoặc `3×(9×9)`. Luôn tính `F_max = 1 / T_crit` (cấm lấy `1 / Latency`).
- **Ba chế độ vật lý của `1` khối `BRAM M10K` (`10.240 bit`, đúc sẵn `40` dây vào + `40` dây ra trên DE10-Nano):**

| Chế độ `M10K` | Cấu hình tối đa | Số bus địa chỉ | Thao tác / `1 clk` | Ứng dụng nuôi `PE` |
| :--- | :---: | :---: | :--- | :--- |
| **`Single-Port (SP)`** | `256 × 40-bit` | `1` (`addr`) | `1` Đọc **HOẶC** `1` Ghi | ROM trọng số, bảng tĩnh *(trên ASIC `6T-SRAM` nhỏ hơn `8T` `35–70%`)* |
| **`Simple Dual-Port (SDP)`** | `256 × 40-bit` | `2` (`wr`, `rd`) | **`1` Ghi + `1` Đọc đồng thời** | **FIFO, Row/Window Buffer (`Conv2D`), Streaming Pipeline** |
| **`True Dual-Port (TDP)`** | `512 × 20-bit` | `2` (`a`, `b`) | **`2` Đọc / Ghi độc lập bất kỳ** | Cấp đồng thời `2` địa chỉ khác nhau cho mảng `PE` |

1. **`SP` vs. `SDP`:** [fig_t5_1_bram_sp_vs_sdp.drawio](./figures/fig_t5_1_bram_sp_vs_sdp.drawio)

![So sánh Single-Port (SP) vs Simple Dual-Port (SDP) trên 1 khối BRAM M10K](./figures/fig_t5_1_bram_sp_vs_sdp.png)

2. **`TDP`:** [fig_t5_1_bram_tdp.drawio](./figures/fig_t5_1_bram_tdp.drawio)

![Chế độ True Dual-Port (TDP) trên 1 khối BRAM M10K Cyclone V](./figures/fig_t5_1_bram_tdp.png)

---

## 4. `Area – Delay`

> **Trọng tâm:**
> - **Tăng tốc (`Parallel / Pipeline`):** Trả thêm `Area` (`PE`, `FF`) để nâng **`Throughput_clk` (`P / II` mẫu/clk)** hoặc nâng trần **`F_max`**.
> - **Tiết kiệm diện tích (`Resource Sharing`):** Dùng chung `1` bộ tính qua nhiều nhịp $\rightarrow$ giảm số khối tính toán nhưng kéo **`Throughput_clk` tụt xuống `1 / II` (`< 1 mẫu/clk`)** và phát sinh chi phí phụ **`MUX + Thanh ghi tạm + FSM`**.
> - **Quy tắc vàng:** **Cấm dùng `Resource Sharing` cho phép toán rẻ** (như bộ cộng `16-bit`) vì tiền `MUX + Reg + FSM` đắt hơn chính bộ cộng bị cắt giảm; chỉ chia sẻ tài nguyên cho khối lớn (`DSP`, `FFT`, `Wallace Tree 128-bit`).

### Thực chiến so sánh `3` kiến trúc cho `h = a + b + 5` (`16-bit`, Cyclone V `-7`, `f_clk = 50 MHz`)
*(Thông số: $t_{\text{ADD}} = 1.8\text{ ns}$, $t_{\text{MUX}} = 0.6\text{ ns}$, $t_{\text{FF}} = 0.5\text{ ns}$; sơ đồ gốc: [fig_t5_1_h_ab5_3_architectures.drawio](./figures/fig_t5_1_h_ab5_3_architectures.drawio))*

![Sơ đồ mạch 3 phương án kiến trúc cho h = a + b + 5](./figures/fig_t5_1_h_ab5_3_architectures.png)

| Phương án kiến trúc | Tài nguyên (`Area`) | `T_crit` $\rightarrow$ `F_max` | `Latency` | **`Throughput_clk` (`mẫu/clk`)** | Quy đổi ở `50 MHz` / Trần `F_max` |
| :--- | :---: | :---: | :---: | :---: | :---: |
| **1. Tổ hợp `1` chu kỳ** (`2 ADD`) | **`2 ADD`** *(Nhỏ nhất)* | `4.1 ns` $\rightarrow$ `243.9 MHz` | **`1 clk`** (`20 ns`) | **`1` mẫu/clk** (`II = 1`) | **`50 MS/s`** *(trần `243.9 MS/s`)* |
| **2. `Pipeline 2 tầng`** (`2 ADD + 1 DFF`) | `2 ADD + 1 DFF (17b)` | **`2.3 ns` $\rightarrow$ `434.8 MHz`** | `2 clk` (`40 ns`) | **`1` mẫu/clk** (`II = 1`) | **`50 MS/s`** *(trần **`434.8 MS/s`**)* |
| **3. `Resource Sharing`** (`1 ADD + 2 MUX`) | `1 ADD + 2 MUX + Reg + FSM` *(Lỗ ALM!)* | `2.9 ns` $\rightarrow$ `344.8 MHz` | `2 clk` (`40 ns`) | **`1/2 = 0.5` mẫu/clk** (`II = 2`) | `25 MS/s` *(trần `172.4 MS/s`)* |

- **Chốt lựa chọn:** Ở `f_clk = 50 MHz` cố định, **Phương án 1 thắng tuyệt đối** (`1 mẫu/clk`, `Latency 1 clk`, `Area` nhỏ nhất); **Phương án 2** chỉ dùng khi cần đẩy `PLL > 244 MHz`; **Phương án 3** thua toàn diện vì tụt còn `0.5 mẫu/clk` và lỗ `ALM`.

### Kiến thức bổ trợ (Mục 4): Áp dụng phép tính tay cho Hệ thống lớn
- Việc cộng chi tiết từng nano-giây trên hàng triệu cổng do công cụ **STA (`Quartus TimeQuest` / `PrimeTime`)** đảm nhận; kỹ sư dùng bộ công thức `Throughput_clk = P / II` và `Area–Delay` để:
  1. **Dự toán ngân sách kiến trúc (`Architectural Budgeting`)** trong `15` phút trước khi viết RTL (chốt hệ số nhân bản `P` và mức gấp mạch `II` vừa khít tài nguyên chip).
  2. **Chia để trị (`Divide & Conquer`):** Tính chuẩn `1 PE + BRAM`, nối chuỗi qua `Avalon-ST`, thông lượng toàn ống dẫn quyết định bởi mắt xích chậm nhất $\min(\text{Throughput}_{\text{clk}})$.
  3. **Bắt bệnh STA (`Timing Triage`):** Khi `Negative Slack`, biết ngay phải chẻ cây cộng nhị phân, chèn `Pipeline` giữ `1 mẫu/clk`, hay dùng `Multicycle Path` hạ xuống `1/II mẫu/clk`.

---

## 5. Xác định `PE`

> **Trọng tâm — Công thức định cỡ `PE` cho bài toán phần cứng:**
> $$\text{II}_{\max} = \left\lfloor \frac{f_{\text{clk}}}{\text{Throughput}_{\text{req}}} \right\rfloor, \qquad M_{\min} = \left\lceil \frac{W}{\text{II}_{\max}} \right\rceil \le M \le M_{\max}, \qquad M = N_{\text{PE}} \times K_{\text{op/PE}}$$

### Giải thích ký hiệu
- **$f_{\text{clk}}$ (`Hz` hay `clk/s`):** Tần số xung nhịp thực tế cấp cho mạch.
- **$\text{Throughput}_{\text{req}}$ (`tác vụ/s`):** Thông lượng tối thiểu đề bài yêu cầu.
- **$\text{II}_{\max}$ (`clk/tác vụ`):** Quỹ chu kỳ xung nhịp tối đa cho phép trên `1` tác vụ ($\text{II} \le \text{II}_{\max}$).
- **$W$ (`phép toán/tác vụ`):** Tổng số phép toán cơ sở (ở vòng lặp trong cùng) để hoàn thành trọn `1` tác vụ.
- **$M$ (`phép toán/clk`):** Tổng số phép toán cơ sở phần cứng thực hiện song song trong `1` chu kỳ `clk` (suy ra $\text{II} = \lceil W / M \rceil$ và $\text{Throughput}_{\text{clk}} = 1 / \text{II}$).
- **$M_{\min},\; M_{\max}$ (`phép toán/clk`):** Sàn độ song song tối thiểu để đạt tốc độ yêu cầu và trần tối đa theo ngân sách tài nguyên phần cứng (`DSP`, `ALM`, cổng đọc `BRAM`).
- **$N_{\text{PE}}$:** Số lượng khối `PE` đặt chạy song song.
- **$K_{\text{op/PE}}$:** Số phép toán cơ sở gom bên trong `1` khối `PE`.

### Áp dụng vào bài toán Nhân ma trận `4 × 4 INT8`
1. **Thông số đầu bài:** Phép toán cơ sở là `MAC`; $W = 16 \times 4 = 64\text{ MAC/ma trận}$; $f_{\text{clk}} = 50 \times 10^6\text{ Hz}$; $\text{Throughput}_{\text{req}} = 10^6\text{ ma trận/s}$; ngân sách tối đa `4 DSP` $\implies M_{\max} = 4\text{ MAC/clk}$.
2. **Thay vào công thức:**
   $$\text{II}_{\max} = \left\lfloor \frac{50 \times 10^6}{10^6} \right\rfloor = \mathbf{50\text{ clk/ma trận}} \quad \Longrightarrow \quad M_{\min} = \left\lceil \frac{64}{50} \right\rceil = \mathbf{2\text{ MAC/clk}} \quad \Longrightarrow \quad \mathbf{2 \le M \le 4}$$
3. **Suy ra cấu hình `PE` ($M = N_{\text{PE}} \times K_{\text{op/PE}}$):**
   - **$M = 1 < M_{\min}$** ($1 \times 1$ = `1 × Scalar MAC PE`): $\text{II} = 64 > 50 \implies$ **Loại ngay từ công thức**.
   - **Chọn sàn tiết kiệm tài nguyên $M = 2$** (`2 DSP`, $\text{II} = 64/2 = 32\text{ clk}$, $\text{Throughput}_{\text{clk}} = 1/32\text{ ma trận/clk}$):
     - Tách $N_{\text{PE}} \times K_{\text{op/PE}} = 2 \times 1 \implies$ **`2 × Scalar MAC PE`** (tối ưu băng thông đọc `BRAM` `24 bit/clk` nhờ phát chung $a_{1k}$, $F_{\max} = 136.9\text{ MHz}$).
     - Gộp $N_{\text{PE}} \times K_{\text{op/PE}} = 1 \times 2 \implies$ **`1 × Dot-2 PE`** (đọc `32 bit/clk`, $F_{\max} = 109.9\text{ MHz}$).
   - **Chọn trần tốc độ $M = 4$** (`4 DSP`, $\text{II} = 64/4 = 16\text{ clk}$, $\text{Throughput}_{\text{clk}} = 1/16\text{ ma trận/clk}$):
     - Gộp $N_{\text{PE}} \times K_{\text{op/PE}} = 1 \times 4 \implies$ **`1 × Dot-4 PE`** (đọc `64 bit/clk`, xong `1` phần tử $c_{ij}$ mỗi `clk`).
