# -*- coding: utf-8 -*-
import os, re, json, glob, html, textwrap
import markdown
from build_helpers import (
    TOPIC_META, DIAGRAM_CONFIG, extract_toc,
    inject_placeholders_and_callouts, assign_heading_ids
)

docs_dir_w1 = r"D:\NCKH\docs\tuần 1"
docs_dir_w2 = r"D:\NCKH\docs\tuần 2"
docs_dir_w3 = r"D:\NCKH\FPGA\01_DOCS"
docs_dir_w3_web = r"D:\NCKH\Web_Report\docs_w3"
docs_dir_w4_web = r"D:\NCKH\Web_Report\docs_w4"
docs_dir_w4_dsp = r"D:\NCKH\docs\tuan_5\03_conv_bnn_notes"
docs_dir_w5_web = r"D:\NCKH\Web_Report\docs_w5"
docs_dir_w6_web = r"D:\NCKH\Web_Report\docs_w6"
docs_dir_w7_web = r"D:\NCKH\Web_Report\docs_w7"
master_timeline_json = r"D:\NCKH\video_minh_hoa_hinh_hoc_manim\output_master\master_timeline.json"
t53_manifest_json = r"D:\NCKH\video_minh_hoa_hinh_hoc_manim\package_master_tuan5_convolution_report\subtitles\master_tuan5_manifest.json"
web_dir = r"D:\NCKH\Web_Report"
output_js = os.path.join(web_dir, "report_data.js")

files_order_w1 = [
    "01_bao_cao_so_sanh_deeplearning_vs_imagehd.md",
    "05_chien_luoc_trien_khai_thuc_te_fpga.md",
    "04_hien_thuc_hoa_thuat_toan_tren_fpga.md",
    "03_giai_ma_cnn_va_luong_tu_hoa_int8.md",
    "07_tinh_hoa_nghien_cuu_nang_luong_va_bo_nho.md",
    "10_bao_cao_nguong_di_biet_va_tu_choi_hdc.md",
    "11_so_sanh_bram_fpga_vs_sram_asic_va_hieu_nang.md"
]

files_order_w2 = [
    "01_phan_tich_du_lieu_bai_bao_cu_va_nghich_ly_te_nga.md",
    "02_mo_xe_file_dat_va_tai_sao_phai_chia_cum_bram.md",
    "03_ke_hoach_kiem_thu_toan_dien_dataset_848.md",
    "04_doi_chuan_chinh_thong_glasgow_vs_usc_va_giai_phap_de_tai.md",
    "05_giai_ma_toan_dien_thuat_toan_pho_glasgow_va_doi_chuan_tool.md"
]

# Tuần 3: Spec chuẩn hóa V3.1, 7 Module RTL thành phần, Tích hợp top_kmeans.sv & Co-Simulation Glasgow
files_order_w3 = [
    "KMEANS_HARDWARE_SPEC.md",
    "BAO_CAO_KY_THUAT_SAMPLE_RAM.md",
    "BAO_CAO_KY_THUAT_CENTROID_RAM.md",
    "BAO_CAO_KY_THUAT_DISTANCE_ENGINE.md",
    "BAO_CAO_KY_THUAT_MIN_COMPARATOR.md",
    "BAO_CAO_KY_THUAT_MAJORITY_ACCUM_BANK.md",
    "BAO_CAO_KY_THUAT_MAJORITY_VOTER.md",
    "BAO_CAO_KY_THUAT_KMEANS_FSM.md",
    "BAO_CAO_KY_THUAT_TOP_KMEANS.md",
    "BAO_CAO_CO_SIM_GLASGOW.md"
]

# Tuần 4: Video Hoạt họa 31 phân đoạn & Toàn tuyến DSP Radar → Vector 512 chiều [0, 1]
files_order_w4 = [
    ("01_video_thuyet_trinh_xuyen_suot_29_phan_doan.md", docs_dir_w4_web),
    ("01_giai_ma_toan_tuyen_xu_ly_tin_hieu_radar_den_grid512.md", docs_dir_w4_dsp)
]

# Tuần 5: Task T5.1 (Bản chất Phần cứng) & Task T5.3 (Tích chập Conv2D, DCU/PCU, Trọng số FP32/INT8/BNN & FPGA)
files_order_w5 = [
    ("01_t5_1_ban_chat_phan_cung_de10_nano.md", docs_dir_w5_web),
    ("02_t5_3_tich_chap_cnn_trong_so_va_kien_truc_fpga.md", docs_dir_w5_web)
]

files_order_w6 = [
    ("01_pe_mac_rtl_systolic_visualizer.md", docs_dir_w6_web)
]

files_order_w7 = [
    ("01_pcu_dcu_imagehd_report.md", docs_dir_w7_web)
]

md_converter = markdown.Markdown(extensions=['tables', 'fenced_code', 'nl2br', 'sane_lists'])
callout_md_converter = markdown.Markdown(extensions=['tables', 'fenced_code', 'nl2br', 'sane_lists'])

def callout_replacer(match):
    alert_type = match.group(1).upper()
    raw_block = match.group(0)
    # Remove the opening > [!TYPE] header and strip leading '> ' from every subsequent line
    body_text = re.sub(r'^>\s*\[!(?:NOTE|TIP|IMPORTANT|WARNING|CAUTION)\][^\n]*\n?', '', raw_block)
    clean_body = re.sub(r'^[ \t]*>[ \t]?', '', body_text, flags=re.MULTILINE).strip()

    css_class = "callout-intuition"
    label = "Ghi chú kỹ thuật"
    
    if alert_type == "NOTE":
        css_class = "callout-intuition"
        label = "Ghi chú xác minh"
    elif alert_type == "TIP":
        css_class = "callout-breakthrough"
        label = "Điểm nhấn kỹ thuật"
    elif alert_type == "IMPORTANT":
        css_class = "callout-mechanism"
        label = "Cơ chế phần cứng"
    elif alert_type == "WARNING":
        css_class = "callout-warning"
        label = "Lưu ý thiết kế"
    elif alert_type == "CAUTION":
        css_class = "callout-defense"
        label = "Luận điểm trọng tâm"

    callout_md_converter.reset()
    rendered_body = callout_md_converter.convert(clean_body) if clean_body else ""
    rendered_body = re.sub(r'(<table>.*?</table>)', r'<div class="table-responsive">\1</div>', rendered_body, flags=re.DOTALL)
        
    return f'<div class="callout-box {css_class}"><div class="callout-title">{label}</div><div class="callout-body">{rendered_body}</div></div>'

def sanitize_latex(text):
    text = re.sub(r'\\text\{\\textbf\{([^}]+)\}\}', r'\\mathbf{\1}', text)
    def fix_mathbf(m):
        inner = m.group(1)
        if r'\text{' in inner:
            return m.group(0)
        inner = inner.replace(r'\_', '_')
        if '_' in inner:
            inner = re.sub(r'_+', lambda sm: f"\\text{{{sm.group(0)}}}", inner)
            return f"\\mathbf{{{inner}}}"
        return m.group(0)
    return re.sub(r'\\mathbf\{([^}]+)\}', fix_mathbf, text)

def highlight_terms(text):
    protected = []
    def save_prot(m):
        protected.append(m.group(0))
        return f"___PROT_{len(protected)-1}___"
    
    text = re.sub(r'<pre>.*?</pre>', save_prot, text, flags=re.DOTALL)
    text = re.sub(r'<svg.*?</svg>', save_prot, text, flags=re.DOTALL)
    text = re.sub(r'\$\$[\s\S]*?\$\$', save_prot, text)
    text = re.sub(r'\$[^\$\n]+?\$', save_prot, text)
    text = re.sub(r'<[^>]+>', save_prot, text)

    terms = [
        (r'\b(3\.7\s*W)\b', r'<span class="hl-metric hl-emerald">\1</span>'),
        (r'\b(<\s*2\.5\s*W|2\.5\s*W)\b', r'<span class="hl-metric hl-emerald">\1</span>'),
        (r'\b(0\.48\s*ms)\b', r'<span class="hl-metric hl-cyan">\1</span>'),
        (r'\b(126\.6\s*KB)\b', r'<span class="hl-metric hl-amber">\1</span>'),
        (r'\b(16\s*KB)\b', r'<span class="hl-metric hl-amber">\1</span>'),
        (r'\b(D\s*=\s*10\.000|D\s*=\s*8192|D\s*=\s*1024)\b', r'<span class="hl-metric hl-purple">\1</span>'),
        (r'\b(\+0\.0120\s*Acc|\+0\.0120)\b', r'<span class="hl-metric hl-emerald">\1</span>'),
        (r'\b(128\s*[×x]\s*128)\b', r'<span class="hl-metric hl-cyan">\1</span>'),
        (r'\b(INT8)\b', r'<span class="hl-chip hl-int8">\1</span>'),
        (r'\b(FP32)\b', r'<span class="hl-chip hl-fp32">\1</span>'),
        (r'\b(FMCW\s*Radar)\b', r'<span class="hl-chip hl-radar">\1</span>'),
        (r'\b(ZCU104|DE10-Nano|Cyclone\s*V)\b', r'<span class="hl-chip hl-fpga">\1</span>'),
        (r'\b(SkyWater\s*130nm)\b', r'<span class="hl-chip hl-asic">\1</span>'),
        (r'\b(Dataset_848|1\.752\s*file[s]?)\b', r'<span class="hl-chip hl-radar">\1</span>'),
        (r'\b(56\.19%|62\.92%)\b', r'<span class="hl-chip hl-fpga" style="background:#fef2f2;color:#b91c1c;border-color:#fecaca;">\1</span>'),
        (r'\b(18\.81%|17\.03%|19\.44%|24\.71%)\b', r'<span class="hl-metric hl-amber">\1</span>'),
        (r'\b(>\s*92\.0%|>\s*92%|>\s*93\.5%|95%)\b', r'<span class="hl-metric hl-emerald">\1</span>'),
        (r'\b(1\.21\s*m/s|1\.20\s*m/s|\+1\.2\s*m/s|-1\.2\s*m/s)\b', r'<span class="hl-metric hl-cyan">\1</span>'),
        (r'\b(Ancortek)\b', r'<span class="hl-chip hl-asic">\1</span>'),
        (r'\b(Multi-Cluster|Hungarian)\b', r'<span class="hl-chip hl-purple">\1</span>'),
        (r'\b(50\s*MHz|60\.74\s*MHz|57\.92\s*MHz|2\.466\s*ms|0\.960\s*ms|5\.41\s*ms)\b', r'<span class="hl-metric hl-cyan">\1</span>'),
        (r'\b(0\s*DSP|187\s*(?:khối\s*)?M10K|128\s*(?:khối\s*)?M10K|45\s*(?:khối\s*)?M10K|14\s*(?:khối\s*)?M10K)\b', r'<span class="hl-metric hl-emerald">\1</span>'),
        (r'\b(Wallace\s*Tree|Ping-Pong|Simple\s*Dual-Port)\b', r'<span class="hl-chip hl-purple">\1</span>'),
    ]
    for pat, rep in terms:
        text = re.sub(pat, rep, text)
    
    for i in range(len(protected) - 1, -1, -1):
        text = text.replace(f"___PROT_{i}___", protected[i])

    return text

def preprocess_week2_markdown(content, fname):
    # 1. Transform markdown images into responsive diagram cards
    def wrap_markdown_image(match):
        alt_text = match.group(1).strip()
        raw_url = match.group(2).strip()
        
        base_name = raw_url.split('/')[-1]
        img_url = f"images/{base_name}"
        
        badge_sub = 'DATASET_848 (1.752 FILES .DAT)'
        if 'di_bo' in base_name:
            badge_sub = 'ĐỐI CHUẨN ĐI TIẾN (+1.2 m/s) • ĐI LÙI (-1.2 m/s) • CỤ GIÀ 82T (+0.4 m/s)'
        elif 'ngoi_cui' in base_name:
            badge_sub = 'HÌNH THÁI HỌC: NGỒI (A02) vs CÚI (A04) vs TÉ NGÃ (A06)'
        elif 'range_vs_doppler' in base_name:
            badge_sub = 'KIỂM CHỨNG VẬT LÝ ĐỘC LẬP: CỰ LY R(t) vs VẬN TỐC v(t) = -dR/dt'
        elif 'springer' in base_name:
            badge_sub = 'ĐỐI CHUẨN BÀI BÁO GỐC SPRINGER 2022 (FIG. 2)'
        elif 'tong_hop' in base_name:
            badge_sub = 'TỔNG HỢP MA TRẬN PHỔ VI DOPPLER LƯỢNG TỬ INT8 128x128 (16 KB)'

        return f"""
<figure class="figure-plate">
  <img src="{img_url}" alt="{html.escape(alt_text, quote=True)}" loading="lazy" />
  <figcaption><strong>{html.escape(alt_text)}</strong> — <span>Dữ liệu thực nghiệm Radar FMCW 5.8 GHz (Nhấp chuột vào hình để phóng to)</span></figcaption>
</figure>
"""

    content = re.sub(r'!\[(.*?)\]\((.*?\.png)\)', wrap_markdown_image, content)

    # Transform any remaining plain file links to images/
    content = re.sub(r'file:///D:/NCKH/docs/tu[^\/)]+/(.*?\.png)', r'images/\1', content)
    content = re.sub(r'file:///D:/NCKH/docs/tu%E1%BA%A7n%202/(.*?\.png)', r'images/\1', content)
    content = re.sub(r'\[(.*?)\]\(file:///D:/NCKH/docs/tu[^\/)]+/(.*?\.png)\)', r'[\1](images/\2)', content)
    content = re.sub(r'\[(.*?)\]\(file:///D:/NCKH/docs/tu%E1%BA%A7n%202/(.*?\.png)\)', r'[\1](images/\2)', content)

    # 2. In 01_phan_tich_du_lieu_bai_bao_cu_va_nghich_ly_te_nga.md: replace ASCII disaster box
    if fname == "01_phan_tich_du_lieu_bai_bao_cu_va_nghich_ly_te_nga.md":
        ascii_box_pattern = r'```\s*\n\s*KỊCH BẢN THẢM HỌA KHI KHÔNG HỌC DÁNG NGỒI/CÚI CỦA CỤ GIÀ:[\s\S]*?```'
        callout_html = """
<div class="callout-box callout-warning" style="margin: 22px 0;">
  <div class="callout-title">Tình huống thực tế: Nguy cơ báo động giả nếu không tự học dáng Ngồi / Cúi</div>
  <div class="callout-body">
    <p><strong>Ban đầu trong phòng thí nghiệm:</strong> Cụm <em>"Ngồi xuống"</em> chỉ chứa mẫu của tình nguyện viên trẻ (ngồi êm ái, kiểm soát cơ đùi tốt).</p>
    <p><strong>Ngoài đời thực:</strong> Cụ già 85 tuổi yếu cơ đùi. Mỗi khi cụ <strong>ngồi phịch xuống ghế sofa</strong>, cơ thể hạ trọng tâm nhanh rồi dừng đột ngột:</p>
    <ul>
      <li><strong>So với cụm Ngồi xuống</strong> (chỉ biết mẫu thanh niên): Điểm tương đồng sụt xuống còn <strong>71%</strong>.</li>
      <li><strong>So với cụm Té ngã:</strong> Do có gia tốc rơi nhanh lúc buông người, điểm tương đồng vọt lên <strong>76%</strong>.</li>
    </ul>
    <p><strong>Hệ quả:</strong> Cụm Té ngã ($S_1 = 76\\%$) vượt qua cụm Ngồi ($S_2 = 71\\%$) với cách biệt $5\\%$, kích hoạt báo động giả dù người dùng chỉ đang ngồi nghỉ.</p>
  </div>
</div>
"""
        content = re.sub(ascii_box_pattern, lambda m: callout_html, content)

    # 3. In 03_ke_hoach_kiem_thu_toan_dien_dataset_848.md: replace ASCII 4 tests box with Mermaid
    if fname == "03_ke_hoach_kiem_thu_toan_dien_dataset_848.md":
        ascii_flow_pattern = r'```\s*\n\s*TỔNG QUAN LỘ TRÌNH 4 BÀI TEST CHUẨN MỰC[\s\S]*?```'
        mermaid_html = """
<div class="mermaid-box" style="background: #ffffff; border: 1px solid #e6e4dd; border-radius: 10px; padding: 20px; margin: 26px 0;">
  <div style="text-align: center; font-weight: 700; font-size: 13.5px; color: #0f766e; margin-bottom: 14px; letter-spacing: 0.04em;">
    TỔNG QUAN LỘ TRÌNH 4 BÀI TEST CHUẨN MỰC TRÊN DATASET_848 (1.752 FILES)
  </div>
  <pre class="mermaid">
flowchart TD
    D["🗄️ BỘ DỮ LIỆU CHUẨN VÀNG: DATASET_848<br>(1.752 files .dat • 106 tình nguyện viên 21–98 tuổi)"]
    D --> T1["🧪 BÀI TEST 1: TỔNG QUÁT HÓA QUẦN THỂ<br>• 5-Fold Stratified & Leave-One-Subject-Out<br>• Acc ≥ 92.5% • Fall Recall ≥ 98.0% • FAR ≤ 2.0%"]
    D --> T2["🧪 BÀI TEST 2: TỰ HỌC THÍCH NGHI DOMAIN SHIFT<br>• Phòng Lab UoG ➔ Viện dưỡng lão NG Homes<br>• AI Đóng băng (rơi xuống 70%) vs Tự học HDC (> 92%)"]
    D --> T3["🧪 BÀI TEST 3: AN TOÀN BỘ NHỚ BRAM<br>• Stress Test 500 mẫu Đi bộ dồn dập<br>• Khóa ô Té ngã nguyên vẹn 100% • Ổn định bán kính cụm"]
    T1 --> T4["⚡ BÀI TEST 4: HIỆU NĂNG PHẦN CỨNG TRÊN DE10-NANO<br>• Intel Cyclone V SoC (5CSEBA6U23I7)<br>• BRAM ≤ 15 KB • Độ trễ ≤ 15 ms (66 FPS) • Công suất < 2.5 W"]
    T2 --> T4
    T3 --> T4
  </pre>
</div>
"""
        content = re.sub(ascii_flow_pattern, lambda m: mermaid_html, content)

    # 4. In 04_doi_chuan_chinh_thong_glasgow_vs_usc_va_giai_phap_de_tai.md: replace ASCII strategic bridge
    if fname == "04_doi_chuan_chinh_thong_glasgow_vs_usc_va_giai_phap_de_tai.md":
        ascii_bridge_pattern = r'```\s*\n\s*VỊ TRÍ CHIẾN LƯỢC: CHIẾC CẦU NỐI HOÀN HẢO CỦA ĐỀ TÀI[\s\S]*?```'
        bridge_html = """
<div class="mermaid-box" style="background: #ffffff; border: 1px solid #e6e4dd; border-radius: 10px; padding: 20px; margin: 26px 0;">
  <div style="text-align: center; font-weight: 700; font-size: 13.5px; color: #0f766e; margin-bottom: 14px; letter-spacing: 0.04em;">
    VỊ TRÍ CHIẾN LƯỢC: CẦU NỐI KỸ THUẬT CỦA ĐỀ TÀI
  </div>
  <pre class="mermaid">
flowchart TD
    subgraph G1["🇬🇧 BÀI BÁO 1: ĐẠI HỌC GLASGOW (2022)"]
        A1["• Có dữ liệu Radar y tế thực tế Dataset_848<br>• ⚠️ NỖI ĐAU: Đổi phòng từ Lab sang Viện dưỡng lão, AlexNet sụp đổ còn 56.19%!<br>• Chạy PC/GPU cồng kềnh, không có phần cứng biên"]
    end
    subgraph G2["🇺🇸 BÀI BÁO 2: ĐH NAM CALIFORNIA (USC, 2024)"]
        A2["• Có kiến trúc vi mạch tự học biên (MobileNetV2 + HDC 10.000 bit)<br>• ⚠️ NỖI ĐAU: Gom cụm mù quáng trên ảnh CORe50 chỉ đạt 18.81%!<br>• Dùng chip AMD ZCU104 đắt tiền 1.500 USD, ngốn 3.7W điện"]
    end
    subgraph G3["💎 ĐỀ TÀI CỦA CHÚNG TA (GIẢI PHÁP ĐỘT PHÁ)"]
        A3["1. Kế thừa dữ liệu Radar y tế chuẩn của Glasgow<br>2. Kế thừa kiến trúc vi mạch tự học HDC của USC<br>⚡ ĐỘT PHÁ GIẢI QUYẾT TRIỆT ĐỂ CẢ 2 NỖI ĐAU:<br>• Tự học thích nghi tại biên, phục hồi từ 56% lên > 92%!<br>• Đưa vật lý Doppler vào BRAM, triệt tiêu sụp đổ cụm<br>• Triển khai trên kit giá rẻ DE10-Nano (150 USD), công suất < 2.5W!"]
    end
    A1 --> G3
    A2 --> G3
  </pre>
</div>
"""
        content = re.sub(ascii_bridge_pattern, lambda m: bridge_html, content)

    return content

TIMING_MAP = {
    "BAO_CAO_KY_THUAT_SAMPLE_RAM.md": ("01_timing_sample_ram", "sample_ram.sv",
        "Ghi Burst DMA 1 word (128-bit)/clk; địa chỉ &gt;= 5056 bị khóa (<code>IGN</code>). Hai tín hiệu <code>rd_valid</code> và <code>sample_word</code> xuất đồng pha sau <code>rd_en</code> đúng +1 clk."),
    "BAO_CAO_KY_THUAT_CENTROID_RAM.md": ("02_timing_centroid_ram", "centroid_ram.sv",
        "Khi <code>active_bank</code> = 0: ghi Bank 1, đọc song song B0 (<code>centroid_word</code>) và B1 (<code>standby_rd_data</code>) sau +1 clk. Xung <code>bank_swap</code> (1 clk) đảo <code>active_bank</code> ở cạnh lên kế tiếp."),
    "BAO_CAO_KY_THUAT_DISTANCE_ENGINE.md": ("03_timing_distance_engine", "distance_engine.sv",
        "Ngõ ra <code>word_dist</code> tổ hợp 0 chu kỳ; <code>accum_clr</code> nạp đè Word 0 (128-bit), <code>accum_en</code> cộng dồn Word 1..78 (128-bit). Tại Word 78 (128-bit) khi <code>is_last_word</code> = 1, 112 bit cao bị che về 0; <code>total_dist</code> giữ ổn định khi <code>accum_en</code> = 0."),
    "BAO_CAO_KY_THUAT_MIN_COMPARATOR.md": ("04_timing_min_comparator", "min_comparator.sv",
        "Mạch tổ hợp thuần 0 chu kỳ (không <code>clk</code>/<code>rst_n</code>). Các ô vàng (<code>C1*</code>, <code>C0*</code>, <code>C2*</code>) minh họa phá hòa &lt;= luôn chọn cụm có chỉ số nhỏ hơn."),
    "BAO_CAO_KY_THUAT_MAJORITY_ACCUM_BANK.md": ("05_timing_majority_accum_bank", "majority_accum_bank.sv",
        "Xung <code>clear_start</code> quét xóa 316 word (896-bit) rồi phát <code>clear_done</code> (1 clk); RMW 1 word (128-bit)/clk không stall. Các tín hiệu <code>read_valid</code>, <code>bit_counts_out</code> và <code>cluster_sample_count</code> xuất sau <code>read_en</code> đúng +1 clk."),
    "BAO_CAO_KY_THUAT_MAJORITY_VOTER.md": ("06_timing_majority_voter", "majority_voter.sv",
        "Mạch tổ hợp 0 chu kỳ: ngưỡng 2·C &gt;= N_k, phá hòa ưu tiên bit 1 (<code>TIE=1</code>), che 112 bit cao tại Word 78 (128-bit). Cụm rỗng (N_k = 0) khóa <code>new_centroid_valid</code> = 0 và dựng <code>empty_cluster</code> = 1."),
    "BAO_CAO_KY_THUAT_KMEANS_FSM.md": ("07_timing_kmeans_fsm", "kmeans_fsm.sv",
        "Xung <code>start</code> kích <code>busy</code> = 1 ở <code>S_INIT_CENTROIDS</code>; hai xung <code>centroid_bank_swap</code> ở cuối pha Init và Converge; nhánh <code>S_HANDLE_EMPTY</code> khi <code>empty_cluster_flag</code> = 1. Rời <code>S_DONE</code> về <code>S_IDLE</code>: <code>busy</code> = 0, <code>done</code>/<code>irq_done</code> đúng 1 clk."),
    "BAO_CAO_KY_THUAT_TOP_KMEANS.md": ("08_timing_top_kmeans", "top_kmeans.sv (kmeans_core)",
        "Nạp Burst word (128-bit), <code>start</code> chốt <code>num_samples</code> (bỏ qua <code>start</code> khi <code>busy</code> = 1); Backpressure <code>proto_stream_ready</code> = 0 giữ nguyên word (128-bit) <code>P0[1]</code>. Kết phiên: <code>busy</code> = 0, <code>done</code>/<code>irq_done</code> 1 clk, chốt <code>iter_count</code> và <code>final_inertia</code>."),
}

TIMING_SRC_DIR = os.path.join(web_dir, "timings")


def build_timing_section(fname):
    stem, module_label, caption = TIMING_MAP[fname]
    json_path = os.path.join(TIMING_SRC_DIR, f"{stem}.json")
    with open(json_path, encoding="utf-8") as fp:
        json_text = "\n".join(ln for ln in fp.read().replace("\r\n", "\n").split("\n") if ln.strip())
    json_escaped = html.escape(json_text)
    timing_mode = "0-CYCLE COMBINATIONAL" if stem in ("04_timing_min_comparator", "06_timing_majority_voter") else "POSEDGE CLK • 50 MHZ"
    card = (
        f'<div class="interactive-diagram-card timing-card" style="margin: 20px 0 8px 0;">'
        f'<div class="diagram-card-header"><span class="badge-tech">GIẢN ĐỒ TIMING RTL (WAVEDROM)</span>'
        f'<span class="badge-status">{html.escape(module_label.upper())} • {timing_mode}</span></div>'
        f'<div class="diagram-img-wrap" style="text-align: center; background: #FFFFFF; padding: 14px; border-radius: 8px; overflow: hidden; border: 1px solid #DCE2EA;">'
        f'<img src="images/{stem}.svg" alt="Giản đồ timing {html.escape(module_label)}" class="responsive-diagram-img timing-diagram-img" style="width: 100%; max-width: 100% !important; height: auto; display: block; margin: 0 auto;" /></div>'
        f'<div class="diagram-card-footer"><span><strong>Giản đồ timing {html.escape(module_label)}</strong> <em>(Nhấp vào sơ đồ để phóng to toàn màn hình)</em></span><span>WaveDrom · #FFFFFF</span></div>'
        f'<p class="timing-caption" style="margin: 10px 2px 6px 2px; font-size: 0.9375rem; color: #243044;"><strong>Chốt chu kỳ:</strong> {caption}</p>'
        f'<details class="timing-json" style="margin: 4px 2px 0 2px;">'
        f'<summary style="cursor: pointer; font-size: 0.875rem; font-weight: 600; color: #1D4ED8;">Mã nguồn WaveDrom JSON (mở để sao chép)</summary>'
        f'<p style="font-size: 0.875rem; color: #526075; margin: 8px 0;">Sao chép JSON dưới đây và dán vào '
        f'<a href="https://wavedrom.com/editor.html" target="_blank" rel="noopener" style="color:#1D4ED8; font-weight:600;">WaveDrom Editor</a> để chỉnh sửa; '
        f'tệp gốc: <a href="timings/{stem}.json" target="_blank" rel="noopener" style="color:#1D4ED8; font-weight:600;">{stem}.json</a>.</p>'
        f'<pre><code class="language-json">{json_escaped}</code></pre>'
        f'</details></div>'
    )
    # Raw HTML block must contain no blank lines so python-markdown keeps it verbatim
    card = card.replace("\n\n", "\n")
    return f"## 1. Giản đồ Timing Hoạt động (WaveDrom)\n\n{card}\n\n---\n\n"


def preprocess_week3_markdown(content, fname):
    # Normalize legacy top-level module filename references cleanly for Web Week 3
    content = content.replace("`kmeans_core.sv`", "`top_kmeans.sv` (lõi `kmeans_core`)")
    content = content.replace("kmeans_core.sv", "top_kmeans.sv (lõi kmeans_core)")
    content = content.replace("trong `kmeans_core`", "trong `top_kmeans` (`kmeans_core`)")

    # Inject interactive 10,000-bit vector accumulator simulator at end of Section 1 in majority_accum_bank
    if fname == "BAO_CAO_KY_THUAT_MAJORITY_ACCUM_BANK.md" and "## 2. Sơ đồ Khối Kiến trúc" in content:
        content = content.replace(
            "---\n\n## 2. Sơ đồ Khối Kiến trúc",
            '<div id="accum-vector-sim"></div>\n\n---\n\n## 2. Sơ đồ Khối Kiến trúc',
            1
        )

    # Place the WaveDrom timing diagram as Section 1 of every RTL topic (02..09) and renumber following sections
    if fname in TIMING_MAP:
        content = re.sub(r'(?m)^## (\d+)\.', lambda m: f"## {int(m.group(1)) + 1}.", content)
        content = re.sub(r'(?m)^### (\d+)\.(\d+)\.', lambda m: f"### {int(m.group(1)) + 1}.{m.group(2)}.", content)
        first_h2 = re.search(r'(?m)^## ', content)
        if first_h2:
            content = content[:first_h2.start()] + build_timing_section(fname) + content[first_h2.start():]

    # 1. Transform markdown SVG images into interactive diagram cards
    def wrap_svg_image(match):
        alt_text = match.group(1).strip()
        raw_url = match.group(2).strip()
        base_name = raw_url.split('/')[-1]
        img_url = f"images/{base_name}"

        badge_sub = 'KIẾN TRÚC PHẦN CỨNG BINARY K-MEANS • INTEL CYCLONE V'
        wrap_bg = "#ffffff" if ('horizontal' in base_name or 'top_kmeans_pinbox' in base_name) else "#060c18"
        if 'kmeans_closed_loop_datapath_horizontal' in base_name:
            badge_sub = 'SƠ ĐỒ KHỐI DATAPATH KHÉP KÍN (BỐ CỤC NGANG • 50 MHZ • 0 DSP)'
        elif 'top_kmeans_pinbox' in base_name:
            badge_sub = 'TOP-LEVEL TOP_KMEANS.SV (KMEANS_CORE) • PIN-BOX RTL • 2.487 ALMS • 187 M10K • 60.74 MHZ'
        elif 'sample_ram' in base_name:
            badge_sub = 'MODULE SAMPLE_RAM.SV • SINGLE-BANK M10K (128 KHỐI • 17.6 ALMS)'
        elif 'centroid_ram' in base_name:
            badge_sub = 'MODULE CENTROID_RAM.SV • PING-PONG DUAL-BANK M10K (14 KHỐI • 58.3 ALMS)'
        elif 'distance_engine' in base_name:
            badge_sub = 'MODULE DISTANCE_ENGINE.SV • XOR 128-BIT + WALLACE TREE (218.9 ALMS • 0 DSP)'
        elif 'min_comparator' in base_name:
            badge_sub = 'MODULE MIN_COMPARATOR.SV • CÂY NHỊ PHÂN ARGMIN K=4 (49.2 ALMS • 0 REGS)'
        elif 'majority_accum_bank' in base_name:
            badge_sub = 'MODULE MAJORITY_ACCUM_BANK.SV • 128 LÀN RMW SONG SONG (45 M10K • 962.9 ALMS)'
        elif 'majority_voter' in base_name:
            badge_sub = 'MODULE MAJORITY_VOTER.SV • TỔ HỢP 0-CYCLE (257.0 ALMS • WORD 78 ZERO-PADDING)'
        elif 'kmeans_fsm_state_diagram' in base_name:
            badge_sub = 'BIỂU ĐỒ CHUYỂN TRẠNG THÁI 11-STATE KMEANS_FSM.SV'
        elif 'kmeans_fsm' in base_name:
            badge_sub = 'MODULE KMEANS_FSM.SV • BỘ ĐIỀU KHIỂN TRUNG TÂM (754.1 ALMS • 378 REGS)'
        elif 'xor_wallace' in base_name:
            badge_sub = 'DISTANCE ENGINE • TẦNG 1 XOR 128-BIT + TẦNG 2 WALLACE TREE 7 TẦNG'
        elif 'wallace_tree_schematic' in base_name:
            badge_sub = 'WALLACE 7:3 COMPRESSOR CELL • FULL ADDER CASCADE'

        return f"""
<div class="interactive-diagram-card" style="margin: 28px 0;">
  <div class="diagram-card-header">
    <span class="badge-tech">SƠ ĐỒ NGUYÊN LÝ PHẦN CỨNG FPGA (VECTOR SVG)</span>
    <span class="badge-status">{badge_sub}</span>
  </div>
  <div class="diagram-img-wrap" style="text-align: center; background: {wrap_bg}; padding: 14px; border-radius: 8px; overflow: hidden; border: 1px solid #e6e4dd;">
    <img src="{img_url}" alt="{alt_text}" class="responsive-diagram-img" style="width: 100%; max-width: 100% !important; height: auto; display: block; margin: 0 auto; border-radius: 6px;" />
  </div>
  <div class="diagram-card-footer">
    <span><strong>{alt_text}</strong> <em>(Nhấp chuột vào sơ đồ để phóng to toàn màn hình)</em></span>
    <span>Cyclone V SoC (5CSEBA6U23I7)</span>
  </div>
</div>
"""

    content = re.sub(r'!\[(.*?)\]\((.*?\.svg)\)', wrap_svg_image, content)

    # 2. Rewrite cross-report doc links cleanly and strip workstation file:/// paths & standalone interactive/*.html links
    cross_doc_anchors = {
        "KMEANS_HARDWARE_SPEC.md": ("tuan03-01", 0),
        "BAO_CAO_KY_THUAT_SAMPLE_RAM.md": ("tuan03-02", 1),
        "BAO_CAO_KY_THUAT_CENTROID_RAM.md": ("tuan03-03", 2),
        "BAO_CAO_KY_THUAT_DISTANCE_ENGINE.md": ("tuan03-04", 3),
        "BAO_CAO_KY_THUAT_MIN_COMPARATOR.md": ("tuan03-05", 4),
        "BAO_CAO_KY_THUAT_MAJORITY_ACCUM_BANK.md": ("tuan03-06", 5),
        "BAO_CAO_KY_THUAT_MAJORITY_VOTER.md": ("tuan03-07", 6),
        "BAO_CAO_KY_THUAT_KMEANS_FSM.md": ("tuan03-08", 7),
        "BAO_CAO_KY_THUAT_TOP_KMEANS.md": ("tuan03-09", 8),
        "BAO_CAO_KY_THUAT_KMEANS_CORE.md": ("tuan03-09", 8),
        "BAO_CAO_CO_SIM_GLASGOW.md": ("tuan03-10", 9),
    }

    def rewrite_md_link(match):
        label = match.group(1)
        url = match.group(2).strip()
        if not url.startswith("file:///") and not url.startswith("./"):
            return match.group(0)

        clean_label = label.replace("`", "").strip()
        url_no_hash = url.split("#")[0]
        base_name = url_no_hash.rstrip("/").split("/")[-1]

        if base_name in cross_doc_anchors:
            anchor, topic_idx = cross_doc_anchors[base_name]
            return f'<a href="#chapter-{anchor}" onclick="WebReport.selectTopic({topic_idx}); return false;" style="color:#1D4ED8; font-weight:600; text-decoration:underline; text-underline-offset:3px;">{clean_label}</a>'
        if base_name.endswith(".svg"):
            return f'<a href="images/{base_name}" target="_blank" rel="noopener" style="color:#0f766e; font-weight:600; text-decoration:underline; text-underline-offset:3px;">{clean_label}</a>'

        return f'<code>{clean_label}</code>'

    content = re.sub(r'(?<!!)\[([^\]]+)\]\(([^)]+)\)', rewrite_md_link, content)

    # 3. Convert indented fenced code blocks (inside list items) into explicit HTML <pre><code> blocks so python-markdown renders them cleanly
    def render_indented_fence(match):
        indent = match.group(1)
        lang = match.group(2).strip()
        body = textwrap.dedent(match.group(3)).strip('\n')
        escaped = html.escape(body)
        if lang == 'mermaid':
            return f'\n{indent}<pre class="mermaid">\n{escaped}\n</pre>\n'
        cls = f' class="language-{lang}"' if lang else ''
        return f'\n{indent}<pre><code{cls}>{escaped}</code></pre>\n'

    content = re.sub(
        r'(?m)^([ \t]+)```([^\n]*)\n([\s\S]*?)^[ \t]+```[ \t]*$',
        render_indented_fence,
        content
    )

    # 4. Ensure blank line before Markdown list blocks when preceded directly by a paragraph line
    lines = content.split('\n')
    fixed_lines = []
    in_fence = False
    for line in lines:
        s = line.strip()
        if s.startswith('```'):
            in_fence = not in_fence
            fixed_lines.append(line)
            continue
        if not in_fence and fixed_lines:
            prev_s = fixed_lines[-1].strip()
            is_list_start = bool(re.match(r'^([-*]|\d+\.)\s+', s)) and not line.startswith('  ')
            prev_is_para = (
                prev_s != ''
                and not prev_s.startswith('#')
                and not prev_s.startswith('>')
                and not prev_s.startswith('|')
                and not prev_s.startswith('---')
                and not prev_s.startswith('```')
                and not prev_s.startswith('<')
                and not re.match(r'^([-*]|\d+\.)\s+', prev_s)
            )
            if is_list_start and prev_is_para:
                fixed_lines.append('')
        fixed_lines.append(line)

    return '\n'.join(fixed_lines)

def preprocess_week4_markdown(content, fname):
    # Clean relative link to python script that isn't bundled in Web_Report
    content = content.replace(
        "[generate_radar_physics_figures.py](./generate_radar_physics_figures.py)",
        "`generate_radar_physics_figures.py`"
    )

    # Transform IEEE 300 DPI figure images (safely handles [0, 1] inside alt text) + inject paired animations for Fig 3 & Fig 4
    anim_after_figure = {
        "fig3_dual_branch_spec_vs_cvd.png": {
            "src": "media/canh_dsp_1_cvd_bat_bien_pha_thuc_te.mp4",
            "title": "Hoạt họa Minh họa Hình 3: Trượt Cửa sổ 2.56 s Chứng minh Nhánh 2 (CVD) Bất biến Pha",
            "meta": "1080p60 H.264 · 14.0 s · 1.09 MB · Dữ liệu thật Glasgow",
            "caption": "Quan sát trực tiếp: dù dịch cửa sổ thời gian sang trái/phải làm phổ Spectrogram dịch pha, phổ nhịp bước CVD (Nhánh 2) giữ nguyên đỉnh tần số sải bước."
        },
        "fig4_grid512_anatomy_real.png": {
            "src": "media/canh_dsp_2_luoi_16x16_sang_512d_thuc_te.mp4",
            "title": "Hoạt họa Minh họa Hình 4: Giải phẫu Ánh xạ Lưới 16×16 → Vector 512 Chiều [0, 1] Thật",
            "meta": "1080p60 H.264 · 18.0 s · 1.29 MB · Dual-Branch Grid512",
            "caption": "Trực quan hóa quá trình quét 256 ô Spec + 256 ô CVD bằng dịch bit phải (0 bộ chia FPGA) tách biệt vùng gia tốc Té ngã (192..255) và vùng nhịp bước Đi bộ (384..511)."
        }
    }

    def wrap_w4_figure(match):
        alt_text = match.group(1).strip()
        raw_url = match.group(2).strip()
        base_name = raw_url.split('/')[-1]
        img_url = f"images/w4/{base_name}"

        fig_card = f"""
<figure class="figure-plate">
  <img src="{img_url}" alt="{html.escape(alt_text, quote=True)}" loading="lazy" />
  <figcaption><strong>{html.escape(alt_text)}</strong> — <span>Đồ thị thực nghiệm chuẩn IEEE 300 DPI trên dữ liệu Glasgow (Nhấp ảnh để phóng to)</span></figcaption>
</figure>
"""
        anim = anim_after_figure.get(base_name)
        if anim:
            fig_card += f"""
<div class="inline-anim-card">
  <div class="inline-anim-header">
    <span class="inline-anim-title">▶ {html.escape(anim['title'])}</span>
    <span class="inline-anim-meta">{html.escape(anim['meta'])}</span>
  </div>
  <div class="inline-anim-viewport">
    <video controls playsinline preload="metadata">
      <source src="{anim['src']}" type="video/mp4" />
      Trình duyệt không hỗ trợ thẻ video HTML5.
    </video>
  </div>
  <div class="inline-anim-caption">{html.escape(anim['caption'])}</div>
</div>
"""
        return fig_card

    content = re.sub(r'!\[([^\n]+)\]\(([^)\s]+\.png)\)', wrap_w4_figure, content)

    # Ensure blank lines before Markdown tables and after headings when missing so python-markdown renders all tables cleanly
    lines = content.split('\n')
    fixed_lines = []
    for line in lines:
        s = line.strip()
        if fixed_lines:
            prev_s = fixed_lines[-1].strip()
            # Blank line before table header row
            if s.startswith('|') and prev_s != '' and not prev_s.startswith('|'):
                fixed_lines.append('')
            # Blank line before top-level/nested list following paragraph or heading
            is_list_start = bool(re.match(r'^([-*]|\d+\.)\s+', s)) and not line.startswith('  ')
            prev_is_para = (
                prev_s != ''
                and not prev_s.startswith('#')
                and not prev_s.startswith('>')
                and not prev_s.startswith('|')
                and not prev_s.startswith('---')
                and not prev_s.startswith('<')
                and not re.match(r'^([-*]|\d+\.)\s+', prev_s)
            )
            if is_list_start and prev_is_para:
                fixed_lines.append('')
        fixed_lines.append(line)

    return '\n'.join(fixed_lines)

def preprocess_week5_markdown(content, fname):
    # Rewrite relative ./figures/<asset> links (.drawio, .json, .svg) to images/w5/<asset>
    content = re.sub(
        r'(?<!!)\[([^\]]+)\]\(\./figures/([^)\s]+)\)',
        r'[\1](images/w5/\2)',
        content
    )

    # Normalize 3-space & 5-space nested sub-bullets / equations inside numbered lists to 4-space & 8-space so python-markdown keeps <ol> + nested <ul> continuous
    content = re.sub(r'(?m)^     ([-*]\s+)', r'        \1', content)
    content = re.sub(r'(?m)^   ([-*]\s+)', r'    \1', content)
    content = re.sub(r'(?m)^   (\$\$)', r'    \1', content)

    def wrap_w5_figure(match):
        raw_indent = match.group(1) or ''
        alt_text = match.group(2).strip()
        raw_url = match.group(3).strip()
        base_name = raw_url.split('/')[-1]
        img_url = f"images/w5/{base_name}"
        # Inside list items / nested sub-bullets, indent by 8 spaces so python-markdown embeds the figure cleanly inside the active sub-bullet without breaking <ol> numbering
        indent = (' ' * 8) if raw_indent else ''
        plate = (
            f'<figure class="figure-plate">'
            f'<img src="{img_url}" alt="{html.escape(alt_text, quote=True)}" loading="lazy" />'
            f'<figcaption><strong>{html.escape(alt_text)}</strong></figcaption>'
            f'</figure>'
        )
        return f"{indent}{plate}" if indent else f"\n{plate}\n"

    content = re.sub(r'(?m)^([ \t]*)!\[([^\n]+)\]\(([^)\s]+\.png)\)[ \t]*$', wrap_w5_figure, content)

    lines = content.split('\n')
    fixed_lines = []
    for line in lines:
        s = line.strip()
        if fixed_lines:
            prev_s = fixed_lines[-1].strip()
            if s.startswith('|') and prev_s != '' and not prev_s.startswith('|'):
                fixed_lines.append('')
            # Inside blockquotes (> ...), separate bullet lists and standalone display math so nl2br + sane_lists render clean <ul> and math blocks
            if s.startswith('>'):
                inner_s = re.sub(r'^>\s*', '', s)
                prev_inner = re.sub(r'^>\s*', '', prev_s) if prev_s.startswith('>') else ''
                if prev_s.startswith('>') and prev_inner != '':
                    if re.match(r'^[-*]\s+', inner_s) and not re.match(r'^[-*]\s+', prev_inner) and not prev_s.startswith('>   '):
                        fixed_lines.append('>')
                    elif inner_s.startswith('$$') and not prev_inner.startswith('$$'):
                        fixed_lines.append('>')
                    elif prev_inner.endswith('$$') and inner_s != '' and not inner_s.startswith('$$') and not re.match(r'^[-*]\s+', inner_s):
                        fixed_lines.append('>')
            is_list_start = bool(re.match(r'^([-*]|\d+\.)\s+', s)) and not line.startswith('  ')
            prev_is_para = (
                prev_s != ''
                and not prev_s.startswith('#')
                and not prev_s.startswith('>')
                and not prev_s.startswith('|')
                and not prev_s.startswith('---')
                and not prev_s.startswith('<')
                and not re.match(r'^([-*]|\d+\.)\s+', prev_s)
            )
            if is_list_start and prev_is_para:
                fixed_lines.append('')
        fixed_lines.append(line)

    return '\n'.join(fixed_lines)

def highlight_throughput_clk_columns(html_body):
    def process_table(m):
        table_html = m.group(0)
        thead_m = re.search(r'<thead>([\s\S]*?)</thead>', table_html)
        if not thead_m:
            return table_html
        ths = list(re.finditer(r'<th([^>]*)>([\s\S]*?)</th>', thead_m.group(1)))
        hl_indices = set()
        for idx, th_m in enumerate(ths):
            plain_th = re.sub(r'<[^>]+>', '', th_m.group(2))
            if 'Throughput_clk' in plain_th:
                hl_indices.add(idx)
        if not hl_indices:
            return table_html

        def add_col_class(tag_open_attrs):
            if 'class="' in tag_open_attrs:
                return re.sub(r'class="([^"]*)"', r'class="\1 col-throughput-clk"', tag_open_attrs, count=1)
            return f'{tag_open_attrs} class="col-throughput-clk"'

        def rebuild_row(row_m, cell_tag):
            row_inner = row_m.group(1)
            cell_idx = [-1]
            def repl_cell(cm):
                cell_idx[0] += 1
                attrs, inner = cm.group(1), cm.group(2)
                if cell_idx[0] in hl_indices:
                    attrs = add_col_class(attrs)
                return f'<{cell_tag}{attrs}>{inner}</{cell_tag}>'
            new_inner = re.sub(rf'<{cell_tag}([^>]*)>([\s\S]*?)</{cell_tag}>', repl_cell, row_inner)
            return f'<tr>{new_inner}</tr>'

        new_thead = re.sub(r'<tr>([\s\S]*?)</tr>', lambda rm: rebuild_row(rm, 'th'), thead_m.group(0))
        table_html = table_html[:thead_m.start()] + new_thead + table_html[thead_m.end():]
        tbody_m = re.search(r'<tbody>([\s\S]*?)</tbody>', table_html)
        if tbody_m:
            new_tbody = re.sub(r'<tr>([\s\S]*?)</tr>', lambda rm: rebuild_row(rm, 'td'), tbody_m.group(0))
            table_html = table_html[:tbody_m.start()] + new_tbody + table_html[tbody_m.end():]
        return table_html

    return re.sub(r'<table>[\s\S]*?</table>', process_table, html_body)

def process_file(fpath, fname, week_num=1):
    with open(fpath, encoding='utf-8') as fp:
        raw_content = fp.read().replace('\r\n', '\n')

    meta = TOPIC_META[fname]
    topic_id = meta["id"]

    if week_num == 2:
        raw_content = preprocess_week2_markdown(raw_content, fname)
    elif week_num == 3:
        raw_content = preprocess_week3_markdown(raw_content, fname)
    elif week_num == 4:
        raw_content = preprocess_week4_markdown(raw_content, fname)
    elif week_num == 5:
        raw_content = preprocess_week5_markdown(raw_content, fname)
    else:
        # Week 1: Diagram placeholders if configured
        raw_content = inject_placeholders_and_callouts(topic_id, raw_content)

    # Sanitize math
    raw_content = sanitize_latex(raw_content)

    # Extract TOC
    toc = extract_toc(raw_content, topic_id)

    # Protect fenced code blocks & <pre>...</pre> blocks temporarily so Verilog system tasks ($display, $urandom) inside code are never treated as math
    code_blocks = []
    def save_code_block(m):
        code_blocks.append(m.group(0))
        return f"CODEBLOCKPROTECTED{len(code_blocks)-1}END"

    protected_content = re.sub(r'```[\s\S]*?```|<pre>[\s\S]*?</pre>|<pre\s[^>]*>[\s\S]*?</pre>', save_code_block, raw_content)

    # Protect math blocks BEFORE callout parsing and markdown conversion
    math_blocks = []
    def save_math(m):
        math_blocks.append(m.group(0))
        return f"MATHBLOCKPROTECTED{len(math_blocks)-1}END"

    protected_content = re.sub(r'\$\$[\s\S]*?\$\$', save_math, protected_content)
    protected_content = re.sub(r'\$[^\$\n]+?\$', save_math, protected_content)

    # Restore fenced code blocks before callout & markdown parsing
    for idx, cb in enumerate(code_blocks):
        protected_content = protected_content.replace(f"CODEBLOCKPROTECTED{idx}END", cb)

    # Replace blockquote alerts ([!NOTE], [!TIP], [!IMPORTANT], [!WARNING], [!CAUTION])
    processed_content = re.sub(
        r'>\s*\[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION)\][^\n]*(?:\n[ \t]*>[^\n]*)*',
        callout_replacer,
        protected_content
    )

    # Convert to HTML
    md_converter.reset()
    html_body = md_converter.convert(processed_content)

    # Restore math blocks
    for idx, mb in enumerate(math_blocks):
        html_body = html_body.replace(f"MATHBLOCKPROTECTED{idx}END", mb)

    # Assign heading IDs based on TOC
    html_body = assign_heading_ids(html_body, toc)

    # Highlight Throughput_clk column across all engineering tables
    html_body = highlight_throughput_clk_columns(html_body)

    # Wrap tables in responsive div
    html_body = re.sub(r'(<table>.*?</table>)', r'<div class="table-responsive">\1</div>', html_body, flags=re.DOTALL)

    # Apply Direction B 4-Layer Editorial Hierarchy:
    # 1) Protect tables and existing <figure class="literature-quote"> blocks
    protected_blocks = []
    def _save_block(m):
        protected_blocks.append(m.group(0))
        return f"___DIRB_BLOCK_{len(protected_blocks)-1}___"

    html_body = re.sub(r'<table[\s\S]*?</table>|<figure class="literature-quote">[\s\S]*?</figure>', _save_block, html_body)

    # 2) Wrap standalone display equations (<p>$$...$$</p>) into numbered .equation-stage cards
    eq_counter = [0]
    def _wrap_eq_stage(m):
        eq_counter[0] += 1
        return (
            f'<div class="equation-stage">'
            f'<div class="equation-math">{m.group(1)}</div>'
            f'<span class="equation-num">Eq. ({eq_counter[0]})</span>'
            f'</div>'
        )
    html_body = re.sub(r'<p>\s*(\$\$[\s\S]*?\$\$)\s*</p>', _wrap_eq_stage, html_body)

    # 3) Wrap standard Markdown blockquotes: upright .core-takeaway-card for "Trọng tâm" summaries, .literature-quote for citations
    def _wrap_blockquote(m):
        inner_bq = m.group(1).strip()
        plain_head = re.sub(r'<[^>]+>', '', inner_bq[:160]).strip()
        if plain_head.startswith('Trọng tâm'):
            return f'<div class="core-takeaway-card">{inner_bq}</div>'
        return f'<figure class="literature-quote"><blockquote>{inner_bq}</blockquote></figure>'

    html_body = re.sub(
        r'<blockquote>\s*([\s\S]*?)\s*</blockquote>',
        _wrap_blockquote,
        html_body
    )

    # 4) Mark opening lead paragraph right after h1/h2 as .section-lead
    html_body = re.sub(r'(<h[12][^>]*>[\s\S]*?</h[12]>\s*)<p>', r'\1<p class="section-lead">', html_body)

    # Restore protected tables & custom literature-quote blocks
    for idx in range(len(protected_blocks) - 1, -1, -1):
        html_body = html_body.replace(f"___DIRB_BLOCK_{idx}___", protected_blocks[idx])

    return {
        "id": topic_id,
        "code": meta["code"],
        "menuTitle": meta["menuTitle"],
        "shortTitle": meta["shortTitle"],
        "category": meta["category"],
        "readTime": meta["readTime"],
        "icon": meta["icon"],
        "summary": meta["summary"],
        "toc": toc,
        "placeholders": DIAGRAM_CONFIG.get(topic_id, []),
        "htmlContent": html_body
    }

print("Processing Week 1 topics...")
week1_topics = []
for fname in files_order_w1:
    fpath = os.path.join(docs_dir_w1, fname)
    if os.path.exists(fpath):
        week1_topics.append(process_file(fpath, fname, week_num=1))

print(f"Processed {len(week1_topics)} topics for Week 1.")

print("Processing Week 2 topics...")
week2_topics = []
for fname in files_order_w2:
    fpath = os.path.join(docs_dir_w2, fname)
    if os.path.exists(fpath):
        week2_topics.append(process_file(fpath, fname, week_num=2))

print(f"Processed {len(week2_topics)} topics for Week 2.")

print("Processing Week 3 topics...")
week3_topics = []
for fname in files_order_w3:
    web_override = os.path.join(docs_dir_w3_web, fname)
    fpath = web_override if os.path.exists(web_override) else os.path.join(docs_dir_w3, fname)
    if os.path.exists(fpath):
        week3_topics.append(process_file(fpath, fname, week_num=3))
    else:
        print(f"WARNING: Missing Week 3 file: {fpath}")

print(f"Processed {len(week3_topics)} topics for Week 3.")

print("Processing Week 4 topics...")
week4_topics = []
for fname, base_dir in files_order_w4:
    fpath = os.path.join(base_dir, fname)
    if os.path.exists(fpath):
        week4_topics.append(process_file(fpath, fname, week_num=4))
    else:
        print(f"WARNING: Missing Week 4 file: {fpath}")

print(f"Processed {len(week4_topics)} topics for Week 4.")

week4_timeline = []
if os.path.exists(master_timeline_json):
    with open(master_timeline_json, encoding='utf-8') as tfp:
        mt_data = json.load(tfp)
        week4_timeline = mt_data.get("timeline", [])
print(f"Loaded Week 4 master timeline: {len(week4_timeline)} segments.")

print("Processing Week 5 topics...")
week5_topics = []
for fname, base_dir in files_order_w5:
    fpath = os.path.join(base_dir, fname)
    if os.path.exists(fpath):
        week5_topics.append(process_file(fpath, fname, week_num=5))
    else:
        print(f"WARNING: Missing Week 5 file: {fpath}")
print(f"Processed {len(week5_topics)} topics for Week 5.")

week5_t53_timeline = []
if os.path.exists(t53_manifest_json):
    with open(t53_manifest_json, encoding='utf-8') as t5fp:
        t5_data = json.load(t5fp)
        week5_t53_timeline = t5_data.get("segments", [])
print(f"Loaded Week 5 T5.3 video timeline: {len(week5_t53_timeline)} segments.")

print("Processing Week 6 topics...")
week6_topics = []
for fname, base_dir in files_order_w6:
    fpath = os.path.join(base_dir, fname)
    if os.path.exists(fpath):
        week6_topics.append(process_file(fpath, fname, week_num=6))
    else:
        print(f"WARNING: Missing Week 6 file: {fpath}")
print(f"Processed {len(week6_topics)} topics for Week 6.")

print("Processing Week 7 topics...")
week7_topics = []
for fname, base_dir in files_order_w7:
    fpath = os.path.join(base_dir, fname)
    if os.path.exists(fpath):
        week7_topics.append(process_file(fpath, fname, week_num=7))
    else:
        print(f"WARNING: Missing Week 7 file: {fpath}")
print(f"Processed {len(week7_topics)} topics for Week 7.")

weeks_data = [
    {
        "id": "tuan-01",
        "badge": "TUẦN 01",
        "tabTitle": "TUẦN 01: NỀN TẢNG THUẬT TOÁN & KIẾN TRÚC PHẦN CỨNG",
        "shortTitle": "Tuần 01: Nền tảng Thuật toán & Kiến trúc",
        "date": "10/10/2026 - 15/10/2026",
        "icon": "🧠",
        "summary": "7 báo cáo chuyên đề nền tảng: So sánh Deep Learning vs ImageHD, Chiến lược 4 pha Golden Model, Hiện thực hóa phần cứng FPGA ZCU104, Giải mã CNN & Lượng tử hóa INT8, Nghịch lý năng lượng & Bức tường bộ nhớ, Dải ngưỡng tương đồng & Xử lý dị biệt HDC, và So sánh BRAM FPGA vs SRAM ASIC Tape-out.",
        "kpis": [
            { "label": "Công suất thực tế", "value": "3.7 W", "sub": "Tiết kiệm 98.5% so với GPU", "color": "#0f766e" },
            { "label": "Độ trễ suy luận", "value": "<= 0.48 ms", "sub": "Thời gian thực thời khắc té ngã", "color": "#111827" },
            { "label": "Bộ nhớ BRAM khống chế", "value": "<= 126.6 KB", "sub": "Bounded Memory Top-M kMeans++", "color": "#9a3412" },
            { "label": "Tăng độ chính xác Acc", "value": "+0.0120", "sub": "Lượng tử hóa INT8 + HDC", "color": "#1d4ed8" }
        ],
        "topics": week1_topics
    },
    {
        "id": "tuan-02",
        "badge": "TUẦN 02",
        "tabTitle": "TUẦN 02: DỮ LIỆU THỰC TẾ, ĐỐI CHUẨN QUỐC TẾ & VI DOPPLER",
        "shortTitle": "Tuần 02: Dữ liệu Thực tế & Đối chuẩn Quốc tế",
        "date": "16/10/2026 - 21/10/2026",
        "icon": "📡",
        "summary": "5 báo cáo đột phá thực nghiệm: Mổ xẻ 1.752 file .dat radar Ancortek 5.8 GHz của ĐH Glasgow, giải mã độ chính xác 17%–27% của USC, nghịch lý sống còn trong bài toán té ngã (tấm khiên chống báo động giả), kế hoạch kiểm thử toàn diện Dataset_848, đối chuẩn 3 bên ĐH Glasgow 2022 vs USC 2024, và giải mã thuật toán phổ vi Doppler chuẩn hóa phần cứng INT8.",
        "kpis": [
            { "label": "Bộ dữ liệu chuẩn vàng", "value": "1.752 Files", "sub": "Dataset_848 Glasgow (106 người)", "color": "#111827" },
            { "label": "Phục hồi độ chính xác", "value": "> 92.0%", "sub": "Vượt trội mức 56.19% của Glasgow", "color": "#047857" },
            { "label": "Công suất DE10-Nano", "value": "< 2.5 W", "sub": "Tiết kiệm 32% so với ZCU104", "color": "#0f766e" },
            { "label": "Dung lượng phổ INT8", "value": "16 KB", "sub": "128x128 ma trận (giảm 37x bộ nhớ)", "color": "#9a3412" }
        ],
        "topics": week2_topics
    },
    {
        "id": "tuan-03",
        "badge": "TUẦN 03",
        "tabTitle": "TUẦN 03: ĐẶC TẢ, 7 MODULE RTL, TÍCH HỢP TOP_KMEANS & CO-SIMULATION GLASGOW",
        "shortTitle": "Tuần 03: Hoàn Thiện Khối K-Means Trên FPGA",
        "date": "08/11/2026 - 15/11/2026",
        "icon": "⚙️",
        "summary": "10 chuyên đề kỹ thuật hoàn chỉnh khép kín vòng đời thiết kế lõi Binary K-Means (D=10.000 bit, K=4 cụm, Bus 128-bit) trên DE10-Nano Cyclone V: Đặc tả V3.1, 7 Module RTL (sample_ram, centroid_ram, distance_engine, min_comparator, majority_accum_bank, majority_voter, kmeans_fsm), Tích hợp Top-Level top_kmeans.sv (lõi kmeans_core) đạt Fmax 60.74 MHz @ 100°C và Co-Simulation thực tế Radar Glasgow (24/24 Prototypes Bit-Exact, 81.25% Hybrid Acc trên 96 khung P57/P58).",
        "kpis": [
            { "label": "Tần số tối đa (Fmax)", "value": "60.74 MHz", "sub": "Cyclone V 100°C (57.92 MHz @ -40°C)", "color": "#111827" },
            { "label": "Tài nguyên BRAM M10K", "value": "187 Khối", "sub": "1.011.200 bits (34% Cyclone V)", "color": "#9a3412" },
            { "label": "Diện tích Silicon Logic", "value": "2.487 ALMs", "sub": "6% ALMs · 594 Regs (<1%) · 0 DSP", "color": "#0f766e" },
            { "label": "Kiểm chứng ModelSim", "value": "803 Tests + 38 Assert", "sub": "24/24 Co-Sim Bit-Exact · 0 Errors", "color": "#047857" }
        ],
        "topics": week3_topics
    },
    {
        "id": "tuan-04",
        "badge": "TUẦN 04",
        "tabTitle": "TUẦN 04: TÌM HIỂU VỀ VECTOR, MA TRẬN VÀ MÔ HÌNH AI TRUYỀN THỐNG",
        "shortTitle": "Tuần 04: Vector, Ma trận & Toàn tuyến DSP Grid512",
        "date": "25/11/2026 - 02/12/2026",
        "icon": "🎬",
        "summary": "2 gói học liệu trọng tâm Tuần 4: Video hoạt họa xuyên suốt toàn dự án 31 phân đoạn (09:04.05) với mục lục nhảy mốc tương tác, cùng Bản trình bày 5 chương giải mã toàn tuyến Xử lý Tín hiệu Radar FMCW 5.8 GHz → Vector 512 chiều [0, 1] (Dual-Branch Grid512), 5 đồ thị 300 DPI chuẩn IEEE và 2 clip mô phỏng thực nghiệm.",
        "kpis": [
            { "label": "Video xuyên suốt dự án", "value": "31 Phân đoạn", "sub": "09:04.05 (544.05 s) · Nhảy mốc tức thì", "color": "#1d4ed8" },
            { "label": "Biên phân tách 6 lớp", "value": "Margin Δ +19.1%", "sub": "Gấp 4.0× MobileNetV2 ONNX (+4.8%)", "color": "#047857" },
            { "label": "Khác biệt Đi bộ vs Ngã", "value": "22.7% Cosine", "sub": "MobileNetV2 GAP bị nhòa 75.6%", "color": "#0f766e" },
            { "label": "Bảo toàn DSP → HDC 10k", "value": "r = 0.927", "sub": "Grid 16×16 dịch bit · 0 bộ chia FPGA", "color": "#9a3412" }
        ],
        "topics": week4_topics
    },
    {
        "id": "tuan-05",
        "badge": "TUẦN 05",
        "tabTitle": "TUẦN 05: KIẾN TRÚC PHẦN CỨNG FPGA/ASIC — TASK T5.1 & TASK T5.3",
        "shortTitle": "Tuần 05: Bản chất Phần cứng, Tích chập CNN & FPGA",
        "date": "03/12/2026 - 08/12/2026",
        "icon": "🔬",
        "summary": "2 chuyên đề kiến trúc cốt lõi Tuần 5: Task T5.1 chuẩn hóa trực diện 0. f_clk vs. F_max · 1. Latency · 2. Throughput → Throughput_clk = P / II (mẫu/clk) · 3. PE nhân ma trận 4×4 INT8 (64 MAC, 4 sơ đồ mạch RTL) · 4. Area–Delay · 5. Công thức định cỡ PE; nối tiếp Task T5.3 với Video báo cáo 20:28 (1080p60 · 5 chương · 41 phân đoạn) giải phẫu Conv2D, DCU/PCU, Trọng số FP32 · INT8 · BNN (0 DSP), 2 phòng thí nghiệm tương tác và 4 câu hỏi trọng tâm nghiệm thu.",
        "kpis": [
            { "label": "Thông lượng thuần RTL", "value": "P / II mẫu/clk", "sub": "Pipeline 4 tầng: 1 mẫu/clk (3× @ 50 MHz)", "color": "#1d4ed8" },
            { "label": "Định cỡ PE 4×4 (64 MAC)", "value": "2 ≤ M ≤ 4", "sub": "4 sơ đồ RTL: Scalar · Dot-2 · 2×Scalar · Dot-4", "color": "#0f766e" },
            { "label": "Video Báo cáo T5.3 (1080p60)", "value": "20:28 · 41 Cảnh", "sub": "5 chương Conv2D · W · DCU/PCU · FPGA", "color": "#047857" },
            { "label": "Tách kênh ImageHD & BNN", "value": "Giảm 8–9× MAC", "sub": "DCU 3×3 + PCU 1×1 · 18-bit acc · 3 Row Buffer", "color": "#9a3412" }
        ],
        "topics": week5_topics
    },
    {
        "id": "tuan-06",
        "badge": "TUẦN 06",
        "tabTitle": "TUẦN 06: THIẾT KẾ KHỐI PE_MAC (4-DFF PPA) & MẢNG SYSTOLIC 2×2",
        "shortTitle": "Tuần 06: pe_mac RTL & Water-Pipe Visualizer",
        "date": "16/12/2026 - 20/12/2026",
        "icon": "🚰",
        "summary": "Thiết kế khối MAC có dấu tái sử dụng cao pe_mac V3 (4-DFF PPA: 49 FF/PE, tiết kiệm 40% FF so với V2, Latency = 1 clk, II = 1 clk không chu kỳ trống), tích hợp Mô hình Ống Nước Tương tác (1 PE 4-DFF & Mảng Systolic 2×2) đồng bộ WaveDrom Cycle 0..10, RTL SystemVerilog sạch 0 Errors/Warnings và kiểm chứng cocotb + NumPy.",
        "kpis": [
            { "label": "Kiến trúc V3 tối ưu PPA", "value": "4-DFF · 49 FF", "sub": "Tiết kiệm 40% FF/PE (81 → 49 FF)", "color": "#1d4ed8" },
            { "label": "Hiệu năng Pipeline RTL", "value": "Lat=1 · II=1", "sub": "Zero-bubble in_first · Hỗ trợ Stall", "color": "#0f766e" },
            { "label": "Biên dịch ModelSim ASE", "value": "0 Err / 0 Warn", "sub": "pe_mac.sv (INT8 signed → 32-bit acc)", "color": "#047857" },
            { "label": "Tái sử dụng Systolic 2×2", "value": "a_out · b_out", "sub": "A×B = [[19,22],[43,50]] · cocotb 3/3 PASS", "color": "#9a3412" }
        ],
        "topics": week6_topics
    },
    {
        "id": "tuan-07",
        "badge": "TUẦN 07",
        "tabTitle": "TUẦN 07: THIẾT KẾ & KIỂM CHỨNG PCU 1×1 & DCU 3×3 (IMAGEHD)",
        "shortTitle": "Tuần 07: PCU 1×1 & DCU 3×3 (ImageHD)",
        "date": "21/12/2026 - 28/12/2026",
        "icon": "🧩",
        "summary": "Báo cáo tổng hợp Tuần 07 — Thiết kế & kiểm chứng bit-exact PCU 1×1 (p=2, 8 PPE, 32 MAC/clk, 4 Bank M10K shared P0/P1) và DCU 3×3 (n=4, 4 DPE, 36 MAC/clk, Row Buffer 3-Bank Modulo-3 + Window Buffer 192 DFF + Bit Slicing 4×72b) cho 52 lớp MobileNetV2 (ImageHD FCCM 2026), kèm 10 sơ đồ Pin-Box/3D chuẩn hình học và video hoạt ảnh 3Blue1Brown 1080p60.",
        "kpis": [
            { "label": "Thông lượng đỉnh", "value": "68 MAC/clk", "sub": "PCU 32 MAC/clk + DCU 36 MAC/clk (p=2, m=4, n=4)", "color": "#1d4ed8" },
            { "label": "Kiểm chứng CIFAR-10", "value": "52,224 / 52,224", "sub": "PCU 36,864 + DCU 15,360 · 100% Bit-Exact", "color": "#047857" },
            { "label": "Hiệu suất pipeline", "value": "99.83% / 85.33%", "sub": "PCU 98.97–99.83% · DCU 85.33% (s=1)", "color": "#0f766e" },
            { "label": "Biên dịch ModelSim", "value": "0 Err / 0 Warn", "sub": "52 lớp MobileNetV2 · Weight Buf ≤ 4 KB", "color": "#9a3412" }
        ],
        "topics": week7_topics
    }
]

# Write to report_data.js
js_content = f"""// ==============================================================================
// KHO DỮ LIỆU BÁO CÁO TOÀN DIỆN NCKH: IMAGEHD TRÊN FPGA & ASIC TAPEOUT
// Tự động tổng hợp từ D:\\NCKH\\docs (Tuần 1, 2, 4, 5) và D:\\NCKH\\FPGA\\01_DOCS (Tuần 3)
// ==============================================================================

window.WEEKS_DATA = {json.dumps(weeks_data, ensure_ascii=False, indent=2)};

window.WEEK4_MASTER_TIMELINE = {json.dumps(week4_timeline, ensure_ascii=False, indent=2)};

window.WEEK5_T53_TIMELINE = {json.dumps(week5_t53_timeline, ensure_ascii=False, indent=2)};

// Backward compatibility: Default active topics (Week 5 by default or switched dynamically)
window.REPORT_DATABASE = window.WEEKS_DATA[4].topics;
var REPORT_DATABASE = window.REPORT_DATABASE;

window.GLOBAL_PROJECT_INFO = {{
  title: "BÁO CÁO KHOA HỌC TOÀN DIỆN: HỆ THỐNG IMAGEHD TRÊN FPGA",
  subtitle: "Học Liên Tục Trên Thiết Bị Biên (Continual Learning) Dựa Trên Cảm Biến Radar FMCW 5.8 GHz & Vi Mạch FPGA Cyclone V / Zynq UltraScale+",
  author: "Trương Công Việt Hoàng (Lead System Architect)",
  academicYear: "2026",
  targetConference: "Q1 Scientific Publication & ASIC Tape-out SkyWater 130nm",
  totalWeeks: 7,
  totalTopics: {len(week1_topics) + len(week2_topics) + len(week3_topics) + len(week4_topics) + len(week5_topics) + len(week6_topics) + len(week7_topics)}
}};
"""

with open(output_js, 'w', encoding='utf-8') as fp:
    fp.write(js_content)

print(f"Successfully generated {output_js} with 7 Weeks ({len(week1_topics)} + {len(week2_topics)} + {len(week3_topics)} + {len(week4_topics)} + {len(week5_topics)} + {len(week6_topics)} + {len(week7_topics)} topics)!")
