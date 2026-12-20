# TUẦN 06 · THIẾT KẾ KHỐI `pe_mac` (4-DFF PPA) & MÔ HÌNH ỐNG NƯỚC SYSTOLIC 2×2

<div id="pe-mac-water-sim"></div>

---

# BÁO CÁO QUÁ TRÌNH THIẾT KẾ KHỐI `pe_mac` (RTL · WAVEDROM · COCOTB PYTHON)

**Dự án:** Continual-EdgeAI-FallDetection-FPGA (`D:\NCKH\FPGA\pe_mac`)  
**Mục tiêu buổi họp:** Thiết kế RTL cho 1 khối PE tính toán ma trận có khả năng tái sử dụng cao, chuẩn hóa giản đồ Timing bằng **WaveDrom**, và xây dựng bộ kiểm chứng tự động bằng **Python (`cocotb` + `NumPy`)**.

---

## 1. Cấu trúc gói bàn giao (`D:\NCKH\FPGA\pe_mac`)

```text
D:\NCKH\FPGA\pe_mac\
├── BAO_CAO_THIET_KE_PE_MAC_RTL_WAVEDROM_COCOTB.md   # Báo cáo chi tiết này
├── rtl\
│   └── pe_mac.sv                                    # Mã nguồn SystemVerilog RTL (đã biên dịch sạch trên ModelSim ASE 20.1)
├── tb\
│   ├── test_pe_mac.py                               # Testbench Python cocotb + đối chiếu NumPy Golden Model (TC1..TC5)
│   ├── Makefile                                     # Makefile chuẩn cocotb
│   └── run_cocotb.ps1                               # Script chạy nhanh cocotb trên Windows PowerShell
└── docs\
    ├── pe_mac_internal_schematic.drawio             # Sơ đồ mạch điện tử số chi tiết bên trong pe_mac (V3 4-DFF, 0 lỗi kiểm định)
    ├── pe_mac_internal_schematic.png                # Ảnh render PNG sắc nét (2600×1858 px)
    ├── pe_mac_internal_schematic.svg                # Bản vector SVG
    ├── pe_mac_timing.wavedrom.json                  # Giản đồ Timing WaveDrom 1 khối PE (Reset, Stall, Back-to-back II=1)
    ├── systolic_2x2_reuse.wavedrom.json             # Giản đồ Timing WaveDrom mảng Systolic 2×2 tái sử dụng a_out/b_out
    ├── systolic_2x2_block_diagram.drawio            # Sơ đồ khối kiến trúc mảng 2×2 chuẩn draw.io XML (0 lỗi kiểm định)
    ├── systolic_2x2_block_diagram.png               # Ảnh render PNG sắc nét (2600×1929 px)
    └── systolic_2x2_block_diagram.svg               # Bản vector SVG
```

---

## 2. Đặc tả Kỹ thuật (Spec-First) & Tư duy Tái sử dụng

### 2.1. Lựa chọn kiểu dữ liệu & Tham số hóa
- **Kiểu dữ liệu:** Số nguyên có dấu **`signed INT8`** (`parameter int DATA_W = 8`, phạm vi `-128 .. +127`) — khớp trực tiếp với bài toán Nhân ma trận `4×4 INT8` và kiến trúc tham chiếu `ImageHD` (`DCU 3×3` + `PCU 1×1`), đồng thời có thể đổi nhanh sang `INT4`/`INT16` qua `parameter` (ràng buộc `DATA_W >= 2`; lưu ý riêng cho BNN 1-bit `{-1, +1}` cần nhánh `XNOR + PopCount` riêng).
- **Chống tràn thanh ghi tích lũy:**
  $$\text{ACC\_W} \ge 2 \cdot \text{DATA\_W} + \lceil \log_2(K_{\max}) \rceil$$
  Với mặc định `DATA_W = 8`, `ACC_W = 32`, thanh ghi tích lũy chịu được tới $K_{\max} = 2^{16} = 65,536$ phép cộng dồn liên tiếp mà **0% nguy cơ tràn số**.
- **Độ sâu Pipeline:** **1 tầng Flip-Flop** (`Latency = 1 clk`, `II = 1 clk` không chu kỳ trống nhờ cơ chế ghi đè `in_first`).
- **Tái sử dụng cho mảng Systolic Array 2D:** Trang bị sẵn 2 ngõ ra thanh ghi trễ 1 chu kỳ **`a_out`** (chuyền ngang) và **`b_out`** (chuyền dọc). Khi dùng đơn lẻ 1 PE, để trống hai chân này trình tổng hợp Quartus sẽ tự tối ưu cắt bỏ (tốn 0 FF thừa); khi ghép mảng $2\times 2$ hay $4\times 4$ chỉ cần nối dây `a_out → a_in` và `b_out → b_in` mà không sửa lõi RTL.

### 2.2. Bảng danh mục cổng (`pe_mac`)

| Tên cổng | Chiều | Độ rộng | Kiểu | Chức năng |
| :--- | :---: | :---: | :---: | :--- |
| `clk` | In | 1 | `logic` | Xung nhịp chính (tích cực sườn lên `posedge`) |
| `rst_n` | In | 1 | `logic` | Reset bất đồng bộ tích cực thấp (`0`: xóa mọi FF về `0`) |
| `in_valid` | In | 1 | `logic` | `1`: tính MAC & dịch `a_out/b_out`; `0`: đóng băng giữ trạng thái (Stall) |
| `in_first` | In | 1 | `logic` | `1`: bắt đầu tích vô hướng mới (`acc <= a*b`), đạt `II = 1 clk` không cần chu kỳ clear |
| `in_last` | In | 1 | `logic` | `1`: phần tử cuối của tích vô hướng → bật `out_valid = 1` ở chu kỳ kế tiếp |
| `a_in`, `b_in` | In | `DATA_W` | `signed` | Hai toán hạng đầu vào có dấu (mặc định 8-bit) |
| `acc_out` | Out | `ACC_W` | `signed` | Giá trị tích lũy đầu ra (chốt qua FF, trễ 1 clk) |
| `out_valid` | Out | 1 | `logic` | Xung cờ 1 chu kỳ báo `acc_out` đã hoàn thành phần tử $c_{ij}$ |
| `a_out`, `b_out` | Out | `DATA_W` | `signed` | Đầu ra chuyển tiếp trễ 1 clk cho mảng Systolic Array 2D |

---

## 3. Giản đồ Timing WaveDrom & Sơ đồ Khối Tái sử dụng 2×2

<div id="pe-mac-wavedrom-viewer"></div>

1. **WaveDrom cho 1 khối `pe_mac` (`docs/pe_mac_timing.wavedrom.json` — Bản V3 4-DFF):**
   - Mở trực tiếp trên `https://wavedrom.com/editor.html`.
   - Đã kiểm định từng sườn lên `Cycle 0..10` (`0` lỗi lệch chu kỳ):
     - **Reset (`Cycle 0–1`):** Đưa toàn bộ ngõ ra về `0`.
     - **Tính $c_{00}$ (`Cycle 2–6`):** $a=[2,-3,4,5], b=[3,2,-1,2]$ kèm **1 chu kỳ STALL tại Cycle 4** (`in_valid=0`) chứng minh đóng băng sạch `acc_out=0, a_out=-3, b_out=2`; từng chu kỳ hợp lệ `acc_out` cập nhật trực tiếp từ `DFF_ACC` (`6, 0, 0, -4, 6`), đến Cycle 7 xuất `acc_out = 6` và `out_valid = 1`.
     - **Nối tiếp không chu kỳ trống (`Cycle 7 → 8`):** Ngay lúc `out_valid = 1`, nạp luôn `in_first=1, a=1, b=7` của $c_{01}$ → sang Cycle 8 tự ghi đè `acc_out = 7`, `out_valid = 0` (`II = 1 clk`).

2. **Minh họa Tái sử dụng trên Mảng Systolic 2×2 (`docs/systolic_2x2_reuse.wavedrom.json` & `docs/systolic_2x2_block_diagram.drawio`):**
   - Phép nhân $A = \begin{bmatrix}1 & 2 \\ 3 & 4\end{bmatrix} \times B = \begin{bmatrix}5 & 6 \\ 7 & 8\end{bmatrix} = \begin{bmatrix}19 & 22 \\ 43 & 50\end{bmatrix}$ dùng **4 khối `pe_mac`** (`PE00`..`PE11`).
   - `PE00` đọc từ BRAM đúng 1 lần, chuyền `a_out` sang `PE01` và `b_out` xuống `PE10`; đặc biệt `PE11` tái sử dụng **100%** dữ liệu chuyền tay từ `PE10.a_out` và `PE01.b_out` mà không cần đọc BRAM.
   - Sơ đồ khối `systolic_2x2_block_diagram.drawio` đã vượt qua kiểm định hình học `drawio_render_audit.py` với **`error_count = 0`** (`2600×1929 px`).

---

## 4. Biên bản Design Review (Vẽ tay Vòng 1 → Kiến trúc Chuẩn Vòng 2)

Trong quá trình Sếp tự vẽ vi kiến trúc bên trong `pe_mac` ra giấy và thực hiện Design Review:

- **Điểm đạt chuẩn từ Vòng 1:** Lõi MAC `a, b → × → + → FF D → hồi tiếp về +` đã dùng FF `D` cắt vòng hồi tiếp (không có *combinational loop*), quy ước nốt nối ngã ba chữ T chuẩn xác.
- **4 lỗi kỹ thuật đã phát hiện và khắc phục triệt để trong Bản chốt V2 (`rtl/pe_mac.sv` & `docs/pe_mac_internal_schematic.drawio`):**
  1. **Thiếu đường xóa tích lũy (`in_first`):** Đặt **MUX 2:1 (hình thang) điều khiển bởi `in_first` ngay trên nhánh hồi tiếp trước bộ cộng `+`** (`in_first ? 32'd0 : acc_reg`), giúp ghi đè sang phần tử mới ngay lập tức mà không tốn chu kỳ trống (`II = 1 clk`).
  2. **Kiến trúc chốt đầu ra sạch (`DFF_OUT` — Output Holding Register theo đề xuất của Sếp) & đồng pha `out_valid`:**
     - Tách riêng 2 thanh ghi 32-bit mắc song song ngay sau hình tròn cộng `+`: **`DFF_ACC`** (`EN = in_valid`, giữ tổng tích lũy nội bộ `acc_reg`) và **`DFF_OUT`** (`EN = last_fire = in_valid & in_last`, chốt và **giữ nguyên giá trị kết quả cuối cùng `acc_out`** sạch sẽ giữa các phần tử ma trận, không bị giá trị trung gian làm nhiễu!).
     - Dùng 1 cổng **`AND`** tính `last_fire = in_valid & in_last` rồi đi qua **`DFF_VALID` (1-bit, không có `EN`)** để tạo xung cờ **`out_valid`** trễ đúng `1 clk`, đồng pha tuyệt đối với `DFF_OUT` và tự động hạ về `0` ở chu kỳ sau kể cả khi stall.
  3. **Thiếu đóng băng khi Stall (`in_valid = 0`):** Đưa `in_valid` làm tín hiệu **`EN`** cho `DFF_ACC`, `DFF_A`, `DFF_B` để giữ nguyên trạng thái và không cộng rác khi bus rảnh.
  4. **Bổ sung nhánh chuyển tiếp & Reset:** Bỏ bộ nhân thứ 2 dư thừa ở V2 nháp; rẽ 2 nhánh `a_in`, `b_in` qua **`DFF_A (8-bit)`** và **`DFF_B (8-bit)`** đi thẳng ra `a_out`, `b_out` cho Systolic Array, và nối `clk` (`> clk`), `rst_n` tới đủ 5 DFF.

### Sơ đồ Mạch Điện tử Số chuẩn IEEE bên trong khối `pe_mac` (Bản tối ưu PPA V3 — 4 DFF)
![Sơ đồ vi kiến trúc mạch số khối pe_mac V3](images/w6/pe_mac_internal_schematic.png)
*(File mã nguồn mở sửa trực tiếp trên `https://app.diagrams.net`: `docs/pe_mac_internal_schematic.drawio` — đã kiểm định `drawio_render_audit.py`: `status = PASS`, `error_count = 0`.)*

### 4.1. Tối ưu PPA (V2 5-DFF → V3 4-DFF)
- **Động lực tối ưu:** Ở bản V2, việc tách thêm thanh ghi giữ đầu ra `DFF_OUT (32-bit)` song song với `DFF_ACC (32-bit)` tiêu tốn tổng cộng `81 FF/PE` (`32 + 32 + 8 + 8 + 1`). Khi nhân rộng lên mảng Systolic Array `4×4` (16 PE), thanh ghi `DFF_OUT` chiếm thêm tới `512 FF` dư thừa, trong khi tầng thu kết quả phía sau đã chốt theo cờ `out_valid`.
- **Giải pháp V3 (`4 DFF/PE`):** Bỏ thanh ghi trung gian `acc_reg` / `DFF_OUT`, cho ngõ ra `Q` của `DFF_ACC (32-bit, EN = in_valid)` xuất thẳng ra `acc_out [31:0]` đồng thời rẽ nhánh chữ T vòng về chân `0` của `MUX 2:1` (`acc_feedback = in_first ? '0 : acc_out`).
- **Hiệu quả PPA đạt được:**
  - Giảm từ **`81 FF/PE`** xuống còn **`49 FF/PE`** (`DFF_ACC` 32-bit + `DFF_A` 8-bit + `DFF_B` 8-bit + `DFF_VALID` 1-bit) — **tiết kiệm ~39.5% (~40%) số lượng Flip-Flop/PE**, giảm được **`512 FF`** cho toàn mảng `4×4`.
  - **Giữ nguyên hoàn toàn hiệu năng:** `Latency = 1 clk`, `II = 1 clk` (zero-bubble overwrite qua `in_first`), cơ chế Stall (`in_valid = 0`) và xung `out_valid` 1 chu kỳ không đổi.

---

## 5. Kiểm chứng RTL & Hướng dẫn chạy Testbench `cocotb` (Python)

### 5.1. Kết quả biên dịch RTL
- File `rtl/pe_mac.sv` (bản V3 4-DFF) đã biên dịch sạch bằng **Intel ModelSim ASE 20.1 (`vlog -sv`)**: **`0 Errors, 0 Warnings`**.

### 5.2. Kịch bản kiểm thử trong `tb/test_pe_mac.py` (đối chiếu `NumPy`)
- **`test_01_wavedrom_exact_sequence`:** Đã đồng bộ kỳ vọng `exp_acc_out` theo bản V3 4-DFF (`6, 0, 0, -4, 6, 7, 1, 1`) khớp từng chu kỳ của `pe_mac_timing.wavedrom.json` (có STALL bơm dữ liệu rác `99, 99` + nối tiếp `II=1`), kiểm tra 4 ngõ ra trên từng chu kỳ `clk`.
- **`test_02_single_element_and_extremes`:** Kiểm tra trường hợp biên 1 phần tử (`in_first=1 & in_last=1`) và các giá trị cực biên INT8 (`-128 × -128 = +16384`, `-128 × +127 = -16256`, `+127 × +127 = +16129`).
- **`test_03_random_matrix_multiplications_numpy`:** Chạy nhân toàn bộ ma trận ngẫu nhiên có dấu **`4×4`**, **`8×8`**, **`16×16`** kèm chèn STALL ngẫu nhiên (xác suất 20%) và kiểm tra chuyển tiếp `a_out/b_out` ở mọi chu kỳ, đối chiếu bit-exact với `A.astype(np.int32) @ B.astype(np.int32)`.

### 5.3. Lịch sử chạy `cocotb v2.1.0` + `Icarus Verilog v12.0` (Bản V2 trước khi tối ưu V3)
- Chạy qua lệnh:
  ```powershell
  powershell -ExecutionPolicy Bypass -File "D:\NCKH\FPGA\pe_mac\tb\run_cocotb.ps1" -Sim icarus
  ```
- **Kết quả chạy ở bản V2:** **`TESTS=3 PASS=3 FAIL=0 SKIP=0`** (thời gian mô phỏng `113,403.00 ns`, thời gian chạy thực `0.27 s`, `0` lỗi, `0` warning; bản V3 4-DFF đã đồng bộ RTL + testbench + WaveDrom, chờ lệnh chạy lại `cocotb` khi kiểm chứng tổng thể).

---

## 6. Bước tiếp theo cho phiên làm việc sau
1. Xây dựng module tầng trên `systolic_array_nxn.sv` (tham số hóa `MAT_N = 2` hoặc `4`, tái sử dụng trực tiếp `pe_mac.sv` + bộ `Skew FF`) và viết testbench `cocotb` kiểm chứng nhân toàn bộ ma trận song song.
2. Chạy tổng hợp Out-of-Context trên **Intel Quartus Prime 20.1 (Cyclone V `5CSEBA6U23I7`)** để đo thực tế số lượng DSP, ALM, FF và $F_{\max}$.
