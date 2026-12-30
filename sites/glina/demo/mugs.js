(() => {
  "use strict";
  const gallery = Array.from(document.querySelectorAll(".mug"));
  const viewer = document.getElementById("viewer");
  const count = viewer.querySelector(".number");
  const caption = viewer.querySelector("#caption");
  const photo = viewer.querySelector(".viewer-picture img");
  const pad = Glina.pad;
  const zoom = viewer.querySelector(".zoom");
  let current = 0;

  function magnify(active) {
    zoom.setAttribute("aria-pressed", String(active));
    zoom.setAttribute("aria-label", active ? "Вернуть исходный масштаб" : "Увеличить фото");
    zoom.scrollLeft = (zoom.scrollWidth - zoom.clientWidth) / 2;
    zoom.scrollTop = (zoom.scrollHeight - zoom.clientHeight) / 2;
  }
  zoom.addEventListener("click", () => magnify(zoom.getAttribute("aria-pressed") !== "true"));

  function present(index) {
    current = (index + gallery.length) % gallery.length;
    const mug = gallery[current];
    const title = mug.querySelector(".name").textContent;
    const time = mug.querySelector("time").textContent;
    count.textContent = pad(current + 1) + " / " + pad(gallery.length);
    caption.textContent = time + "　" + title;
    magnify(false);
    photo.src = mug.href;
    photo.alt = "Кружка «" + title + "»";
    if (!viewer.open) viewer.showModal();
  }

  gallery.forEach((mug, index) => {
    mug.addEventListener("click", event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || !viewer.showModal) return;
      event.preventDefault();
      present(index);
    });
  });
  viewer.querySelector(".close").addEventListener("click", () => viewer.close());
  viewer.addEventListener("click", event => {
    if (event.target === viewer || event.target.classList.contains("viewer-picture")) viewer.close();
  });
  viewer.addEventListener("keydown", event => {
    switch (event.key) {
      case "+":
      case "=": magnify(true); break;
      case "-": magnify(false); break;
      default: return;
    }
    event.preventDefault();
  });

  Glina.bindGallery(viewer, step => present(current + step), {
    first: () => present(0),
    last: () => present(gallery.length - 1),
    canSwipe: () => zoom.getAttribute("aria-pressed") !== "true"
  });
})();
