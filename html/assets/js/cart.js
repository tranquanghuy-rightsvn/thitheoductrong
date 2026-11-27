// Giỏ hàng và thanh toán. Giỏ lưu trong trình duyệt (localStorage); bấm Đặt hàng thì đơn được gửi
// về trang quản trị (ORDER_API bên dưới), máy chủ tự tính lại tiền theo bảng giá.
(() => {
  // [slug, tên, giá VND/kg (0 = Liên hệ), tồn kho kg (0 = hết hàng)]
  // Danh sách do scripts/build.py sinh từ data/products.json - KHÔNG sửa tay (build lại sẽ ghi đè).
  const CATALOG = [
    ['ba-chi-co-suon', 'Ba chỉ có sườn', 140000, 20],
    ['ba-chi-rut-suon', 'Ba chỉ rút sườn', 155000, 20],
    ['suon-gia-suon-cay', 'Sườn già (sườn cây)', 140000, 20],
    ['nac-vai', 'Nạc vai', 120000, 20],
    ['thit-dui', 'Thịt đùi', 120000, 20],
    ['ma-heo', 'Má heo', 140000, 20],
    ['chan-gio-truoc', 'Chân giò trước', 110000, 20],
    ['chan-gio-sau', 'Chân giò sau', 110000, 20],
    ['long-non', 'Lòng non', 60000, 20],
    ['pheo-ruot-gia', 'Phèo (ruột già)', 60000, 20],
    ['da-day-bao-tu', 'Dạ dày (bao tử)', 140000, 20],
    ['tim-heo', 'Tim heo', 140000, 20],
    ['gan-heo', 'Gan heo', 60000, 20],
    ['cat-heo', 'Cật heo', 60000, 20],
    ['xuong-dau-heo', 'xương đầu heo', 60000, 20],
    ['xuong-lon-xon', 'Xương lộn xộn', 80000, 20],
    ['tiet-heo', 'Tiết heo', 0, 20],
    ['mo-phan', 'Mỡ phần', 80000, 20],
    ['oc-heo', 'Óc heo', 90000, 20],
    ['tai-heo', 'Tai heo', 140000, 20],
    ['luoi-heo', 'Lưỡi heo', 150000, 20],
  ].map(([slug, name, price, stock]) => ({ slug, name, price, stock }));

  // Gốc website tính từ vị trí file này (assets/js/cart.js), đúng ở mọi độ sâu thư mục.
  const ROOT = new URL('../../', document.currentScript.src).href;
  const KEY = 'ductrong-cart';
  const HOTLINE = '0986 380 170';
  const STEP = 0.5;

  const bySlug = (slug) => CATALOG.find((product) => product.slug === slug);
  // Làm tròn theo bước 0,5 kg, không vượt tồn kho. Trả về 0 nếu không hợp lệ.
  const clamp = (qty, product) => {
    const rounded = Math.round(Number(qty) / STEP) * STEP;
    return Number.isFinite(rounded) && rounded > 0 ? Math.min(rounded, product.stock) : 0;
  };

  let memory = {};
  const load = () => {
    let raw = memory;
    try { raw = JSON.parse(localStorage.getItem(KEY)) || {}; } catch { /* bộ nhớ bị chặn hoặc dữ liệu hỏng */ }
    // Chỉ giữ sản phẩm còn trong danh sách, còn hàng, số lượng hợp lệ.
    return Object.fromEntries(Object.entries(raw)
      .map(([slug, qty]) => [slug, bySlug(slug) ? clamp(qty, bySlug(slug)) : 0])
      .filter(([, qty]) => qty > 0));
  };
  const save = (cart) => {
    memory = cart;
    try { localStorage.setItem(KEY, JSON.stringify(cart)); } catch { /* chỉ giữ trong trang này */ }
  };

  const money = (value) => `${value.toLocaleString('vi-VN')} đ`;
  const kg = (value) => `${value.toLocaleString('vi-VN')} kg`;
  const lines = () => Object.entries(load()).map(([slug, qty]) => {
    const product = bySlug(slug);
    return { ...product, qty, amount: product.price * qty };
  });
  const subtotal = (items) => items.reduce((sum, item) => sum + item.amount, 0);
  const totalText = (items) => {
    const sum = money(subtotal(items));
    return items.some((item) => !item.price) ? `${sum} + sản phẩm giá liên hệ` : sum;
  };

  const el = (tag, props = {}, ...children) => {
    const node = Object.assign(document.createElement(tag), props);
    node.append(...children);
    return node;
  };

  const toast = document.querySelector('#toast');
  let timer;
  const notify = (text) => {
    if (!toast) return;
    toast.textContent = text;
    toast.classList.add('is-open');
    clearTimeout(timer);
    timer = setTimeout(() => toast.classList.remove('is-open'), 4000);
  };

  const setQty = (slug, qty) => {
    const cart = load();
    const next = clamp(qty, bySlug(slug));
    if (next) cart[slug] = next;
    else delete cart[slug];
    save(cart);
    refresh();
  };

  document.querySelectorAll('[data-add]').forEach((button) => {
    button.addEventListener('click', () => {
      const product = CATALOG.find((item) => item.name === button.dataset.add);
      if (!product || !product.stock) return;
      const current = load()[product.slug] || 0;
      if (current >= product.stock) {
        notify(`${product.name}: giỏ đã đủ số lượng đang còn (${kg(product.stock)}).`);
        return;
      }
      setQty(product.slug, current + 1);
      notify(`Đã thêm ${product.name}. Trong giỏ: ${kg(load()[product.slug])}.`);
    });
  });

  // ---------- Trang giỏ hàng ----------
  const cartBody = document.querySelector('#cart-items');
  const renderCart = (items) => {
    if (!cartBody) return;
    // Vẽ lại làm mất focus: nhớ nút đang dùng để trả focus về đúng chỗ.
    const focused = document.activeElement?.dataset?.key;
    cartBody.replaceChildren(...items.map((item) => {
      const control = (text, label, key, onClick, disabled = false) => {
        const button = el('button', { type: 'button', textContent: text, disabled, onclick: onClick });
        button.setAttribute('aria-label', label);
        button.dataset.key = `${key}:${item.slug}`;
        return button;
      };
      const input = el('input', {
        type: 'number', min: STEP, max: item.stock, step: STEP, value: item.qty, inputMode: 'decimal',
        // Ô trống hoặc nhập sai thì giữ số cũ; muốn bỏ sản phẩm dùng nút Xóa.
        onchange: (event) => setQty(item.slug, clamp(event.target.value, item) || item.qty),
      });
      input.setAttribute('aria-label', `Số kg ${item.name}`);
      input.dataset.key = `input:${item.slug}`;
      const remove = control('Xóa', `Xóa ${item.name} khỏi giỏ`, 'remove', () => setQty(item.slug, 0));
      remove.className = 'cart__remove';
      return el('li', { className: 'cart__line' },
        el('img', { src: `${ROOT}assets/images/products/${item.slug}.webp`, alt: '', width: 72, height: 72 }),
        el('div', { className: 'cart__info' },
          el('a', { href: `${ROOT}products/${item.slug}/`, textContent: item.name }),
          el('span', { textContent: item.price ? `${money(item.price)}/kg` : 'Giá: Liên hệ' })),
        el('div', { className: 'cart__qty' },
          control('−', `Giảm ${item.name}`, 'minus', () => setQty(item.slug, item.qty - STEP), item.qty <= STEP),
          input,
          control('+', `Tăng ${item.name}`, 'plus', () => setQty(item.slug, item.qty + STEP), item.qty >= item.stock),
          el('span', { textContent: 'kg' })),
        el('b', { className: 'cart__amount', textContent: item.price ? money(item.amount) : 'Liên hệ' }),
        remove);
    }));
    if (focused) cartBody.querySelector(`[data-key="${CSS.escape(focused)}"]`)?.focus();
  };

  // ---------- Tóm tắt ở trang thanh toán ----------
  const summary = document.querySelector('#order-summary');
  const renderSummary = (items) => {
    summary?.replaceChildren(...items.map((item) => el('li', {},
      el('span', { textContent: `${item.name} × ${kg(item.qty)}` }),
      el('b', { textContent: item.price ? money(item.amount) : 'Liên hệ' }))));
  };

  const render = () => {
    const items = lines();
    const count = document.querySelector('#cart-count');
    if (count) count.textContent = String(items.length);
    renderCart(items);
    renderSummary(items);
    document.querySelectorAll('[data-cart-total]').forEach((node) => { node.textContent = totalText(items); });
    document.querySelectorAll('[data-cart-filled]').forEach((node) => { node.hidden = !items.length; });
    document.querySelectorAll('[data-cart-empty]').forEach((node) => { node.hidden = items.length > 0; });
  };

  // ---------- Gửi đơn ----------
  // Địa chỉ nhận đơn của trang quản trị. Đổi khi triển khai lại trang quản trị ra địa chỉ mới (xem GAS.md).
  const ORDER_API = 'https://script.google.com/macros/s/AKfycbyxity_xokKxAfFCZYomxDP4fo2UMNOws2sGdrSU2a6aTCg_x9SKj978Ym92D5Q_MG5/exec';
  const form = document.querySelector('#checkout-form');
  const done = document.querySelector('#order-done');

  // ---------- Thanh toán bằng QR ----------
  // Chỉ điền tài khoản THẬT của chủ cửa hàng. Thiếu một mục thì trang hiện "đang được cập nhật".
  // image: đường dẫn ảnh mã QR tải từ app ngân hàng, ví dụ 'assets/images/qr-chuyen-khoan.png'.
  // ĐANG DÙNG DỮ LIỆU DEMO. Khi có tài khoản thật: thay 4 giá trị và đổi demo thành false.
  const QR = {
    demo: true,
    image: 'assets/images/qr-demo.svg',
    bank: 'Ngân hàng Demo',
    account: '0000 0000 0000',
    owner: 'TAI KHOAN DEMO',
  };

  const qrBox = document.querySelector('#qr-box');
  if (qrBox && [QR.image, QR.bank, QR.account, QR.owner].every(Boolean)) {
    document.querySelector('#qr-demo').hidden = !QR.demo;
    const image = document.querySelector('#qr-img');
    // Ảnh lỗi thì quay về thông báo, không hiện thông tin thiếu mã.
    const showQr = (ready) => {
      document.querySelector('#qr-ready').hidden = !ready;
      document.querySelector('#qr-empty').hidden = ready;
    };
    image.addEventListener('error', () => { showQr(false); syncPayment(); });
    image.src = new URL(QR.image, ROOT).href;
    ['bank', 'account', 'owner'].forEach((key) => { document.querySelector(`#qr-${key}`).textContent = QR[key]; });
    showQr(true);
  }
  // Chọn QR (và mã QR đang hiện) thì phải tick "Tôi đã chuyển khoản" mới tạo được đơn.
  const paid = document.querySelector('#qr-paid');
  const syncPayment = () => {
    const qr = Boolean(form?.querySelector('[aria-controls="qr-box"]').checked);
    if (qrBox) qrBox.hidden = !qr;
    if (paid) {
      const active = qr && !document.querySelector('#qr-ready').hidden;
      paid.disabled = !active;
      paid.required = active;
    }
  };
  form?.addEventListener('change', syncPayment);
  syncPayment();
  window.addEventListener('pageshow', syncPayment); // trình duyệt có thể khôi phục lựa chọn cũ

  const refresh = () => render();

  let sending = false;
  form?.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (sending) return;
    const message = form.querySelector('.form-message');
    const invalid = [...form.elements].find((field) => field.willValidate
      && (!field.checkValidity() || (field.required && !field.value.trim())));
    message.hidden = !invalid;
    if (invalid) {
      message.textContent = `Vui lòng kiểm tra lại: ${invalid.getAttribute('aria-label')}.`;
      invalid.focus();
      return;
    }
    const items = lines();
    if (!items.length) { refresh(); return; }
    const data = new FormData(form);
    const payload = {
      formType: 'order',
      name: data.get('name').trim(),
      phone: data.get('phone').trim(),
      ward: data.get('ward') || 'Xã Đức Trọng',
      address: data.get('address').trim(),
      note: data.get('note').trim(),
      payment: data.get('payment'),
      paid: Boolean(data.get('paid')),
      // Chỉ gửi mã sản phẩm + số kg; máy chủ tự tính tiền theo bảng giá hiện hành.
      items: items.map((item) => ({ slug: item.slug, qty: item.qty })),
      _hp: data.get('_hp') || '',
    };
    const button = form.querySelector('[type="submit"]');
    const label = button.innerHTML;
    sending = true;
    button.disabled = true;
    button.textContent = 'Đang gửi đơn...';
    try {
      // text/plain (không phải application/json): giữ là "simple request", không có preflight OPTIONS.
      const res = await fetch(ORDER_API, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify(payload),
      });
      const reply = await res.json();
      if (!reply.ok) throw new Error(reply.error || 'Gửi đơn không thành công');
      save({});
      render();
      form.reset();
      syncPayment();
      document.querySelectorAll('[data-cart-empty]').forEach((node) => { node.hidden = true; });
      if (done) {
        done.querySelector('#order-code').textContent = reply.code || '(đang cập nhật)';
        done.querySelector('#order-phone').textContent = payload.phone;
        done.hidden = false;
        done.focus();
        done.scrollIntoView({ block: 'start' });
      }
    } catch (error) {
      console.error('Gửi đơn thất bại:', error);
      message.hidden = false;
      message.textContent = error instanceof TypeError
        ? `Chưa gửi được đơn do lỗi mạng. Vui lòng thử lại, hoặc gọi ${HOTLINE} để đặt hàng.`
        : `${error.message} Nếu vẫn lỗi, vui lòng gọi ${HOTLINE} để đặt hàng.`;
    } finally {
      sending = false;
      button.disabled = false;
      button.innerHTML = label;
    }
  });

  document.querySelector('#cart-clear')?.addEventListener('click', () => { save({}); refresh(); });

  render();
  window.addEventListener('storage', (event) => { if (event.key === KEY) refresh(); });
  window.addEventListener('pageshow', (event) => { if (event.persisted) refresh(); });
})();
