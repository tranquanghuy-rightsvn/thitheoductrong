# AGENTS.md – Hướng dẫn thiết kế "Thịt Heo Đức Trọng"

## 0. Nguồn và mức độ tin cậy

- Nguồn thiết kế: `design.jpg` (1199 × 1312 px). Ảnh chỉ có **trang chủ, bản desktop**.
- Khi làm giao diện, mở `design.jpg` để đối chiếu. Nếu tài liệu này lệch với ảnh, ảnh đúng.
- Nhãn dùng trong tài liệu:
  - **[Đo]**: lấy từ pixel của ảnh. Sai số khoảng ±2px; màu có thể lệch nhẹ do nén JPEG.
  - **[Ước lượng]**: đọc bằng mắt.
  - **[Đề xuất]**: ảnh không thể hiện. Cần chủ dự án duyệt.
- Mọi px tính theo ảnh rộng 1199px. Chưa biết tỉ lệ của ảnh so với CSS px thật.

## 1. Hiện trạng mã nguồn

`html/` là web tĩnh HTML/CSS/JS thuần (xem `html/README.md`). **Cả 45 trang đã dùng giao diện theo thiết kế này.**

| Hạng mục | Quy ước |
|---|---|
| CSS | Mọi trang: `fonts.css`, `components/carousel.css`, `home.css` (biến màu, khung chung, thẻ, nút). 44 trang con nạp thêm `pages.css` |
| JS | `header.js` (gợi ý tìm kiếm), `product-filter.js` (lọc sản phẩm ở trang chủ), `mobile-menu.js`, `carousel.js`, `forms.js`, `cart.js` (giỏ hàng, thanh toán); trang sản phẩm thêm `lightbox.js` |
| Khung chung | Header, menu, footer, bộ icon SVG được **chép vào từng trang** (không có bước build). Sửa khung phải sửa đủ 45 trang |
| Menu | Mục cấp 1 giữ theo web cũ, **đã bỏ mục "Danh mục sản phẩm" (chủ dự án yêu cầu 27/11/2026)** (xem 6.2). Mục đang chọn: `class="is-active" aria-current="page"` |
| Trang chủ | Hero → Cam kết → **Sản phẩm (đủ 21 sản phẩm, `#san-pham`)** (chủ dự án yêu cầu 27/11/2026: bỏ mục Danh mục sản phẩm và Sản phẩm bán chạy, thay bằng toàn bộ sản phẩm để khách mua; nút "Mua ngay" trỏ về `#san-pham`; thẻ chép từ `san-pham.html`, đổi sản phẩm phải sửa cả hai; có ô "Tìm nhanh" lọc theo tên khi gõ, không phân biệt dấu: `product-filter.js`, chỉ nạp ở trang chủ) → Tin tức mới → Câu hỏi thường gặp → mục 7 → footer |
| Sản phẩm | **Theo yêu cầu chủ dự án (27/11/2026)**: sản phẩm và danh mục lấy từ `html/assets/data/products.json` (21 sản phẩm, 7 danh mục, giá bán lẻ theo kg). Sản phẩm cũ đã bỏ. HTML viết sẵn, **không tự đọc JSON**: đổi JSON phải sửa cả HTML và danh sách trong `header.js` |
| Tên website | **Chủ dự án yêu cầu (27/11/2026):** mọi trang chỉ dùng tên "Thịt Heo Đức Trọng". Đã gỡ pháp nhân, ĐKDN, ISO, email, địa chỉ, bản đồ, cam kết VAT/giao từ 10kg và ưu đãi sỉ 20kg của đơn vị cũ; đã gỡ mục Đánh giá (lời khen đơn vị cũ). Chỉ thêm lại khi có thông tin, đánh giá thật. Bản trước khi đổi: `backup/truoc-doi-ten-2026-11-27/`. **Còn lại:** 21 ảnh tin tức/bài viết in watermark tên miền, logo, số điện thoại cũ |
| Ảnh sản phẩm | `assets/images/products/`: ảnh minh họa giấy phép CC, **không phải hàng thật**. Theo yêu cầu chủ dự án, đã xóa trang `nguon-anh.html` và mọi chữ "Nguồn ảnh" trên web. Thông tin tác giả, giấy phép còn trong `assets/images/products/CREDITS.md`. **Rủi ro:** giấy phép CC BY, CC BY-SA yêu cầu ghi nguồn khi hiển thị; trước khi đưa lên web thật phải thay bằng ảnh của cửa hàng. 10 ảnh có `illustrative: true` trong JSON chưa khớp hẳn sản phẩm |
| Bài viết | Chỉ có 1 trang bài viết cục bộ: `thit-heo-pha-loc-la-gi-vi-sao-nha-hang-nen-chon-thit-pha-loc.html` (chép từ thitheogiasi.com, ảnh ở `assets/images/bai-viet/`, có `canonical` về bản gốc). **Theo yêu cầu chủ dự án, mọi thẻ bài viết đều trỏ về trang này** |
| URL, deploy | **Chủ dự án yêu cầu:** deploy Vercel từ `html/`, địa chỉ trên Vercel không có `.html`, local vẫn chạy bình thường (Live Server, mở trực tiếp). Cách làm: `vercel.json` bật `cleanUrls`; link trong mã **giữ `.html`** (trang chủ là `index.html`). Không bỏ `.html` khỏi link. Cách deploy: `html/README.md` |
| Footer hỗ trợ, chính sách | **Chủ dự án yêu cầu (theo ảnh gửi):** 2 cột, 7 trang: `cau-hoi-thuong-gap`, `huong-dan-dat-hang`, `hop-tac-ban-hang`, `chinh-sach-bao-hanh`, `chinh-sach-giao-hang`, `huong-dan-mua-hang-qua-website`, `doi-tac-hop-tac-ban-hang`. Footer chỉ ghi "© 2026 Thịt Heo Đức Trọng" (chủ dự án yêu cầu bỏ "All rights reserved" và link "Nguồn ảnh"). Đổi trả, phí giao, giá sỉ, hoa hồng **chưa có**, đang ghi "đang được cập nhật": không tự đặt ra. FAQ có ở `index`, `dich-vu` và trang riêng: sửa phải sửa đủ |
| Hotline | `0986 380 170` |
| Địa chỉ, giờ mở cửa | **Chủ dự án cung cấp:** "Tổ 9 Thôn An Ninh, Hiệp Thạnh, Lâm Đồng"; "5:00 - 19:00 hằng ngày". Có ở footer mọi trang và khối liên hệ (Liên hệ, Giới thiệu, Bảng giá, bài viết). Email: chưa có. `design.jpg` còn in số mẫu cũ |
| Footer | Không chuyển pháp nhân, ĐKDN, ISO, logo Bộ Công Thương, email, mạng xã hội, bản đồ của Phước An sang thương hiệu mới |
| Ảnh khung/trang chủ | `assets/images/home-temp/` là **ảnh tạm cắt từ `design.jpg`** (ngoại lệ của mục 8 cho bản xem trước). Phải thay trước khi đưa lên web thật |
| Giỏ hàng, thanh toán | `gio-hang.html`, `thanh-toan.html`, `cart.js`. Giỏ lưu trong `localStorage`; bước 0,5 kg, không vượt tồn kho. `cart.js` có danh sách chép từ `products.json` (tên, giá, tồn kho): đổi JSON phải sửa cả file này. **Chưa có máy chủ nhận đơn:** trang thanh toán chỉ tạo nội dung đơn để sao chép và gọi hotline, không báo đặt hàng thành công. Phương thức: tiền mặt khi nhận, chuyển khoản QR (chủ dự án yêu cầu). Cấu hình QR ở hằng `QR` trong `cart.js`, **đang dùng dữ liệu demo** (chủ dự án yêu cầu): `qr-demo.svg` không mã hóa dữ liệu, có chữ DEMO. Trước khi đưa lên web thật phải thay bằng tài khoản thật và đặt `demo: false`, hoặc để trống 4 giá trị. Web không tự xác nhận đã nhận tiền. Chưa có cổng thanh toán, phí giao hàng. **Theo yêu cầu chủ dự án:** địa chỉ nhận hàng cố định "Tỉnh Lâm Đồng - huyện Đức Trọng" (ô `#area`, bị khóa); khách nhập số nhà, đường, thôn, xã ở ô riêng |
| Form | Chưa có máy chủ nhận form |

- Bản trước khi đổi: `backup/index-phuoc-an.html`, `backup/pages/` (ngoài thư mục website; mở trực tiếp sẽ không có CSS/ảnh).
- `forms.js` đọc hotline từ `data-hotline` trên form.
- Không đổi thương hiệu, nội dung, giá ngoài phạm vi được giao.
- Giữ thứ tự thẻ `<link>`: `carousel.css` → `home.css` → `pages.css`.
- Không thêm framework, bước build hay thư viện bên thứ ba nếu chưa được yêu cầu.

## 2. Phong cách thiết kế

**Thương mại điện tử thực phẩm tươi sống của địa phương: sạch, sáng, đáng tin, bán hàng trực tiếp.**

- **Phẳng, hiện đại:** nền trắng, thẻ bo góc, viền rất nhạt, gần như không đổ bóng.
- **Ảnh là chính:** ảnh chụp thịt chân thực, ánh sáng mềm. Giao diện tối giản để thịt nổi bật.
- **Đỏ đô** là màu thương hiệu: logo, menu, tiêu đề, giá, nút phụ.
- **Xanh lá** là màu "an toàn / hành động chính": dấu tích, icon cam kết, nút "Mua ngay", lá ở logo.
- **Chất địa phương:** ảnh đồi núi, nhà kính, cây thông, bảng gỗ "Đức Trọng Lâm Đồng".
- **Chuyển nền mềm:** hero và dải cuối trang phủ lớp mờ sáng từ trái sang, để chữ nằm trên ảnh vẫn dễ đọc.
- **Niềm tin lặp lại:** nguồn gốc, kiểm dịch, giao nhanh, hotline được nhấn nhiều lần.

Tránh: dark mode, glassmorphism, gradient neon, bóng đậm, hiệu ứng cầu kỳ, thêm màu nhấn mới.

## 3. Màu sắc

| Token | Mã | Dùng cho | Nguồn |
|---|---|---|---|
| `--c-primary` | `#932427` | Nền thanh menu | [Đo] |
| `--c-primary-active` | `#983635` | Nền mục menu đang chọn ("Trang chủ") | [Đo] |
| `--c-heading` | `#7E151C` | Tiêu đề mục | [Đo] |
| `--c-brand-dark` | `#6F1417` | Logo, tiêu đề dải cuối | [Đo] |
| `--c-hero-title` | `#931921` | H1 dòng 1 | [Đo] |
| `--c-hero-subtitle` | `#621918` | H1 dòng 2 | [Đo] |
| `--c-price` | `#B11A2D` | Giá bán, viền/chữ nút "Thêm vào giỏ" (viền nhìn nhạt hơn) | [Đo] giá; [Ước lượng] nút |
| `--c-badge` | `#E6031B` | Huy hiệu `%` | [Đo] |
| `--c-green` | `#2F7317` | Nút "Mua ngay" (có chuyển sắc xanh rất nhẹ) | [Đo] |
| `--c-green-icon` | `#35781F` | Dấu tích, icon cam kết | [Ước lượng] từ mẫu pixel `#32811D`, `#396E2F` |
| `--c-text` | `#0E0E0E` | Chữ nội dung, tên sản phẩm | [Đo] |
| `--c-bg` | `#FEFEFE` | Nền trang, header | [Đo] |
| `--c-bg-soft` | `#FAFAFA` | Dải cam kết | [Đo] |
| `--c-bg-pink` | `#FCF1F0` | Thẻ danh mục | [Đo] |
| `--c-bg-card` | `#FBFAF8` | Thân thẻ sản phẩm | [Đo] |
| `--c-bg-image` | `#F7F6F4` | Vùng ảnh sản phẩm | [Đo] |
| `--c-bg-hero` | `#F5ECEC` | Mảng sáng bên trái hero | [Đo] |
| `--c-border` | `#E5E5E5` | Viền, đường chia dọc | [Ước lượng] |

Tương phản đã tính: chữ trắng trên `#932427` = 8.33:1, trên `#2F7317` = 5.86:1; tiêu đề `#7C151B` trên nền `#FEFEFE` = 10.52:1. Cả ba đạt WCAG AA cho chữ thường.

## 4. Typography

- Sans-serif hiện đại, nét tròn vừa, dấu tiếng Việt rõ. [Ước lượng]
- **Tên font chính xác: chưa xác định được.** Mới chỉ nhìn ảnh, chưa so khớp bằng cách render thử.
- **[Đề xuất]** Dùng Roboto có sẵn trong `html/assets/fonts/` (có subset tiếng Việt; weight thường 300/400/500/700/900, nghiêng 400). Nếu cần giống hơn, so thử với Be Vietnam Pro trước khi đổi.
- Trong các file Roboto không có weight 600. Dùng 500 hoặc 700.

Cỡ chữ **[Ước lượng]**:

| Thành phần | Cỡ / weight | Ghi chú |
|---|---|---|
| Tên thương hiệu | 26px / 700 | 2 dòng, line-height sát |
| H1 hero, dòng 1 | 42px / 700 | `--c-hero-title` |
| H1 hero, dòng 2 | 38px / 700 | `--c-hero-subtitle` |
| H2 tiêu đề mục | 28px / 700 | Canh trái, không gạch chân |
| Gạch đầu dòng hero | 18px / 400 | |
| Menu | 16px / 500 | Chữ trắng |
| Nút "Mua ngay" | 18px / 700 | |
| Dải cam kết | 15px / 700 + 14px / 400 | Tiêu đề + mô tả |
| Tên danh mục | 17px / 500–700 | Canh giữa |
| Tên sản phẩm | 16px / 700 | Canh trái |
| Giá | 18px / 700 | Dạng `165.000 đ/kg` |
| Nút thẻ sản phẩm | 14px / 500 | |
| Hotline | 14px nhãn, 17px / 700 số | |
| Tiêu đề dải cuối | 30px + 24px / 700 | |
| Mô tả dải cuối | 18px / 400 *italic* | Đoạn nghiêng duy nhất trong thiết kế |

Tiêu đề mục chỉ viết hoa chữ đầu câu ("Danh mục sản phẩm"), **không viết IN HOA toàn bộ**. H1 hero và tên thương hiệu viết hoa chữ đầu mỗi từ.

## 5. Bố cục tổng thể

| # | Section | y (px) | Cao | Nền |
|---|---|---|---|---|
| 1 | Header | 0–74 | 74 | Trắng |
| 2 | Thanh menu | 74–118 | 44 | Đỏ đô, tràn viền |
| 3 | Hero banner | 118–464 | 346 | Ảnh, tràn viền |
| 4 | Dải cam kết | 464–546 | 82 | Xám rất nhạt, tràn viền |
| 5 | Danh mục sản phẩm | 546 – khoảng 791 | khoảng 245 | Trắng |
| 6 | Sản phẩm bán chạy | khoảng 791–1143 | khoảng 352 | Trắng |
| 7 | Dải thương hiệu địa phương | 1143–1312 | 169 | Ảnh phong cảnh, tràn viền |

Section 5 và 6 cùng nền trắng. Ranh giới giữa chúng là khoảng cách ước lượng.

**Hai trục canh lề [Đo]:**
- Trục trên (header, menu, hero): khoảng x = 71 → 1141, rộng khoảng 1070px.
- Trục dưới (section 5, 6): x = 46 → 1165, rộng khoảng 1119px.
- Dải cam kết (x ≈ 77 → 1124) và dải cuối (x ≈ 55) có lề trong riêng.
- Mặc định làm đúng theo ảnh. Muốn gộp thành một container thì hỏi chủ dự án trước.

## 6. Chi tiết từng section

### 6.1 Header
Một hàng, 4 cụm, canh giữa theo chiều dọc.
1. **Logo:** hình con heo nét viền đỏ đô, có chiếc lá xanh ở dưới; chữ "Thịt Heo / Đức Trọng" bên phải.
2. **Ô tìm kiếm:** x 373–777 (khoảng 404 × 34px), viền xám, bo khoảng 6–8px. Placeholder: `Tìm sản phẩm: thịt ba chỉ, sườn, nạc...`. Nút kính lúp nằm trong ô, ngăn bằng đường dọc.
3. **Hotline:** icon điện thoại đỏ; "Hotline đặt hàng" / **0986 380 170**.
4. **Giỏ hàng:** đường chia dọc mảnh phía trước; icon giỏ; "Giỏ hàng" / **(0)**.

### 6.2 Thanh menu

> **Ghim khi cuộn (chủ dự án yêu cầu):** từ 992px ghim cả header và thanh menu (74 + 44px); dưới 992px ghim header (menu là ngăn kéo). Không thêm bóng đổ.

> **Quy định hiện hành (chủ dự án yêu cầu):** chỉ lấy kiểu dáng của thiết kế. Không tự thêm, bớt, đổi tên hay đổi thứ tự mục cấp 1:
> icon Trang chủ · Giới thiệu · Dịch vụ · Bảng giá · Tin tức · Liên Hệ.
> Mục "Danh mục sản phẩm" và menu con đã bỏ khỏi menu (cả thanh menu desktop và ngăn kéo mobile) theo yêu cầu chủ dự án ngày 27/11/2026. Trang `san-pham.html`, `danh-muc-*.html` vẫn còn.
> Hiển thị mục cấp 1 viết hoa chữ đầu mỗi từ như web cũ. "Dịch vụ" và "Tin tức" không có menu con nên không hiện mũi tên (yêu cầu chủ dự án). Các mục giãn đều trên thanh.

Phần dưới chỉ mô tả những gì có trong `design.jpg`, dùng để tham khảo kiểu dáng:

`Trang chủ` (icon nhà, đang chọn) · `Sản phẩm` (mũi tên xổ xuống) · `Thịt heo tươi` · `Combo tiết kiệm` · `Giới thiệu` · `Tin tức` · `Liên hệ`

- Các mục xếp từ trái, giãn rộng; còn khoảng trống bên phải.
- Mục đang chọn là khối chữ nhật nền sáng hơn một chút, cao bằng thanh menu (x khoảng 71–196).
- Nội dung dropdown không có trong ảnh.

### 6.3 Hero banner
- Ảnh: ba chỉ, nạc, sườn, đùi trên thớt gỗ; xà lách, cà chua, ngò, tỏi, tiêu. Thịt nằm ở khoảng 55–60% bên phải.
- Nửa trái phủ gradient sáng, mờ dần sang phải.
- Nội dung canh trái, từ x ≈ 76:
  - H1: **Thịt Heo Tươi Ngon** / **Tại Đức Trọng – Lâm Đồng** (dòng 2 được phép lấn vào ảnh).
  - 3 dòng có icon tròn xanh dấu tích trắng, cách nhau khoảng 30px:
    - Heo khỏe – Thịt sạch – An toàn
    - Nguồn gốc rõ ràng, kiểm dịch đầy đủ
    - Giao hàng nhanh tại Đức Trọng và khu vực lân cận
  - Nút **Mua ngay ›**: khoảng 170 × 42px, dạng viên thuốc, nền xanh, chữ trắng.
- Ảnh không có mũi tên hay chấm slider. Mặc định là **banner tĩnh**.

### 6.4 Dải cam kết (4 cột)
Mỗi cột: icon nét xanh lá (khoảng 40px) bên trái, 2 dòng chữ bên phải. Giữa các cột có đường dọc mảnh. Không có thẻ bao ngoài.

| Icon | Tiêu đề | Mô tả |
|---|---|---|
| Khiên có dấu tích | Thịt tươi mỗi ngày | Đảm bảo chất lượng |
| Chiếc lá | An toàn, rõ nguồn gốc | Có kiểm dịch |
| Xe tải chạy nhanh | Giao hàng nhanh | Tại Đức Trọng và lân cận |
| Tai nghe hỗ trợ | Hỗ trợ đặt hàng | 0986 380 170 |

### 6.5 Danh mục sản phẩm
> **Hiện hành:** mô tả dưới đây là theo ảnh thiết kế. Nội dung thật lấy từ `products.json` theo yêu cầu chủ dự án; trang chủ có **7 cột** (7 danh mục), 768–1179px 4 cột, ảnh phủ kín khung, **không có huy hiệu `%`** vì không còn thẻ Combo.

- H2 canh trái. **Không có** link "Xem tất cả".
- Lưới **6 cột bằng nhau**, gap khoảng 12px. Mỗi thẻ khoảng 180 × 148px.
- Thẻ: nền hồng rất nhạt, bo khoảng 8–10px; ảnh sản phẩm ở trên, tên canh giữa ở dưới. Không có nút, không có giá.
- Thứ tự: Thịt ba chỉ · Thịt nạc · Sườn heo · Giò heo · Nội tạng heo · Combo tiết kiệm.
- Thẻ "Combo tiết kiệm" có **huy hiệu đỏ `%` mép răng cưa** ở góc trên phải. [Đo] huy hiệu nằm **trong** thẻ, sát mép trên (cách khoảng 2px), không nhô ra ngoài.

### 6.6 Sản phẩm bán chạy
> **Đã thay bằng mục "Sản phẩm" hiện đủ 21 sản phẩm, vẫn kiểu thẻ và lưới 5 cột này, không có "Xem tất cả" (chủ dự án yêu cầu 27/11/2026).** Mục 6.5 Danh mục sản phẩm cũng đã bỏ khỏi trang chủ.
> **Hiện hành:** mô tả dưới đây là theo ảnh thiết kế. Nội dung thật lấy từ `products.json` theo yêu cầu chủ dự án; vẫn 5 cột. JSON không có cờ "bán chạy": đang tạm chọn Ba chỉ có sườn, Nạc vai, Chân giò trước, Tim heo, Gan heo (chờ chủ dự án duyệt). Hàng hết có nút "Hết hàng" bị khóa; giá 0 hiện "Liên hệ".

- Một hàng tiêu đề: H2 bên trái, link **Xem tất cả ›** (đỏ đô) bên phải.
- Lưới **5 cột bằng nhau** (không phải 6), gap khoảng 13px. Mỗi thẻ khoảng 218 × 251px.
- Cấu trúc thẻ từ trên xuống:
  1. Ảnh trên nền xám rất nhạt (cao khoảng 134px).
  2. Tên sản phẩm, canh trái, lề trong khoảng 15px.
  3. Giá đỏ, đậm.
  4. Nút **Thêm vào giỏ**: viền đỏ, nền trắng, dạng viên thuốc, icon giỏ + chữ, khoảng 176 × 32px, canh giữa.
- Thẻ có viền rất nhạt, bo khoảng 8px.

| Tên | Giá |
|---|---|
| Thịt ba chỉ heo | 165.000 đ/kg |
| Thịt nạc dăm heo | 170.000 đ/kg |
| Sườn non heo | 185.000 đ/kg |
| Giò heo | 120.000 đ/kg |
| Gan heo | 90.000 đ/kg |

Ảnh "Thịt ba chỉ heo" lót lá xà lách; 4 ảnh còn lại chỉ có sản phẩm.

### 6.7 Dải thương hiệu địa phương
- Nền: đồi núi, nhà kính, ruộng, cây thông; bên phải có bảng gỗ "Đức Trọng / Lâm Đồng".
- Bên trái phủ gradient trắng:
  - Icon ghim vị trí lớn màu đỏ đô.
  - **Thịt Heo Đức Trọng** / **Đức Trọng, Lâm Đồng**
  - *Mang đến nguồn thịt heo tươi, an toàn cho mọi gia đình tại Đức Trọng và khu vực lân cận.* (2 dòng, nghiêng)
- Không có nút.
- Đây là banner thương hiệu, **không phải footer đầy đủ**. Ảnh kết thúc tại đây.

## 7. Thành phần dùng lại

| Thành phần | Quy tắc |
|---|---|
| Nút chính | Nền xanh, chữ trắng, viên thuốc, có `›` |
| Nút phụ | Viền đỏ, chữ đỏ, nền trắng, viên thuốc, icon trái |
| Link "xem thêm" | Chữ đỏ đô + `›`, canh phải hàng tiêu đề |
| Tiêu đề mục | Đỏ đô, đậm, canh trái |
| Thẻ danh mục | Nền hồng nhạt, chữ canh giữa |
| Thẻ sản phẩm | Nền trắng ngà, viền nhạt, chữ canh trái |
| Icon | Nét hoặc khối đơn sắc; dùng SVG, không dùng emoji |

Bo góc [Ước lượng]: ô tìm kiếm khoảng 6–8px, thẻ khoảng 8–10px, nút tròn hoàn toàn (`999px`).

## 8. Ảnh và tài nguyên

- Chưa thấy trong dự án file thiết kế gốc, logo hay icon riêng của thiết kế này.
- Không cắt từ `design.jpg` để dùng trên web thật (độ phân giải thấp, chữ dính vào nền). Cần xin ảnh gốc.
- Dùng ảnh tạm thì ghi rõ là ảnh tạm.
- Chữ trong hero và dải cuối phải là **text HTML**, không nướng vào ảnh. Ngoại lệ: chữ trên bảng gỗ.
- Ảnh web dùng WebP, theo quy ước trong `html/README.md`.

## 9. Phần ảnh không thể hiện – [Đề xuất]

Cần chủ dự án duyệt trước khi coi là yêu cầu.

- **Responsive:**

| Chiều rộng | Danh mục | Sản phẩm | Cam kết | Header / menu |
|---|---|---|---|---|
| ≥ 1200px | 6 cột | 5 cột | 4 cột | Như thiết kế |
| 768–1199px | 3 cột | 3 cột | 2 cột | Thu gọn khoảng cách, menu ngăn kéo nếu chật |
| < 768px | 2 cột | 2 cột | 1 cột | Logo + giỏ, tìm kiếm xuống dòng, menu ngăn kéo |

- **Đã làm trên điện thoại:** bảng giá thu gọn đủ cột; trang Sản phẩm xếp thẻ danh mục 2 cột; sản phẩm liên quan 2 thẻ dưới 600px; nới vùng chạm dưới 992px; thu logo dưới 360px.
- **Hover / focus:** nút xanh đậm hơn; nút viền chuyển nền đỏ chữ trắng; thẻ đổi viền nhẹ; focus nhìn thấy rõ.
- **Chưa có thiết kế:** footer đầy đủ, dropdown "Sản phẩm", giỏ hàng, thanh toán, trang con, trạng thái hết hàng / đang tải / lỗi.
- **Cần xác nhận nội dung:** số hotline do chủ dự án cung cấp; giá và cam kết "kiểm dịch" phải được chủ dự án xác nhận trước khi đưa lên web thật.

## 10. Checklist đối chiếu trước khi báo xong

Chụp trang ở viewport rộng 1199px, đặt cạnh `design.jpg`, so từng mục. Sửa xong thì chụp và so lại cho đến khi đạt hết. Mục nào chưa kiểm tra được thì nói rõ.

- [ ] Đủ 7 section, đúng thứ tự, chiều cao gần mục 5 (trang chủ có thêm Tin tức và Câu hỏi thường gặp giữa mục 6 và 7, xem mục 1)
- [ ] Thanh menu, hero, dải cam kết và dải cuối tràn viền
- [ ] Đúng hai trục canh lề
- [ ] Danh sách menu đúng quy định ở 6.2 (không theo menu trong ảnh)
- [ ] Màu lấy từ token mục 3, không thêm màu mới
- [ ] "Mua ngay" màu xanh đặc; "Thêm vào giỏ" là nút viền đỏ
- [ ] Danh mục 7 cột, sản phẩm 5 cột
- [ ] "Xem tất cả" chỉ có ở mục sản phẩm bán chạy
- [ ] Tên, giá, tình trạng sản phẩm khớp `products.json`
- [ ] Nội dung tiếng Việt đúng từng chữ, đúng dấu, đúng dấu gạch `–`
- [ ] Tiêu đề mục không bị IN HOA
- [ ] Không có slider, bóng đậm hay hiệu ứng ngoài thiết kế
- [ ] Mobile 375px không cuộn ngang

## 11. Nhật ký kiểm tra `design.jpg`

| Lượt | Cách làm | Kết quả |
|---|---|---|
| 1 | Xem toàn ảnh | Bố cục và phong cách chung |
| 2 | Cắt và phóng to 6 vùng | Đọc nội dung chữ, icon, huy hiệu, đường chia |
| 3 | Lấy màu pixel, dò mép ngang | Bảng màu và ranh giới các section |
| 4 | Vẽ khung đo đè lên ảnh, phóng to góc bo, tính tương phản | Khung thẻ khớp khi nhìn đối chiếu; phát hiện hai trục canh lề |
| 5 | Đo lại màu đỏ của giá, H1, menu, huy hiệu | Chỉnh màu giá về `#B11A2D` |
| 6 | Đo ngược huy hiệu, nút "Mua ngay", mục menu đang chọn, nút "Thêm vào giỏ"; dò một số chuỗi chữ và giá trong file | Nút và mục menu khớp (lệch 1–2px). Sửa mô tả vị trí huy hiệu `%` (không nhô ra ngoài thẻ) |

Các lượt này do cùng một agent thực hiện trên cùng một ảnh. Chúng giảm lỗi đọc và đo, nhưng không thay được file thiết kế gốc. Font và cỡ chữ vẫn chưa được xác nhận.
