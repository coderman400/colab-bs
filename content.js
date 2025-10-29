class ColabCellRemover {
  constructor() {
    this.observer = null;
    this.init();
  }

  init() {
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", () => this.start());
    } else {
      this.start();
    }
  }

  start() {
    this.removeHiddenCells();
    this.setupObserver();
    setInterval(() => this.removeHiddenCells(), 1000);
  }

  setupObserver() {
    this.observer = new MutationObserver((mutations) => {
      let shouldCheck = false;

      mutations.forEach((mutation) => {
        if (mutation.type === "childList") {
          mutation.addedNodes.forEach((node) => {
            if (node.nodeType === Node.ELEMENT_NODE) {
              if (
                node.classList &&
                (node.classList.contains("cell") ||
                  node.classList.contains("inputarea") ||
                  node.querySelector(".cell") ||
                  node.querySelector(".inputarea"))
              ) {
                shouldCheck = true;
              }
            }
          });
        } else if (mutation.type === "attributes") {
          if (
            mutation.attributeName === "class" ||
            mutation.attributeName === "style"
          ) {
            if (
              mutation.target.classList &&
              (mutation.target.classList.contains("cell") ||
                mutation.target.classList.contains("inputarea"))
            ) {
              shouldCheck = true;
            }
          }
        }
      });

      if (shouldCheck) {
        this.removeHiddenCells();
      }
    });

    this.observer.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ["class", "style"],
    });
  }

  removeHiddenCells() {
    const cells = document.querySelectorAll(
      ".inputarea.horizontal.layout.code, .inputarea.horizontal.layout.form"
    );

    cells.forEach((cell) => {
      if (this.isCellHidden(cell)) {
        const cellContainer = this.findCellContainer(cell);
        if (cellContainer) {
          cellContainer.remove();
        } else {
          cell.remove();
        }
      }
    });
  }

  findCellContainer(inputArea) {
    return (
      inputArea.closest(".cell") ||
      inputArea.closest("[data-colab-type]") ||
      inputArea.closest(".code_cell") ||
      inputArea.parentElement?.closest(".cell")
    );
  }

  isCellHidden(cell) {
    if (
      cell.classList.contains("cell-hidden") ||
      cell.classList.contains("hidden") ||
      cell.classList.contains("d-none")
    ) {
      return true;
    }

    const style = window.getComputedStyle(cell);
    if (
      style.display === "none" ||
      style.visibility === "hidden" ||
      style.opacity === "0"
    ) {
      return true;
    }

    const cellContainer = cell.closest('[role="gridcell"]') || cell;
    if (cellContainer) {
      const ariaHidden = cellContainer.getAttribute("aria-hidden");
      if (ariaHidden === "true") {
        return true;
      }

      if (
        cellContainer.querySelector('[data-hidden="true"]') ||
        cellContainer.querySelector('.cell-hidden-toggle[aria-pressed="true"]')
      ) {
        return true;
      }
    }

    if (cell.offsetHeight === 0 && cell.offsetWidth === 0) {
      return true;
    }

    if (
      cell.classList.contains("inputarea") &&
      cell.classList.contains("horizontal") &&
      cell.classList.contains("layout") &&
      cell.classList.contains("form") &&
      !cell.classList.contains("code")
    ) {
      return true;
    }

    return false;
  }

  destroy() {
    if (this.observer) {
      this.observer.disconnect();
    }
  }
}

const remover = new ColabCellRemover();

window.addEventListener("beforeunload", () => {
  remover.destroy();
});
