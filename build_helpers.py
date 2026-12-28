# -*- coding: utf-8 -*-
import os, re, json, glob

docs_dir = r"D:\NCKH\docs"
output_js = r"D:\NCKH\Web_Report\report_data.js"

# Metadata for the 8 sections
TOPIC_META = {
    "01_bao_cao_so_sanh_deeplearning_vs_imagehd.md": {
        "id": "chuyende-01",
        "code": "BÁO CÁO 01",
        "menuTitle": "01. So Sánh Deep Learning vs ImageHD",
        "shortTitle": "Deep Learning vs ImageHD",
        "category": "CƠ SỞ THUẬT TOÁN & TRỰC GIÁC VẬT LÝ",
        "readTime": "10 phút",
        "icon": "🧠",
        "summary": "Mổ xẻ bản chất tri thức và cơ chế đối lập giữa Backpropagation (Bàn đinh Plinko thả bóng zíc-zắc) và Hyperdimensional Computing (Bản khảo sát 10.000 câu hỏi Đúng/Sai). Giải mã nguyên nhân triệt tiêu hiện tượng quên thảm hại trên phần cứng biên."
    },
    "05_chien_luoc_trien_khai_thuc_te_fpga.md": {
        "id": "chuyende-02",
        "code": "BÁO CÁO 02",
        "menuTitle": "02. Chiến Lược Triển Khai Thực Tế 4 Pha",
        "shortTitle": "Chiến Lược Triển Khai Thực Tế 4 Pha",
        "category": "THIẾT KẾ VI MẠCH & PHẦN CỨNG",
        "readTime": "11 phút",
        "icon": "🛠️",
        "summary": "Phương pháp phân rã hệ thống Decoupled Golden-Reference: Pha 1 (Python Golden Model) -> Pha 2 (Verilog RTL Core cho HDC) -> Pha 3 (Vitis HLS cho CNN Tile 32x32) -> Pha 4 (Tích hợp SoC AXI Stream)."
    },
    "04_hien_thuc_hoa_thuat_toan_tren_fpga.md": {
        "id": "chuyende-03",
        "code": "BÁO CÁO 03",
        "menuTitle": "03. Hiện Thực Hóa Phần Cứng FPGA",
        "shortTitle": "Hiện Thực Hóa Phần Cứng FPGA",
        "category": "THIẾT KẾ VI MẠCH & PHẦN CỨNG",
        "readTime": "8 phút",
        "icon": "⚡",
        "summary": "Bản vẽ nguyên mẫu phần cứng vật lý hoàn chỉnh: Cảm biến Radar FMCW 5.8GHz, Kit FPGA Zynq UltraScale+ ZCU104, cơ cấu còi đèn cảnh báo khẩn cấp té ngã thời gian thực và phân bổ tài nguyên silicon."
    },
    "03_giai_ma_cnn_va_luong_tu_hoa_int8.md": {
        "id": "chuyende-04",
        "code": "BÁO CÁO 04",
        "menuTitle": "04. Giải Mã CNN & Lượng Tử Hóa INT8",
        "shortTitle": "Giải Mã CNN & Lượng Tử Hóa INT8",
        "category": "CƠ SỞ THUẬT TOÁN & TRỰC GIÁC VẬT LÝ",
        "readTime": "9 phút",
        "icon": "🔬",
        "summary": "Lý giải hình tượng: Đội thám tử kính lúp trượt 3x3 (Row Buffers) và Chiếc thước kẻ học sinh 256 vạch chia (INT8). Giải mã bí mật vì sao nén INT8 lại tăng +0.0120 độ chính xác khi kết hợp với HDC."
    },
    "07_tinh_hoa_nghien_cuu_nang_luong_va_bo_nho.md": {
        "id": "chuyende-05",
        "code": "BÁO CÁO 05",
        "menuTitle": "05. Nghịch Lý Năng Lượng & Bức Tường Bộ Nhớ",
        "shortTitle": "Nghịch Lý Năng Lượng & Bức Tường Bộ Nhớ",
        "category": "THIẾT KẾ VI MẠCH & PHẦN CỨNG",
        "readTime": "9 phút",
        "icon": "🔋",
        "summary": "Giải mã định luật Bức tường bộ nhớ (Memory Wall), kiến trúc Near-Memory Computing trên FPGA, phân bổ mức công suất kỳ tích 3.7W và thuật toán Top-M kMeans++ khống chế BRAM <= 126.6 KB."
    },
    "10_bao_cao_nguong_di_biet_va_tu_choi_hdc.md": {
        "id": "chuyende-06",
        "code": "BÁO CÁO 06",
        "menuTitle": "06. Dải Ngưỡng Tương Đồng & Xử Lý Dị Biệt HDC",
        "shortTitle": "Dải Ngưỡng Tương Đồng & Xử Lý Dị Biệt HDC",
        "category": "THIẾT KẾ VI MẠCH & PHẦN CỨNG",
        "readTime": "10 phút",
        "icon": "🛡️",
        "summary": "Đặc tả 4 phân vùng quyết định trên phổ tương đồng HDC (10.000 bit): Vùng trực giao ngẫu nhiên, vùng giao thoa liên lớp (bị từ chối/bỏ qua), vùng dị biệt (học thích nghi) và vùng quen thuộc (fine-tune tại chỗ). Cơ chế bảo vệ 2 tầng chống nhập nhằng phân loại trên FPGA Intel Cyclone V SoC."
    },
    "11_so_sanh_bram_fpga_vs_sram_asic_va_hieu_nang.md": {
        "id": "chuyende-07",
        "code": "BÁO CÁO 07",
        "menuTitle": "07. So Sánh BRAM (FPGA) vs. SRAM Macro (ASIC Tape-Out)",
        "shortTitle": "BRAM FPGA vs SRAM ASIC Tape-Out",
        "category": "THIẾT KẾ VI MẠCH & PHẦN CỨNG",
        "readTime": "9 phút",
        "icon": "💎",
        "summary": "Phân tích chuyên sâu bản chất vật lý, đường trễ RC Switch Box và ưu thế tuyệt đối của SRAM Macro (ASIC Sky130 / TSMC 28nm) so với BRAM M10K (Cyclone V). Khẳng định chuyển đổi sang ASIC giúp tăng tốc độ 2.5x-5x, giảm điện năng 20x-50x và giải phóng băng thông bus 512-bit."
    },
    # ========================== TUẦN 02 ==========================
    "01_phan_tich_du_lieu_bai_bao_cu_va_nghich_ly_te_nga.md": {
        "id": "tuan02-01",
        "code": "BÁO CÁO 01 (TUẦN 2)",
        "menuTitle": "01. Giải Mã Dữ Liệu USC, Độ Chính Xác 17%–27% & Nghịch Lý Té Ngã",
        "shortTitle": "Giải Mã Dữ Liệu USC & Nghịch Lý Té Ngã",
        "category": "PHÂN TÍCH TẬP DỮ LIỆU & NGHỊCH LÝ Y TẾ",
        "readTime": "12 phút",
        "icon": "🧬",
        "summary": "Mổ xẻ 3 tập dữ liệu CIFAR-10, CIFAR-100, CORe50; giải mã thuật toán ghép cặp Hungarian và độ thuần khiết Purity 24.7%; lý giải nguyên nhân sống còn vì sao phải tự học liên tục cả dáng Đi bộ, Ngồi xuống, Cúi người để tạo tấm khiên chống báo động giả."
    },
    "02_mo_xe_file_dat_va_tai_sao_phai_chia_cum_bram.md": {
        "id": "tuan02-02",
        "code": "BÁO CÁO 02 (TUẦN 2)",
        "menuTitle": "02. Mổ Xẻ File .dat Thực Tế, Phổ Vi Doppler & Cơ Chế Multi-Cluster BRAM",
        "shortTitle": "Mổ Xẻ File .dat & Multi-Cluster BRAM",
        "category": "VẬT LÝ SÓNG RADAR & BỘ NHỚ BRAM",
        "readTime": "14 phút",
        "icon": "🔬",
        "summary": "Trích xuất trực tiếp 5 file .dat của ĐH Glasgow; chứng minh dạng sóng Đi tiến (+1.2 m/s) và Đi lùi (-1.2 m/s) trực giao 180° (khớp 50.70%) gây triệt tiêu sóng nếu không chia cụm; so sánh chữ ký hình thái học Ngồi (A02) vs Cúi (A04) vs Ngã (A06); kiểm chứng chéo Range-Time vs Doppler-Time (1.21 m/s ≈ 1.20 m/s)."
    },
    "03_ke_hoach_kiem_thu_toan_dien_dataset_848.md": {
        "id": "tuan02-03",
        "code": "BÁO CÁO 03 (TUẦN 2)",
        "menuTitle": "03. Kế Hoạch Kiểm Thử Toàn Diện Dataset_848 & 4 Bài Test Chuẩn Mực",
        "shortTitle": "Kế Hoạch Kiểm Thử Dataset_848",
        "category": "PHƯƠNG PHÁP LUẬN & KIỂM THỬ THỰC CHIẾN",
        "readTime": "11 phút",
        "icon": "🧪",
        "summary": "Chiến lược kiểm chứng không cần radar vật lý trên 1.752 file .dat (106 người); 3 điểm đột phá thực nghiệm (chữa lành triệt tiêu sóng, chống quên thảm họa, thích nghi 5-10 bước chân); thiết kế chi tiết 4 bài test: Quần thể hỗn hợp, Tự học thích nghi Domain Shift, An toàn bộ nhớ BRAM và Hiệu năng phần cứng trên DE10-Nano."
    },
    "04_doi_chuan_chinh_thong_glasgow_vs_usc_va_giai_phap_de_tai.md": {
        "id": "tuan02-04",
        "code": "BÁO CÁO 04 (TUẦN 2)",
        "menuTitle": "04. Đối Chuẩn Quốc Tế: ĐH Glasgow 2022 vs. USC 2024 & Giải Pháp Đột Phá",
        "shortTitle": "Đối Chuẩn ĐH Glasgow vs USC 2024",
        "category": "ĐỐI CHUẨN CÔNG NGHỆ & ĐÓNG GÓP KHOA HỌC",
        "readTime": "13 phút",
        "icon": "⚖️",
        "summary": "Đối chuẩn 3 bên minh bạch từ Bảng 12 bài báo Glasgow (sụt giảm còn 56.19% khi đổi sang viện dưỡng lão) và Bảng IV/VIII bài báo USC (sụp đổ cụm 18.81%, ngốn 3.7W); định vị đề tài là chiếc cầu nối hoàn hảo: phục hồi độ chính xác >92% tại biên trên FPGA giá rẻ DE10-Nano (< 2.5W)."
    },
    "05_giai_ma_toan_dien_thuat_toan_pho_glasgow_va_doi_chuan_tool.md": {
        "id": "tuan02-05",
        "code": "BÁO CÁO 05 (TUẦN 2)",
        "menuTitle": "05. Giải Mã Thuật Toán Phổ Vi Doppler ĐH Glasgow & Chuẩn Hóa Tool INT8",
        "shortTitle": "Giải Mã Thuật Toán Phổ & Tool INT8",
        "category": "XỬ LÝ TÍN HIỆU SỐ (DSP) & BÀI BÁO Q3",
        "readTime": "12 phút",
        "icon": "📊",
        "summary": "Xác thực gia phả học thuật từ 3 bài báo IEEE/Springer của Glasgow; chuẩn hóa quy trình DSP 6 bước; đối chuẩn 10 khâu kỹ thuật giữa MATLAB FP32 (600 KB) và Tool phần cứng INT8 (16 KB, 128x128); đối chiếu 4 cặp hình ảnh thực tế; làm sáng tỏ vụ án in nhầm Caption ở Hình 2 bài báo IEEE Sensors Journal 2018."
    },
    # ========================== TUẦN 03 ==========================
    "KMEANS_HARDWARE_SPEC.md": {
        "id": "tuan03-01",
        "code": "ĐẶC TẢ SPEC (TUẦN 3)",
        "menuTitle": "01. Đặc Tả Phần Cứng Chuẩn Lõi IP top_kmeans (V3.1)",
        "shortTitle": "Đặc Tả Lõi IP top_kmeans V3.1",
        "category": "PHẦN 1: ĐẶC TẢ KIẾN TRÚC HỆ THỐNG (SPECIFICATION)",
        "readTime": "14 phút",
        "icon": "📐",
        "summary": "Đặc tả Phần cứng V3.1 cho lõi IP Binary K-Means độc lập top_kmeans.sv (D=10.000 bit, Bus 128-bit, MAX_SAMPLES=64, K=4 cụm, 50 MHz, 0 DSP): Phân tách 2 giai đoạn Lab Pre-training vs. Field Streaming HDC, đối chuẩn 6 lớp Glasgow (24 cụm, 0 cụm rỗng), mặt nạ Word 78 (128-bit), Datapath khép kín và Cây cộng Wallace Tree 7 tầng."
    },
    "BAO_CAO_KY_THUAT_SAMPLE_RAM.md": {
        "id": "tuan03-02",
        "code": "MODULE RTL 01 (TUẦN 3)",
        "menuTitle": "02. Module sample_ram.sv (128 M10K · 17.6 ALMs)",
        "shortTitle": "Module RTL: sample_ram.sv",
        "category": "PHẦN 2: CHI TIẾT THIẾT KẾ & KIỂM CHỨNG MODULE RTL",
        "readTime": "8 phút",
        "icon": "💾",
        "summary": "Bộ đệm mẫu đầu vào Single-Bank Simple Dual-Port BRAM (5.056 word (128-bit) = 64 mẫu × 79 word (128-bit)): Cổng ghi tuyến tính Burst DMA, cổng đọc 2D→1D đồng bộ FSM. Tổng hợp Quartus Cyclone V: 17.6 ALMs, 35 ALUTs, 1 Register, 128 M10K (647.168 bits), 0 DSP; ModelSim đạt 19/19 PASSED."
    },
    "BAO_CAO_KY_THUAT_CENTROID_RAM.md": {
        "id": "tuan03-03",
        "code": "MODULE RTL 02 (TUẦN 3)",
        "menuTitle": "03. Module centroid_ram.sv (Ping-Pong 14 M10K)",
        "shortTitle": "Module RTL: centroid_ram.sv",
        "category": "PHẦN 2: CHI TIẾT THIẾT KẾ & KIỂM CHỨNG MODULE RTL",
        "readTime": "8 phút",
        "icon": "🔄",
        "summary": "Kho lưu trữ K=4 tâm cụm kiến trúc Ping-Pong Dual-Bank: Đảo ngân hàng chỉ với 1 chu kỳ bank_swap, đọc song song kiểm tra hội tụ 316 word (128-bit)/lượt. Tổng hợp Quartus Cyclone V: 58.3 ALMs, 158 ALUTs, 3 Registers, 14 (7+7) M10K (80.896 bits), 0 DSP; ModelSim đạt 21/21 PASSED."
    },
    "BAO_CAO_KY_THUAT_DISTANCE_ENGINE.md": {
        "id": "tuan03-04",
        "code": "MODULE RTL 03 (TUẦN 3)",
        "menuTitle": "04. Module distance_engine.sv (XOR + Wallace Tree 218.9 ALMs)",
        "shortTitle": "Module RTL: distance_engine.sv",
        "category": "PHẦN 2: CHI TIẾT THIẾT KẾ & KIỂM CHỨNG MODULE RTL",
        "readTime": "8 phút",
        "icon": "⚡",
        "summary": "Động cơ tính khoảng cách Hamming chuẩn phần cứng: Mảng XOR 128-bit song song kết hợp cây nén Wallace PopCount 7 tầng tính khoảng cách nhị phân trong pipeline 1 nhịp clock và bộ tích lũy total_dist 16-bit. Tổng hợp Quartus: 218.9 ALMs, 328 ALUTs, 21 Registers, 0 M10K, 0 DSP; ModelSim đạt 23/23 PASSED."
    },
    "BAO_CAO_KY_THUAT_MIN_COMPARATOR.md": {
        "id": "tuan03-05",
        "code": "MODULE RTL 04 (TUẦN 3)",
        "menuTitle": "05. Module min_comparator.sv (So Sánh 4 Cụm · 49.2 ALMs)",
        "shortTitle": "Module RTL: min_comparator.sv",
        "category": "PHẦN 2: CHI TIẾT THIẾT KẾ & KIỂM CHỨNG MODULE RTL",
        "readTime": "7 phút",
        "icon": "🎯",
        "summary": "Mạch so sánh tìm khoảng cách Hamming nhỏ nhất (argmin K=4 cụm) thuần tổ hợp theo cây nhị phân 2 tầng (112 ALUTs / 49.2 ALMs), phá hòa tie-breaking cứng ưu tiên ID cụm nhỏ hơn (C0 < C1 < C2 < C3). Tổng hợp Quartus: 49.2 ALMs, 112 ALUTs, 0 Registers, 0 M10K, 0 DSP; ModelSim đạt 117/117 PASSED."
    },
    "BAO_CAO_KY_THUAT_MAJORITY_ACCUM_BANK.md": {
        "id": "tuan03-06",
        "code": "MODULE RTL 05 (TUẦN 3)",
        "menuTitle": "06. Module majority_accum_bank.sv (128 Làn RMW · 45 M10K)",
        "shortTitle": "Module RTL: majority_accum_bank.sv",
        "category": "PHẦN 2: CHI TIẾT THIẾT KẾ & KIỂM CHỨNG MODULE RTL",
        "readTime": "9 phút",
        "icon": "📊",
        "summary": "Bộ tích lũy tần suất bit theo cụm 128 làn 7-bit song song qua pipeline Read-Modify-Write 2 nhịp clock (S_ACCUM_VOTE 81 clk/mẫu), đếm sĩ số cụm và xóa RAM tự động giữa các vòng. Tổng hợp Quartus Cyclone V: 962.9 ALMs, 1.888 ALUTs, 191 Registers, 45 M10K (283.136 bits), 0 DSP; ModelSim đạt 158/158 PASSED."
    },
    "BAO_CAO_KY_THUAT_MAJORITY_VOTER.md": {
        "id": "tuan03-07",
        "code": "MODULE RTL 06 (TUẦN 3)",
        "menuTitle": "07. Module majority_voter.sv (Biểu Quyết 0-Cycle · 257.0 ALMs)",
        "shortTitle": "Module RTL: majority_voter.sv",
        "category": "PHẦN 2: CHI TIẾT THIẾT KẾ & KIỂM CHỨNG MODULE RTL",
        "readTime": "8 phút",
        "icon": "⚖️",
        "summary": "Mạch biểu quyết đa số tổ hợp thuần túy 0 chu kỳ trễ (2·C_{k,j} >= N_k), phá hòa ưu tiên bit 1, khóa cứng Word 78 (128-bit) Zero-Padding [127:16]=0, tách đôi cờ new_centroid_valid & empty_cluster. Tổng hợp Quartus Cyclone V: 257.0 ALMs, 514 ALUTs, 0 Registers, 0 M10K, 0 DSP; ModelSim đạt 465/465 PASSED."
    },
    "BAO_CAO_KY_THUAT_KMEANS_FSM.md": {
        "id": "tuan03-08",
        "code": "MODULE RTL 07 (TUẦN 3)",
        "menuTitle": "08. Module kmeans_fsm.sv (Bộ Điều Khiển 11 Trạng Thái)",
        "shortTitle": "Module RTL: kmeans_fsm.sv",
        "category": "PHẦN 2: CHI TIẾT THIẾT KẾ & KIỂM CHỨNG MODULE RTL",
        "readTime": "11 phút",
        "icon": "🎛️",
        "summary": "Bộ máy trạng thái trung tâm 11 trạng thái (S_IDLE → S_DONE) điều phối toàn bộ 6 khối Datapath: quản lý độ trễ BRAM M10K 1 chu kỳ, khởi tạo 4 tâm, xoay K=4 cụm gán nhãn & cập nhật tích lũy, kiểm tra hội tụ 10.000 bit trên đường truyền Ping-Pong. Tổng hợp Quartus: 754.1 ALMs, 1.011 ALUTs, 378 Regs, 0 DSP; đạt 18/18 Assertions."
    },
    "BAO_CAO_KY_THUAT_TOP_KMEANS.md": {
        "id": "tuan03-09",
        "code": "TÍCH HỢP TOP-LEVEL RTL (TUẦN 3)",
        "menuTitle": "09. Tích Hợp Top-Level top_kmeans.sv (Fmax 60.74 MHz)",
        "shortTitle": "Top-Level RTL: top_kmeans.sv",
        "category": "PHẦN 3: TÍCH HỢP HỆ THỐNG & ĐÓNG GÓI IP CORE (TOP-LEVEL)",
        "readTime": "10 phút",
        "icon": "🚀",
        "summary": "Module đỉnh top_kmeans.sv (456 dòng, vai trò lõi IP kmeans_core) kết nối kín kmeans_fsm cùng 6 khối Datapath (0 DSP). Kết quả Fit Cyclone V 5CSEBA6U23I7: 2.487 ALMs (6%, cộng dồn đơn lẻ 2.318 ALMs), 594 Regs (<1%), 187 M10K (34% = 1.011.200 bits), Fmax = 60.74 MHz (100°C, Slack +3.536 ns) / 57.92 MHz (-40°C); 20/20 Top Assertions PASS."
    },
    "BAO_CAO_CO_SIM_GLASGOW.md": {
        "id": "tuan03-10",
        "code": "CO-SIMULATION THỰC TẾ (TUẦN 3)",
        "menuTitle": "10. Co-Simulation RTL Trên Dữ Liệu Radar Glasgow (24/24 Bit-Exact)",
        "shortTitle": "Co-Simulation Radar Glasgow A01..A06",
        "category": "PHẦN 4: KIỂM CHỨNG CO-SIMULATION TRÊN DỮ LIỆU THỰC TẾ",
        "readTime": "9 phút",
        "icon": "📡",
        "summary": "Kiểm chứng khép kín top_kmeans.sv trên ModelSim với dữ liệu Radar FMCW Glasgow: Khớp Bit-Exact 24/24 Prototypes (240.000 bits, 0 sai khác) trong 123.276 chu kỳ (2.466 ms @ 50 MHz). Kết hợp HDC 2 tầng trên 96 khung người lạ (P57, P58) đạt 81.25% Accuracy, 100.00% Walking Recall, 91.67% Fall Recall và 0.00% báo động giả Ngồi→Ngã."
    },
    # ========================== TUẦN 04 ==========================
    "01_video_thuyet_trinh_xuyen_suot_29_phan_doan.md": {
        "id": "tuan04-01",
        "code": "VIDEO HOẠT HỌA TOÀN DỰ ÁN (TUẦN 4)",
        "menuTitle": "01. Video Thuyết Trình Xuyên Suốt 31 Phân Đoạn (09:04 · 1080p→Web)",
        "shortTitle": "Video Xuyên Suốt 31 Phân Đoạn",
        "category": "GÓI 1: VIDEO HOẠT HỌA TOÀN CẢNH VECTOR, MA TRẬN & HDC",
        "readTime": "10 phút",
        "icon": "🎬",
        "summary": "Video hoạt họa xuyên suốt 31 phân đoạn (544.05 s) kết nối từ Vector, Ma trận, 13.002 trọng số Neural Network, Gradient Descent, chuỗi trích dẫn PDF gốc Glasgow (Shrestha 2020 & Shah 2022), 4 bước xử lý phổ → 512D, Permutation HDC 10.000-bit, Binary K-Means đến Thích ứng 2 tầng & Cyclone V FPGA — tích hợp mục lục nhảy thẳng từng mốc thời gian."
    },
    "01_giai_ma_toan_tuyen_xu_ly_tin_hieu_radar_den_grid512.md": {
        "id": "tuan04-02",
        "code": "GIẢI MÃ DSP & GRID512 (TUẦN 4)",
        "menuTitle": "02. Toàn Tuyến Xử Lý Tín Hiệu Radar FMCW → Vector 512 Chiều [0, 1]",
        "shortTitle": "Radar FMCW → Dual-Branch Grid512",
        "category": "GÓI 2: TOÀN TUYẾN XỬ LÝ TÍN HIỆU RADAR & 5 ẢNH IEEE 300 DPI",
        "readTime": "14 phút",
        "icon": "📐",
        "summary": "Báo cáo 5 chương chuẩn IEEE: kế thừa chuỗi Glasgow 1(a)→1(d) (Shrestha 2020 & Shah 2022), thực nghiệm MobileNetV2 ONNX lý giải vì sao Conv 2D + GAP làm mờ dấu vận tốc (75.6% dính chùm), giải phẫu 2 nhánh Spectrogram Log-dB + CVD bất biến pha, bản đồ 4 vùng Vector 512D (0..511) và kiểm chứng 6 lớp Margin Δ = +19.1% kèm 5 đồ thị 300 DPI & 2 clip hoạt họa thực nghiệm."
    },
    # ========================== TUẦN 05 ==========================
    "01_t5_1_ban_chat_phan_cung_de10_nano.md": {
        "id": "tuan05-01",
        "code": "TASK T5.1 · KIẾN TRÚC PHẦN CỨNG (TUẦN 5)",
        "menuTitle": "01. Task T5.1: Latency · Throughput · PE · Area–Delay · Định cỡ PE",
        "shortTitle": "Task T5.1 — Latency · Throughput · PE · Area–Delay · Xác định PE",
        "category": "TUẦN 5 · KHUNG PHÂN TÍCH KIẾN TRÚC HỆ THỐNG FPGA",
        "readTime": "12 phút",
        "icon": "🔬",
        "summary": "Báo cáo chuẩn hóa T5.1 trên Cyclone V DE10-Nano (50 MHz): 0. f_clk vs. F_max · 1. Latency · 2. Throughput → Throughput_clk = P / II (mẫu/clk) · 3. PE nhân ma trận 4×4 INT8 (64 MAC, 4 sơ đồ mạch RTL, 18-bit acc & BRAM M10K) · 4. Area–Delay cho h = a + b + 5 · 5. Công thức tổng quát xác định cấu hình PE (II_max, M_min ≤ M ≤ M_max, N_PE × K_op/PE)."
    },
    "02_t5_3_tich_chap_cnn_trong_so_va_kien_truc_fpga.md": {
        "id": "tuan05-02",
        "code": "TASK T5.3 · TÍCH CHẬP CNN, TRỌNG SỐ W & FPGA (TUẦN 5)",
        "menuTitle": "02. Task T5.3: Tích chập Conv2D, DCU/PCU, Trọng số FP32/INT8/BNN & FPGA",
        "shortTitle": "Task T5.3: Tích chập Conv2D, Trọng số W & Kiến trúc FPGA",
        "category": "TUẦN 5 · TÍCH CHẬP ĐA KÊNH, LƯỢNG TỬ HÓA & PHẦN CỨNG IMAGEHD",
        "readTime": "22 phút",
        "icon": "🎬",
        "summary": "Video báo cáo toàn diện Tuần 5 (20:28 · 1080p60 · 5 chương · 41 phân đoạn · 260 câu Vietsub) giải phẫu tích chập Conv2D không lật Kernel, trượt từng bước [+1, 0, -1] & chuyển sang trọng số BNN {-1, +1}, 3 định dạng trọng số FP32 · INT8 · BNN (0 DSP), cầu nối đại số Kernel BNN = Ma trận W, phép tách đôi DCU (3×3) + PCU (1×1) và bộ đệm 3 Row Buffer trên FPGA, kèm 2 phòng thí nghiệm tương tác và 4 câu hỏi trọng tâm nghiệm thu."
    },
    "01_pe_mac_rtl_systolic_visualizer.md": {
        "id": "tuan06-01",
        "code": "TUẦN 06 · PE_MAC RTL & MÔ HÌNH ỐNG NƯỚC SYSTOLIC 2×2",
        "menuTitle": "01. pe_mac V3 (4-DFF) & Water-Pipe RTL Visualizer",
        "shortTitle": "pe_mac V3 (4-DFF) · Mô hình Ống nước & Systolic Array 2×2",
        "category": "TUẦN 6 · THIẾT KẾ RTL PE_MAC, WAVEDROM & KIỂM CHỨNG COCOTB",
        "readTime": "16 phút",
        "icon": "🚰",
        "summary": "Mô hình mô phỏng ống nước tương tác trực tiếp (1 PE 4-DFF & Mảng Systolic 2×2) đồng bộ WaveDrom Cycle 0..10 (có STALL + Back-to-back II=1), kèm Đặc tả kỹ thuật V3 (giảm 40% FF: 81 → 49 FF/PE), biên bản Design Review, RTL SystemVerilog sạch 0 Errors/Warnings và kiểm chứng cocotb + NumPy."
    },
    # ========================== TUẦN 07 ==========================
    "01_pcu_dcu_imagehd_report.md": {
        "id": "tuan07-01",
        "code": "TUẦN 07 · PCU 1×1 & DCU 3×3 (IMAGEHD)",
        "menuTitle": "01. Báo cáo Tổng hợp PCU 1×1 & DCU 3×3 (ImageHD)",
        "shortTitle": "Thiết kế & Kiểm chứng PCU 1×1 (p=2) & DCU 3×3 (n=4) — ImageHD",
        "category": "TUẦN 7 · KIẾN TRÚC PHẦN CỨNG PCU 1×1 & DCU 3×3 (MOBILENETV2 / IMAGEHD)",
        "readTime": "24 phút",
        "icon": "🧩",
        "summary": "Báo cáo tổng hợp thiết kế & kiểm chứng bit-exact PCU 1×1 (p=2, 8 PPE, 32 MAC/clk) và DCU 3×3 (n=4, 4 DPE, 36 MAC/clk, Row Buffer 3-Bank Modulo-3 + Window Buffer 192 DFF) trên 52 lớp MobileNetV2 (ImageHD FCCM 2026): 52,224/52,224 đầu ra CIFAR-10 INT8 bit-exact, ModelSim ASE 0 Err/0 Warn, 10 sơ đồ Pin-Box/3D chuẩn hình học và video hoạt ảnh 3Blue1Brown 1080p60 (133.93s)."
    }
}

# Detailed definitions for Diagram Placeholders
DIAGRAM_CONFIG = {
    "chuyende-01": [
        {
            "id": "dia-1-1",
            "number": "SƠ ĐỒ HÌNH TƯỢNG 1.1",
            "title": "Trò Chơi 'Bàn Đinh Plinko Thả Bóng Zíc-Zắc' (Deep Learning & Lan Truyền Ngược)",
            "type": "Sơ đồ nguyên lý hình tượng / Thuật toán Backpropagation",
            "description": "Minh họa dòng chảy dữ liệu rơi qua hàng triệu nút đinh trọng số (Forward pass). Khi bóng rơi lệch ô mong muốn, toàn bộ bàn đinh phải rung lắc, uốn nắn vi chỉnh từng đinh từ dưới lên trên (Backpropagation). Thể hiện trực quan nguyên nhân tiêu tốn năng lượng khổng lồ và không thể học liên tục tại chỗ.",
            "specs": "Khuyến nghị tỷ lệ 16:9 (1200 x 675 px) • Phong cách Neon Cyberpunk • Nhấn mạnh luồng Backward pass màu đỏ cảnh báo.",
            "insertAfter": "Trò chơi \"Bàn đinh Plinko thả bóng zíc-zắc\""
        },
        {
            "id": "dia-1-2",
            "number": "SƠ ĐỒ HÌNH TƯỢNG 1.2",
            "title": "Bản Khảo Sát 10.000 Câu Hỏi Đúng / Sai (Hyperdimensional Computing - HDC)",
            "type": "Sơ đồ kiến trúc không gian siêu chiều (HDC Architecture)",
            "description": "Minh họa một Query Hypervector nhị phân D=10.000 chiều được so khớp Hamming song song với các Class Prototype (Đi bộ, Ngồi, Đứng, Té ngã) chỉ bằng mảng cổng XOR và cây cộng PopCount. Không nhân ma trận, không đạo hàm, cập nhật 1 lượt (Single-pass update) không quên kiến thức cũ.",
            "specs": "Khuyến nghị kích thước 1200 x 600 px • Minh họa ma trận bit nhị phân {0, 1} phát sáng • Mảng cổng logic song song.",
            "insertAfter": "Bản khảo sát 10.000 câu hỏi Đúng / Sai"
        }
    ]
}

def slugify(text):
    clean = re.sub(r'[^\w\s-]', '', text)
    clean = re.sub(r'\s+', '-', clean.strip().lower())
    clean = re.sub(r'-+', '-', clean)
    return clean

def extract_toc(markdown_text, topic_id="chuyende"):
    toc = []
    lines = markdown_text.split("\n")
    slug_counts = {}
    for line in lines:
        m = re.match(r'^(#{1,4})\s+(.*)$', line.strip())
        if m:
            level = len(m.group(1))
            title = m.group(2).strip()
            # Clean title (keep underscores inside identifiers like f_clk, F_max, Throughput_clk)
            clean_title = re.sub(r'[*`]', '', title).strip()
            base_slug = slugify(re.sub(r'[*_`]', '', title).strip())
            if not base_slug:
                base_slug = f"muc-{level}"
            
            slug_key = f"{topic_id}-{base_slug}"
            count = slug_counts.get(slug_key, 0)
            slug_counts[slug_key] = count + 1
            final_id = slug_key if count == 0 else f"{slug_key}-{count}"

            toc.append({
                "level": level,
                "title": clean_title,
                "anchor": final_id
            })
    return toc

def assign_heading_ids(html_text, topic_toc):
    toc_iter = iter(topic_toc)
    def replacer(match):
        level = int(match.group(1))
        content = match.group(2)
        try:
            item = next(toc_iter)
            anchor = item["anchor"]
        except StopIteration:
            anchor = f"heading-{level}"
        return f'<h{level} id="{anchor}" class="report-heading">{content}</h{level}>'
    
    return re.sub(r'<h([1-4])>(.*?)</h\1>', replacer, html_text)


def inject_placeholders_and_callouts(topic_id, raw_text):
    text = raw_text
    
    # 1. Inject Diagram Placeholders
    placeholders = DIAGRAM_CONFIG.get(topic_id, [])
    for p in placeholders:
        insert_marker = p["insertAfter"]
        if p['id'] == 'dia-1-1':
            card_html = f"""
<div class="plinko-interactive-card" id="{p['id']}">
  <div class="plinko-card-header">
    <div class="plinko-tag-row">
      <span class="plinko-badge">🎮 MÔ PHỎNG VẬT LÝ TRỰC QUAN</span>
      <span class="plinko-status-tag">🔴 LIVE INTERACTIVE SIMULATION</span>
    </div>
    <h3 class="plinko-title">Mô Phỏng Trò Chơi 'Bàn Đinh Plinko Thả Bóng Zíc-Zắc' (Deep Learning &amp; Lan Truyền Ngược)</h3>
    <p class="plinko-subtitle">
      Trực quan hóa nguyên nhân gốc rễ gây ra hiện tượng <strong>Quên thảm hại (Catastrophic Forgetting)</strong>: Thả quả bóng mang tên <strong>"Người đi bộ"</strong> rơi nảy zíc-zắc qua dàn đinh trọng số $W$. Bóng bị rơi lệch và <strong>lọt nhầm vào hộp "Té ngã"</strong> (Dự đoán sai). Để sửa sai, mạng kích hoạt <strong>Lan truyền ngược (Backpropagation)</strong> làm rung lắc và uốn nắn lại toàn bộ dàn đinh, phá vỡ toàn bộ các đường bóng cũ đã học!
    </p>
  </div>

  <div class="plinko-board-wrapper">
    <div class="plinko-canvas-container">
      <canvas id="plinko-canvas" width="840" height="500"></canvas>
      <div id="plinko-alarm-box" class="plinko-alarm-box" style="display: none;">
        <span class="alarm-icon">🚨</span>
        <div class="alarm-info">
          <div class="alarm-title">PHÁT HIỆN LỖI PHÂN LOẠI (LOSS CAO): BÓNG "ĐI BỘ" RƠI NHẦM VÀO HỘP "TÉ NGÃ"!</div>
          <div class="alarm-sub">Đang truyền ngược xung lỗi (Backward Pass) để uốn nắn vi chỉnh lại toàn bộ dàn đinh...</div>
        </div>
      </div>
    </div>

    <!-- Controls Toolbar -->
    <div class="plinko-controls-bar">
      <div class="plinko-btn-group">
        <button id="btn-drop-ball" class="plinko-btn plinko-btn-primary" onclick="PlinkoSim.dropBall()">
          ▶️ Thả bóng "Người đi bộ"
        </button>
        <button id="btn-trigger-backprop" class="plinko-btn plinko-btn-danger" onclick="PlinkoSim.triggerBackprop()">
          ⚡ Uốn nắn đinh (Lan truyền ngược)
        </button>
        <button id="btn-reset-plinko" class="plinko-btn" onclick="PlinkoSim.reset()">
          ↺ Đặt lại bàn đinh
        </button>
      </div>
      <div class="plinko-status-display">
        <span class="p-status-lbl">TIẾN TRÌNH:</span>
        <span id="plinko-status-indicator" class="p-status-val text-cyan">Sẵn sàng thả bóng</span>
      </div>
    </div>
  </div>

  <!-- Educational Causal Footprint -->
  <div class="plinko-flow-steps">
    <div class="plinko-step-box active" id="p-step-1">
      <div class="p-step-num">BƯỚC 1: FORWARD PASS (SUY LUẬN)</div>
      <div class="p-step-title">Bóng nảy zíc-zắc qua các đinh trọng số W</div>
      <div class="p-step-desc">Quả bóng đại diện cho dữ liệu radar người đi bộ. Dàn đinh hiện tại chưa chuẩn, bóng bị lệch sang phải và rơi tọt vào hộp <strong>"Té ngã"</strong> (nhãn dự đoán sai).</div>
    </div>
    <div class="p-step-arrow">➜</div>
    <div class="p-step-box" id="p-step-2">
      <div class="p-step-num">BƯỚC 2: BACKWARD PASS (LAN TRUYỀN NGƯỢC)</div>
      <div class="p-step-title">Dàn đinh rung lắc, vi chỉnh góc đinh</div>
      <div class="p-step-desc">Mạng tính đạo hàm $\nabla L$ và dùng kìm gõ chỉnh lại các đinh. <strong>Hệ quả:</strong> Để cứu bóng đi bộ, các góc đinh cũ bị phá vỡ, gây ra hiện tượng <strong>Quên thảm hại (Catastrophic Forgetting)</strong>!</div>
    </div>
  </div>
</div>
"""
        elif p['id'] == 'dia-1-2':
            card_html = f"""
<div class="plinko-interactive-card hdc-interactive-card" id="{p['id']}">
  <div class="plinko-card-header">
    <div class="plinko-tag-row">
      <span class="plinko-badge" style="color: #05df95; border-color: rgba(5, 223, 149, 0.45); background: rgba(5, 223, 149, 0.14);">🧬 MÔ PHỎNG KHÔNG GIAN SIÊU CHIỀU (HDC 10.000 BIT)</span>
      <span class="plinko-status-tag" style="color: #00c8ff; border-color: rgba(0, 200, 255, 0.45); background: rgba(0, 200, 255, 0.14);">🟢 SINGLE-PASS CONTINUAL LEARNING</span>
    </div>
    <h3 class="plinko-title">Mô Phỏng 'Bức Tường 6 Tờ Khảo Sát 10.000 Bit &amp; Cơ Chế Ghim Đè' (ImageHD — Học Liên Tục Không Quên)</h3>
    <p class="plinko-subtitle">
      Trực quan hóa cơ chế học 1 lượt (<strong>Single-pass</strong>): Trên tường bộ nhớ BRAM có <strong>6 tờ giấy nhãn mẫu chuẩn (10.000 bit)</strong> được đóng dấu sẵn. Khi có một <strong>tờ giấy khảo sát mới (Input)</strong>, hệ thống mang tờ giấy đó đi <strong>so sánh lần lượt với từng tờ trong 6 tờ trên tường</strong>. Tờ nào có đáp án giống nhất thì <strong>ghim đè tờ Input chồng vào tờ đó</strong> để cập nhật tri thức, giữ nguyên vẹn 100% 5 tờ còn lại!
    </p>
  </div>

  <div class="plinko-board-wrapper">
    <div class="plinko-canvas-container">
      <canvas id="hdc-survey-canvas" width="860" height="520"></canvas>
      <div id="hdc-alarm-box" class="plinko-alarm-box success" style="display: none;">
        <span class="alarm-icon">📌</span>
        <div class="alarm-info">
          <div class="alarm-title">ĐÃ GHIM ĐÈ PHIẾU MỚI VÀO ĐÚNG TỜ NHÃN TRÙNG KHỚP!</div>
          <div class="alarm-sub">Cập nhật biểu quyết đa số trong 1 lượt (Single-pass). 5 tờ giấy nhãn còn lại giữ nguyên 100%, không bao giờ bị Quên thảm hại!</div>
        </div>
      </div>
    </div>

    <!-- Controls Toolbar -->
    <div class="plinko-controls-bar">
      <div class="plinko-btn-group">
        <button class="plinko-btn plinko-btn-primary" onclick="HDCSurveySim.spawnAndCompare(0)">
          ▶️ Thử tờ "Đi bộ" (So sánh &amp; Ghim đè)
        </button>
        <button class="plinko-btn" style="border-color: rgba(245, 158, 11, 0.5); color: #fbbf24;" onclick="HDCSurveySim.spawnAndCompare(3)">
          🙇 Thử tờ "Cúi người"
        </button>
        <button class="plinko-btn plinko-btn-danger" onclick="HDCSurveySim.spawnAndCompare(5)">
          🚨 Thử tờ "Té ngã"
        </button>
        <button class="plinko-btn" style="border-color: rgba(5, 223, 149, 0.5); color: #05df95;" onclick="HDCSurveySim.spawnRandom()">
          🎲 Thử ngẫu nhiên (1/6 nhãn)
        </button>
        <button class="plinko-btn" onclick="HDCSurveySim.resetAndStamp()">
          ↺ Đóng dấu lại 6 tờ
        </button>
      </div>
      <div class="plinko-status-display">
        <span class="p-status-lbl">TRẠNG THÁI HDC:</span>
        <span id="hdc-status-indicator" class="p-status-val text-emerald">Đã đóng dấu 6 tờ giấy nhãn lên tường BRAM</span>
      </div>
    </div>
  </div>

  <!-- Educational Causal Footprint -->
  <div class="plinko-flow-steps">
    <div class="plinko-step-box active" id="hdc-step-1">
      <div class="p-step-num">BƯỚC 1: ĐÓNG DẤU &amp; SO SÁNH TỪNG TỜ (XOR + POPCOUNT)</div>
      <div class="p-step-title">Mang tờ giấy Input đi ướm thử với 6 tờ giấy nhãn trên tường</div>
      <div class="p-step-desc">Tờ phiếu khảo sát mới ($D=10.000$ câu Đúng/Sai) được đem đi đếm số câu trả lời giống nhau với từng tờ trong 6 tờ nhãn (Đi bộ, Ngồi xuống, Đứng lên, Cúi người, Uống nước, Té ngã).</div>
    </div>
    <div class="p-step-arrow">➜</div>
    <div class="plinko-step-box" id="hdc-step-2">
      <div class="p-step-num">BƯỚC 2: GHIM ĐÈ TỜ GIỐNG NHẤT (SINGLE-PASS BUNDLING)</div>
      <div class="p-step-title">Giống tờ nào thì ghim đè phiếu Input vào đúng tờ đó!</div>
      <div class="p-step-desc">Tờ giấy giống nhất (~92%–95%) sẽ được <strong>ghim đè tờ Input lên trên</strong> để gộp phiếu đa số. <strong>5 tờ giấy nhãn còn lại trên tường đứng im 100%</strong> — triệt tiêu hoàn toàn hiện tượng Quên thảm hại!</div>
    </div>
  </div>
</div>
"""
        else:
            card_html = f"""
<div class="diagram-placeholder-card" id="{p['id']}">
  <div class="placeholder-header">
    <div class="placeholder-tag-row">
      <span class="placeholder-badge">🖼️ {p['number']}</span>
      <span class="placeholder-status-tag">CHỜ BỔ SUNG HÌNH ẢNH / SƠ ĐỒ KHỐI</span>
    </div>
    <h4 class="placeholder-title">{p['title']}</h4>
    <div class="placeholder-type">{p['type']}</div>
  </div>
  <div class="placeholder-canvas-box">
    <div class="placeholder-wireframe-icon">
      <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="#00c8ff" stroke-width="1.8">
        <rect x="3" y="3" width="18" height="18" rx="3" ry="3"></rect>
        <circle cx="8.5" cy="8.5" r="1.5"></circle>
        <polyline points="21 15 16 10 5 21"></polyline>
      </svg>
    </div>
    <div class="placeholder-spec-info">
      <strong>Mô tả chi tiết nội dung cần vẽ:</strong>
      <p>{p['description']}</p>
      <div class="placeholder-dimensions">📐 <strong>Quy chuẩn kích thước:</strong> {p['specs']}</div>
    </div>
  </div>
  <div class="placeholder-footer">
    <span class="placeholder-note">💡 Vị trí này đã được chừa sẵn khoảng trống. Bạn chỉ cần cung cấp file ảnh/sơ đồ, hệ thống sẽ tự động nhúng vào ngay lập tức!</span>
    <button class="btn-mark-ready" onclick="WebReport.togglePlaceholderBookmark('{p['id']}')">📌 Đánh dấu cần vẽ</button>
  </div>
</div>
"""
        # Find position to insert after
        idx = text.find(insert_marker)
        if idx != -1:
            # find end of line or paragraph
            next_newline = text.find("\n\n", idx)
            if next_newline != -1:
                text = text[:next_newline] + "\n\n" + card_html + "\n\n" + text[next_newline:]
            else:
                text = text + "\n\n" + card_html
        else:
            # Append if marker not found
            text = text + "\n\n" + card_html

    # 2. Wrap Callouts and Highlight sections
    # Convert blockquotes with GitHub-style alerts into styled callouts
    # > [!NOTE] -> callout-intuition
    # > [!TIP] -> callout-breakthrough
    # > [!IMPORTANT] -> callout-mechanism
    # > [!WARNING] -> callout-warning
    # > [!CAUTION] -> callout-defense
    
    return text

print("Builder helper loaded.")
