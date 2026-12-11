# Task T5.3 — Nghiên cứu Tích chập (Conv2D, DCU/PCU), Trọng số (FP32 · INT8 · BNN) & Kiến trúc Phần cứng FPGA

Chuyên đề Task T5.3 kết nối trực tiếp bản chất toán học của phép tích chập hai chiều (Conv2D) và cấu trúc trọng số mạng nơ-ron ($y = W \cdot x + b$) với kỹ thuật tách kênh Depthwise/Pointwise (DCU/PCU), lượng tử hóa INT8, mạng nhị phân 1-bit (BNN) và kiến trúc bộ đệm dòng (Row/Window Buffer) trên chip FPGA của hệ thống *ImageHD*.

---

## 1. Video Báo cáo Toàn diện Tuần 5 (20:28 · 1080p60 · 5 Chương · 41 Phân đoạn)

Bản video thuyết trình chuyên đề dài **20 phút 28 giây** (`1227.62 s`, độ phân giải `1920 × 1080 @ 60 fps`, âm thanh `44.1 kHz Stereo AAC`, `260` câu phụ đề tiếng Việt chuẩn `libass`) trình bày xuyên suốt 5 chương tinh gọn từ định nghĩa tích chập không lật ngược Kernel, trượt từng bước bộ lọc biên `[+1, 0, -1]` & chuyển sang trọng số BNN `{-1, +1}`, giải phẫu ba định dạng trọng số `FP32 · INT8 · BNN` (`09:56 – 11:26`) cùng cầu nối đại số $y = W \cdot x$ dùng nhất quán Kernel thuần BNN, thực nghiệm click trực tiếp trên CNN Explainer đến kiến trúc phần cứng FPGA *ImageHD*. Sử dụng bảng mục lục tương tác bên dưới khung hình để nhảy tức thì tới từng phân đoạn:

<div id="t53-video-player-root"></div>

| Chương | Phân đoạn | Khung thời gian | Trọng tâm kiến thức & đối chiếu phần cứng |
| :--- | :---: | :---: | :--- |
| **Chương I — Bản chất Tích chập & Không lật Kernel** | 01 – 04 | 00:00 – 01:50 | Định nghĩa tích chập từ hai dãy số `(1, 2, 3) * (4, 5, 6)` và chốt quy ước trong AI & FPGA: cửa sổ trượt **không lật ngược Kernel**. |
| **Chương II — Biên ảnh thật, `[+1, 0, -1]` & Ma trận `4×4`** | 05 – 11 | 01:50 – 06:07 | Phóng to 35 pixel ảnh thật (`252 → 11`), trượt từng bước `[+1, 0, -1]` tạo vector đầu ra `y = [0, 0, +100, +100, 0]`, chuyển sang trọng số BNN `{-1, +1}` & Sobel `3×3`, phép trượt `6×6 → 4×4` và 5 bước trong 1 tầng tích chập. |
| **Chương III — Góc nghiêng, 3 Loại Trọng số $W$ & Cầu nối Kernel `3×3`** | 12 – 27 | 06:07 – 14:05 | Giải mã góc nghiêng (`90°, 0°, 45°`), ma trận trọng số `784 × 16`, đối chiếu **FP32 · INT8 · BNN (`0 DSP`)** (`09:56 – 11:26`), cầu nối đại số Toeplitz $y = W \cdot x$ dùng nhất quán Kernel thuần BNN `[[-1,-1,-1], [+1,+1,+1], [-1,-1,-1]]` nén 15.7 triệu ô xuống 9 hệ số và bắt dính đỉnh ngang số `'7'`. |
| **Chương IV — Thực nghiệm Click trực tiếp CNN Explainer** | 28 – 34 | 14:05 – 17:54 | Mổ xẻ trực tiếp mạng `TinyVGG` (Cốc *Espresso `87.98%`*) từ 3 kênh RGB qua ReLU, MaxPool `2×2`, bản đồ toàn số `0`, Flatten (`1690`) tới Softmax (`87.98%`) và quy trình huấn luyện 4 bước. |
| **Chương V — Đa kênh & Kiến trúc Phần cứng FPGA *ImageHD*** | 35 – 41 | 17:54 – 20:28 | Cửa sổ `3×3` trên 3 kênh RGB, chi phí tích chập chuẩn (`288 MAC/điểm`), phép tách đôi **DCU (`3×3`) + PCU (`1×1`)** giảm 8–9× MAC, truyền dòng FIFO Tile `32×32` và kiến trúc **3 Row Buffer + Window `3×3` INT8** (`0.48 ms`). |

---

## 2. Phòng Thí nghiệm Tương tác Trực quan trên Trình duyệt

Hai công cụ mô phỏng trực tuyến dưới đây cho phép tự tay thay đổi ma trận hệ số và quan sát trực tiếp dòng chảy dữ liệu qua từng tầng tích chập ngay trên trình duyệt:

<div class="interactive-resource-grid">
  <a class="resource-link-card" href="https://setosa.io/ev/image-kernels/" target="_blank" rel="noopener noreferrer">
    <div class="resource-card-top">
      <span class="resource-domain-tag">Setosa.io · Victor Powell</span>
      <span class="resource-ext-arrow">Mở thực hành ↗</span>
    </div>
    <div class="resource-card-title">Image Kernels Explained Visually</div>
    <p class="resource-card-desc">Tự tay nhập 9 con số vào ma trận Kernel 3×3 (chế độ <code>custom</code>) và rê chuột trực tiếp trên ảnh thật để quan sát từng phép nhân–cộng cửa sổ trượt bắt dính biên dọc, ngang, chéo ở một tầng xử lý ảnh cơ sở.</p>
    <div class="resource-card-url">https://setosa.io/ev/image-kernels/</div>
  </a>
  <a class="resource-link-card" href="https://poloclub.github.io/cnn-explainer/" target="_blank" rel="noopener noreferrer">
    <div class="resource-card-top">
      <span class="resource-domain-tag">Georgia Tech Polo Club</span>
      <span class="resource-ext-arrow">Mở thực hành ↗</span>
    </div>
    <div class="resource-card-title">CNN Explainer — Convolutional Neural Network in Browser</div>
    <p class="resource-card-desc">Mổ xẻ trực tiếp mạng CNN nhiều tầng (<code>TinyVGG</code>) nhận diện vật thể thật (như chiếc cốc <em>Espresso 87.98%</em>) từ 3 kênh màu RGB, các lát Kernel 3×3 cố định, cộng gộp đa kênh + Bias, khóa phi tuyến ReLU, gộp cực đại MaxPool 2×2 đến tầng Flatten &amp; Softmax.</p>
    <div class="resource-card-url">https://poloclub.github.io/cnn-explainer/</div>
  </a>
</div>

---

## 3. Bộ 4 Câu hỏi Trọng tâm Nghiệm thu Task T5.3

Bộ câu hỏi mở dưới đây dùng để tự ôn luyện, hệ thống hóa bản chất vật lý – toán học – vi mạch và trình bày nghiệm thu trực tiếp cho chặng Task T5.3:

<div class="review-question-deck">
  <section class="review-question-card" id="t53-cau-1">
    <div class="rq-header">
      <span class="rq-num">Câu 01</span>
      <h3 class="rq-title">Bản chất phép tính Tích chập (Conv2D), Kích thước đầu ra &amp; Mối liên hệ Kernel – Trọng số $W$</h3>
    </div>
    <ol class="rq-sublist">
      <li>Trong mạng AI, mỗi bước trượt của Kernel trên ảnh thực hiện phép toán gì, và kích thước bản đồ đặc trưng đầu ra phụ thuộc vào những thông số nào của ảnh đầu vào và Kernel (<em>Padding</em>, <em>Stride</em>)?</li>
      <li>Tại sao nói chiếc Kernel trượt và ma trận trọng số $W$ trong phương trình mạng nơ-ron $y = W \cdot x + b$ thực chất là một, nhưng trên máy tính và FPGA người ta chỉ lưu Kernel chứ không lưu cả ma trận $W$?</li>
    </ol>
  </section>
  <section class="review-question-card" id="t53-cau-2">
    <div class="rq-header">
      <span class="rq-num">Câu 02</span>
      <h3 class="rq-title">Ghép Đa kênh trong CNN &amp; Lý do <em>ImageHD</em> tách đôi Depthwise (DCU) + Pointwise (PCU)</h3>
    </div>
    <ol class="rq-sublist">
      <li>Từ các tầng có nhiều kênh đặc trưng ($C_{in}$ kênh đầu vào, tạo ra $C_{out}$ kênh đầu ra), một bộ lọc tích chập chuẩn xử lý các kênh đó như thế nào để ra được 1 tấm bản đồ đầu ra, và hai thành phần <em>Bias</em> cùng <em>ReLU</em> đóng vai trò gì ngay sau phép cộng kênh?</li>
      <li>So với tích chập chuẩn đa kênh, việc <em>ImageHD</em> tách thành 2 công đoạn <strong>Depthwise 3×3 (<code>DCU</code>)</strong> và <strong>Pointwise 1×1 (<code>PCU</code>)</strong> thay đổi cách tính như thế nào và vì sao lại tiết kiệm lớn số phép nhân–cộng (<code>MAC</code>) trên FPGA?</li>
    </ol>
  </section>
  <section class="review-question-card" id="t53-cau-3">
    <div class="rq-header">
      <span class="rq-num">Câu 03</span>
      <h3 class="rq-title">Kiến trúc Bộ nhớ đệm Cửa sổ trượt &amp; Bài toán Lượng tử hóa INT8 / Tràn bit trên FPGA</h3>
    </div>
    <ol class="rq-sublist">
      <li>Khi dữ liệu ảnh chảy tuần tự từng pixel vào chip FPGA, tổ chức <strong><code>Row Buffer</code> + <code>Window Buffer</code></strong> hoạt động ra sao để cấp trọn cửa sổ 3×3 trong mỗi chu kỳ mà không gây nghẽn băng thông đọc đi đọc lại từ bộ nhớ chính?</li>
      <li>Khi chuyển trọng số từ <code>FP32</code> sang <code>INT8</code> để chạy trên khối nhân <code>DSP</code> của FPGA, nguy cơ <strong>tràn bit</strong> phát sinh ở khâu nào của phép tích chập và phần cứng cần thiết kế độ rộng thanh ghi / cơ chế gì để xử lý?</li>
    </ol>
  </section>
  <section class="review-question-card" id="t53-cau-4">
    <div class="rq-header">
      <span class="rq-num">Câu 04</span>
      <h3 class="rq-title">Mạng Nơ-ron Nhị phân (BNN): Bản gốc FP32 lúc Huấn luyện &amp; Mạch thực thi 0 DSP trên FPGA</h3>
    </div>
    <ol class="rq-sublist">
      <li>Tại sao trong suốt quá trình huấn luyện BNN, ta bắt buộc phải giữ file trọng số <code>FP32</code> để cập nhật rồi khi huấn luyện xong mới nén sang <code>1-bit</code>, mà không thể vứt bỏ <code>FP32</code> ngay từ lúc đang học?</li>
      <li>Khi đưa mô hình BNN đã huấn luyện xuống FPGA, giá trị toán học $\{-1, +1\}$ được mã hóa thành bit vật lý và thực thi phép nhân, phép cộng tích lũy cùng khâu cắt ngưỡng qua những khối mạch logic nào để <strong>tốn 0 khối <code>DSP</code></strong> (và cổng logic nhân của BNN khác gì với cổng <code>XOR</code> trong khối K-Means của chúng ta)?</li>
    </ol>
  </section>
</div>
