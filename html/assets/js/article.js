// Bài viết: slider ảnh (.tv-slider). Thêm nút trước/sau và chấm chuyển ảnh; vẫn vuốt được bằng tay.
(() => {
  document.querySelectorAll('.tv-slider').forEach((slider) => {
    const track = slider.querySelector('.tv-slider__track');
    const slides = track ? [...track.children] : [];
    if (slides.length < 2) return;

    const makeBtn = (dir) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `tv-slider__btn tv-slider__btn--${dir}`;
      btn.setAttribute('aria-label', dir === 'prev' ? 'Ảnh trước' : 'Ảnh sau');
      btn.innerHTML = '<svg class="ic" aria-hidden="true"><use href="#i-chevron"></use></svg>';
      slider.append(btn);
      return btn;
    };
    const prev = makeBtn('prev');
    const next = makeBtn('next');
    const dots = document.createElement('div');
    dots.className = 'tv-slider__dots';
    const dotBtns = slides.map((slide, i) => {
      const dot = document.createElement('button');
      dot.type = 'button';
      dot.setAttribute('aria-label', `Ảnh ${i + 1}`);
      dot.addEventListener('click', () => track.scrollTo({ left: slide.offsetLeft - track.offsetLeft }));
      dots.append(dot);
      return dot;
    });
    slider.append(dots);

    const step = () => slides[0].getBoundingClientRect().width + parseFloat(getComputedStyle(track).columnGap || 0);
    prev.addEventListener('click', () => track.scrollBy({ left: -step() }));
    next.addEventListener('click', () => track.scrollBy({ left: step() }));

    const update = () => {
      const max = track.scrollWidth - track.clientWidth - 2;
      prev.disabled = track.scrollLeft <= 2;
      next.disabled = track.scrollLeft >= max;
      const current = Math.round(track.scrollLeft / step());
      dotBtns.forEach((dot, i) => dot.setAttribute('aria-current', String(i === current)));
      const hideNav = max <= 0;
      [prev, next, dots].forEach((el) => { el.hidden = hideNav; });
    };
    track.addEventListener('scroll', () => requestAnimationFrame(update), { passive: true });
    window.addEventListener('resize', update);
    update();
  });
})();
