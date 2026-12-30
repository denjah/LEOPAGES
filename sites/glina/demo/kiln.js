(() => {
  "use strict";
  const all = selector => [...document.querySelectorAll(selector)];
  const pins = all(".pin");
  const parts = all(".part");
  const stages = all(".stages button");
  const curves = all(".curve");
  const points = all(".dots circle");
  const descriptions = all("#cycle-text p");

  function highlightPart(index) {
    for (const button of [...pins, ...parts]) {
      button.setAttribute("aria-pressed", String(Number(button.dataset.part) === index));
    }
    // On a phone, keep the selected point and its explanation in view together.
    if (matchMedia("(max-width:760px)").matches) {
      const pin = pins[index].getBoundingClientRect();
      const row = parts[index].getBoundingClientRect();
      if (row.bottom - pin.top < innerHeight - 36) {
        if (row.bottom > innerHeight - 12) window.scrollBy(0, row.bottom - innerHeight + 20);
        else if (pin.top < 12) window.scrollBy(0, pin.top - 20);
      }
    }
  }

  function showStage(index) {
    stages.forEach((stage, i) => {
      const active = i === index;
      stage.setAttribute("aria-pressed", String(active));
      curves[i].classList.toggle("selected", active);
      descriptions[i].hidden = !active;
    });
    points.forEach((point, i) => point.classList.toggle("lit", i === index || i === index + 1));
  }

  function connect(buttons, select) {
    buttons.forEach((button, index) => {
      button.addEventListener("click", () => select(index));
      button.addEventListener("keydown", event => {
        if (event.altKey || event.metaKey || event.ctrlKey) return;
        let next;
        switch (event.key) {
          case "ArrowUp":
          case "ArrowLeft": next = (index + buttons.length - 1) % buttons.length; break;
          case "ArrowDown":
          case "ArrowRight": next = (index + 1) % buttons.length; break;
          case "Home": next = 0; break;
          case "End": next = buttons.length - 1; break;
          default: return;
        }
        event.preventDefault();
        select(next);
        buttons[next].focus();
      });
    });
  }

  connect(pins, highlightPart);
  connect(parts, highlightPart);
  connect(stages, showStage);
  curves.forEach((curve, i) => curve.addEventListener("click", () => showStage(i)));
  showStage(0);
})();
