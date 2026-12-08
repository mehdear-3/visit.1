
/* VISIT — تاریخ فاکتور و صندوق تسویه */

(function () {
  'use strict';

  const money = n => V.rial(Number(n) || 0);
  const unpaid = inv => inv.paymentStatus === 'unpaid';

  // نمایش وضعیت پرداخت روی نسخه چاپی فاکتور
  const originalShow = V.invoice.show;

  V.invoice.show = function (inv, target) {
    const result = originalShow.call(V.invoice, inv, target);
    const w = target || null;

    // در حالت بازکردن معمولی، پنجره را از طریق نامعتبر حدس نمی‌زنیم.
    // وضعیت در فهرست صندوق و اطلاعات ذخیره‌شده معتبر است.
    if (result && inv && inv.paymentStatus === 'unpaid') {
      try {
        const doc = w ? w.document : null;
        const meta = doc && doc.querySelector('.meta');
        if (meta) {
          const status = doc.createElement('div');
          status.textContent = 'وضعیت: پرداخت‌نشده';
          status.style.cssText =
            'color:#ffd19b;font-weight:bold;margin-top:5px';
          meta.appendChild(status);
        }
      } catch (_) {}
    }

    return result;
  };

  // فرم انتخاب تاریخ؛ ساخت مستقیم input برای جلوگیری از تبدیل
  // ناخواسته آن به ورودی متنی توسط calendar.js
  V.invoice.make = function () {
    const c = V.calc();

    if (!c || !Array.isArray(c.rows) || !c.rows.length) {
      V.toast('سبد خرید خالی است');
      return;
    }

    const dateInput = document.createElement('input');
    dateInput.type = 'date';
    dateInput.value = V.today();

    const field = V.h('div', { class: 'fld' },
      V.h('label', {}, 'تاریخ فاکتور'),
      dateInput
    );

    const hint = V.h('div', { class: 'mu' },
      'تاریخ انتخاب‌شده روی فاکتور ثبت می‌شود.'
    );

    let close;

    const cancel = V.h('button', {
      class: 'btn sec',
      type: 'button',
      onclick: () => close()
    }, 'انصراف');

    const confirm = V.h('button', {
      class: 'btn',
      type: 'button',
      onclick: () => {
        const date = dateInput.value;

        if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
          V.toast('لطفاً تاریخ فاکتور را انتخاب کن');
          return;
        }

        const d = new Date(date + 'T12:00:00');
        if (isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== date) {
          V.toast('تاریخ انتخاب‌شده معتبر نیست');
          return;
        }

        close();
        V.invoice.commit(date);
      }
    }, 'تأیید و صدور فاکتور');

    close = V.sheet('تاریخ فاکتور', field, hint,
      V.h('div', { class: 'acts' }, cancel, confirm)
    );
  };

  // ثبت فاکتور جدید با وضعیت پرداخت‌نشده
  V.invoice.commit = async function (invoiceDate) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(String(invoiceDate || ''))) {
      V.toast('تاریخ فاکتور معتبر نیست');
      return;
    }

    const c = V.calc();

    if (!c || !Array.isArray(c.rows) || !c.rows.length) {
      V.toast('سبد خرید خالی است');
      return;
    }

    // پنجره در همان رویداد کلیک باز می‌شود تا مسدود نشود
    const invoiceWindow = window.open('', '_blank');

    if (!invoiceWindow) {
      V.toast('اجازه باز شدن پنجره فاکتور را بده');
      return;
    }

    invoiceWindow.document.write(
      "<meta charset='utf-8'><title>در حال ثبت فاکتور</title>" +
      "<p style='font-family:Tahoma;text-align:center;margin-top:40px'>" +
      "در حال ثبت امن فاکتور...</p>"
    );

    const cart = V.S.cart || {};
    const cust = (V.S.custs || []).find(x => x.id === cart.cust) || {};
    const settings = V.S.set || {};
    const nextNo = (Number(settings.no) || 1000) + 1;

    const updatedProducts = [];

    const items = c.rows.map(r => {
      const p = r.p || {};
      const qty = Number(r.q) || 0;
      const stock = Number(p.stock);
      const backorder = Number.isFinite(stock) ? qty > stock : false;
      const cartItem = cart.items && cart.items[p.id]
        ? cart.items[p.id] : {};

      const updated = { ...p };

      if (Number.isFinite(stock)) {
        updated.stock = stock - qty;
      }

      updatedProducts.push(updated);

      return {
        id: p.id,
        productId: p.id,
        code: p.code || '',
        name: p.name || '',
        unit: p.unit || 'عدد',
        q: qty,
        qty,
        price: Number(p.price) || 0,
        d: Number(cartItem.d) || 0,
        discPct: Number(cartItem.d) || 0,
        total: Number(r.net) || 0,
        backorder
      };
    });

    const buyer = {
      id: cust.id || '',
      name: cust.name || '',
      shop: cust.shop || '',
      phone: cust.phone || '',
      address: cust.address || ''
    };

    const inv = {
      id: Date.now(),
      no: nextNo,
      date: invoiceDate,
      currency: 'ریال',
      seller: { ...(settings.seller || {}) },
      cust: buyer,
      buyer,
      items,
      sub: Number(c.sub) || 0,
      pay: Number(c.pay) || 0,

      // وضعیت مالی فاکتور
      paymentStatus: 'unpaid',
      paidAt: null
    };

    const nextSettings = { ...settings, no: nextNo };

    const nextCart = {
      items: {},
      td: { t: 'p', v: 0 },
      cust: cart.cust || ''
    };

    try {
      if (!V.db || !V.db.d) {
        throw new Error('پایگاه داده در دسترس نیست');
      }

      await new Promise((resolve, reject) => {
        const tx = V.db.d.transaction(
          ['invoices', 'kv', 'products'],
          'readwrite'
        );

        tx.objectStore('invoices').put(inv);
        tx.objectStore('kv').put({
          k: 'settings',
          v: nextSettings
        });
        tx.objectStore('kv').put({
          k: 'cart',
          v: nextCart
        });

        updatedProducts.forEach(p => {
          tx.objectStore('products').put(p);
        });

        tx.oncomplete = resolve;
        tx.onerror = () => reject(
          tx.error || new Error('خطا در ذخیره اطلاعات')
        );
        tx.onabort = () => reject(
          tx.error || new Error('ذخیره فاکتور لغو شد')
        );
      });

      const updatedMap = new Map(
        updatedProducts.map(p => [p.id, p])
      );

      V.S.products = V.S.products.map(
        p => updatedMap.get(p.id) || p
      );

      V.S.set = nextSettings;
      V.S.inv = [inv, ...(V.S.inv || [])];
      V.S.cart = nextCart;

      V.refresh();
      V.invoice.show(inv, invoiceWindow);

    } catch (error) {
      try {
        invoiceWindow.close();
      } catch (_) {}

      console.error('Invoice save failed:', error);
      V.toast('فاکتور ذخیره نشد؛ سبد خرید حفظ شده است');
    }
  };

  // صندوق فاکتورهای تسویه‌نشده
  V.showUnpaidInvoices = function () {
    let rows = (V.S.inv || []).filter(unpaid);

    const content = V.h('div', {});
    const summary = V.h('div', { class: 'box' });

    const draw = () => {
      rows = (V.S.inv || [])
        .filter(unpaid)
        .sort((a, b) => String(b.date).localeCompare(String(a.date)));

      const total = rows.reduce(
        (s, inv) => s + (Number(inv.pay) || 0), 0
      );

      summary.replaceChildren(
        V.h('div', { class: 'mu' }, 'مجموع طلب‌های تسویه‌نشده'),
        V.h('b', {}, money(total)),
        V.h('div', { class: 'mu' },
          'تعداد فاکتور: ' + V.fa(rows.length)
        )
      );

      content.replaceChildren(
        ...(rows.length
          ? rows.map(inv => {
              const customer =
                (inv.cust && (inv.cust.name || inv.cust.shop)) ||
                'مشتری نقدی';

              const row = V.h('div', {
                class: 'box',
                style: 'margin-top:12px'
              },
                V.h('div', { class: 'ln' },
                  V.h('b', {}, 'فاکتور ' + V.fa(inv.no)),
                  V.h('span', { class: 'mu' }, V.jd(inv.date))
                ),
                V.h('div', { class: 'ln' },
                  V.h('span', {}, customer),
                  V.h('b', {}, money(inv.pay))
                ),
                V.h('button', {
                  class: 'btn sec full',
                  onclick: () => V.invoice.show(inv)
                }, 'مشاهده فاکتور'),
                V.h('button', {
                  class: 'btn full',
                  onclick: async () => {
                    if (!confirm(
                      'دریافت کامل مبلغ این فاکتور تأیید می‌شود؟'
                    )) return;

                    const updated = {
                      ...inv,
                      paymentStatus: 'paid',
                      paidAt: V.today()
                    };

                    try {
                      await V.db.put('invoices', updated);

                      V.S.inv = (V.S.inv || []).map(x =>
                        x.id === updated.id ? updated : x
                      );

                      V.toast('تسویه فاکتور ثبت شد');
                      draw();
                      if (V.view === 'home') V.refresh();

                    } catch (e) {
                      V.toast('ثبت تسویه انجام نشد');
                    }
                  }
                }, 'ثبت دریافت وجه')
              );

              return row;
            })
          : [
              V.h('div', { class: 'empty' },
                'هیچ فاکتور پرداخت‌نشده‌ای وجود ندارد.'
              )
            ])
      );
    };

    const close = V.sheet(
      'صندوق پرداخت‌نشده',
      summary,
      content
    );

    draw();
  };

  // افزودن صندوق به صفحه اصلی
  const originalHome = V.views.home;

  V.views.home = function () {
    const root = originalHome();
    const page = root.querySelector('.pg');

    if (!page) return root;

    const rows = (V.S.inv || []).filter(unpaid);
    const total = rows.reduce(
      (s, inv) => s + (Number(inv.pay) || 0), 0
    );

    const box = V.h('div', {
      class: 'box',
      style: 'border-top-color:#e8650f;cursor:pointer',
      onclick: V.showUnpaidInvoices
    },
      V.h('div', { class: 'ln' },
        V.h('b', {}, 'صندوق پرداخت‌نشده'),
        V.h('span', {}, '›')
      ),
      V.h('div', { class: 'mts' },
        V.h('div', { class: 'mt' },
          V.h('div', { class: 'mu' }, 'تعداد فاکتور'),
          V.h('b', {}, V.fa(rows.length))
        ),
        V.h('div', { class: 'mt' },
          V.h('div', { class: 'mu' }, 'مجموع طلب'),
          V.h('b', {}, money(total))
        )
      ),
      V.h('div', { class: 'mu' }, 'برای مشاهده و ثبت تسویه لمس کن')
    );

    page.insertBefore(box, page.children[1] || null);

    return root;
  };

})();
