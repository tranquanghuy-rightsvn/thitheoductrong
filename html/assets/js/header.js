// Header: gợi ý tìm kiếm. Danh sách sản phẩm viết sẵn trong HTML (.search-autocomplete > a[hidden]);
// JS chỉ lọc ẩn/hiện theo từ khóa, không tạo nội dung.
(() => {
  const panel = document.querySelector('.nav-menu__formsearchheader');
  const input = panel?.querySelector('#keywordspc');
  const list = panel?.querySelector('.search-autocomplete');
  if (!input || !list) return;
  const button = panel.querySelector('.nav-menu__formsearchheader-button');
  const empty = list.querySelector('[data-empty]');
  const normalize = (text) => text.toLowerCase().normalize('NFD')
    .replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/\s+/g, ' ').trim();
  // Tìm theo tên hiển thị + tên gọi khác (data-search, không hiển thị), vd "thịt ba chỉ", "ba rọi".
  const links = [...list.querySelectorAll('a')].map((link) => ({ link, name: normalize(`${link.textContent} ${link.dataset.search || ''}`) }));

  const filter = () => {
    const words = normalize(input.value).split(' ').filter(Boolean);
    let first = null;
    links.forEach(({ link, name }) => {
      const match = words.length > 0 && words.every((word) => name.includes(word));
      link.hidden = !match;
      if (match && !first) first = link;
    });
    if (empty) empty.hidden = !words.length || Boolean(first);
    list.classList.toggle('is-open', words.length > 0);
    return first;
  };
  const goToFirst = () => {
    const first = filter();
    if (first) location.href = first.href;
  };

  input.addEventListener('input', filter);
  input.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') goToFirst();
    if (event.key === 'Escape') { input.value = ''; filter(); }
  });
  button?.addEventListener('click', goToFirst);
})();
