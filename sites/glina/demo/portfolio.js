(() => {
  "use strict";
  const collections = window.COLLECTIONS || [];
  const gallery = document.getElementById("collections");
  const viewer = document.getElementById("viewer");
  const items = [];
  const number = Glina.pad;
  const clone = id => document.getElementById(id).content.firstElementChild.cloneNode(true);
  let current = 0;

  // Keep the full sheet at its natural aspect ratio. Only the visible horizontal
  // interval changes between pieces, including the wider dish in the second set.
  function display(container, {sheet, cut}) {
    const [start, end] = cut;
    const frame = document.createElement("span");
    const image = new Image();
    frame.className = "crop";
    frame.style.setProperty("--slice", end - start);
    frame.style.setProperty("--offset", -100 * start + "%");
    frame.style.setProperty("--ratio", 3 * (end - start));
    image.alt = "";
    image.draggable = false;
    image.addEventListener("load", () => {
      const ratio = image.naturalWidth / image.naturalHeight;
      frame.style.setProperty("--ratio", ratio * (end - start));
    }, {once:true});
    if (container.closest("button")) image.loading = "lazy";
    image.decoding = "async";
    image.src = sheet;
    frame.append(image);
    container.replaceChildren(frame);
  }

  function show(index) {
    current = (index + items.length) % items.length;
    const item = items[current];
    viewer.querySelector(".current").textContent = item.no + "　" + item.title;
    viewer.querySelector("#caption").textContent = item.name;
    display(viewer.querySelector(".piece"), item);
    if (!viewer.open) viewer.showModal();
  }

  collections.forEach((collection, i) => {
    const {title, names, cuts, table, sheet} = collection;
    const section = clone("series");
    const titleNode = section.querySelector("h2");
    const step = section.querySelector(".step");
    const shelf = section.querySelector("ol");
    const photo = section.querySelector(".table");
    const next = collections[i + 1];
    section.id = "set-" + (i + 1);
    titleNode.textContent = title;
    section.querySelector(".technique").textContent = collection.technique || "";
    titleNode.id = section.id + "-title";
    section.setAttribute("aria-labelledby", titleNode.id);
    step.href = next ? "#set-" + (i + 2) : "#top";
    step.querySelector("span").textContent = number(i + 1) + " / " + number(collections.length);
    step.setAttribute("aria-label", next ? "К следующей коллекции «" + next.title + "»" : "Наверх");
    if (!next) step.classList.add("up");
    photo.alt = "Коллекция «" + title + "» на столе";
    photo.src = table;
    shelf.start = 17 + items.length;
    names.forEach((name, j) => {
      const index = items.length;
      const item = {title, name, sheet, cut:cuts[j], no:index + 17};
      items.push(item);
      const li = clone("item");
      const button = li.querySelector("button");
      button.querySelector(".num").textContent = item.no;
      button.querySelector(".name").textContent = name;
      button.setAttribute("aria-label", "Рассмотреть изделие " + item.no + ". " + name);
      display(button.querySelector(".piece"), item);
      button.addEventListener("click", () => show(index));
      shelf.append(li);
    });
    gallery.append(section);
  });

  viewer.querySelector(".close").addEventListener("click", () => viewer.close());
  viewer.addEventListener("click", e => {
    if (e.target === viewer || e.target.classList.contains("piece")) viewer.close();
  });
  Glina.bindGallery(viewer, step => show(current + step));
})();
