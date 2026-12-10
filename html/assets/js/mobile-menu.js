// Menu dạng ngăn kéo trên điện thoại và máy tính bảng.
(() => {
  const menu = document.querySelector('#menuSide');
  const opener = document.querySelector('.menu-toggle');
  if (!menu || !opener) return;

  const header = opener.closest('header');

  const setOpen = (open) => {
    // Ngăn kéo bắt đầu ngay dưới header để nút 3 gạch / X không bị che.
    if (open && header) menu.style.setProperty('--menu-top', `${Math.max(0, header.getBoundingClientRect().bottom)}px`);
    menu.classList.toggle('active', open);
    document.body.classList.toggle('menu-open', open);
    opener.setAttribute('aria-expanded', String(open));
    opener.setAttribute('aria-label', open ? 'Đóng menu' : 'Mở menu');
  };

  opener.addEventListener('click', () => setOpen(!menu.classList.contains('active')));
  menu.querySelector('#close-menumobile')?.addEventListener('click', () => setOpen(false));
  document.addEventListener('keydown', (event) => { if (event.key === 'Escape') setOpen(false); });

  menu.querySelectorAll('.toggle-btn').forEach((button) => {
    button.setAttribute('aria-label', 'Mở danh mục con');
    button.addEventListener('click', (event) => {
      event.preventDefault();
      const submenu = button.closest('li').querySelector(':scope > ul');
      if (!submenu) return;
      const open = submenu.style.display === 'none';
      submenu.style.display = open ? 'block' : 'none';
      button.classList.toggle('active', open);
    });
  });
})();
