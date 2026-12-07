
/* VISIT — حذف حالت ارائه به مشتری و اصلاح چیدمان */
(function () {
  'use strict';

  // حالت مشتری دیگر قابل فعال‌سازی نیست
  V.cm = false;
  V.enterCm = function () {
    V.toast('این قابلیت غیرفعال شده است');
  };
  V.exitCm = function () {
    V.cm = false;
  };

  // حذف دکمه حالت ارائه از صفحه امروز
  const oldHome = V.views.home;
  V.views.home = function () {
    const root = oldHome();
    root.querySelectorAll('button').forEach(button => {
      if (button.textContent.includes('حالت ارائه به مشتری')) {
        button.remove();
      }
    });
    return root;
  };

  // حذف گزینه حالت ارائه از منوی بیشتر
  const oldMore = V.views.more;
  V.views.more = function () {
    const root = oldMore();
    root.querySelectorAll('.row').forEach(row => {
      if (row.textContent.includes('حالت ارائه به مشتری')) {
        row.remove();
      }
    });
    return root;
  };

  // اصلاح چیدمان ردیف‌های سبد و فهرست مشتریان
  const oldRender = V.render;
  V.render = function () {
    oldRender();

    const main = V.$('#main');
    if (!main) return;

    if (V.view === 'cart') {
      main.querySelectorAll('.pg > .row:not(.cu)').forEach(row => {
        row.classList.add('visit-cart-row');
      });
    }

    if (V.view === 'custs') {
      main.querySelectorAll('.pg .row').forEach(row => {
        row.classList.add('visit-customer-row');
      });
    }
  };

  // اطمینان از باقی ماندن ناوبری کامل
  V.cm = false;

})();
