(() => {
  const viewer = document.querySelector('#viewer');
  const get = selector => viewer.querySelector(selector);
  const album = Array.from(document.querySelectorAll('.frame'), frame => {
    const cover = frame.classList.contains('cover');
    return {
      trigger: frame.querySelector('.print'),
      image: frame.querySelector('img'),
      year: frame.querySelector(cover ? '.print span:first-child' : '.meta em').textContent,
      title: frame.querySelector(cover ? '.print span:last-of-type' : 'h2').textContent,
      note: frame.querySelector('p').textContent
    };
  });

  const number = Glina.pad;
  let current = 0;
  function show(index) {
    current = (index + album.length) % album.length;
    const { image, title, year, note } = album[current];
    const full = new Image();
    full.alt = image.alt;
    full.src = image.src;
    get('.canvas').replaceChildren(full);
    get('.original').href = image.src;
    get('.count').textContent = number(current + 1) + ' / ' + number(album.length);
    get('#description strong').textContent = year + ' · ' + title;
    get('#description p').textContent = note;
  }

  album.forEach(({ trigger }, index) => {
    trigger.addEventListener('click', () => {
      show(index);
      viewer.showModal();
    });
  });
  get('.close').onclick = () => viewer.close();
  viewer.addEventListener('close', () => {
    if (!viewer.open) get('.canvas').replaceChildren();
  });
  Glina.bindGallery(viewer, step => show(current + step), {
    first: () => show(0),
    last: () => show(album.length - 1),
    swipeTarget: get('.canvas'),
    distance: 48,
    axisRatio: 1.4,
    ignoreModifiers: true
  });
})();
