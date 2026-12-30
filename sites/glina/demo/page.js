(() => {
  "use strict";
  const $ = (selector, root = document) => root.querySelector(selector);
  const all = (selector, root = document) => Array.from(root.querySelectorAll(selector));
  const pad = Glina.pad;

  for (const picture of all(".interlude picture, .photo-pair picture")) {
    const img = $("img", picture);
    const fallback = () => $("source", picture)?.remove();
    img.addEventListener("error", fallback, {once:true});
    if (img.complete && !img.naturalWidth) fallback();
  }

  const arrows = (root, move) => Glina.bindGallery(root, move, { distance: 60 });

  const hero = $(".hero");
  const slides = all(".hero-photos img");
  const names = ["Гончарный круг", "Мастерская", "Обработка дна чаши"];
  let slide = 0;
  arrows(hero, step => {
    slide = (slide + step + slides.length) % slides.length;
    slides.forEach((img, i) => img.classList.toggle("active", i === slide));
    hero.dataset.slide = slide;
    $("#current").textContent = pad(slide + 1);
    $("#slide-title").textContent = names[slide] + ", кадр " + (slide + 1) + " из " + slides.length;
  });

  const menu = $("#menu");
  $(".menu-open").onclick = () => menu.showModal();
  $(".menu-close").onclick = () => menu.close();
  all("a", menu).forEach(link => link.addEventListener("click", () => menu.close()));
  matchMedia("(min-width:761px)").addEventListener("change", e => {
    if (e.matches && menu.open) menu.close();
  });

  // У каждой фотопары свой порядок на странице, а просмотр сквозной.
  const photos = all(".photo-pair .photo");
  const viewer = $("#photo-viewer"), large = new Image();
  let photoIndex = 0;
  function showPhoto(n) {
    photoIndex = (n + photos.length) % photos.length;
    const thumb = $("img", photos[photoIndex]);
    const alternate = $("source", photos[photoIndex]);
    const src = alternate && matchMedia(alternate.media).matches ? alternate.srcset : thumb.src;
    large.src = src;
    large.alt = thumb.alt;
    if (!large.isConnected) $(".photo-canvas .prev", viewer).after(large);
    $("#photo-count").textContent = pad(photoIndex + 1) + " / " + photos.length;
    $("#photo-name").textContent = thumb.alt;
    $("#photo-file").href = src;
  }
  photos.forEach((b, i) => {
    b.onclick = () => {
      showPhoto(i);
      viewer.showModal();
    };
  });
  arrows(viewer, step => showPhoto(photoIndex + step));
  $(".close", viewer).onclick = () => viewer.close();
  viewer.onclick = e => { if(e.target === viewer || e.target === $(".photo-canvas", viewer)) viewer.close(); };
  matchMedia("(max-width:760px)").addEventListener("change", () => {
    if (viewer.open) showPhoto(photoIndex);
  });

  const pieces = [
    "Пиала", "Ваза в полоску", "Рыжая кружка", "Кувшин",
    "Чайник", "Чаша-волна", "Блюдо-цветок", "Ваза с охрой",
    "Чашка в рубчик", "Амфора", "Подсвечник", "Пиала с веткой",
    "Банка с крышкой", "Ваза с носиком", "Чаша в крапинку", "Кружка с мазком"
  ];
  const dialog = $("#object");
  let current = 0;
  const itemImages = {};
  function position(node, index) {
    const photo = itemImages[index + 1];
    node.style.backgroundImage = photo ? 'url("' + photo + '")' : "";
    node.style.backgroundSize = photo ? "contain" : "";
    const column = index % 4, row = Math.floor(index / 4);
    node.style.backgroundPosition = photo ? "center" : column * 100 / 3 + "% " + row * 100 / 3 + "%";
  }
  function present(index) {
    current = (index + pieces.length) % pieces.length;
    position($("#object-view"), current);
    $("#object-title").textContent = pieces[current];
    $("#object-count").textContent = pad(current + 1) + " / " + pieces.length;
  }
  for (const shelf of all(".shelf")) {
    const offset = Number(shelf.dataset.first);
    for (let i = offset; i < offset + 8; i++) {
      const li = document.createElement("li"), button = document.createElement("button");
      const piece = document.createElement("span"), label = document.createElement("span"), number = document.createElement("span");
      button.className = "item";
      button.setAttribute("aria-label", "Рассмотреть изделие " + (i + 1) + ". " + pieces[i]);
      button.setAttribute("aria-haspopup", "dialog");
      piece.className = "piece";
      position(piece, i);
      number.className = "no";
      number.textContent = pad(i + 1);
      label.className = "item-label";
      label.append(number, pieces[i]);
      button.append(piece, label);
      li.append(button);
      shelf.append(li);
      button.onclick = () => {
        present(i);
        dialog.showModal();
      };
    }
  }
  arrows(dialog, step => present(current + step));
  $(".close",dialog).onclick = () => dialog.close();
  dialog.onclick = e => { if (e.target === dialog) dialog.close(); };

  // Только локальная проверка. Нет отправки, записи в хранилище и переходов к мессенджеру.
  const form = $("#request"), visitor = $("#visitor"), phone = $("#phone"), result = $("#result");
  const inputs = [visitor, phone];
  inputs.forEach(input => {
    input.addEventListener("input", () => {
      input.removeAttribute("aria-invalid");
      $("#" + input.id + "-error").textContent = "";
      result.textContent = "";
    });
  });
  form.addEventListener("submit", e => {
    e.preventDefault();
    const contact = phone.value.trim();
    const number = /^\+?[\d\s()\-]+$/.test(contact) && /^\d{10,15}$/.test(contact.replace(/\D/g, ""));
    const handle = /^@[a-z][a-z0-9_]{4,31}$/i.test(contact);
    const errors = [
      /\p{L}/u.test(visitor.value.trim()) ? "" : "Введите имя.",
      number || handle ? "" : "Введите номер из 10–15 цифр или имя Telegram с @."
    ];
    inputs.forEach((input, i) => {
      input.setAttribute("aria-invalid", String(Boolean(errors[i])));
      $("#" + input.id + "-error").textContent = errors[i];
    });
    if (errors.some(Boolean)) {
      result.textContent = "";
      inputs[errors.findIndex(Boolean)].focus();
      return;
    }
    form.reset();
    result.textContent = "Поля заполнены верно. Данные не отправлены, место не забронировано.";
  });
  $("button[type=submit]",form).disabled = false;
})();
