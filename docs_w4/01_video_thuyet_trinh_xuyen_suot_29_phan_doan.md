# Video Hoạt họa Xuyên suốt Toàn Dự án: Từ Vector, Ma trận & AI Truyền thống đến Radar Grid512 → Permutation HDC → Intel Cyclone V FPGA

> **Nguồn chân lý & Thông số Kiểm chứng (`master_timeline.json`):**
> - **Thời lượng tổng thể:** **09:04.05 (`544.05 s`)** gồm đúng **`31` phân đoạn** ghép nối liền mạch theo 5 Phần kiến trúc (đã bổ sung đầy đủ 2 cảnh chuẩn IEEE: `07a` Trích dẫn PDF gốc Glasgow `Shrestha 2020 & Shah 2022` và `07d` Quy trình 4 bước từ Phổ STFT → 2 Nhánh → Vector `512` chiều).
> - **Chất lượng gốc & Tối ưu Web:** Bản gốc `1920×1080 @ 60fps` (`H.264`, `89.8 MB`, `SHA-256 = 8BF915E2...993A3EF`) được nén tối ưu chuẩn phát trực tuyến cho web (`1280×720`, `H.264 +faststart`, `34.62 MB`) giúp tua nhảy ngay lập tức tới từng phân đoạn.

---

## 1. Trình phát Video Thuyết trình Xuyên suốt & Mục lục 31 Phân đoạn

<div id="master-video-player-root"></div>

---

## 2. Cấu trúc 5 Phần Xuyên suốt Kiến trúc Toán – Vật lý – Phần cứng

Toàn bộ video được tổ chức chặt chẽ thành **5 Phần (`31` phân đoạn)** liên kết trực tiếp kiến thức Toán học (**Vector, Ma trận, Đạo hàm, Tích vô hướng**) với bản chất vật lý **Radar FMCW 5.8 GHz** và phần cứng **FPGA Cyclone V**:

| Phần | Phân đoạn (`idx`) | Khoảng thời gian | Thời lượng | Nội dung cốt lõi |
| :--- | :---: | :---: | :---: | :--- |
| **Mở đầu** | `1 – 2` | `00:00.00 → 00:07.80` | `7.8 s` | Giới thiệu hệ thống `Radar FMCW – Permutation HDC – Cyclone V` & mở đầu Phần I |
| **Phần I — Bài toán AI & Tầng Xử lý Tín hiệu Radar (DSP)** | `3 – 13` | `00:07.80 → 03:12.60` | `184.8 s` | Nơ-ron, tầng ẩn CNN vs DSP Radar, trọng số/bias/ma trận $\sigma(W\cdot a + b)$ (`13.002` tham số), Gradient Descent `C(w)`, trích dẫn PDF gốc Glasgow (`07a` `Shrestha 2020 & Shah 2022`), tiền xử lý `1(a)→1(d)` (`07b`), thực nghiệm `MobileNetV2 ONNX` (`07c`), quy trình 4 bước từ phổ 2 nhánh → Vector `512` chiều (`07d`), trượt cửa sổ chứng minh `CVD` bất biến pha (`07e`), giải phẫu lưới `16×16 → 512D` (`07f`) & kiểm chứng 6 lớp `Margin Δ = +19.1%` (`07g`) |
| **Phần II — Mã hóa Permutation HDC 10.000-bit** | `14 – 16` | `03:12.60 → 04:03.40` | `50.8 s` | Chia phần II, 4 bước mã hóa `feat_512 → q_hv`, vector cơ sở `(i, j)` & mẹo dịch vòng `P0` cứu BRAM |
| **Phần III — So khớp Đối xứng & Binary K-Means** | `17 – 20` | `04:03.40 → 05:13.10` | `69.7 s` | Tích vô hướng `Dot Product = XOR + PopCount`, tính đối xứng `q·p = p·q` & `min_comparator`, `4` tâm `C0..C3` lớp Đi bộ (`A01`) & Binary K-Means (`24` tâm) |
| **Phần IV — Thích ứng 2 tầng Thực địa & Khiên 4-bit** | `21 – 28` | `05:13.10 → 08:31.85` | `198.75 s` | So khớp `q_hv ⊕ C_k` & 3 mức quyết định, trích dẫn PDF `ImageHD` (`III-A`, `VI-C`, `VI-D`, `VI-E-c` & `majority_voter.sv`), Spawn `24→36` prototypes, tinh chỉnh lưỡng cực & tối ưu không dấu tái sử dụng K-Means, khiên chống nhiễu `[-8, +7]` |
| **Phần V — Tổng kết Kiến trúc & Kết quả Thực nghiệm** | `29 – 31` | `08:31.85 → 09:04.05` | `32.2 s` | Đối chiếu `13.002` núm trọng số GPU vs `24–36` tâm BRAM Cyclone V & `5` Con số Vàng trên `DE10-Nano` |
