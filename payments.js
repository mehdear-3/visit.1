
/* VISIT — سیستم امن صدور فاکتور، کنترل موجودی و گردش انبار */

(function () {
  'use strict';

  if (window.__VISIT_PAYMENTS_V5__) return;
  window.__VISIT_PAYMENTS_V5__ = true;

  const money = n => V.rial(Number(n) || 0);
  const unpaid = inv => inv.paymentStatus === 'unpaid';
  let committing = false;

  // نمایش وضعیت پرداخت روی نسخه فاکتور
  const originalShow = V.invoice.show;

  V.invoice.show = function (inv, target) {
    const result = originalShow.call(V.invoice, inv, target);

    if (result && inv && inv.paymentStatus === 'unpaid') {
      try {
        const doc = target ? target.document : null;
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

  // فرم انتخاب تاریخ شمسی
  V.invoice.make = function () {
    const c = V.calc();

    if (!c || !Array.isArray(c.rows) || !c.rows.length) {
      V.toast('سبد خرید خالی است');
      return;
    }

    const today = V.today();
    const dateInput = V.h('input', {
      type: 'text',
      inputmode: 'numeric',
      placeholder: 'سال/ماه/روز',
      value: V.toJalali(today, 'date'),
      autocomplete: 'off'
    });

    const field = V.h('div', { class: 'fld' },
      V.h('label', {}, 'تاریخ فاکتور'),
      dateInput
    );

    const hint = V.h('div', { class: 'mu' },
      'تاریخ را شمسی وارد کن؛ مثال: ۱۴۰۵/۰۹/۱۷'
    );

    let close;

    const cancel = V.h('button', {
      class: 'btn sec',
      type: 'button',
      onclick: () => close()
    }, 'انصراف');

    const confirmBtn = V.h('button', {
      class: 'btn',
      type: 'button',
      onclick: () => {
        const date = V.fromJalali(dateInput.value, 'date');

        if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
          V.toast('تاریخ شمسی معتبر وارد کن');
          return;
        }

        const d = new Date(date + 'T12:00:00');

        if (isNaN(d.getTime()) ||
            d.toISOString().slice(0, 10) !== date) {
          V.toast('تاریخ انتخاب‌شده معتبر نیست');
          return;
        }

        close();
        V.invoice.commit(date);
      }
    }, 'تأیید و صدور فاکتور');

    close = V.sheet(
      'تاریخ فاکتور',
      field,
      hint,
      V.h('div', { class: 'acts' }, cancel, confirmBtn)
    );
  };

  // ثبت امن فاکتور و گردش موجودی
  V.invoice.commit = async function (invoiceDate) {
    if (committing) {
      V.toast('در حال ثبت فاکتور قبلی هستیم');
      return;
    }

    if (!/^\d{4}-\d{2}-\d{2}$/.test(String(invoiceDate || ''))) {
      V.toast('تاریخ فاکتور معتبر نیست');
      return;
    }

    const dateCheck = new Date(invoiceDate + 'T12:00:00');

    if (isNaN(dateCheck.getTime()) ||
        dateCheck.toISOString().slice(0, 10) !== invoiceDate) {
      V.toast('تاریخ انتخاب‌شده معتبر نیست');
      return;
    }

    const c = V.calc();

    if (!c || !Array.isArray(c.rows) || !c.rows.length) {
      V.toast('سبد خرید خالی است');
      return;
    }

    const cart = V.S.cart || {};
    const settings = V.S.set || {};
    const cust = (V.S.custs || []).find(
      x => String(x.id) === String(cart.cust)
    ) || {};

    // تجمیع تعداد کالاهای تکراری
    const quantities = new Map();

    for (const r of c.rows) {
      const p = r.p || {};
      const qty = Number(r.q);

      if (!p.id || !Number.isFinite(qty) || qty <= 0) {
        V.toast('اطلاعات یکی از کالاهای سبد خرید معتبر نیست');
        return;
      }

      const old = quantities.get(p.id);

      if (old) {
        old.qty += qty;
      } else {
        quantities.set(p.id, {
          product: p,
          qty
        });
      }
    }

    // بررسی کمبود موجودی
    const shortages = [];

    for (const entry of quantities.values()) {
      const p = entry.product;
      const stock = Number(p.stock);

      // موجودی ثبت‌نشده را صفر فرض نمی‌کنیم
      if (!Number.isFinite(stock)) continue;

      if (entry.qty > stock) {
        shortages.push({
          name: p.name || 'کالای بدون نام',
          shortage: entry.qty - stock,
          stock,
          requested: entry.qty
        });
      }
    }

    // پنجره فاکتور برای جلوگیری از مسدود شدن توسط مرورگر
    const invoiceWindow = window.open('', '_blank');

    if (!invoiceWindow) {
      V.toast('اجازه باز شدن پنجره فاکتور را بده');
      return;
    }

    invoiceWindow.document.write(
      "<meta charset='utf-8'><title>ثبت فاکتور</title>" +
      "<p style='font-family:Tahoma;text-align:center;margin-top:40px'>" +
      "در حال ثبت امن فاکتور...</p>"
    );

    // تأیید ثبت فروش با موجودی ناکافی
    if (shortages.length) {
      const details = shortages.map(x =>
        '• ' + x.name +
        ' | موجودی: ' + V.fa(x.stock) +
        ' | سفارش: ' + V.fa(x.requested) +
        ' | کسری: ' + V.fa(x.shortage)
      ).join('\n');

      const accepted = window.confirm(
        'هشدار کسری موجودی انبار\n\n' +
        details +
        '\n\nبا وجود کسری موجودی، فاکتور ثبت شود؟'
      );

      if (!accepted) {
        try { invoiceWindow.close(); } catch (_) {}
        V.toast('صدور فاکتور لغو شد');
        return;
      }
    }

    committing = true;

    try {
      if (!V.db || !V.db.d) {
        throw new Error('پایگاه داده در دسترس نیست');
      }

      const nextNo = (Number(settings.no) || 1000) + 1;
      const updatedProducts = [];
      const movements = [];
      const productMap = new Map(
        (V.S.products || []).map(p => [p.id, p])
      );

      // آماده‌سازی ردیف‌های فاکتور
      const items = c.rows.map(r => {
        const p = r.p || {};
        const qty = Number(r.q) || 0;
        const current = productMap.get(p.id) || p;
        const stock = Number(current.stock);
        const cartItem = cart.items && cart.items[p.id]
          ? cart.items[p.id] : {};

        const backorder =
          Number.isFinite(stock) && qty > stock;

        return {
          id: p.id,
          productId: p.id,
          code: p.code || '',
          name: p.name || '',
          unit: p.unit || 'عدد',
          q: qty,
          qty,
          price: Number(p.price) || 0,

          // ذخیره قیمت خرید در لحظه صدور فاکتور
          ...(current.costPrice !== undefined &&
              current.costPrice !== null &&
              current.costPrice !== '' &&
              Number.isFinite(Number(current.costPrice)) &&
              Number(current.costPrice) >= 0
                ? { costPrice: Number(current.costPrice) }
                : {}),

          d: Number(cartItem.d) || 0,
          discPct: Number(cartItem.d) || 0,
          total: Number(r.net) || 0,
          backorder
        };
      });

      // محاسبه موجودی نهایی هر کالا فقط یک بار
      for (const entry of quantities.values()) {
        const p = productMap.get(entry.product.id) || entry.product;
        const stock = Number(p.stock);

        if (!Number.isFinite(stock)) continue;

        const before = stock;
        const after = before - entry.qty;
        const updated = { ...p, stock: after };

        updatedProducts.push(updated);

        movements.push({
          id: 'sale-' + Date.now() + '-' + String(p.id),
          type: 'sale',
          direction: 'out',
          productId: p.id,
          productName: p.name || '',
          quantity: entry.qty,
          before,
          after,
          date: invoiceDate,
          createdAt: new Date().toISOString(),
          invoiceId: null,
          invoiceNo: nextNo,
          description: 'خروج کالا بابت فروش'
        });
      }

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
        paymentStatus: 'unpaid',
        paidAt: null,
        status: 'active'
      };

      movements.forEach(m => {
        m.invoiceId = inv.id;
      });

      const nextSettings = {
        ...settings,
        no: nextNo
      };

      const nextCart = {
        items: {},
        td: { t: 'p', v: 0 },
        cust: cart.cust || ''
      };

      // ذخیره همه تغییرات در یک تراکنش
      await new Promise((resolve, reject) => {
        const tx = V.db.d.transaction(
          ['invoices', 'kv', 'products'],
          'readwrite'
        );

        const invoiceStore = tx.objectStore('invoices');
        const kvStore = tx.objectStore('kv');
        const productStore = tx.objectStore('products');

        invoiceStore.put(inv);

        kvStore.put({
          k: 'settings',
          v: nextSettings
        });

        kvStore.put({
          k: 'cart',
          v: nextCart
        });

        updatedProducts.forEach(p => {
          productStore.put(p);
        });

        // خواندن تاریخچه قبلی گردش انبار
        const movementRequest = kvStore.get('inventory_movements');

        movementRequest.onsuccess = () => {
          const old = movementRequest.result;
          const history = old && Array.isArray(old.v)
            ? old.v
            : [];

          kvStore.put({
            k: 'inventory_movements',
            v: history.concat(movements)
          });
        };

        movementRequest.onerror = () => {
          try { tx.abort(); } catch (_) {}
        };

        tx.oncomplete = resolve;

        tx.onerror = () => reject(
          tx.error || new Error('خطا در ذخیره اطلاعات')
        );

        tx.onabort = () => reject(
          tx.error || new Error('تراکنش ذخیره فاکتور لغو شد')
        );
      });

      // به‌روزرسانی حافظه فقط پس از موفقیت کامل تراکنش
      const updatedMap = new Map(
        updatedProducts.map(p => [p.id, p])
      );

      V.S.products = (V.S.products || []).map(
        p => updatedMap.get(p.id) || p
      );

      V.S.set = nextSettings;
      V.S.inv = [inv, ...(V.S.inv || [])];
      V.S.cart = nextCart;

      V.refresh();
      V.invoice.show(inv, invoiceWindow);

      V.toast('فاکتور با موفقیت ثبت شد');

    } catch (error) {
      try { invoiceWindow.close(); } catch (_) {}

      console.error('Invoice save failed:', error);
      V.toast('فاکتور ذخیره نشد؛ سبد خرید حفظ شده است');

    } finally {
      committing = false;
    }
  };

  // صندوق فاکتورهای تسویه‌نشده
  V.showUnpaidInvoices = function () {
    let rows = [];

    const content = V.h('div', {});
    const summary = V.h('div', { class: 'box' });

    const draw = () => {
      rows = (V.S.inv || [])
        .filter(inv => unpaid(inv) && inv.status !== 'cancelled')
        .sort((a, b) =>
          String(b.date).localeCompare(String(a.date))
        );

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
                    if (!window.confirm(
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
                      console.error(e);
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

    V.sheet('صندوق پرداخت‌نشده', summary, content);
    draw();
  };

  // نمایش صندوق در صفحه اصلی
  const originalHome = V.views.home;

  V.views.home = function () {
    const root = originalHome();
    const page = root.querySelector('.pg');

    if (!page) return root;

    const rows = (V.S.inv || []).filter(
      inv => unpaid(inv) && inv.status !== 'cancelled'
    );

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

      V.h('div', { class: 'mu' },
        'برای مشاهده و ثبت تسویه لمس کن'
      )
    );

    page.insertBefore(box, page.children[1] || null);
    return root;
  };

})();
