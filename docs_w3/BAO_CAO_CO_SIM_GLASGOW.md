# Báo Cáo Co-Simulation RTL Thực Tế Trên Dữ Liệu Radar Glasgow (`A01..A06`)

> [!NOTE]
> **Nguồn chân lý Thực nghiệm (ModelSim RTL Co-Simulation + Python Golden Reference):**
> - **Cấu hình khép kín:** Dữ liệu Radar `.dat` thực tế (`36` tệp Train `P36/P37` + `36` tệp Test `P57/P58`) $\longrightarrow$ **Bước 1 (Python)**: DSP + Mã hóa HDC `10.000-bit` $\longrightarrow$ **Bước 2 (ModelSim RTL `top_kmeans.sv` — Lõi IP `kmeans_core`)**: Gom cụm `6` lớp `A01..A06` xuất **`24` tâm cụm nền** $\longrightarrow$ **Bước 3 (Thích ứng HDC 2 tầng)**: Củng cố (`Refine`) & mở rộng slot (`Spawn` tối đa `6` ô/lớp) trên **`96` khung người lạ (`P57, P58`)**.
> - **Kết quả Bit-Exact & Tốc độ:** Khớp **`24 / 24` Prototypes (`240.000 / 240.000` bits, `0` bit sai khác)** giữa RTL trên ModelSim và Python Golden Model; tổng thời gian huấn luyện `6` lớp = **`123.276` chu kỳ (`2.466 ms` @ `50 MHz`)**.

---

## 1. Giai đoạn 1 — Huấn luyện `24` Tâm Nền Qua RTL `top_kmeans.sv` trên ModelSim

Toàn bộ `6` lớp hành động từ dữ liệu huấn luyện `P36/P37` được nạp tuần tự qua giao diện DMA của `top_kmeans.sv`, đối chiếu từng từ `128-bit` (`316` từ/lớp) với mô hình chuẩn Python:

| Lớp | Hành động | Số mẫu ($N$) | Vòng lặp (RTL / Py) | `final_inertia` (RTL / Py) | Thời gian RTL (`50 MHz`) | Khớp từ `128-bit` |
| :---: | :--- | :---: | :---: | :---: | :---: | :---: |
| **A01** | Walking | `36` | `3 / 3` | `79,934 / 79,934` | `47,978` chu kỳ (`0.960 ms`) | **`316 / 316`** |
| **A02** | Sitting | `16` | `3 / 3` | `31,518 / 31,518` | `23,618` chu kỳ (`0.472 ms`) | **`316 / 316`** |
| **A03** | Standing | `12` | `2 / 2` | `16,058 / 16,058` | `12,920` chu kỳ (`0.258 ms`) | **`316 / 316`** |
| **A04** | Bending | `12` | `2 / 2` | `21,306 / 21,306` | `12,920` chu kỳ (`0.258 ms`) | **`316 / 316`** |
| **A05** | Drinking | `12` | `2 / 2` | `18,769 / 18,769` | `12,920` chu kỳ (`0.258 ms`) | **`316 / 316`** |
| **A06** | FallEvt | `12` | `2 / 2` | `23,526 / 23,526` | `12,920` chu kỳ (`0.258 ms`) | **`316 / 316`** |
| **Tổng cộng** | **6 Lớp** | **`100` mẫu** | **`2–3` vòng** | **Khớp 100%** | **`123.276` chu kỳ (`2.466 ms`)** | **`24 / 24` Prototypes Bit-Exact** |

---

## 2. Giai đoạn 2 — Mô Hình Lai (`24` Tâm RTL + HDC 2 Tầng) trên `96` Khung Người Lạ (`P57, P58`)

### 2.1. Tổng hợp Chỉ số Phân loại & Tiêu thụ BRAM Cuối Phiên

| Chỉ số đánh giá (`96` khung người lạ `P57, P58`) | Giá trị (RTL + HDC 2 tầng) | Ghi chú kỹ thuật |
| :--- | :---: | :--- |
| **Overall Accuracy (Độ chính xác toàn cục)** | **`81.25%` (`78/96`)** | Trùng khớp `100%` Python Golden Ref (`81.25%`). |
| **Macro Avg Recall (Trung bình `6` lớp)** | **`75.00%`** | Đánh giá cân bằng trên toàn bộ `6` hành động. |
| **Walking Recall (`A01`)** | **`100.00%` (`36/36`)** | Nhận diện tuyệt đối mọi sải bước đi bộ. |
| **Fall Detection Recall (`A06`)** | **`91.67%` (`11/12`)** | Bắt té ngã nhạy bén trên người chưa từng gặp. |
| **Báo động giả Ngồi $\to$ Ngã (`A02` $\to$ `A06`)** | **`0.00%` (`0/12`)** | Triệt tiêu hoàn toàn báo động giả khi ngồi xuống. |
| **Tiến hóa BRAM (`24` tâm RTL $\to$ HDC)** | **`24` $\to$ `36` Prototypes** | `Spawn`: **`+12`** ô, `Refine (>=75%)`: **`32`**, `Refine_Adapt (60–75%)`: **`52`**, `Reject (<60%)`: **`0`**. |
| **BRAM Cyclone V tiêu thụ cuối phiên** | **`393.07 KiB / 696.25 KiB (56.46%)`** | Còn trống **`303.18 KiB`** trên kit DE10-Nano. |

### 2.2. Ma trận Nhầm lẫn `6×6` — Mô Hình Lai (`top_kmeans.sv` + HDC 2 Tầng)

| Thực tế \ Dự đoán | A01 | A02 | A03 | A04 | A05 | A06 | Recall |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **A01 (Walking)** | `36` | `0` | `0` | `0` | `0` | `0` | **`100.00%` (`36/36`)** |
| **A02 (Sitting)** | `0` | `8` | `0` | `2` | `2` | `0` | **`66.67%` (`8/12`)** |
| **A03 (Standing)** | `1` | `2` | `9` | `0` | `0` | `0` | **`75.00%` (`9/12`)** |
| **A04 (Bending)** | `0` | `2` | `1` | `6` | `3` | `0` | **`50.00%` (`6/12`)** |
| **A05 (Drinking)** | `0` | `2` | `2` | `0` | `8` | `0` | **`66.67%` (`8/12`)** |
| **A06 (FallEvt)** | `0` | `0` | `1` | `0` | `0` | `11` | **`91.67%` (`11/12`)** |

> [!WARNING]
> **Làm rõ Phạm vi Đối chiếu giữa Tuần 2 và Tuần 3:**
> Con số **`81.25%` (`78/96`)** ở bảng trên là kết quả **Co-Simulation RTL + HDC 2 tầng** đo trên tập con đối tượng người lạ **`P57, P58` (`96` khung kiểm chứng chéo)** khi nạp thẳng `24` tâm cụm từ ModelSim. Trong khi đó, mục tiêu **`> 92.0%`** nêu ở Tuần 2 là ngưỡng mục tiêu chuẩn hóa cho toàn bộ tập dữ liệu mở rộng **`Dataset_848` (`1.752` tệp `.dat`)**. Độ chính xác tổng thể khi mở rộng trên toàn `Dataset_848` sẽ tiếp tục được tối ưu hóa ở giai đoạn tích hợp hệ thống hoàn chỉnh.
