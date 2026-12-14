"""Build site tĩnh html/ từ data/ + templates/ (chạy bởi GitHub Actions sau mỗi lần Lưu/Xoá trong CMS).

Dùng: python3 scripts/build.py          (chỉ dùng thư viện chuẩn của Python)

Quyết định nghiệp vụ chốt ở GAS.md (mục VIII là bảng "ai ghi file nào"). Tóm tắt:
  - data/products.json   : toàn bộ sản phẩm + danh mục (CMS ghi). Commit chốt của Lưu/Xoá sản phẩm.
  - data/posts.json      : danh sách bài viết, thứ tự = thứ tự hiển thị (CMS ghi). Commit chốt của bài viết.
  - data/news/<slug>.json: nội dung đầy đủ 1 bài (content_html + post_css).
  - templates/*.html     : khung trang (head, header, footer) - sửa tay để đổi giao diện.

Script này:
  1. Sinh trang chi tiết sản phẩm html/products/<slug>/index.html và trang bài viết html/<slug>/index.html.
  2. Vá các vùng có danh sách trên trang viết tay: lưới sản phẩm trang chủ, trang Sản phẩm, bảng giá,
     tin tức trang chủ, trang Tin tức, ô gợi ý tìm kiếm ở header MỌI trang, danh mục trong cart.js.
  3. Sinh khối SEO (canonical, OG, JSON-LD) và mã Google Tag Manager/Analytics cho MỌI trang (trừ admin), sitemap.xml, robots.txt, llms.txt,
     html/assets/data/products.json.
  4. Xoá trang mồ côi (sản phẩm/bài đã xoá khỏi data/) - chỉ xoá thư mục mang dấu GENERATED.
Chạy 2 lần liên tiếp phải không đổi gì (idempotent).
"""
import datetime
import glob
import html
import json
import os
import re
import shutil
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
H = os.path.join(ROOT, 'html')
DOMAIN = 'https://thitheoductrong.vn'
NAME = 'Thịt Heo Đức Trọng'
PHONE = '+84986380170'
HOTLINE = '0986 380 170'
NOINDEX = {'gio-hang', 'thanh-toan', 'admin'}
WARDS = ['Xã Đức Trọng', 'Xã Hiệp Thạnh', 'Xã Tân Hội', 'Xã Tà Hine', 'Xã Tà Thu', 'Xã Ninh Gia']
SITE_LASTMOD = '2026-11-27'   # ngày sửa gần nhất của các trang viết tay (sitemap)
GENERATED = '<!-- build.py:generated -->'
RELATED_PRODUCTS = 7
RELATED_POSTS = 4
HOME_NEWS = 8
WARNINGS = []
# Google Tag Manager (container chứa GA4 G-YP9MY9VD31): chèn vào <head> MỌI trang, trừ /admin/ (all_pages() đã loại).
ANALYTICS = '''
  <!-- analytics -->
  <script async src="https://www.googletagmanager.com/gtm.js?id=GTM-MH3DT77Z"></script>
  <script>
    window.dataLayer = window.dataLayer || [];
    function gtag(){dataLayer.push(arguments);}
    gtag('js', new Date());
  </script>
  <!-- /analytics -->'''


def rd(f):
    return open(f, encoding='utf-8').read()


def wr(f, s):
    """Chỉ ghi khi nội dung đổi - giữ git sạch và build idempotent."""
    if os.path.exists(f) and rd(f) == s:
        return
    os.makedirs(os.path.dirname(f), exist_ok=True)
    open(f, 'w', encoding='utf-8').write(s)


def esc(s):
    return html.escape(str(s), quote=True)


def text(s):
    return html.unescape(re.sub(r'\s+', ' ', re.sub(r'<[^>]+>', ' ', s))).strip()


def js_str(s):
    """Chuỗi JS trong nháy đơn, escape đủ để tên sản phẩm có nháy/gạch chéo không làm vỡ cart.js."""
    return "'" + str(s).replace('\\', '\\\\').replace("'", "\\'").replace('\n', ' ') + "'"


def money(n):
    return f'{int(n):,}'.replace(',', '.')


def price_text(p):
    return f'{money(p["price"])} đ/kg' if p['price'] else 'Liên hệ'


def date_vn(iso):
    y, m, d = iso.split('-')
    return f'{d}/{m}/{y}'


def weekday_vn(iso):
    wd = datetime.date.fromisoformat(iso).weekday()  # 0 = thứ 2
    return 'Chủ nhật' if wd == 6 else f'Thứ {wd + 2}'


# ================= Dữ liệu =================

DATA = json.load(open(os.path.join(ROOT, 'data/products.json'), encoding='utf-8'))
CATEGORIES = DATA['categories']
PRODUCTS = DATA['products']
PBY = {p['slug']: p for p in PRODUCTS}
POSTS = json.load(open(os.path.join(ROOT, 'data/posts.json'), encoding='utf-8'))
# Mới nhất trước theo ngày đăng; cùng ngày giữ thứ tự trong file (sort của Python ổn định).
POSTS.sort(key=lambda q: q['date'], reverse=True)


def stock_kg(p):
    """Số kg còn lại (làm tròn 0,1 kg); 0 = hết hàng. Trả int khi tròn số để in gọn (20 thay vì 20.0)."""
    if not p.get('inStock'):
        return 0
    try:
        n = round(max(float(p.get('stock') or 0), 0), 1)
    except (TypeError, ValueError):
        return 0
    return int(n) if n == int(n) else n


def in_stock(p):
    return stock_kg(p) > 0



def load_post(slug):
    return json.load(open(os.path.join(ROOT, 'data/news', slug + '.json'), encoding='utf-8'))


# ================= Mảnh HTML dùng chung =================

ICON_CART = '<svg class="ic" aria-hidden="true"><use href="#i-cart"></use></svg>'
ICON_CHEVRON = '<svg class="ic" aria-hidden="true"><use href="#i-chevron"></use></svg>'
ICON_CHECK = '<svg class="ic" aria-hidden="true"><use href="#i-check"></use></svg>'


def stock_label(p, cls):
    """Nhãn còn/hết in sẵn (cho Google và lúc chưa tải xong). cart.js thay bằng "Còn X kg" / "Hết
    hàng" theo tồn kho sống từ trang quản trị (data-stock)."""
    if not in_stock(p):
        return f'<p class="{cls} stock is-out" data-stock="{esc(p["slug"])}">Hết hàng</p>'
    return f'<p class="{cls} stock" data-stock="{esc(p["slug"])}">Còn hàng</p>'


def add_button(p, indent):
    if not in_stock(p):
        return f'{indent}<button type="button" class="btn-outline" data-add="{esc(p["slug"])}" disabled>Hết hàng</button>'
    return f'{indent}<button type="button" class="btn-outline" data-add="{esc(p["slug"])}">{ICON_CART}Thêm vào giỏ</button>'


def prod_home_li(p):
    """Thẻ sản phẩm ở lưới trang chủ (#prod-grid)."""
    return (f'        <li class="prod" data-search="{esc(p.get("search", ""))}">\n'
            f'          <a class="prod__img" href="products/{p["slug"]}/" tabindex="-1" aria-hidden="true"><img loading="lazy" width="600" height="600" src="{esc(p["image"])}" alt=""></a>\n'
            f'          <h3><a href="products/{p["slug"]}/">{esc(p["name"])}</a></h3>\n'
            f'          <p class="prod__price">{price_text(p)}</p>\n'
            f'          {stock_label(p, "prod__stock")}\n'
            f'{add_button(p, "          ")}\n'
            f'        </li>')


def prod_item_li(p, pre, href):
    """Thẻ sản phẩm kiểu .item (trang Sản phẩm, sản phẩm liên quan)."""
    return (f'<li class="item">\n'
            f'  <a class="item__img" href="{href}" tabindex="-1" aria-hidden="true"><img loading="lazy" width="600" height="600" src="{pre}{esc(p["image"])}" alt=""></a>\n'
            f'  <div class="item__body">\n'
            f'    <h3><a href="{href}">{esc(p["name"])}</a></h3>\n'
            f'    <p class="item__code">Mã sản phẩm: {esc(p["code"])}</p>\n'
            f'    <p class="item__price">{price_text(p)}</p>\n'
            f'    {stock_label(p, "item__stock")}\n'
            f'{add_button(p, "    ")}\n'
            f'  </div>\n'
            f'</li>')


def news_card_li(post, pre):
    """Thẻ tin dạng lưới (trang Tin tức, bài liên quan) - trang ở độ sâu 1."""
    url = f'{pre}{post["slug"]}/'
    return (f'<li><article class="news-card">\n'
            f'  <a class="news-card__img" href="{url}" tabindex="-1" aria-hidden="true"><img loading="lazy" width="600" height="430" src="{pre}{esc(post["thumb"])}" alt=""></a>\n'
            f'  <div class="news-card__body">\n'
            f'    <h3><a href="{url}">{esc(post["title"])}</a></h3>\n'
            f'    <p>{esc(post["excerpt"])}</p>\n'
            f'    <div class="news-card__meta"><span>{date_vn(post["date"])}</span><a class="more" href="{url}" aria-label="Chi tiết: {esc(post["title"])}">Chi tiết {ICON_CHEVRON}</a></div>\n'
            f'  </div>\n'
            f'</article></li>')


def news_slide_home(post):
    url = f'{post["slug"]}/'
    return (f'          <div class="carousel__slide">\n'
            f'            <article class="news-card">\n'
            f'              <a class="news-card__img" href="{url}" tabindex="-1" aria-hidden="true"><img loading="lazy" width="600" height="430" src="{esc(post["thumb"])}" alt=""></a>\n'
            f'              <div class="news-card__body">\n'
            f'                <h3><a href="{url}">{esc(post["title"])}</a></h3>\n'
            f'                <p>{esc(post["excerpt"])}</p>\n'
            f'                <div class="news-card__meta"><span>{date_vn(post["date"])}</span><a class="more" href="{url}" aria-label="Chi tiết: {esc(post["title"])}">Chi tiết {ICON_CHEVRON}</a></div>\n'
            f'              </div>\n'
            f'            </article>\n'
            f'          </div>')


def search_links(pre):
    rows = [f'          <a href="{pre}products/{p["slug"]}/" data-search="{esc(p.get("search", ""))}" hidden>{esc(p["name"])}</a>' for p in PRODUCTS]
    rows.append('          <span data-empty hidden>Không tìm thấy sản phẩm</span>')
    return '\n'.join(rows)


def related_products(p):
    same = [q for q in PRODUCTS if q['categorySlug'] == p['categorySlug'] and q['slug'] != p['slug']]
    rest = [q for q in PRODUCTS if q['categorySlug'] != p['categorySlug']]
    return (same + rest)[:RELATED_PRODUCTS]


def related_posts(slug):
    order = [q['slug'] for q in POSTS]
    if len(order) < 2:
        return []
    i = order.index(slug)
    picked = []
    for k in range(1, len(order)):
        picked.append(POSTS[(i + k) % len(order)])
        if len(picked) == RELATED_POSTS:
            break
    return picked


# ================= Trang chi tiết =================

def fill(tpl, **kw):
    for k, v in kw.items():
        tpl = tpl.replace('{{' + k + '}}', v)
    left = re.findall(r'\{\{[A-Z_]+\}\}', tpl)
    if left:
        raise SystemExit(f'Template còn placeholder chưa điền: {left}')
    return tpl


def product_main(p):
    pre = '../../'
    img = f'{pre}{esc(p["image"])}'
    alt = esc(p['name']) + (' (ảnh minh họa)' if (p.get('imageCredit') or {}).get('illustrative') else '')
    slides = ''.join(f'<div class="carousel__slide"><ul>{prod_item_li(q, pre, "../" + q["slug"] + "/")}</ul></div>' for q in related_products(p))
    stock = f'<span class="stock" data-stock="{esc(p["slug"])}">Còn hàng</span>' if in_stock(p) \
        else f'<span class="stock is-out" data-stock="{esc(p["slug"])}">Hết hàng</span>'
    return (f'<nav class="crumbs wrap" aria-label="Đường dẫn"><ol><li><a href="{pre}">Trang chủ</a></li><li><a href="{pre}san-pham/">Sản phẩm</a></li><li aria-current="page">{esc(p["name"])}</li></ol></nav>\n'
            f'<div class="wrap page">\n'
            f'  <div class="pdp">\n'
            f'    <figure class="pdp__figure">\n'
            f'      <div class="slider-detail-product"><ul class="slider"><li class="item-slide"><a href="{img}" title="{esc(p["name"])}" aria-label="Phóng to ảnh {esc(p["name"])}"><img width="600" height="600" src="{img}" alt="{alt}"></a></li></ul><div class="cl-action"><button type="button" class="prev" aria-label="Ảnh trước"><svg class="ic ic-flip" aria-hidden="true"><use href="#i-chevron"></use></svg></button><button type="button" class="next" aria-label="Ảnh sau">{ICON_CHEVRON}</button></div></div>\n'
            f'    </figure>\n'
            f'    <div class="pdp__info">\n'
            f'      <h1>{esc(p["name"])}</h1>\n'
            f'      <ul class="pdp__meta"><li>{ICON_CHECK}Mã sản phẩm: {esc(p["code"])}</li><li>{ICON_CHECK}Tình trạng: {stock}</li></ul>\n'
            f'      <p class="pdp__price">{price_text(p)}</p>\n'
            f'      <div class="pdp__actions">\n'
            f'{add_button(p, "        ")}\n'
            f'        <a class="btn-primary" href="tel:0986380170"><svg class="ic" aria-hidden="true"><use href="#i-phone"></use></svg>Gọi {HOTLINE}</a>\n'
            f'      </div>\n'
            f'      <div class="prose pdp__short">\n'
            f'        <h2>Mô tả sản phẩm</h2>\n'
            f'        <p>{esc(p["desc"])}</p>\n'
            f'      </div>\n'
            f'    </div>\n'
            f'  </div>\n'
            f'  <section class="pdp__related">\n'
            f'    <div class="head"><h2>Sản phẩm liên quan</h2><a class="more" href="{pre}san-pham/">Xem tất cả {ICON_CHEVRON}</a></div>\n'
            f'    <div class="carousel carousel--related" data-carousel><div class="carousel__track">{slides}</div></div>\n'
            f'  </section>\n'
            f'</div>')


def build_products():
    tpl = rd(os.path.join(ROOT, 'templates/product.html'))
    for p in PRODUCTS:
        page = fill(tpl, TITLE=esc(p['name']) + ' - ' + NAME, DESCRIPTION=esc(p['desc']),
                    SEARCH_LINKS=search_links('../../'), MAIN=product_main(p))
        wr(os.path.join(H, 'products', p['slug'], 'index.html'), page)


CONTACT_ASIDE = '''<aside class="tv-contact" aria-labelledby="h-contact">
  <div>
    <h2 id="h-contact">Đặt thịt heo tươi tại Thịt Heo Đức Trọng</h2>
    <ul>
      <li><svg class="ic" aria-hidden="true"><use href="#i-phone"></use></svg><span>Hotline: <a href="tel:0986380170"><strong>0986 380 170</strong></a></span></li>
      <li><svg class="ic" aria-hidden="true"><use href="#i-pin"></use></svg><span>Tổ 9 Thôn An Ninh, Hiệp Thạnh, Lâm Đồng</span></li>
      <li><svg class="ic" aria-hidden="true"><use href="#i-check"></use></svg><span>Mở cửa 5:00 - 19:00 hằng ngày</span></li>
      <li><svg class="ic" aria-hidden="true"><use href="#i-truck"></use></svg><span>Giao hàng nhanh tại Đức Trọng và khu vực lân cận</span></li>
    </ul>
  </div>
  <div class="tv-contact__actions">
    <a class="btn-primary" href="tel:0986380170">Gọi đặt hàng <svg class="ic" aria-hidden="true"><use href="#i-chevron"></use></svg></a>
    <a class="btn-outline" href="../#san-pham"><svg class="ic" aria-hidden="true"><use href="#i-cart"></use></svg>Xem sản phẩm</a>
  </div>
</aside>'''


def post_main(post, detail):
    cards = '\n'.join(news_card_li(q, '../') for q in related_posts(post['slug']))
    return (f'<nav class="crumbs wrap" aria-label="Đường dẫn"><ol><li><a href="../">Trang chủ</a></li><li><a href="../tin-tuc/">Tin tức</a></li><li aria-current="page">{esc(post["title"])}</li></ol></nav>\n'
            f'<article class="wrap page page--article">\n'
            f'  <h1>{esc(post["title"])}</h1>\n'
            f'  <p class="post__meta"><span>{weekday_vn(post["date"])}, {date_vn(post["date"])}</span><span>{NAME}</span></p>\n'
            f'  <figure class="post post__cover"><img width="1280" height="720" src="../{esc(post["cover"])}" alt="{esc(post["title"])}"></figure>\n'
            f'  <div class="prose post">\n'
            f'{detail["content_html"]}\n'
            f'{CONTACT_ASIDE}\n'
            f'  </div>\n'
            f'</article>\n'
            f'<section class="wrap post__related" aria-labelledby="h-related">\n'
            f'  <h2 id="h-related">Bài viết liên quan</h2>\n'
            f'  <ul class="news-grid">\n'
            f'{cards}\n'
            f'  </ul>\n'
            f'</section>')


def build_posts():
    tpl = rd(os.path.join(ROOT, 'templates/post.html'))
    for post in POSTS:
        detail = load_post(post['slug'])
        css = (detail.get('post_css') or '').strip()
        css_block = f'\n  <style id="post-css">\n{css}\n  </style>' if css else ''
        page = fill(tpl, TITLE=esc(post['title']) + ' - ' + NAME, DESCRIPTION=esc(post['description']),
                    POST_CSS=css_block, SEARCH_LINKS=search_links('../'), MAIN=post_main(post, detail))
        wr(os.path.join(H, post['slug'], 'index.html'), page)


# ================= Vá vùng danh sách trên trang viết tay =================

def patch(f, pattern, repl, label):
    s = rd(f)
    s2, n = re.subn(pattern, lambda m: m.group(1) + repl + m.group(2), s, count=1, flags=re.S)
    if n != 1:
        WARNINGS.append(f'Không tìm thấy vùng "{label}" trong {os.path.relpath(f, ROOT)} - bỏ qua')
        return
    wr(f, s2)


def build_lists():
    home = os.path.join(H, 'index.html')
    patch(home, r'(<ul class="best__grid" id="prod-grid">\n).*?(\n      </ul>)',
          '\n'.join(prod_home_li(p) for p in PRODUCTS), 'lưới sản phẩm trang chủ')
    patch(home, r'(<div class="carousel carousel--news" data-carousel data-autoplay="5000">\n          <div class="carousel__track">\n).*?(\n          </div>\n        </div>\n      </div>\n    </section>)',
          '\n'.join(news_slide_home(q) for q in POSTS[:HOME_NEWS]), 'tin tức trang chủ')
    patch(os.path.join(H, 'san-pham/index.html'), r'(<ul class="items">\n).*?(\n  </ul>)',
          '\n'.join(prod_item_li(p, '../', f'../products/{p["slug"]}/') for p in PRODUCTS), 'danh sách trang Sản phẩm')
    rows = []
    for i, p in enumerate(PRODUCTS, 1):
        price, unit = (money(p['price']), 'đồng/kg') if p['price'] else ('Liên hệ', '—')
        rows.append(f'<tr><td>{i}</td>\n<td><a href="../products/{p["slug"]}/">{esc(p["name"])}</a></td>\n<td>{price}</td>\n<td>{unit}</td></tr>')
    patch(os.path.join(H, 'bang-gia/index.html'), r'(<td>ĐƠN VỊ</td></tr>\n).*?(\n</tbody></table>)',
          '\n'.join(rows), 'bảng giá')
    patch(os.path.join(H, 'tin-tuc/index.html'), r'(<h1>Tin tức</h1>\n  <ul class="news-grid">\n).*?(\n  </ul>)',
          '\n'.join(news_card_li(q, '../') for q in POSTS), 'trang Tin tức')

    # Ô gợi ý tìm kiếm ở header của MỌI trang (kể cả trang viết tay).
    for f in all_pages():
        depth = os.path.relpath(f, H).count('/')
        patch(f, r'(<div class="search-autocomplete">\n).*?(\n        </div>)', search_links('../' * depth), 'ô tìm kiếm')

    # Danh mục trong cart.js: [slug, tên, giá/kg (0 = Liên hệ), còn hàng (1/0)]. Số kg sống do
    # cart.js hỏi trang quản trị lúc tải trang.
    cat = '\n'.join(f"    [{js_str(p['slug'])}, {js_str(p['name'])}, {int(p['price'])}, {1 if in_stock(p) else 0}]," for p in PRODUCTS)
    patch(os.path.join(H, 'assets/js/cart.js'), r'(  const CATALOG = \[\n).*?(\n  \]\.map\()', cat, 'danh mục cart.js')

    # Bản sao công khai của dữ liệu sản phẩm (giữ đúng định dạng cũ).
    pub = {'fetchedAt': SITE_LASTMOD, 'currency': 'VND', 'categories': CATEGORIES, 'products': []}
    old = os.path.join(H, 'assets/data/products.json')
    if os.path.exists(old):
        pub['fetchedAt'] = json.load(open(old, encoding='utf-8')).get('fetchedAt', SITE_LASTMOD)
    for p in PRODUCTS:
        q = {'id': p['slug'], 'code': p['code'], 'name': p['name'], 'slug': p['slug'], 'category': p['category'],
             'categorySlug': p['categorySlug'], 'desc': p['desc'], 'price': p['price'], 'priceText': price_text(p),
             'unit': p.get('unit', 'kg'), 'stock': stock_kg(p), 'inStock': in_stock(p),
             'image': p['image'], 'url': None}
        if p.get('imageCredit'):
            q['imageCredit'] = p['imageCredit']
        pub['products'].append(q)
    wr(old, json.dumps(pub, ensure_ascii=False, indent=2) + '\n')


# ================= SEO cho mọi trang + sitemap/robots/llms =================

DESC = {
    'bang-gia': 'Bảng giá thịt heo tươi theo kg tại Thịt Heo Đức Trọng: ba chỉ, sườn, nạc, chân giò, nội tạng, xương. Giá bán lẻ niêm yết, đặt hàng qua hotline 0986 380 170.',
}


def all_pages():
    return sorted(f for f in glob.glob(os.path.join(H, 'index.html')) + glob.glob(os.path.join(H, '*/index.html'))
                  + glob.glob(os.path.join(H, 'products/*/index.html')) if '/admin/' not in f)


def store_node():
    prices = sorted(p['price'] for p in PRODUCTS if p['price'])
    node = {
        '@type': 'Store', '@id': f'{DOMAIN}/#store', 'name': NAME,
        'description': 'Cửa hàng thịt heo tươi bán lẻ theo kg tại Đức Trọng, Lâm Đồng. Nguồn gốc rõ ràng, có kiểm dịch, giao hàng nhanh tại Đức Trọng và khu vực lân cận.',
        'url': f'{DOMAIN}/', 'telephone': PHONE, 'image': f'{DOMAIN}/assets/images/og-default.webp',
        'logo': f'{DOMAIN}/assets/images/home-temp/logo-mark.webp',
    }
    if prices:
        node['priceRange'] = f'{money(prices[0])} - {money(prices[-1])} VND/kg'
    node.update({
        'currenciesAccepted': 'VND', 'paymentAccepted': 'Tiền mặt, Chuyển khoản',
        'address': {'@type': 'PostalAddress', 'streetAddress': 'Tổ 9 Thôn An Ninh', 'addressLocality': 'Xã Hiệp Thạnh',
                    'addressRegion': 'Lâm Đồng', 'addressCountry': 'VN'},
        'openingHoursSpecification': [{'@type': 'OpeningHoursSpecification',
                                       'dayOfWeek': ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'],
                                       'opens': '05:00', 'closes': '19:00'}],
        'areaServed': [{'@type': 'AdministrativeArea', 'name': f'{w}, Lâm Đồng'} for w in WARDS],
    })
    return node


def abs_url(rel, page_dir):
    path = os.path.normpath(os.path.join(page_dir, rel)).replace('\\', '/')
    if path == '.':
        return f'{DOMAIN}/'
    return f'{DOMAIN}/{path}' + ('/' if rel.endswith('/') else '')


def build_seo():
    store = store_node()
    website = {'@type': 'WebSite', '@id': f'{DOMAIN}/#website', 'name': NAME, 'url': f'{DOMAIN}/', 'inLanguage': 'vi',
               'publisher': {'@id': f'{DOMAIN}/#store'}}
    post_by = {q['slug']: q for q in POSTS}
    sitemap, llm = [], {}
    for f in all_pages():
        d = os.path.dirname(os.path.relpath(f, H))
        d = '' if d == '.' else d
        slug = d.split('/')[-1] if d else ''
        url = f'{DOMAIN}/{d}/' if d else f'{DOMAIN}/'
        s = rd(f)
        s = re.sub(r'\n?\s*<!-- seo -->.*?<!-- /seo -->', '', s, flags=re.S)
        s = re.sub(r'\n?\s*<!-- analytics -->.*?<!-- /analytics -->', '', s, flags=re.S)
        s, n = re.subn(r'<meta name="viewport"[^>]*>', lambda m: m.group(0) + ANALYTICS, s, count=1)
        if not n:
            WARNINGS.append(f'{d or "/"}: thiếu <meta name="viewport">, chưa chèn được mã analytics')
        title = text(re.search(r'<title>(.*?)</title>', s, re.S).group(1))
        h1m = re.search(r'<h1[^>]*>(.*?)</h1>', s, re.S)
        h1 = text(h1m.group(1)) if h1m else title
        post = post_by.get(slug) if '/' not in d else None
        prod = PBY.get(slug) if d.startswith('products/') else None
        if slug in DESC:
            s = re.sub(r'<meta name="description" content="[^"]*">', f'<meta name="description" content="{esc(DESC[slug])}">', s, count=1)
        desc = html.unescape(re.search(r'<meta name="description" content="([^"]*)">', s).group(1))
        lastmod = SITE_LASTMOD

        if post:
            image, og_type, (iw, ih) = f'{DOMAIN}/{post["og"]}', 'article', post.get('og_size', [1200, 630])
            lastmod = post.get('updated') or post['date']
        elif prod:
            image, og_type, (iw, ih) = f'{DOMAIN}/{prod["image"]}', 'product', (600, 600)
            lastmod = prod.get('updated') or SITE_LASTMOD
        else:
            image, og_type, (iw, ih) = f'{DOMAIN}/assets/images/og-default.webp', 'website', (1200, 630)

        graph = [store] + ([website] if not d else [])
        crumbs = re.search(r'<nav class="crumbs[^"]*"[^>]*>(.*?)</nav>', s, re.S)
        if crumbs:
            items = []
            for i, li in enumerate(re.findall(r'<li[^>]*>(.*?)</li>', crumbs.group(1), re.S), 1):
                a = re.search(r'href="([^"]*)"', li)
                items.append({'@type': 'ListItem', 'position': i, 'name': text(li), 'item': abs_url(a.group(1), d or '.') if a else url})
            graph.append({'@type': 'BreadcrumbList', 'itemListElement': items})

        if post:
            graph.append({'@type': 'BlogPosting', '@id': f'{url}#article', 'headline': h1, 'description': desc,
                          'image': [image, f'{DOMAIN}/{post["cover"]}'], 'datePublished': post['date'],
                          'dateModified': post.get('updated') or post['date'], 'inLanguage': 'vi', 'mainEntityOfPage': url,
                          'author': {'@id': f'{DOMAIN}/#store'}, 'publisher': {'@id': f'{DOMAIN}/#store'},
                          'about': {'@type': 'Place', 'name': 'Đức Trọng, Lâm Đồng'}})
            llm.setdefault('Bài viết', []).append((h1, url, desc))

        if prod:
            node = {'@type': 'Product', '@id': f'{url}#product', 'name': prod['name'], 'sku': prod['code'], 'description': prod['desc'],
                    'image': image, 'category': prod['category'], 'brand': {'@type': 'Brand', 'name': NAME}}
            if prod['price']:
                node['offers'] = {'@type': 'Offer', 'url': url, 'price': prod['price'], 'priceCurrency': 'VND',
                                  'availability': 'https://schema.org/' + ('InStock' if in_stock(prod) else 'OutOfStock'),
                                  'itemCondition': 'https://schema.org/NewCondition', 'seller': {'@id': f'{DOMAIN}/#store'},
                                  'areaServed': store['areaServed'],
                                  'priceSpecification': {'@type': 'UnitPriceSpecification', 'price': prod['price'], 'priceCurrency': 'VND',
                                                         'referenceQuantity': {'@type': 'QuantitativeValue', 'value': 1, 'unitCode': 'KGM'}}}
            graph.append(node)
            llm.setdefault('Sản phẩm', []).append((prod['name'], url, f"{price_text(prod)}{'' if in_stock(prod) else ', hết hàng'}. {prod['desc']}"))

        faqs = re.findall(r'<details[^>]*>\s*<summary>(.*?)</summary>(.*?)</details>', s, re.S)
        if faqs and slug not in NOINDEX:
            graph.append({'@type': 'FAQPage', '@id': f'{url}#faq', 'mainEntity': [
                {'@type': 'Question', 'name': text(q), 'acceptedAnswer': {'@type': 'Answer', 'text': text(a)}} for q, a in faqs]})

        if not post and not prod and slug not in NOINDEX:
            llm.setdefault('Trang chính', []).append((h1 if d else NAME, url, desc))

        robots = 'noindex, follow' if slug in NOINDEX else 'index, follow, max-image-preview:large, max-snippet:-1'
        ld = json.dumps({'@context': 'https://schema.org', '@graph': graph}, ensure_ascii=False, separators=(',', ':')).replace('</', '<\\/')
        block = f'''
  <!-- seo -->
  <link rel="canonical" href="{url}">
  <meta name="robots" content="{robots}">
  <meta name="geo.region" content="VN-35">
  <meta name="geo.placename" content="Đức Trọng, Lâm Đồng">
  <meta name="theme-color" content="#932427">
  <meta property="og:locale" content="vi_VN">
  <meta property="og:site_name" content="{NAME}">
  <meta property="og:type" content="{og_type}">
  <meta property="og:title" content="{esc(h1 if d else title)}">
  <meta property="og:description" content="{esc(desc)}">
  <meta property="og:url" content="{url}">
  <meta property="og:image" content="{image}">
  <meta property="og:image:width" content="{iw}">
  <meta property="og:image:height" content="{ih}">
  <meta property="og:image:alt" content="{esc(h1 if d else NAME)}">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="{esc(h1 if d else title)}">
  <meta name="twitter:description" content="{esc(desc)}">
  <meta name="twitter:image" content="{image}">
  <script type="application/ld+json">{ld}</script>
  <!-- /seo -->'''
        s = re.sub(r'(<meta name="description" content="[^"]*">)', lambda m: m.group(1) + block, s, count=1)
        wr(f, s)
        if slug not in NOINDEX:
            pri = '1.0' if not d else ('0.8' if prod or slug in ('san-pham', 'bang-gia') else '0.6')
            sitemap.append(f'  <url><loc>{url}</loc><lastmod>{lastmod}</lastmod><priority>{pri}</priority></url>')

    wr(os.path.join(H, 'sitemap.xml'), '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
       + '\n'.join(sitemap) + '\n</urlset>\n')
    wr(os.path.join(H, 'robots.txt'), f'User-agent: *\nAllow: /\nDisallow: /assets/data/\n\nSitemap: {DOMAIN}/sitemap.xml\n')
    lines = [f'# {NAME}', '',
             '> Cửa hàng thịt heo tươi bán lẻ theo kg tại Đức Trọng, Lâm Đồng, Việt Nam. Nguồn gốc rõ ràng, có kiểm dịch, giao hàng nhanh tại Đức Trọng và khu vực lân cận.', '',
             '- Địa chỉ: Tổ 9 Thôn An Ninh, Xã Hiệp Thạnh, Lâm Đồng',
             f'- Hotline đặt hàng: {HOTLINE}',
             '- Giờ mở cửa: 5:00 - 19:00 hằng ngày',
             '- Khu vực giao hàng: ' + ', '.join(WARDS) + ' (tỉnh Lâm Đồng)',
             LLM_ORDER_LINE,
             LLM_PAY_LINE,
             '- Giá trên website là giá bán lẻ theo kg; đơn số lượng lớn gọi hotline để trao đổi.', '']
    for sec in ['Trang chính', 'Sản phẩm', 'Bài viết']:
        lines += [f'## {sec}', '']
        lines += [f'- [{t}]({u}): {ds}' for t, u, ds in llm.get(sec, [])]
        lines.append('')
    wr(os.path.join(H, 'llms.txt'), '\n'.join(lines))


LLM_ORDER_LINE = '- Cách đặt hàng: thêm sản phẩm vào giỏ trên website (bước 0,5 kg), điền thông tin ở trang Thanh toán rồi bấm Đặt hàng; đơn được gửi thẳng tới cửa hàng kèm mã đơn và cửa hàng gọi lại để xác nhận. Cũng có thể gọi hotline để đặt.'
LLM_PAY_LINE = '- Thanh toán: tiền mặt khi nhận hàng, hoặc chuyển khoản qua mã QR ở trang Thanh toán (phải tick "Tôi đã chuyển khoản" mới đặt được hàng).'


# ================= Dọn trang mồ côi =================

def clean_orphans():
    keep = {os.path.join(H, 'products', p['slug']) for p in PRODUCTS} | {os.path.join(H, q['slug']) for q in POSTS}
    for f in glob.glob(os.path.join(H, '*/index.html')) + glob.glob(os.path.join(H, 'products/*/index.html')):
        d = os.path.dirname(f)
        if d not in keep and GENERATED in rd(f):
            shutil.rmtree(d)
            print('Đã xoá trang mồ côi:', os.path.relpath(d, ROOT))


def main():
    slugs = [p['slug'] for p in PRODUCTS] + [q['slug'] for q in POSTS]
    if len(slugs) != len(set(slugs)):
        raise SystemExit('Trùng slug trong data/')
    build_products()
    build_posts()
    build_lists()
    build_seo()
    clean_orphans()
    for w in WARNINGS:
        print('CẢNH BÁO:', w)
    print(f'Đã build: {len(PRODUCTS)} sản phẩm, {len(POSTS)} bài viết')


if __name__ == '__main__':
    sys.exit(main())
