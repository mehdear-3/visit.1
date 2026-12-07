
(function () {
  if (!window.V || !V.invoice || typeof V.invoice.show !== "function") return;

  const originalShow = V.invoice.show;
  const imageUrl = new URL("invoice-pattern.png", window.location.href).href;

  const watermarkCSS = `
    .sheet {
      position: relative;
      isolation: isolate;
    }

    .wm-grid {
      position: absolute;
      inset: 0;
      z-index: 0;
      display: grid;
      grid-template-columns: repeat(4, minmax(0, 1fr));
      grid-template-rows: repeat(6, minmax(0, 1fr));
      gap: 12px;
      padding: 18px;
      opacity: .035;
      pointer-events: none;
      overflow: hidden;
    }

    .wm-grid img {
      display: block;
      width: 100%;
      height: 100%;
      object-fit: contain;
    }

    .sheet > *:not(.wm-grid) {
      position: relative;
      z-index: 1;
    }

    @media print {
      .wm-grid {
        opacity: .035;
        print-color-adjust: exact;
        -webkit-print-color-adjust: exact;
      }
    }
  `;

  const watermarkImages = Array.from(
    { length: 24 },
    () => `<img src="${imageUrl}" alt="" />`
  ).join("");

  function showInvoice(inv) {
    const nativeOpen = window.open;

    window.open = function (...args) {
      const w = nativeOpen.apply(window, args);

      if (!w) return w;

      const originalWrite = w.document.write.bind(w.document);

      w.document.write = function (html) {
        let output = String(html);

        output = output.replace(
          "</style>",
          watermarkCSS + "\n</style>"
        );

        output = output.replace(
          '<div class="sheet">',
          '<div class="sheet"><div class="wm-grid" aria-hidden="true">' +
            watermarkImages +
            "</div>"
        );

        return originalWrite(output);
      };

      return w;
    };

    try {
      return originalShow.call(this, inv);
    } finally {
      window.open = nativeOpen;
    }
  }

  V.invoice.show = showInvoice;
  V.invoice.open = showInvoice;
})();
