# Tuần 06 · Thiết kế RTL Khối PE Nhân Ma trận (`pe_mac`), WaveDrom, `cocotb` & Đánh giá PPA

![Kiến trúc tổng thể Systolic Matrix Accelerator (INT8 · 4-DFF) kèm phóng to vi kiến trúc lõi pe_mac (49 FF)](images/w6/pe_mac_ieee_fig6_style.png)

*Hình 6-0: Kiến trúc tổng thể Systolic Matrix Accelerator (`INT8 · 4-DFF`) kèm phóng to vi kiến trúc lõi `pe_mac` (`49 FF`). (Nhấp vào ảnh để phóng to Lightbox).*

## 0. Mục tiêu & Danh sách Task Tuần 06

Trong tuần này, nhóm tập trung xây dựng từ gốc một viên gạch tính toán cơ sở (**Processing Element — PE**) có khả năng tái sử dụng cao cho các khối tăng tốc phần cứng AI (CNN `ImageHD` / mảng Systolic Array) theo đúng quy trình thiết kế vi mạch chuẩn công nghiệp (**Spec-First → Timing → RTL → Verification → PPA**):

| STT | Hạng mục (Task) | Nội dung thực hiện | Sản phẩm đầu ra |
| :---: | :--- | :--- | :--- |
| **1** | **Thiết kế RTL khối PE nhân ma trận** | Thiết kế khối `pe_mac.sv` tham số hóa (`DATA_W = 8`, `ACC_W = 32`), tối ưu PPA (4-DFF), sẵn sàng ghép mảng Systolic 2D | `rtl/pe_mac.sv` (ModelSim `0 Errors, 0 Warnings`) |
| **2** | **Thiết kế giản đồ Timing bằng WaveDrom** | Chuẩn hóa hành vi từng chu kỳ `clk` (Reset, Stall, Back-to-back `II = 1 clk`, tái sử dụng mảng $2\times 2$) | `pe_mac_timing.wavedrom.json` & `systolic_2x2_reuse.wavedrom.json` |
| **3** | **Làm quen & kiểm chứng bằng `cocotb` (Python)** | Viết Testbench Python lái trình mô phỏng `Icarus Verilog`, đối chiếu tự động bit-exact với Golden Model `NumPy` | `tb/test_pe_mac.py` (`3/3 PASS`, `0` lỗi) |
| **4** | **Đo đạc & chốt chỉ số PPA** | Xác định đầy đủ **Throughput**, **Latency**, **$F_{\max}$** và **Tài nguyên phần cứng** (`FF`, `ALM/LUT`, `DSP`) | Bảng tổng hợp PPA chốt khối PE chuẩn |

---

## 1. Từ Ví dụ Nhân Ma trận đến Định nghĩa Khối PE & Số lượng PE

### 1.1. Phân rã ví dụ nhân ma trận $2 \times 2$
Xét phép nhân hai ma trận số nguyên có dấu `INT8` kích thước $2 \times 2$:

$$A = \begin{bmatrix} 1 & 2 \\ 3 & 4 \end{bmatrix}, \quad B = \begin{bmatrix} 5 & 6 \\ 7 & 8 \end{bmatrix} \implies C = A \times B = \begin{bmatrix} c_{00} & c_{01} \\ c_{10} & c_{11} \end{bmatrix}$$

Trong đó, từng phần tử của ma trận kết quả $C$ được tính bằng tổng các tích vô hướng:
- $c_{00} = 1 \times 5 + 2 \times 7 = 5 + 14 = \mathbf{19}$
- $c_{01} = 1 \times 6 + 2 \times 8 = 6 + 16 = \mathbf{22}$
- $c_{10} = 3 \times 5 + 4 \times 7 = 15 + 28 = \mathbf{43}$
- $c_{11} = 3 \times 6 + 4 \times 8 = 18 + 32 = \mathbf{50}$

Tổng quát cho ma trận vuông $N \times N$ (như bài toán chuẩn $4 \times 4$ `INT8` trong hệ thống):
$$c_{ij} = \sum_{k=0}^{N-1} a_{ik} \cdot b_{kj}$$

### 1.2. Suy ra các phép tính bắt buộc bên trong 1 khối PE
Từ phương trình $c_{ij} = \sum_{k=0}^{N-1} a_{ik} \cdot b_{kj}$, để một khối **PE** xử lý liên tục từng cặp $(a_{ik}, b_{kj})$ mỗi chu kỳ `clk` mà không bị ngắt nhịp, bên trong PE bắt buộc phải có **5 thành phần cốt lõi**:
1. **Phép Nhân có dấu (`×`):** Tính tích cục bộ `prod = a_in * b_in` (`INT8 × INT8 → 16-bit`, mở rộng dấu lên `32-bit`).
2. **Phép Cộng tích lũy (`+`):** Cộng tích mới với tổng đang tích lũy `acc_next = acc_fb + prod_ext`.
3. **Bộ chọn khởi tạo (`MUX 2:1`):** Khi bắt đầu ô $c_{ij}$ mới (`in_first = 1`), chọn nhánh `0` thay vì tổng cũ để ghi đè `0 + a*b` — **không tốn chu kỳ trống để xóa** (`II = 1 clk`).
4. **Thanh ghi chốt & cờ hoàn thành (`DFF_ACC` + cổng `AND` + `DFF_VALID`):** Giữ tổng tích lũy theo từng cạnh lên `clk`, đóng băng khi `STALL` (`in_valid = 0`), và bật xung `out_valid = 1` đúng 1 chu kỳ ngay sau phần tử cuối (`in_last = 1`) để ghi $c_{ij}$ vào BRAM kết quả.
5. **Thanh ghi chuyển tiếp tái sử dụng (`DFF_A`, `DFF_B`):** Đẩy `a_in → a_out` (ngang) và `b_in → b_out` (dọc) trễ 1 chu kỳ để tái sử dụng dữ liệu giữa các PE, giảm $N$ lần băng thông đọc BRAM.

### 1.3. Một phép nhân ma trận cần dùng bao nhiêu PE?
Tổng khối lượng phép toán MAC cho ma trận $N \times N$ là $W = N^3$ (`8 MAC` cho $2 \times 2$; `64 MAC` cho $4 \times 4$). Số lượng PE được chọn theo đánh đổi **Tốc độ vs. Diện tích (PPA)**:

| Kiến trúc triển khai | Số lượng PE | Hoạt động & Chu kỳ tính ($2\times 2$ / $4\times 4$) | Ý nghĩa sử dụng |
| :--- | :---: | :--- | :--- |
| **1 PE tuần tự (`pe_mac` đơn)** | **1 PE** | Tính lần lượt từng ô $c_{ij}$: `8 clk` ($2\times 2$) / `64 clk` ($4\times 4$) | Tối thiểu diện tích; viên gạch chuẩn để kiểm chứng RTL & `cocotb` |
| **Mảng Systolic $2 \times 2$** | **4 PE** (`PE00`..`PE11`) | 4 PE chạy song song, chuyền tay `a_out`/`b_out` qua `Skew FF 1 clk` | Tăng tốc `4×`, tái sử dụng đầu vào, giảm `2×` đọc BRAM |
| **Mảng Systolic $4 \times 4$ (Full)** | **16 PE** | 16 PE tính đồng thời toàn bộ 16 ô $c_{00} \dots c_{33}$ | Đạt thông lượng đỉnh cho ma trận $4 \times 4$ (tốn `16 DSP` trên Cyclone V) |

![Sơ đồ khối kiến trúc mảng Systolic 2×2 tái sử dụng a_out và b_out](images/w6/systolic_2x2_block_diagram.png)

---

## 2. Mô phỏng Sơ đồ Động ("Hệ thống Ống nước") & Vi kiến trúc Chi tiết Khối `pe_mac`

### 2.1. Trình mô phỏng dòng chảy tương tác (`pe_mac · Interactive Water-Pipe RTL Visualizer`)

<div id="pe-mac-water-sim"></div>

- **Tab 1 — Bên trong 1 PE (4-DFF):** Mô phỏng chậm rãi theo **4 chặng tuần tự** (`2,400 ms`/chặng ở `1x`, `4,500 ms` ở `0.5x`), giọt nước mang con số giá trị trượt trong lòng ống kính và **bật sáng nhãn phép tính lần lượt đúng thời điểm dòng nước chạm tới** (`×` / `MUX` / `AND` → `+` → dừng chờ trước cửa `D` của 4 DFF → tia cam `clk` chốt đồng loạt vào 4 bể kính DFF), đồng bộ 1-đối-1 với dải sóng 11 tín hiệu phía dưới.
- **Tab 2 — Mảng Systolic $2 \times 2$:** Minh họa trực quan ví dụ $A \times B = [[19, 22], [43, 50]]$ qua 4 chu kỳ, thấy rõ `PE00` chuyền tay `a_out` sang `PE01`, `b_out` xuống `PE10`, và `PE11` tái sử dụng 100% đầu vào từ hàng xóm.

### 2.2. Danh mục chi tiết các chân Input & Output (`DATA_W = 8`, `ACC_W = 32`)

| Tên tín hiệu | Chiều | Độ rộng | Kiểu | Vai trò trong mạch |
| :--- | :---: | :---: | :---: | :--- |
| `clk` | Input | 1 bit | `logic` | Xung nhịp đồng bộ toàn bộ 4 DFF (tích cực sườn lên `posedge`) |
| `rst_n` | Input | 1 bit | `logic` | Reset bất đồng bộ tích cực thấp (`0`: xóa toàn bộ 4 DFF về `0`) |
| `in_valid` | Input | 1 bit | `logic` | Van cho phép (`EN`): `1` cho phép tính & dịch dữ liệu; `0` đóng băng trạng thái (**STALL**) |
| `in_first` | Input | 1 bit | `logic` | Điều khiển `MUX 2:1`: `1` bắt đầu ô mới (`0 + a*b`); `0` cộng dồn tiếp vào `acc_out` |
| `in_last` | Input | 1 bit | `logic` | Báo phần tử cuối $k = N-1$ của ô $c_{ij}$ (do FSM tầng trên phát từ bộ đếm `k_cnt`) |
| `a_in`, `b_in` | Input | `DATA_W` (8b) | `signed` | Hai toán hạng đầu vào có dấu `INT8` (`-128 .. +127`) |
| `acc_out` | Output | `ACC_W` (32b) | `signed` | Giá trị tích lũy đầu ra từ `DFF_ACC` (trễ đúng `1 clk`) |
| `out_valid` | Output | 1 bit | `logic` | Xung cờ 1 chu kỳ báo `acc_out` đã hoàn thành $c_{ij}$ — nối thẳng vào `wr_en` của BRAM kết quả |
| `a_out`, `b_out` | Output | `DATA_W` (8b) | `signed` | Ngõ ra chuyển tiếp trễ `1 clk` từ `DFF_A`, `DFF_B` cho mảng Systolic 2D |

### 2.3. Giải phẫu từng khối linh kiện bên trong & Tối ưu PPA (5-DFF → 4-DFF)

![Sơ đồ mạch điện tử số chuẩn IEEE bên trong khối pe_mac (V3 4-DFF)](images/w6/pe_mac_internal_schematic.png)

- **Khối Nhân (`×`):** Nhân có dấu `a_in * b_in` (16-bit) rồi mở rộng dấu lên 32-bit (`prod_ext`).
- **Bộ chọn `MUX 2:1`:** Chân `0` nhận đường hồi tiếp `acc_out` từ `DFF_ACC.Q`, chân `1` nối hằng `32'd0`, chân chọn là `in_first`.
- **Khối Cộng (`+`):** Tính `acc_next = acc_fb + prod_ext` (32-bit, chịu tới $K_{\max} = 65,536$ tích liên tiếp không tràn).
- **Cổng `AND` 2 ngõ vào:** Tính `last_fire = in_valid & in_last` (đảm bảo không phát xung giả khi `in_valid = 0`).
- **4 thanh ghi `DFF` tối ưu PPA (`49 FF` tổng cộng):**
  1. **`DFF_A (8-bit, EN = in_valid)`:** Chốt `a_in → a_out`.
  2. **`DFF_ACC (32-bit, EN = in_valid)`:** Chốt `acc_next → acc_out` (kiêm luôn đầu ra chính, bỏ `DFF_OUT` thừa của bản nháp V2 giúp **giảm từ `81 FF` xuống `49 FF/PE` — tiết kiệm ~39.5% FF** và giảm tải cây xung nhịp!).
  3. **`DFF_B (8-bit, EN = in_valid)`:** Chốt `b_in → b_out`.
  4. **`DFF_VALID (1-bit, KHÔNG có EN)`:** Chốt `last_fire → out_valid` ở mọi sườn lên `clk` để `out_valid` luôn tự hạ về `0` sau đúng 1 chu kỳ kể cả khi gặp Stall.

---

## 3. Giản đồ Thời gian WaveDrom (Cycle-Accurate Timing)

<div id="pe-mac-wavedrom-viewer"></div>

1. **Tab 1 — `pe_mac_timing.wavedrom.json` (1 PE 4-DFF, `Cycle 0..10`):**
   - `C0–C1`: Reset và Idle (`0`).
   - `C2–C6`: Tính ô $c_{00}$ của ma trận $4 \times 4$ ($a = [2, -3, 4, 5]$, $b = [3, 2, -1, 2]$) kèm **1 chu kỳ STALL tại `C4`** (`in_valid = 0`, giữ nguyên `acc_out = 0`, `a_out = -3`, `b_out = 2`).
   - `C7`: Ngay sau `in_last = 1` ở `C6`, chốt đúng **`acc_out = 6`** và bật **`out_valid = 1`** (`Latency = 1 clk`); đồng thời ngay tại `C7` nạp liền `in_first = 1` của ô $c_{01}$ ($a = 1, b = 7$) → sang `C8` ghi đè thành `7` với **0 chu kỳ trống (`II = 1 clk`)**.
2. **Tab 2 — `systolic_2x2_reuse.wavedrom.json` (Mảng Systolic $2\times 2$):**
   - Thể hiện rõ độ trễ lệch nhịp `Skew 1 clk`, dữ liệu `a_out` (xanh dương) và `b_out` (xanh ngọc) chuyền tay giữa 4 PE, và 4 kết quả hoàn thiện theo bậc thang chéo (`19` tại `t=2` → `22, 43` tại `t=3` → `50` tại `t=4`).

---

## 4. Kiểm chứng bằng `cocotb` (Python) & Đo đạc Chốt PPA Khối PE Chuẩn

### 4.1. Kết quả kiểm chứng tự động (`cocotb v2.1.0` + `Icarus Verilog v12.0` + `NumPy`)
Khối `pe_mac.sv` (biên dịch ModelSim ASE 20.1 `vlog -sv`: **`0 Errors, 0 Warnings`**) được kiểm chứng tự động qua `tb/test_pe_mac.py`:
- **`TESTS = 3 · PASS = 3 · FAIL = 0 · SKIP = 0`** (`0` warning, thời gian chạy thực `0.27 s`):
  - `test_01_wavedrom_exact_sequence`: Khớp 1-đối-1 từng chu kỳ với WaveDrom (Reset, STALL bơm rác `99, 99`, Back-to-back `II = 1`).
  - `test_02_single_element_and_extremes`: Kiểm chứng trường hợp 1 phần tử (`in_first=1 & in_last=1`) và cực biên `INT8` (`-128 × -128 = +16384`, `-128 × +127 = -16256`).
  - `test_03_random_matrix_multiplications_numpy`: Nhân ma trận ngẫu nhiên có dấu **`4×4`**, **`8×8`**, **`16×16`** kèm chèn STALL ngẫu nhiên 20% và kiểm tra `a_out`/`b_out` — khớp **bit-exact 100%** với `A.astype(np.int32) @ B.astype(np.int32)`.

### 4.2. Bảng Tổng hợp Đo đạc PPA — Chốt Khối `pe_mac` Chuẩn (`DATA_W = 8`, `ACC_W = 32`)

| Chỉ số PPA | Giá trị chốt (`1 PE` chuẩn V3 4-DFF) | Ghi chú / Quy đổi |
| :--- | :--- | :--- |
| **Latency (Độ trễ)** | **`1 clk`** (`20 ns` @ `50 MHz`) | Pipeline 1 tầng, đồng pha giữa `acc_out` và `out_valid` |
| **Initiation Interval ($\text{II}$)** | **`1 clk / MAC`** · **`4 clk / ô`** ($4\times 4$) · **`64 clk / ma trận 4×4`** | `0` chu kỳ trống nhờ MUX `in_first` |
| **Throughput (@ `50 MHz`)** | **`50 triệu MAC/s`** · **`12.5 triệu ô c_ij / s`** · **`781,250 ma trận 4×4 / s`** | Lên **`3.125 triệu ma trận 4×4 / s`** khi ghép mảng `4 PE` |
| **Tài nguyên Flip-Flop (Area)** | **`49 FF / PE`** (`8 + 32 + 8 + 1`) | Giảm **39.5%** so với bản V2 (`81 FF/PE`); tiết kiệm `512 FF` ở mảng $4\times 4$ |
| **Tài nguyên Logic / DSP (Lý thuyết)** | `1` bộ nhân `8×8` (`1 DSP` hoặc LUT) + `1` bộ cộng 32b + `1` MUX 32b + `1` cổng `AND` | `0` latch, `0` đường tổ hợp xuyên chip |
| **$F_{\max}$ & Tài nguyên Post-Fit (Cyclone V)** | *Chờ chạy tổng hợp Quartus Prime 20.1 (`5CSEBA6U23I7`)* | Sẽ điền số `Fmax`, `ALM`, `DSP`, `Power` đo thực tế ngay khi chạy tổng hợp |

---

### Kết luận chốt khối PE chuẩn
Khối **`pe_mac` V3 (4-DFF, `DATA_W = 8`, `ACC_W = 32`)** đã hoàn thiện đầy đủ từ phân tích bài toán nhân ma trận, sơ đồ mạch số chuẩn IEEE, mô phỏng dòng chảy ống nước tương tác, giản đồ WaveDrom cho tới kiểm chứng `cocotb` 3/3 `PASS` — sẵn sàng để tổng hợp đo $F_{\max}$ trên Quartus và nhân bản ghép thành mảng `systolic_array_nxn` cho hệ thống tăng tốc AI trên FPGA.
