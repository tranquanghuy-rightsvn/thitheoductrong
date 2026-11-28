// Giỏ hàng và thanh toán. Giỏ lưu trong trình duyệt (localStorage); bấm Đặt hàng thì đơn được gửi
// về trang quản trị (ORDER_API bên dưới), máy chủ tự tính lại tiền theo bảng giá.
(() => {
  // [slug, tên, giá VND/kg (0 = Liên hệ), còn hàng (1/0)]. Số kg sống hỏi máy chủ lúc tải trang.
  // Danh sách do scripts/build.py sinh từ data/products.json - KHÔNG sửa tay (build lại sẽ ghi đè).
  const CATALOG = [
    ['ba-chi-co-suon', 'Ba chỉ có sườn', 140000, 1],
    ['ba-chi-rut-suon', 'Ba chỉ rút sườn', 155000, 1],
    ['suon-gia-suon-cay', 'Sườn già (sườn cây)', 140000, 1],
    ['nac-vai', 'Nạc vai', 120000, 1],
    ['thit-dui', 'Thịt đùi', 120000, 1],
    ['ma-heo', 'Má heo', 140000, 1],
    ['chan-gio-truoc', 'Chân giò trước', 110000, 1],
    ['chan-gio-sau', 'Chân giò sau', 110000, 1],
    ['long-non', 'Lòng non', 60000, 1],
    ['pheo-ruot-gia', 'Phèo (ruột già)', 60000, 1],
    ['da-day-bao-tu', 'Dạ dày (bao tử)', 140000, 1],
    ['tim-heo', 'Tim heo', 140000, 1],
    ['gan-heo', 'Gan heo', 60000, 1],
    ['cat-heo', 'Cật heo', 60000, 1],
    ['xuong-dau-heo', 'xương đầu heo', 60000, 1],
    ['xuong-lon-xon', 'Xương lộn xộn', 80000, 1],
    ['tiet-heo', 'Tiết heo', 0, 1],
    ['mo-phan', 'Mỡ phần', 80000, 1],
    ['oc-heo', 'Óc heo', 90000, 1],
    ['tai-heo', 'Tai heo', 140000, 1],
    ['luoi-heo', 'Lưỡi heo', 150000, 1],
  ].map(([slug, name, price, available]) => ({ slug, name, price, stock: available ? null : 0 }));
  // stock: số kg còn lại; null = còn hàng nhưng chưa biết số kg (chưa hỏi xong máy chủ).

  // Gốc website tính từ vị trí file này (assets/js/cart.js), đúng ở mọi độ sâu thư mục.
  const ROOT = new URL('../../', document.currentScript.src).href;
  // Địa chỉ trang quản trị: nhận đơn (POST) + trả tồn kho sống (GET ?action=stock).
  // Đổi khi triển khai lại trang quản trị ra địa chỉ mới (xem GAS.md).
  const ORDER_API = 'https://script.google.com/macros/s/AKfycbyxity_xokKxAfFCZYomxDP4fo2UMNOws2sGdrSU2a6aTCg_x9SKj978Ym92D5Q_MG5/exec';
  const KEY = 'ductrong-cart';
  const HOTLINE = '0986 380 170';
  const STEP = 0.5;      // nút +/- mỗi lần 0,5 kg
  const PRECISION = 10;  // nhận số lẻ tới 0,1 kg (vd 2,3 kg)
  const MIN_QTY = 0.1;
  const UNKNOWN_MAX = 500; // trần tạm khi chưa biết số kg; máy chủ vẫn kiểm tra lúc đặt

  const bySlug = (slug) => CATALOG.find((product) => product.slug === slug);
  const round = (value) => Math.round(Number(value) * PRECISION) / PRECISION;
  const known = (product) => product.stock !== null;
  const limit = (product) => (known(product) ? product.stock : UNKNOWN_MAX);
  // Làm tròn 0,1 kg, không vượt tồn kho. Trả về 0 nếu không hợp lệ.
  const clamp = (qty, product) => {
    const rounded = round(qty);
    return Number.isFinite(rounded) && rounded >= MIN_QTY ? Math.min(rounded, limit(product)) : 0;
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

  const money = (value) => `${Math.round(value).toLocaleString('vi-VN')} đ`;
  const kg = (value) => `${round(value).toLocaleString('vi-VN')} kg`;
  const lines = () => Object.entries(load()).map(([slug, qty]) => {
    const product = bySlug(slug);
    return { ...product, qty, amount: Math.round(product.price * qty) };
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

  // ---------- Tồn kho: nhãn "Còn X kg" / "Hết hàng" và nút "Thêm vào giỏ" ----------
  const applyStock = () => {
    document.querySelectorAll('[data-stock]').forEach((node) => {
      const product = bySlug(node.dataset.stock);
      if (!product) return;
      node.textContent = !known(product) ? 'Còn hàng' : product.stock > 0 ? `Còn ${kg(product.stock)}` : 'Hết hàng';
      node.classList.toggle('is-out', product.stock === 0);
    });
    document.querySelectorAll('[data-add]').forEach((button) => {
      const product = bySlug(button.dataset.add);
      if (!product) return;
      const out = product.stock === 0;
      if (out === button.disabled) return;
      button.disabled = out;
      if (out) button.textContent = 'Hết hàng';
      else button.innerHTML = '<svg class="ic" aria-hidden="true"><use href="#i-cart"></use></svg>Thêm vào giỏ';
    });
  };
  // Nhận số kg mới nhất {slug: kg} (từ máy chủ lúc tải trang hoặc khi đặt hàng).
  const STOCK_KEY = 'ductrong-stock';
  const STOCK_TTL = 20000; // chuyển trang trong 20 giây dùng lại số vừa hỏi, đỡ chờ
  const updateStock = (map) => {
    if (!map || typeof map !== 'object') return;
    Object.entries(map).forEach(([slug, value]) => {
      const product = bySlug(slug);
      const next = round(value);
      if (product && Number.isFinite(next) && next >= 0) product.stock = next;
    });
    try { sessionStorage.setItem(STOCK_KEY, JSON.stringify({ at: Date.now(), map })); } catch { /* bỏ qua */ }
    applyStock();
    refresh(); // chỉ được gọi sau khi trang đã khởi tạo xong (fetch, gửi đơn)
  };
  // Tồn kho SỐNG: hỏi trang quản trị (không chờ build website). Lỗi mạng thì giữ nhãn in sẵn,
  // máy chủ vẫn chặn đơn vượt tồn kho.
  const loadStock = () => {
    let cached = null;
    try { cached = JSON.parse(sessionStorage.getItem(STOCK_KEY)); } catch { /* bỏ qua */ }
    if (cached && cached.map && Date.now() - cached.at < STOCK_TTL) {
      Object.entries(cached.map).forEach(([slug, value]) => { const p = bySlug(slug); if (p) p.stock = round(value); });
      return;
    }
    fetch(`${ORDER_API}?action=stock`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => { if (data && data.ok) updateStock(data.stock); })
      .catch(() => { /* giữ nhãn in sẵn */ });
  };
  loadStock();

  // ---------- Cửa sổ chọn số kg khi bấm "Thêm vào giỏ" ----------
  // Đọc số kg khách gõ: nhận cả dấu phẩy (1,5) lẫn dấu chấm (1.5).
  const parseKg = (text) => {
    const value = String(text).trim().replace(',', '.');
    if (!/^\d+(\.\d+)?$/.test(value)) return { error: 'Vui lòng nhập số kg hợp lệ, ví dụ 0,5 hoặc 1,5.' };
    if (!/^\d+(\.\d)?$/.test(value)) return { error: 'Chỉ nhập tối đa 1 chữ số sau dấu phẩy, ví dụ 2,3 kg.' };
    const qty = Number(value);
    if (!(qty > 0)) return { error: 'Số kg phải lớn hơn 0.' };
    return { qty };
  };

  let picker;
  const buildPicker = () => {
    const title = el('h2', { className: 'qty-dialog__title', id: 'qty-dialog-title' });
    const price = el('p', { className: 'qty-dialog__price' });
    const stock = el('p', { className: 'qty-dialog__stock' });
    const input = el('input', { type: 'text', inputMode: 'decimal', id: 'qty-dialog-input', autocomplete: 'off' });
    input.setAttribute('aria-describedby', 'qty-dialog-error');
    const minus = el('button', { type: 'button', className: 'qty-dialog__step', textContent: '−' });
    minus.setAttribute('aria-label', 'Bớt 0,5 kg');
    const plus = el('button', { type: 'button', className: 'qty-dialog__step', textContent: '+' });
    plus.setAttribute('aria-label', 'Thêm 0,5 kg');
    const presets = [0.5, 1, 2].map((value) => el('button', {
      type: 'button', className: 'qty-dialog__preset', textContent: kg(value), onclick: () => { input.value = String(value).replace('.', ','); update(); },
    }));
    const total = el('p', { className: 'qty-dialog__total' });
    const error = el('p', { className: 'qty-dialog__error', id: 'qty-dialog-error', role: 'alert' });
    const cancel = el('button', { type: 'button', className: 'qty-dialog__cancel', textContent: 'Hủy' });
    const confirm = el('button', { type: 'submit', className: 'qty-dialog__ok', textContent: 'Xác nhận thêm vào giỏ' });
    const form = el('form', { method: 'dialog', noValidate: true },
      title, price, stock,
      el('label', { className: 'qty-dialog__label', htmlFor: 'qty-dialog-input', textContent: 'Số lượng (kg)' }),
      el('div', { className: 'qty-dialog__row' }, minus, input, plus, el('span', { textContent: 'kg' })),
      el('div', { className: 'qty-dialog__presets' }, ...presets),
      total, error,
      el('div', { className: 'qty-dialog__actions' }, cancel, confirm));
    const dialog = el('dialog', { className: 'qty-dialog' }, form);
    dialog.setAttribute('aria-labelledby', 'qty-dialog-title');
    document.body.append(dialog);

    let product = null;
    let room = 0; // số kg còn được thêm = tồn kho - số đã có trong giỏ
    const check = () => {
      const result = parseKg(input.value);
      if (!result.error && result.qty > room) {
        const inCart = load()[product.slug] || 0;
        result.error = !known(product) ? `Mỗi lần thêm tối đa ${kg(room)}.`
          : inCart ? `Chỉ còn ${kg(product.stock)} (trong giỏ đã có ${kg(inCart)}), bạn thêm được tối đa ${kg(room)}.`
            : `Chỉ còn ${kg(product.stock)}.`;
      }
      return result;
    };
    const update = () => {
      const result = check();
      const empty = !input.value.trim();
      error.textContent = empty ? '' : (result.error || '');
      input.setAttribute('aria-invalid', String(Boolean(result.error) && !empty));
      confirm.disabled = Boolean(result.error);
      const qty = result.error ? 0 : result.qty;
      total.textContent = !qty ? 'Tạm tính: —'
        : product.price ? `Tạm tính: ${kg(qty)} × ${money(product.price)} = ${money(product.price * qty)}`
          : `Tạm tính: ${kg(qty)} × giá liên hệ`;
      const current = parseKg(input.value).qty || 0;
      minus.disabled = current - STEP < MIN_QTY;
      plus.disabled = current + STEP > room;
      presets.forEach((button, i) => { button.disabled = [0.5, 1, 2][i] > room; });
    };
    const stepBy = (delta) => {
      const current = parseKg(input.value).qty || 0;
      const next = Math.min(Math.max(round(current + delta), STEP), room);
      input.value = String(round(next)).replace('.', ',');
      update();
    };
    minus.addEventListener('click', () => stepBy(-STEP));
    plus.addEventListener('click', () => stepBy(STEP));
    input.addEventListener('input', update);
    cancel.addEventListener('click', () => dialog.close());
    dialog.addEventListener('click', (event) => { if (event.target === dialog) dialog.close(); }); // bấm nền tối
    form.addEventListener('submit', (event) => {
      event.preventDefault();
      const result = check();
      if (result.error) {
        error.textContent = result.error;
        input.setAttribute('aria-invalid', 'true');
        input.focus();
        return;
      }
      const next = round((load()[product.slug] || 0) + result.qty);
      setQty(product.slug, next);
      dialog.close();
      notify(`Đã thêm ${kg(result.qty)} ${product.name}. Trong giỏ: ${kg(load()[product.slug] || next)}.`);
    });

    return {
      open(target) {
        product = target;
        room = round(limit(product) - (load()[product.slug] || 0));
        title.textContent = product.name;
        price.textContent = product.price ? `${money(product.price)}/kg` : 'Giá: Liên hệ';
        const inCart = load()[product.slug] || 0;
        stock.textContent = `${known(product) ? `Còn ${kg(product.stock)}` : 'Còn hàng'}${inCart ? ` · trong giỏ đã có ${kg(inCart)}` : ''}`;
        input.value = String(Math.min(1, room)).replace('.', ',');
        update();
        dialog.showModal();
        input.focus();
        input.select();
      },
    };
  };

  document.addEventListener('click', (event) => {
    const button = event.target.closest('[data-add]');
    if (!button || button.disabled) return;
    // data-add là slug; trang cũ còn trong bộ nhớ đệm có thể vẫn dùng tên sản phẩm.
    const product = bySlug(button.dataset.add) || CATALOG.find((item) => item.name === button.dataset.add);
    if (!product) return;
    if (product.stock === 0) { notify(`${product.name} đã hết hàng.`); applyStock(); return; }
    const inCart = load()[product.slug] || 0;
    if (round(limit(product) - inCart) < MIN_QTY) {
      notify(`${product.name}: chỉ còn ${kg(product.stock)}, trong giỏ đã đủ.`);
      return;
    }
    if (typeof HTMLDialogElement !== 'function') {
      // Trình duyệt rất cũ không có <dialog>: thêm 1 kg như trước.
      setQty(product.slug, inCart + Math.min(1, limit(product) - inCart));
      notify(`Đã thêm ${product.name}. Trong giỏ: ${kg(load()[product.slug])}.`);
      return;
    }
    picker = picker || buildPicker();
    picker.open(product);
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
        type: 'number', min: MIN_QTY, max: limit(item), step: 1 / PRECISION, value: item.qty, inputMode: 'decimal',
        // Ô trống hoặc nhập sai thì giữ số cũ; muốn bỏ sản phẩm dùng nút Xóa.
        onchange: (event) => {
          const wanted = round(event.target.value);
          if (known(item) && wanted > item.stock) notify(`${item.name}: chỉ còn ${kg(item.stock)}.`);
          setQty(item.slug, clamp(wanted, item) || item.qty);
        },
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
          control('−', `Giảm ${item.name}`, 'minus', () => setQty(item.slug, Math.max(item.qty - STEP, MIN_QTY)), item.qty <= MIN_QTY),
          input,
          control('+', `Tăng ${item.name}`, 'plus', () => setQty(item.slug, item.qty + STEP), item.qty >= limit(item)),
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
  const form = document.querySelector('#checkout-form');
  const done = document.querySelector('#order-done');

  // ---------- Thanh toán bằng QR ----------
  // Tài khoản THẬT của chủ cửa hàng. Mã VietQR tạo động qua img.vietqr.io: tự điền số tiền + nội dung
  // chuyển khoản = mã đơn. Dịch vụ lỗi thì quay về ảnh VietQR tĩnh (không có số tiền) xuất từ app.
  const QR = {
    bin: '970415', // mã ngân hàng VietinBank theo chuẩn VietQR (NAPAS)
    image: 'assets/images/qr-vietinbank.webp',
    bank: 'VietinBank – CN Lâm Đồng – PGD Đức Trọng',
    account: '102874031778',
    owner: 'DOAN VAN LAM',
  };

  // Mã đơn 4 ký tự: 2 chữ + 2 số, bỏ ký tự dễ nhầm (0, 1, I, L, O). Tạo sẵn trước khi đặt để
  // in vào mã QR; giữ trong sessionStorage để tải lại trang (lỡ đã chuyển khoản) vẫn đúng mã.
  // Máy chủ dùng đúng mã này (GAS.md mục IV), chỉ đổi khi trùng đơn cũ.
  const CODE_KEY = 'ductrong-order-code';
  const LETTERS = 'ABCDEFGHJKMNPQRSTUVWXYZ';
  const DIGITS = '23456789';
  const pick = (chars) => chars[crypto.getRandomValues(new Uint32Array(1))[0] % chars.length];
  const newCode = () => pick(LETTERS) + pick(LETTERS) + pick(DIGITS) + pick(DIGITS);
  const CODE_RE = new RegExp(`^[${LETTERS}]{2}[${DIGITS}]{2}$`);
  let orderCode = '';
  try { orderCode = sessionStorage.getItem(CODE_KEY) || ''; } catch { /* bộ nhớ bị chặn */ }
  const setCode = (code) => {
    orderCode = code;
    try { sessionStorage.setItem(CODE_KEY, code); } catch { /* chỉ giữ trong trang này */ }
  };
  if (!CODE_RE.test(orderCode)) setCode(newCode());

  const qrBox = document.querySelector('#qr-box');
  const qrImage = document.querySelector('#qr-img');
  let qrFallback = false;
  // Số tiền chỉ điền khi mọi món đều có giá (giá "Liên hệ" thì để khách tự nhập).
  const updateQr = () => {
    if (!qrImage) return;
    const items = lines();
    const amount = items.length && items.every((item) => item.price) ? subtotal(items) : 0;
    document.querySelector('#qr-code').textContent = orderCode;
    if (qrFallback) return;
    const params = new URLSearchParams({ addInfo: orderCode, accountName: QR.owner });
    if (amount) params.set('amount', String(amount));
    const src = `https://img.vietqr.io/image/${QR.bin}-${QR.account}-compact2.png?${params}`;
    if (qrImage.getAttribute('src') !== src) qrImage.src = src;
  };
  if (qrBox && qrImage) {
    const showQr = (ready) => {
      document.querySelector('#qr-ready').hidden = !ready;
      document.querySelector('#qr-empty').hidden = ready;
    };
    qrImage.addEventListener('error', () => {
      if (!qrFallback) { // VietQR động lỗi -> ảnh tĩnh; khách tự nhập số tiền + nội dung
        qrFallback = true;
        document.querySelector('#qr-static-note').hidden = false;
        qrImage.src = new URL(QR.image, ROOT).href;
        return;
      }
      showQr(false);
      syncPayment();
    });
    ['bank', 'account', 'owner'].forEach((key) => { document.querySelector(`#qr-${key}`).textContent = QR[key]; });
    showQr(true);
  }

  // ---------- Nhớ thông tin người nhận ----------
  // Đặt thành công thì lưu tên, SĐT, xã, địa chỉ vào máy khách; lần sau tự điền sẵn.
  const CUSTOMER_KEY = 'ductrong-customer';
  const CUSTOMER_FIELDS = ['name', 'phone', 'ward', 'address'];
  const fillCustomer = () => {
    if (!form) return;
    let saved = {};
    try { saved = JSON.parse(localStorage.getItem(CUSTOMER_KEY)) || {}; } catch { /* bộ nhớ bị chặn hoặc dữ liệu hỏng */ }
    CUSTOMER_FIELDS.forEach((key) => {
      const field = form.elements[key];
      const value = typeof saved[key] === 'string' ? saved[key] : '';
      if (!field || !value || field.value.trim() && field.tagName !== 'SELECT') return;
      if (field.tagName === 'SELECT' && ![...field.options].some((option) => option.value === value)) return;
      field.value = value;
    });
  };
  const saveCustomer = (payload) => {
    const data = Object.fromEntries(CUSTOMER_FIELDS.map((key) => [key, payload[key]]));
    try { localStorage.setItem(CUSTOMER_KEY, JSON.stringify(data)); } catch { /* bỏ qua */ }
  };
  fillCustomer();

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

  const refresh = () => { render(); updateQr(); };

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
      code: orderCode,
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
      // Máy chủ trả số kg còn lại mới nhất: cập nhật nhãn và giới hạn giỏ (kể cả khi bị từ chối vì vượt tồn kho).
      if (reply.stock) updateStock(reply.stock);
      if (!reply.ok) throw new Error(reply.error || 'Gửi đơn không thành công');
      saveCustomer(payload);
      setCode(newCode()); // đơn sau dùng mã mới
      save({});
      form.reset();
      fillCustomer();
      refresh();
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

  refresh();
  applyStock();
  window.addEventListener('storage', (event) => { if (event.key === KEY) refresh(); });
  window.addEventListener('pageshow', (event) => { if (event.persisted) refresh(); });
})();
