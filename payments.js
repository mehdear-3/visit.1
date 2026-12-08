
/* VISIT — صدور فاکتور و گردش امن انبار V6 */

(function () {
  'use strict';

  if (window.__VISIT_PAYMENTS_V6__) return;
  window.__VISIT_PAYMENTS_V6__ = true;

  const money = n => V.rial(Number(n) || 0);
  const unpaid = inv => inv.paymentStatus === 'unpaid';
  let committing = false;

  const validStock = p =>
    p && p.stock !== null &&
    p.stock !== undefined &&
    p.stock !== '' &&
    Number.isFinite(Number(p.stock));

  const validCost = p =>
    p && p.costPrice !== null &&
    p.costPrice !== undefined &&
    p.costPrice !== '' &&
    Number.isFinite(Number(p.costPrice)) &&
    Number(p.costPrice) >= 0;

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

  V.invoice.make = function () {
    const c = V.calc();

    if (!c || !Array.isArray(c.rows) || !c.rows.length) {
      V.toast('سبد خرید خالی است');
      return;
    }

    const dateInput = V.h('input', {
      type: 'text',
      inputmode: 'numeric',
      placeholder: 'سال/ماه/روز',
      value: V.toJalali(V.today(), 'date'),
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
      V.toast('تاریخ فاکتور معتبر نیست');
      return;
    }

    const c = V.calc();

    if (!c || !Array.isArray(c.rows) || !c.rows.length) {
      V.toast('سبد خرید خالی است');
      return;
    }

    const cart = V.S.cart || {};
    const quantities = new Map();

    for (const r of c.rows) {
      const p = r.p || {};
      const qty = Number(r.q);

      if (!p.id || !Number.isFinite(qty) || qty <= 0) {
        V.toast('اطلاعات یکی از کالاهای سبد خرید معتبر نیست');
        return;
      }

      const key = String(p.id);
      const old = quantities.get(key);

      if (old) {
        old.qty += qty;
      } else {
        quantities.set(key, {
          id: p.id,
          qty
        });
      }
    }

    committing = true;
    let invoiceWindow = null;

    try {
      if (!V.db || !V.db.d) {
        throw new Error('پایگاه داده در دسترس نیست');
      }

      // ابتدا موجودی واقعی پایگاه داده خوانده می‌شود.
      const currentProducts = await V.db.all('products');
      const currentMap = new Map(
        currentProducts.map(p => [String(p.id), p])
      );

      const shortages = [];

      for (const entry of quantities.values()) {
        const p = currentMap.get(String(entry.id));

        if (!p) {
          throw new Error('یکی از کالاهای سبد خرید دیگر وجود ندارد');
        }

        if (!validStock(p)) continue;

        const stock = Number(p.stock);

        if (entry.qty > stock) {
          shortages.push({
            id: p.id,
            name: p.name || 'کالای بدون نام',
            shortage: entry.qty - stock,
            stock,
            requested: entry.qty
          });
        }
      }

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
          V.toast('صدور فاکتور لغو شد');
          return;
        }
      }

      const acceptedShortages = new Map(
        shortages.map(x => [String(x.id), x.shortage])
      );

      // پنجره قبل از عملیات ذخیره باز می‌شود تا مسدود نشود.
      invoiceWindow = window.open('', '_blank');

      if (!invoiceWindow) {
        V.toast('اجازه باز شدن پنجره فاکتور را بده');
        return;
      }

      invoiceWindow.document.write(
        "<meta charset='utf-8'><title>ثبت فاکتور</title>" +
        "<p style='font-family:Tahoma;text-align:center;margin-top:40px'>" +
        "در حال ثبت امن فاکتور...</p>"
      );

      const cust = (V.S.custs || []).find(
        x => String(x.id) === String(cart.cust)
      ) || {};

      let savedInvoice = null;
      let savedProducts = [];
      let savedSettings = null;
      let savedCart = null;

      // ثبت فاکتور، شماره، موجودی و گردش در یک تراکنش اتمیک
      await new Promise((resolve, reject) => {
        const tx = V.db.d.transaction(
          ['invoices', 'kv', 'products'],
          'readwrite'
        );

        const invoiceStore = tx.objectStore('invoices');
        const kvStore = tx.objectStore('kv');
        const productStore = tx.objectStore('products');

        let productsReady = false;
        let settingsReady = false;
        let historyReady = false;
        let finished = false;

        let dbProducts = [];
        let dbSettings = null;
        let dbHistory = [];

        const fail = message => {
          if (finished) return;
          finished = true;
          try { tx.abort(); } catch (_) {}
          reject(new Error(message));
        };

        const prepare = () => {
          if (!productsReady || !settingsReady || !historyReady || finished) {
            return;
          }

          try {
            const productMap = new Map(
              dbProducts.map(p => [String(p.id), p])
            );

            // کنترل دوباره موجودی داخل تراکنش
            for (const entry of quantities.values()) {
              const p = productMap.get(String(entry.id));

              if (!p) {
                throw new Error('کالا هنگام ثبت فاکتور پیدا نشد');
              }

              if (validStock(p)) {
                const shortage = Math.max(
                  0,
                  entry.qty - Number(p.stock)
                );

                const accepted = acceptedShortages.get(String(p.id)) || 0;

                if (shortage > accepted) {
                  throw new Error(
                    'موجودی کالا هم‌زمان تغییر کرده است؛ دوباره تلاش کن'
                  );
                }
              }
            }

            const settings = Object.assign(
              {
                seller: {},
                tiers: [],
                no: 1000,
                pin: '',
                lastBackup: 0
              },
              dbSettings || {}
            );

            const nextNo = (Number(settings.no) || 1000) + 1;
            const updatedProducts = [];
            const movements = [];

            const items = c.rows.map(r => {
              const oldProduct = r.p || {};
              const p = productMap.get(String(oldProduct.id));
              const qty = Number(r.q) || 0;
              const cartItem = cart.items && cart.items[p.id]
                ? cart.items[p.id]
                : {};

              const stockKnown = validStock(p);
              const backorder = stockKnown &&
                qty > Number(p.stock);

              return {
                id: p.id,
                productId: p.id,
                code: p.code || '',
                name: p.name || '',
                unit: p.unit || 'عدد',
                q: qty,
                qty,
                price: Number(oldProduct.price) || 0,

                ...(validCost(p)
                  ? { costPrice: Number(p.costPrice) }
                  : {}),

                d: Number(cartItem.d) || 0,
                discPct: Number(cartItem.d) || 0,
                total: Number(r.net) || 0,
                backorder
              };
            });

            for (const entry of quantities.values()) {
              const p = productMap.get(String(entry.id));

              // موجودی نامشخص نه صفر می‌شود و نه گردش ساختگی می‌گیرد.
              if (!validStock(p)) continue;

              const before = Number(p.stock);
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
              id: Date.now() + Math.floor(Math.random() * 1000),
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

            invoiceStore.put(inv);
            kvStore.put({
              k: 'settings',
              v: nextSettings
            });
            kvStore.put({
              k: 'cart',
              v: nextCart
            });
            kvStore.put({
              k: 'inventory_movements',
              v: dbHistory.concat(movements)
            });

            updatedProducts.forEach(p => productStore.put(p));

            savedInvoice = inv;
            savedProducts = updatedProducts;
            savedSettings = nextSettings;
            savedCart = nextCart;
            finished = true;

          } catch (error) {
            fail(error.message || 'آماده‌سازی فاکتور ناموفق بود');
          }
        };

        const productsRequest = productStore.getAll();
        productsRequest.onsuccess = () => {
          dbProducts = productsRequest.result || [];
          productsReady = true;
          prepare();
        };
        productsRequest.onerror = () => fail('خواندن کالاها ناموفق بود');

        const settingsRequest = kvStore.get('settings');
        settingsRequest.onsuccess = () => {
          dbSettings = settingsRequest.result
            ? settingsRequest.result.v
            : null;
          settingsReady = true;
          prepare();
        };
        settingsRequest.onerror = () => fail('خواندن تنظیمات ناموفق بود');

        const historyRequest = kvStore.get('inventory_movements');
        historyRequest.onsuccess = () => {
          const value = historyRequest.result;
          dbHistory = value && Array.isArray(value.v)
            ? value.v
            : [];
          historyReady = true;
          prepare();
        };
        historyRequest.onerror = () => fail('خواندن گردش انبار ناموفق بود');

        tx.oncomplete = () => resolve();

        tx.onerror = () => {
          if (!finished) {
            reject(tx.error || new Error('خطا در ذخیره اطلاعات'));
          }
        };

        tx.onabort = () => {
          reject(tx.error || new Error('تراکنش ثبت فاکتور لغو شد'));
        };
      });

      // حافظه فقط پس از موفقیت کامل تراکنش به‌روزرسانی می‌شود.
      const updatedMap = new Map(
        savedProducts.map(p => [String(p.id), p])
      );

      V.S.products = (V.S.products || []).map(p =>
        updatedMap.get(String(p.id)) || p
      );

      V.S.set = savedSettings;
      V.S.inv = [savedInvoice, ...(V.S.inv || [])];
      V.S.cart = savedCart;

      V.refresh();
      V.invoice.show(savedInvoice, invoiceWindow);
      V.toast('فاکتور با موفقیت ثبت شد');

    } catch (error) {
      if (invoiceWindow) {
        try { invoiceWindow.close(); } catch (_) {}
      }

      console.error('Invoice save failed:', error);
      V.toast(error.message || 'فاکتور ذخیره نشد؛ سبد خرید حفظ شده است');

    } finally {
      committing = false;
    }
  };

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

              return V.h('div', {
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
