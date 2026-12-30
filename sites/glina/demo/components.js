/* ГЛИНА · Общие команды слайдера и диалогов. Работают и при открытии через file://. */
(() => {
  "use strict";

  function pad(number) {
    return String(number).padStart(2, "0");
  }

  // Кнопки переключаются на один кадр. Прямые переходы Home/End задаёт конкретный альбом.
  function bindGallery(root, move, {
    first, last,
    swipeTarget = root,
    canSwipe = () => true,
    distance = 54,
    axisRatio = 2,
    ignoreModifiers = false
  } = {}) {
    for (const button of root.querySelectorAll("button[data-step], button[data-delta]")) {
      const step = Number(button.dataset.step ?? button.dataset.delta);
      button.addEventListener("click", () => move(step));
    }

    const shortcuts = new Map([
      ["ArrowLeft", () => move(-1)],
      ["ArrowRight", () => move(1)],
      ["Home", first],
      ["End", last]
    ]);
    root.addEventListener("keydown", event => {
      if (ignoreModifiers && (event.altKey || event.ctrlKey || event.metaKey)) return;
      const run = shortcuts.get(event.key);
      if (!run) return;
      event.preventDefault();
      run();
    });

    // Не мешаем вертикальной прокрутке, увеличению и жестам двумя пальцами.
    let origin = null;
    swipeTarget.addEventListener("touchstart", event => {
      origin = event.touches.length === 1 && canSwipe() ? event.touches[0] : null;
    }, { passive: true });
    swipeTarget.addEventListener("touchcancel", () => { origin = null; });
    swipeTarget.addEventListener("touchend", event => {
      const start = origin;
      origin = null;
      if (!start || event.touches.length || !canSwipe()) return;
      const end = event.changedTouches[0];
      const dx = end.clientX - start.clientX;
      const dy = end.clientY - start.clientY;
      if (Math.abs(dx) > distance && Math.abs(dx) > Math.abs(dy) * axisRatio) {
        move(dx < 0 ? 1 : -1);
      }
    }, { passive: true });
  }

  window.Glina = Object.freeze({ pad, bindGallery });
})();
