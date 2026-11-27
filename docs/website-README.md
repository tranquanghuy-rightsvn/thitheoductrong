# Thịt Heo Đức Trọng – bản HTML/CSS tĩnh

Chuyển từ https://thitheogiasi.com (tải ngày 27/11/2026).
HTML + CSS + JavaScript thuần. Không cần build, không dùng thư viện bên thứ ba.

## Mở trang

Cần chạy qua server tĩnh (link nội bộ trỏ tới thư mục, ví dụ `../dich-vu/`; mở thẳng file sẽ không vào được trang con):

    cd html && python3 -m http.server 8000

hoặc Live Server của VS Code (mở thư mục `html/` làm gốc).

## Địa chỉ trang (URL) và đưa lên host

Mỗi trang nằm trong thư mục riêng: `slug/index.html` (sản phẩm: `products/slug/index.html`), địa chỉ là `/slug/`. Link nội bộ là đường dẫn tương đối kết thúc bằng `/`. Host cần trả `index.html` của thư mục và chuyển `/slug` sang `/slug/` (nginx, Apache, Cloudflare Pages, GitHub Pages mặc định đã làm vậy).

Đưa lên toàn bộ thư mục `html/` (có thể bỏ `assets/data/`: trang không đọc file này). Tài liệu (file này, nguồn ảnh) nằm ở `docs/`, ngoài website.

## SEO

Tên miền: `https://thitheoductrong.vn`. Mỗi trang có khối `<!-- seo --> ... <!-- /seo -->` trong `<head>`: canonical, robots, geo (VN-35), Open Graph, Twitter, JSON-LD (`Store` nhắm 6 xã Đức Trọng, `BreadcrumbList`, `BlogPosting`, `Product`, `FAQPage`). Gốc site có `sitemap.xml`, `robots.txt`, `llms.txt`. `gio-hang`, `thanh-toan` để `noindex`. Thêm/sửa trang, giá hoặc tồn kho thì phải cập nhật khối SEO, sitemap và llms.txt tương ứng.

## Cấu trúc

    html/
    ├── index.html           trang chủ
    ├── <slug>/index.html    trang con, 21 bài viết, gio-hang, thanh-toan
    ├── products/<slug>/index.html  21 trang chi tiết
    ├── sitemap.xml, robots.txt, llms.txt
    └── assets/
        ├── data/products.json           bản sao công khai do scripts/build.py sinh (nguồn thật: data/products.json ở gốc repo)
        ├── css/
        │   ├── fonts.css                @font-face (font lưu sẵn trong máy)
        │   ├── components/carousel.css  carousel
        │   ├── home.css                 biến màu, khung chung, trang chủ
        │   └── pages.css                phần thân các trang con
        ├── js/
        ├── images/          home-temp/ là ảnh tạm, cần thay trước khi dùng thật
        └── fonts/

Giữ thứ tự CSS: carousel → home → pages.
Header, menu, footer được chép vào từng trang: sửa phải sửa đủ các trang, kể cả 2 khung `templates/product.html`, `templates/post.html`.

**Trang quản trị (CMS):** sản phẩm, tin tức, đơn hàng quản lý ở `https://thitheoductrong.vn/admin/`. Sản phẩm và tin tức nằm trong `data/`, `scripts/build.py` sinh lại trang chi tiết và các vùng danh sách (chạy tự động trên GitHub Actions). Quy tắc đầy đủ, file nào được sửa tay: xem `GAS.md`.
Các file CSS khác trong `assets/css/` thuộc giao diện cũ, hiện không trang nào nạp.

Các mục bên dưới được viết cho bản chuyển đổi ban đầu; phần nói về giao diện có thể đã cũ.

## Ảnh

Ảnh trong `assets/images/` dùng WebP (JPEG nén quality 80, giữ nguyên kích thước).
Riêng favicon vẫn là PNG. Ảnh JPEG/PNG gốc nằm ở `../images-original/`,
ngoài thư mục website, không cần đưa lên máy chủ.

## JavaScript (chỉ cho phần cần tương tác)

| File | Việc |
|---|---|
| `header.js` | Mở/đóng ô tìm kiếm, gợi ý trong 21 sản phẩm |
| `mobile-menu.js` | Menu ngăn kéo trên điện thoại |
| `carousel.js` | Banner, tin tức, đánh giá, sản phẩm liên quan |
| `lightbox.js` | Phóng to ảnh sản phẩm |
| `forms.js` | Kiểm tra dữ liệu form |
| `cart.js` | Giỏ hàng, trang thanh toán (giỏ và nội dung đơn do JS vẽ) |

Nội dung nằm sẵn trong HTML, trừ giỏ hàng và nội dung đơn do `cart.js` vẽ.

## Khác với trang gốc

- Trang Thanh toán gửi đơn về trang quản trị (`ORDER_API` trong `assets/js/cart.js`, xem `GAS.md` mục IV).
- Form đăng ký tư vấn / liên hệ **chưa gửi dữ liệu đi đâu**: người dùng chỉ thấy thông báo gọi hotline.
  Nối API trong `assets/js/forms.js`. Captcha đã bỏ vì cần máy chủ PHP gốc,
  nên khi nối API cần thêm biện pháp chống spam.
- Một số liên kết tin tức vẫn trỏ về thitheogiasi.com.
- Nút "Xem thêm" ở trang sản phẩm đã được thay bằng cách hiện sẵn đủ sản phẩm.
  Ở trang tin tức, nút này mở trang tin tức gốc.
- Tìm kiếm chỉ tìm trong 21 sản phẩm của `products.json`.
- Đã bỏ Google Analytics, jQuery cùng các plugin, hiệu ứng xuất hiện khi cuộn,
  hiệu ứng đếm số và một số thẻ meta (Open Graph, dữ liệu geo, canonical).
- Icon Font Awesome được thay bằng SVG tự vẽ; nút chia sẻ là liên kết thường.
- Thêm nút mở menu trên màn hình nhỏ (trang gốc có menu ngăn kéo nhưng không thấy nút mở).
- Bản đồ ở trang liên hệ / bảng giá vẫn là khung nhúng Google Maps, cần có mạng.
- Số lượt xem là số cố định tại thời điểm tải.
- `class` trong HTML phần lớn giữ theo CSS của trang gốc.

## Tên gọi tìm kiếm của sản phẩm

Mỗi sản phẩm có thêm tên gọi khác để tìm kiếm (không hiển thị), đặt trong thuộc tính `data-search`:
- 21 link gợi ý trong ô tìm kiếm ở header của **mọi trang** (`.search-autocomplete > a`);
- 21 thẻ sản phẩm ở trang chủ (`#prod-grid > li.prod`).

Ví dụ Ba chỉ có sườn: `thịt ba chỉ, ba rọi, thịt ba rọi, ...`. Tìm kiếm không phân biệt dấu, hoa thường; gõ nhiều từ thì phải khớp đủ các từ. Tên gọi khác sửa trong trang quản trị (ô "Tên gọi khác để tìm kiếm"), build tự cập nhật mọi trang. Tránh đưa vào tên gọi những từ làm sản phẩm ra sai kết quả (vd "không xương" khiến gõ "xương" ra cả ba chỉ).
