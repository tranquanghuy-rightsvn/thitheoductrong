// Trang chủ: lọc nhanh danh sách sản phẩm theo tên khi gõ (không phân biệt dấu, hoa thường).
(() => {
  const input = document.querySelector('#prod-search');
  const grid = document.querySelector('#prod-grid');
  if (!input || !grid) return;
  const empty = document.querySelector('#prod-empty');
  const normalize = (text) => text.toLowerCase().normalize('NFD')
    .replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/\s+/g, ' ').trim();
  const items = [...grid.querySelectorAll(':scope > li')].map((li) => ({
    li,
    name: normalize(`${li.querySelector('h3')?.textContent || ''} ${li.dataset.search || ''}`), // gồm tên gọi khác (data-search)
  }));

  const filter = () => {
    const words = normalize(input.value).split(' ').filter(Boolean);
    let shown = 0;
    items.forEach(({ li, name }) => {
      const match = words.every((word) => name.includes(word));
      li.hidden = !match;
      if (match) shown += 1;
    });
    if (empty) empty.hidden = shown > 0;
  };

  input.addEventListener('input', filter);
  input.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') { input.value = ''; filter(); }
  });
})();
