# GAS.md — Guideline trang quản trị Thịt Heo Đức Trọng (thitheoductrong.vn)

> Nguồn quyết định CHỐT của dự án. Đọc TOÀN BỘ file này trước khi sửa bất kỳ file nào trong
> `gas/`, `scripts/build.py`, `templates/`. Không tự bịa thêm field/quy tắc. Sửa code xong phải
> cập nhật ngược file này trong CÙNG 1 lượt sửa.
>
> Playbook chung: skill `free-cms-static-site-pipeline`. Dự án mẫu: `xevip`.

## 0. Phạm vi

1. Sản phẩm (thêm/sửa/xoá).
2. Tin tức (thêm/sửa/xoá; 21 bài "thiết kế riêng" khoá nội dung).
3. Đơn hàng (form Thanh toán của website gửi về; xem/đổi trạng thái/xoá).
4. Người dùng (root / admin / editor).

Không làm: form "Đăng ký nhận tư vấn" ở footer và form Liên hệ (`assets/js/forms.js`) — vẫn
chỉ hiện thông báo gọi hotline như cũ.

## I. Đăng nhập

1. Email → mã OTP qua email → vào Admin. Không mật khẩu.
2. Chỉ email có trong sheet `Users` mới xin được mã.
3. Chủ script (người deploy) LUÔN là `root` ngầm định, không nằm trong `Users`
   (`requestOtp` kiểm tra `ownerEmail_()` song song với `Users`).
4. Phân quyền `root > admin > editor` (`ROLE_RANK`):

   | Chức năng | editor | admin | root |
   |---|---|---|---|
   | Sản phẩm, Tin tức | ✅ | ✅ | ✅ |
   | Đơn hàng | ❌ | ✅ | ✅ |
   | Người dùng | ❌ | ✅ | ✅ |

   Qua CMS chỉ gán được `admin`/`editor`; dòng `root` chỉ sửa tay trong Sheet. Không tự sửa/xoá
   chính mình. Chặn ở CẢ client (ẩn menu) LẪN server (`requireRole_`).
5. OTP sống 10 phút, cooldown 60 giây, sai 5 lần phải xin mã mới. Token phiên 30 ngày (localStorage).

## II. Sản phẩm

Toàn bộ nằm trong **1 file `data/products.json`** = `{categories, products}` (21 sản phẩm, nhỏ).

1. Field CÓ ô nhập: **Tên**, **URL (slug)** (tự sinh, khoá sau lần lưu đầu), **Danh mục**
   (chọn trong 7 danh mục cố định của chính file đó — KHÔNG quản lý danh mục qua CMS),
   **Giá/kg** (0 = "Liên hệ"), **Tồn kho (kg)** (số lẻ tới 0,1; 0 = Hết hàng), **Mô tả** (chữ thường,
   dùng cả cho meta description), **Tên gọi khác để tìm kiếm** (tuỳ chọn, field `search`, không
   hiển thị — đổ vào `data-search`), **Ảnh**.
2. Server tự suy: `code` (SPxx, số lớn nhất + 1), `category` (tên theo `categorySlug`), `unit`
   = kg, `inStock` (= `stock` > 0), `image`, `imageCredit` (tải ảnh mới → `null`, bỏ chữ
   "(ảnh minh họa)"), `updated`. Form gửi kèm `stockOriginal` (số kg lúc mở form): không đổi ô
   Tồn kho thì server GIỮ số hiện tại (có thể vừa bị đơn trừ).
2b. **Tồn kho theo kg - SỐNG, không qua build.** Số kg thật nằm trong sheet `Stock` (`slug, name,
   stock, updated_at`; trống thì tự gieo từ `products.json`). Website hỏi `GET /exec?action=stock`
   → `{ok, stock: {slug: kg}}` (CacheService 60 giây, xoá khi ghi; trình duyệt nhớ 20 giây trong
   sessionStorage). HTML build chỉ in "Còn hàng"/"Hết hàng" (`[data-stock]`), `cart.js` thay bằng
   "Còn X kg"/"Hết hàng" và khoá nút khi về 0. `CATALOG` trong `cart.js` = `[slug, tên, giá, còn(1/0)]`.
   `data/products.json` chỉ commit khi 1 sản phẩm ĐỔI còn <-> hết (`syncAvailability_`) để JSON-LD
   `availability` đúng; số kg chỉ đổi thì không commit. Bảng Sản phẩm có cột "Tồn kho (kg)" sửa tại
   chỗ + "Lưu tồn kho" (`saveStock`, chỉ gửi ô đã sửa). Ghi `products.json` luôn qua
   `withScriptLock_` + `updateProducts_` (PUT kèm sha, xung đột thì làm lại, tối đa 3 lần).
3. Sản phẩm mới chèn ngay sau sản phẩm cuối cùng cùng danh mục (giữ nhóm theo danh mục).
4. Ảnh: client cắt giữa thành vuông 600x600 JPEG → `html/assets/images/products/<slug>.jpg`
   (riêng 1-1 theo slug). Tải lên ngay lúc chọn, khoá URL.
5. Xoá: gỡ khỏi `products.json` + xoá `<slug>.jpg` và `<slug>.webp`; build tự xoá trang mồ côi.
6. Giá/tên đổi thì tự cập nhật: trang chi tiết, trang chủ, Sản phẩm, Bảng giá, ô tìm kiếm mọi
   trang, `cart.js`, JSON-LD (kể cả `priceRange` của Store), sitemap, llms.txt.
   ⚠️ KHÔNG tự cập nhật: giá viết sẵn trong chữ của 21 bài tin tức (vd "nạc vai 120.000 đ/kg").

## III. Tin tức

- `data/posts.json` = danh sách (không kèm nội dung); `data/news/<slug>.json` = đầy đủ
  (`content_html`, `post_css`). Trang bài ở gốc site: `/<slug>/` (trùng thư mục có sẵn của site → server chặn).
- Field CÓ ô nhập: **Tiêu đề**, **URL**, **Mô tả** (meta description), **Tóm tắt trên thẻ tin**
  (`excerpt`, trống = Mô tả), **Ngày đăng**, **Ảnh bìa**, **Nội dung** (TinyMCE).
- **Bài thiết kế riêng (`smart: true`, 21 bài hiện có): nội dung + CSS riêng KHOÁ.** CMS chỉ
  sửa tiêu đề, mô tả, tóm tắt, ngày, ảnh bìa; server không gửi nội dung xuống client và luôn
  giữ nguyên nội dung cũ khi lưu. Bài mới tạo qua CMS là bài thường (`smart: false`).
- Thứ tự hiển thị: ngày đăng mới nhất trước; cùng ngày giữ thứ tự trong file. Bài mới chèn đầu file.
  Trang chủ hiện 8 bài; mỗi bài có 4 "bài liên quan" = 4 bài kế tiếp trong thứ tự đó.
- Ảnh bìa: client cắt 1280x720 (`<slug>-cover.jpg`) + 600x430 cho thẻ tin
  (`<slug>-cover-thumb.jpg`) trong `html/assets/images/tin-tuc/`; ảnh chia sẻ (og) = ảnh bìa.
- Ảnh trong nội dung: nút chèn ảnh nhanh (`quickimage`) → rộng tối đa 1280px →
  `html/assets/images/tin-tuc/<slug>/content-<N>.jpg`, bọc `<figure class="post-fig">` + chú
  thích. Lưu trong `content_html` dạng **tương đối** `../assets/images/...` (trang bài luôn ở
  độ sâu 1); trong editor hiển thị qua URL raw.githubusercontent.com.
- Xoá bài: xoá file chi tiết + ảnh bìa (jpg và webp cũ) + ảnh og + thư mục ảnh nội dung, gỡ khỏi
  `posts.json` (ghi SAU CÙNG). Không xoá được bài/sản phẩm cuối cùng.

## IV. Đơn hàng (form công khai trang Thanh toán)

- `html/assets/js/cart.js` gửi `fetch()` tới `ORDER_API` (= URL `/exec`), `Content-Type:
  text/plain` (né preflight). Gửi: tên, SĐT, xã (6 xã), địa chỉ, ghi chú, thanh toán, đã chuyển
  khoản (tick), `items: [{slug, qty}]`, honeypot `_hp` (thuộc tính `hidden`, không phụ thuộc CSS).
- **Server tự tính tiền** theo `data/products.json` (đọc mới mỗi đơn, trong khoá); không tin
  giá/tên từ trình duyệt; số kg làm tròn 0,1 (tối thiểu 0,1). Vượt tồn kho / hết hàng → TỪ CHỐI
  cả đơn với lỗi "X: chỉ còn N kg." kèm `stock` = {slug: kg} để giỏ tự cập nhật.
- **Khách đặt là TRỪ KHO NGAY** (sheet `Stock`, trong khoá), đơn lưu `stock_items` (JSON số kg) +
  `stock_done` = "1"; sản phẩm về 0 → email ghi "Vừa HẾT HÀNG". Đổi sang `Đã huỷ` → cộng trả;
  mở lại đơn đã huỷ → trừ lại (thiếu hàng thì báo lỗi, giữ trạng thái). Đơn v6 có `stock_done` =
  "0" đổi sang trạng thái khác huỷ thì trừ lúc đó. Xoá đơn KHÔNG đụng tồn kho.
- Giỏ hàng (`cart.js`): bấm "Thêm vào giỏ" mở popup chọn kg (ô nhập nhận 1,5/1.5, tối đa 1 số
  lẻ; nút ± 0,5 kg; gợi ý 0,5 / 1 / 2 kg; tạm tính; báo lỗi số không hợp lệ / "Chỉ còn X kg").
  Chưa có số kg sống thì hiện "Còn hàng" và tạm cho tối đa 500 kg (máy chủ vẫn chặn lúc đặt).
- Rate-limit 30 giây/SĐT. Mã đơn 4 ký tự: 2 chữ + 2 số, không dùng 0/1/I/L/O (vd `KM47`).
  Trang thanh toán tạo sẵn mã (giữ trong sessionStorage `ductrong-order-code`) và gửi lên `code`;
  máy chủ dùng đúng mã đó nếu hợp lệ và chưa có trong `Orders`, ngược lại tự tạo mã khác (đơn
  chuyển khoản thì ghi "nội dung CK: <mã cũ>" vào cột `paid`). Đơn cũ giữ mã `DH<yyMMdd>-<NN>`.
- VietQR động: `img.vietqr.io/image/970415-<STK>-compact2.png?amount=&addInfo=<mã đơn>` — tự điền
  số tiền tạm tính (bỏ trống nếu giỏ có món giá "Liên hệ") và nội dung = mã đơn. Dịch vụ lỗi thì
  hiện ảnh tĩnh `assets/images/qr-vietinbank.webp` kèm lời nhắc tự nhập số tiền + nội dung.
- Đặt thành công thì lưu tên, SĐT, xã, địa chỉ vào localStorage `ductrong-customer` trên máy
  khách; lần sau tự điền sẵn (không gửi đi đâu ngoài đơn hàng).
- Lưu sheet `Orders`, KHÔNG bao giờ ghi lên GitHub. Gửi email tới `NOTIFY_EMAIL` (lỗi/thiếu cấu
  hình không làm hỏng đơn đã lưu). Dùng chung quota 100 mail/ngày với OTP.
- Khách thấy khung "Đã nhận đơn hàng" + mã đơn; giỏ được xoá. Không còn bước "Sao chép đơn hàng".
- Trạng thái: `Mới`, `Đã xác nhận`, `Đang giao`, `Hoàn thành`, `Đã huỷ`. Chỉ admin/root.

## V–VI. Form khác

Không áp dụng (xem mục 0).

## VII. UX chung

- Không nhắc hạ tầng phía sau (sheet/spreadsheet/drive) trong `app.html`, `js.html`,
  `index.html`, `css.html` và chuỗi lỗi `throw` từ `Code.js`.
- Popup xác nhận (Huỷ/Xoá) và popup thông báo (Đóng), không dùng alert/confirm; mọi nút async có
  spinner; sau Lưu/Xoá quay về danh sách và cập nhật cache ngay; nhắc "Website sẽ được cập nhật sau 1-2 phút!".
- Boot 1 lượt; lần sau hiện từ cache rồi làm mới ngầm. `CLIENT_BUILD` tự băm từ `app.html` + `js.html`.
- TinyMCE tự host tại `https://thitheoductrong.vn/vendor/tinymce/` (6.8.5), chế độ iframe, chỉ
  init khi tab đã hiện. Thứ tự triển khai: push site (để `/vendor/tinymce/` sống) TRƯỚC, rồi mới `clasp push`.
- Lệnh khởi động `bootApp()` LUÔN ở cuối `js.html`. Chạy `node scripts/check_gas_client.mjs` trước mỗi lần push.

## VIII. Kiến trúc lưu trữ

**Google Sheet "Thịt Heo Đức Trọng CMS Data"** (tự tạo, id tự lưu vào `SPREADSHEET_ID`):
- `Users` — `email`, `role`.
- `Stock` — `slug, name, stock, updated_at` (số kg sống).
- `Orders` — `id, created_at, name, phone, ward, address, note, payment, paid, items, total, status, stock_items, stock_done`
  (cột thiếu tự thêm vào cuối).

**GitHub** (repo `tranquanghuy-rightsvn/thitheoductrong`, nhánh `master`):

| Đường dẫn | Ai ghi | Sửa tay? |
|---|---|---|
| `data/products.json` | CMS (commit chốt sản phẩm) | ❌ |
| `data/posts.json` | CMS (commit chốt tin tức, ghi sau cùng) | ❌ |
| `data/news/<slug>.json` | CMS | ❌ (riêng nội dung bài thiết kế riêng: sửa tay được, đây là nơi DUY NHẤT để sửa) |
| `html/products/<slug>/`, `html/<slug-bài>/` (mang dấu `<!-- build.py:generated -->`) | `build.py` | ❌ |
| Vùng danh sách trên trang viết tay (lưới sản phẩm trang chủ, Sản phẩm, Bảng giá, Tin tức, tin trang chủ, ô tìm kiếm, `CATALOG` trong `cart.js`), khối `<!-- seo -->`, khối `<!-- analytics -->`, `sitemap.xml`, `robots.txt`, `llms.txt`, `assets/data/products.json` | `build.py` | ❌ |
| Phần còn lại của trang viết tay (`index.html`, `gioi-thieu/`...) | Người | ✅ |
| `templates/product.html`, `templates/post.html` (khung trang) | Người | ✅ — chỗ sửa giao diện |
| `html/admin/index.html` | Người | ✅ (nhúng iframe, link thoát mở thẳng `/exec`) |

CI (`.github/workflows/build.yml`) chỉ chạy khi đổi `data/products.json`, `data/posts.json`,
`templates/**`, `scripts/build.py`. Cloudflare tự deploy khi có commit. Độ trễ ~1–2 phút.

## IX. Bug đã gặp ở dự án này

- `ReferenceError: Cannot access 'ORDER_STATUSES' before initialization` khi tải Admin có cache —
  `bootApp()` gọi trước khi const phía dưới khởi tạo. Đã dời lời gọi khởi động xuống cuối file;
  `check_gas_client.mjs` bắt được lỗi này.
- Tên sản phẩm có dấu `"` làm vỡ cú pháp `cart.js` (build cũ đổi mọi `"` thành `'`). Đã dùng `js_str()`.

## X. Script Properties — TÊN CỐ ĐỊNH

- `GITHUB_TOKEN` (fine-grained, Contents: Read and write cho repo thitheoductrong), `GITHUB_OWNER`
  = `tranquanghuy-rightsvn`, `GITHUB_REPO` = `thitheoductrong`, `GITHUB_BRANCH` = `master` — bắt buộc.
- `NOTIFY_EMAIL` — nhận email báo đơn mới; trống = không gửi (đơn vẫn lưu).
- `SPREADSHEET_ID` — KHÔNG cần điền, tự tạo.

Script ID: `1HIJqTf2RRWYWQ9Vlh9t-mQ58gRHvf7xWzUs4J0LZE3dSIrd6X-y1OQyW`. URL web app (deployment cố định):
`https://script.google.com/macros/s/AKfycbyxity_xokKxAfFCZYomxDP4fo2UMNOws2sGdrSU2a6aTCg_x9SKj978Ym92D5Q_MG5/exec`
— dán ở `html/admin/index.html` (`CMS_URL`) và `html/assets/js/cart.js` (`ORDER_API`).
Deploy lại: `cd gas && npx @google/clasp push --force && npx @google/clasp create-version "..." &&
npx @google/clasp update-deployment <id ở trên> -V <số version>` (giữ nguyên URL; KHÔNG tạo deployment mới).
