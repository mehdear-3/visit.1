
/* VISIT — انبارداری، گردش کالا و لغو امن فاکتور */

(function () {
  'use strict';

  if (window.__VISIT_INVENTORY_V4__) return;
  window.__VISIT_INVENTORY_V4__ = true;

  const KEY = 'inventory_movements';
  const num = n => Number(n) || 0;
  const stock = p => {
    const n = Number(p.stock);
    return Number.isFinite(n) ? n : 0;
  };
  const money = n => V.rial(num(n));
  const activeInvoices = () =>
    (V.S.inv || []).filter(x => x.status !== 'cancelled');

  const style = document.createElement('style');
  style.textContent = `
    .iv-head{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:9px;margin-bottom:12px}
    .iv-stat{background:var(--card);border:1px solid var(--ln);border-radius:16px;padding:13px;min-width:0}
    .iv-stat b{display:block;font-size:19px;margin-top:5px;overflow-wrap:anywhere}
    .iv-actions{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin:12px 0}
    .iv-actions button{min-height:43px;border-radius:13px}
    .iv-filters{display:flex;gap:7px;overflow:auto;padding:4px 0 10px}
    .iv-filters button{white-space:nowrap;border:1px solid var(--ln);background:var(--card);color:var(--ink);border-radius:999px;padding:8px 13px}
    .iv-filters button.on{background:var(--ac);color:#fff;border-color:var(--ac)}
    .iv-row{display:flex;align-items:center;gap:9px;padding:11px 0;border-bottom:1px solid var(--ln)}
    .iv-info{flex:1;min-width:0}
    .iv-stock{font-size:16px;font-weight:800;white-space:nowrap}
    .iv-neg{color:#e5484d!important}
    .iv-low{color:#e58a20!important}
    .iv-muted{font-size:11px;color:var(--mu);margin-top:4px}
    .iv-section{margin-top:14px}
    .iv-move{padding:10px 0;border-bottom:1px solid var(--ln)}
    .iv-pill{font-size:11px;border-radius:999px;padding:3px 8px;background:var(--bg);border:1px solid var(--ln)}
    .iv-cancel{color:#e5484d}
  `;
  document.head.append(style);

  const line = (label, value) =>
    V.h('div', { class: 'ln' },
      V.h('span', {}, label),
      V.h('b', {}, value)
    );

  async function readMovements() {
    const rows = await V.db.all('kv');
    const item = rows.find(x => x.k === KEY);
    return Array.isArray(item && item.v) ? item.v : [];
  }

  function showMovementHistory() {
    const root = V.h('div', {});
    const filter = V.h('select', {},
      V.h('option', { value: 'all' }, 'همه گردش‌ها'),
      V.h('option', { value: 'in' }, 'ورود کالا'),
      V.h('option', { value: 'out' }, 'خروج کالا'),
      V.h('option', { value: 'adjust' }, 'اصلاح موجودی'),
      V.h('option', { value: 'cancel' }, 'برگشت فاکتور')
    );

    const list = V.h('div', {});

    const draw = async () => {
      try {
        const rows = await readMovements();
        const selected = filter.value;

        const ordered = rows
          .filter(x => selected === 'all' ||
            (selected === 'cancel'
              ? x.type === 'cancel'
              : x.direction === selected ||
                (selected === 'adjust' && x.type === 'adjust')))
          .sort((a, b) =>
            String(b.createdAt || '').localeCompare(
              String(a.createdAt || '')
            )
          );

        list.replaceChildren(
          ...(ordered.length
            ? ordered.slice(0, 100).map(m => {
                const incoming =
                  m.direction === 'in' || m.type === 'cancel';

                return V.h('div', { class: 'iv-move' },
                  V.h('div', { class: 'ln' },
                    V.h('b', {}, m.productName || 'کالا'),
                    V.h('span', {
                      class: 'iv-pill'
                    }, m.type === 'cancel'
                      ? 'برگشت فاکتور'
                      : m.type === 'sale'
                        ? 'فروش'
                        : m.type === 'purchase'
                          ? 'خرید'
                          : m.type === 'adjust'
                            ? 'اصلاح موجودی'
                            : incoming ? 'ورود' : 'خروج')
                  ),
                  V.h('div', { class: 'ln' },
                    V.h('span', { class: 'iv-muted' },
                      V.jd(m.date || '')
                    ),
                    V.h('b', {
                      class: incoming ? '' : 'iv-neg'
                    }, (incoming ? '+' : '−') + V.fa(m.quantity || 0))
                  ),
                  V.h('div', { class: 'iv-muted' },
                    (m.description || '') +
                    (m.invoiceNo ? ' • فاکتور ' + V.fa(m.invoiceNo) : '')
                  ),
                  V.h('div', { class: 'iv-muted' },
                    'موجودی قبل: ' + V.fa(m.before) +
                    ' | بعد: ' + V.fa(m.after)
                  )
                );
              })
            : [
                V.h('div', { class: 'empty' },
                  'گردشی برای نمایش وجود ندارد'
                )
              ])
        );
      } catch (e) {
        console.error(e);
        list.textContent = 'خواندن تاریخچه انجام نشد';
      }
    };

    filter.onchange = draw;
    V.sheet('تاریخچه گردش انبار', filter, list);
    draw();
  }

  // ثبت ورود، خروج و اصلاح موجودی در یک تراکنش
  function movementForm(type) {
    const productSelect = V.h('select', {},
      ...((V.S.products || []).map(p =>
        V.h('option', { value: String(p.id) }, p.name)
      ))
    );

    const qtyInput = V.h('input', {
      inputmode: 'decimal',
      placeholder: type === 'adjust'
        ? 'موجودی نهایی'
        : 'تعداد'
    });

    const noteInput = V.h('input', {
      placeholder: 'توضیحات (اختیاری)'
    });

    const labels = {
      in: 'ثبت ورود کالا',
      out: 'ثبت خروج کالا',
      adjust: 'اصلاح موجودی'
    };

    const close = V.sheet(
      labels[type],

      V.h('div', { class: 'fld' },
        V.h('label', {}, 'انتخاب کالا'),
        productSelect
      ),

      V.h('div', { class: 'fld' },
        V.h('label', {}, type === 'adjust'
          ? 'موجودی نهایی'
          : 'تعداد کالا'),
        qtyInput
      ),

      V.h('div', { class: 'fld' },
        V.h('label', {}, 'توضیحات'),
        noteInput
      ),

      V.h('button', {
        class: 'btn full',
        onclick: async () => {
          const id = productSelect.value;
          const value = V.num(qtyInput.value);

          if (!id || !qtyInput.value.trim() ||
              !Number.isFinite(value) || value < 0 ||
              (type !== 'adjust' && value <= 0)) {
            V.toast('مقدار معتبر وارد کن');
            return;
          }

          try {
            await new Promise((resolve, reject) => {
              const tx = V.db.d.transaction(
                ['products', 'kv'],
                'readwrite'
              );

              const ps = tx.objectStore('products');
              const ks = tx.objectStore('kv');
              const getProduct = ps.get(id);
              const getHistory = ks.get(KEY);

              let updatedProduct = null;

              getProduct.onsuccess = () => {
                const p = getProduct.result;

                if (!p) {
                  try { tx.abort(); } catch (_) {}
                  return;
                }

                const before = stock(p);
                const after = type === 'in'
                  ? before + value
                  : type === 'out'
                    ? before - value
                    : value;

                updatedProduct = { ...p, stock: after };
                ps.put(updatedProduct);

                const history = getHistory.result &&
                  Array.isArray(getHistory.result.v)
                  ? getHistory.result.v
                  : [];

                const delta = after - before;

                history.push({
                  id: 'manual-' + Date.now() + '-' + id,
                  type: type === 'adjust' ? 'adjust' :
                    type === 'in' ? 'purchase' : 'out',
                  direction: delta >= 0 ? 'in' : 'out',
                  productId: id,
                  productName: p.name || '',
                  quantity: Math.abs(delta),
                  before,
                  after,
                  date: V.today(),
                  createdAt: new Date().toISOString(),
                  description: noteInput.value.trim() ||
                    labels[type]
                });

                ks.put({ k: KEY, v: history });
              };

              getProduct.onerror = () => {
                try { tx.abort(); } catch (_) {}
              };

              getHistory.onerror = () => {
                try { tx.abort(); } catch (_) {}
              };

              tx.oncomplete = () => {
                if (updatedProduct) {
                  V.S.products = (V.S.products || []).map(p =>
                    String(p.id) === String(id)
                      ? updatedProduct : p
                  );
                }
                resolve();
              };

              tx.onerror = () =>
                reject(tx.error || new Error('خطای ذخیره'));

              tx.onabort = () =>
                reject(tx.error || new Error('تراکنش لغو شد'));
            });

            close();
            V.toast('موجودی و تاریخچه به‌روزرسانی شد');
            V.refresh();

          } catch (e) {
            console.error(e);
            V.toast('ثبت تغییر موجودی ناموفق بود');
          }
        }
      }, 'ثبت تغییر')
    );
  }

  // لغو امن فاکتور؛ سابقه باقی می‌ماند و موجودی فقط یک بار برمی‌گردد
  V.cancelInvoice = async function (invoice) {
    if (!invoice || invoice.status === 'cancelled') {
      V.toast('این فاکتور قبلاً لغو شده است');
      return;
    }

    const reason = window.prompt(
      'علت لغو فاکتور را وارد کن:'
    );

    if (reason === null) return;

    if (!window.confirm(
      'فاکتور شماره ' + V.fa(invoice.no) +
      ' لغو شود؟\n\nموجودی کالاهای آن به انبار برمی‌گردد.'
    )) return;

    let moneyState = 'not_paid';

    if (invoice.paymentStatus === 'paid') {
      moneyState = window.confirm(
        'آیا وجه دریافتی به مشتری پس داده شده است؟\n\n' +
        'تأیید: وجه برگشت داده شده\n' +
        'لغو: وجه هنوز برگشت داده نشده و باید پیگیری شود'
      ) ? 'refunded' : 'credit_due';
    }

    try {
      const items = Array.isArray(invoice.items)
        ? invoice.items
        : Array.isArray(invoice.rows) ? invoice.rows : [];

      const quantities = new Map();

      items.forEach(item => {
        const id = item.productId || item.pid || item.id;
        const qty = Number(item.qty ?? item.q) || 0;

        if (!id || qty <= 0) return;

        quantities.set(
          String(id),
          (quantities.get(String(id)) || 0) + qty
        );
      });

      const restored = [];
      const cancelled = {
        ...invoice,
        status: 'cancelled',
        cancelledAt: new Date().toISOString(),
        cancellationDate: V.today(),
        cancellationReason: reason.trim(),
        cancellationPaymentStatus: moneyState
      };

      await new Promise((resolve, reject) => {
        const tx = V.db.d.transaction(
          ['invoices', 'products', 'kv'],
          'readwrite'
        );

        const is = tx.objectStore('invoices');
        const ps = tx.objectStore('products');
        const ks = tx.objectStore('kv');

        is.put(cancelled);

        const historyRequest = ks.get(KEY);
        let history = [];

        historyRequest.onsuccess = () => {
          history = historyRequest.result &&
            Array.isArray(historyRequest.result.v)
            ? historyRequest.result.v
            : [];
        };

        historyRequest.onerror = () => {
          try { tx.abort(); } catch (_) {}
        };

        for (const [id, qty] of quantities) {
          const request = ps.get(id);

          request.onsuccess = () => {
            const p = request.result;
            if (!p) return;

            const before = stock(p);
            const after = before + qty;
            const updated = { ...p, stock: after };

            ps.put(updated);
            restored.push(updated);

            history.push({
              id: 'cancel-' + cancelled.id + '-' + id,
              type: 'cancel',
              direction: 'in',
              productId: p.id,
              productName: p.name || '',
              quantity: qty,
              before,
              after,
              date: V.today(),
              createdAt: new Date().toISOString(),
              invoiceId: cancelled.id,
              invoiceNo: cancelled.no,
              description: 'برگشت کالا بابت لغو فاکتور'
            });
          };

          request.onerror = () => {
            try { tx.abort(); } catch (_) {}
          };
        }

        // ذخیره تاریخچه پس از دریافت پاسخ همه کالاها
        let pending = quantities.size;

        const finishHistory = () => {
          if (pending === 0) {
            ks.put({ k: KEY, v: history });
          }
        };

        for (const [id] of quantities) {
          const request = ps.get(id);
          request.onsuccess = () => {
            pending--;
            finishHistory();
          };
        }

        if (pending === 0) finishHistory();

        tx.oncomplete = resolve;

        tx.onerror = () =>
          reject(tx.error || new Error('خطا در لغو فاکتور'));

        tx.onabort = () =>
          reject(tx.error || new Error('لغو فاکتور انجام نشد'));
      });

      V.S.inv = (V.S.inv || []).map(x =>
        String(x.id) === String(invoice.id) ? cancelled : x
      );

      const restoredMap = new Map(
        restored.map(p => [String(p.id), p])
      );

      V.S.products = (V.S.products || []).map(p =>
        restoredMap.get(String(p.id)) || p
      );

      V.toast('فاکتور لغو و موجودی برگشت داده شد');
      V.refresh();

    } catch (e) {
      console.error('Cancel invoice failed:', e);
      V.toast('لغو فاکتور انجام نشد؛ اطلاعات تغییر نکرد');
    }
  };

  // داشبورد انبار
  V.inv = function () {
    let filter = 'all';

    const root = V.h('div', {});
    const search = V.h('input', {
      placeholder: 'جستجوی نام یا کد کالا'
    });
    const stats = V.h('div', { class: 'iv-head' });
    const filters = V.h('div', { class: 'iv-filters' });
    const list = V.h('div', {});

    const draw = () => {
      const products = V.S.products || [];
      const all = products.length;
      const negative = products.filter(p => stock(p) < 0).length;
      const empty = products.filter(p => stock(p) === 0).length;
      const low = products.filter(p =>
        stock(p) > 0 && stock(p) <= 5
      ).length;

      stats.replaceChildren(
        ...[
          ['تعداد کالاها', all, ''],
          ['موجودی منفی', negative, 'iv-neg'],
          ['ناموجود', empty, 'iv-neg'],
          ['رو به اتمام', low, 'iv-low']
        ].map(([label, value, cls]) =>
          V.h('div', { class: 'iv-stat' },
            V.h('div', { class: 'iv-muted' }, label),
            V.h('b', { class: cls }, V.fa(value))
          )
        )
      );

      filters.replaceChildren(
        ...[
          ['all', 'همه'],
          ['low', 'رو به اتمام'],
          ['zero', 'ناموجود'],
          ['negative', 'منفی']
        ].map(([key, label]) =>
          V.h('button', {
            class: filter === key ? 'on' : '',
            onclick: () => {
              filter = key;
              draw();
            }
          }, label)
        )
      );

      const q = V.norm(search.value);

      const rows = products.filter(p => {
        const s = stock(p);
        const matchFilter =
          filter === 'all' ||
          (filter === 'low' && s > 0 && s <= 5) ||
          (filter === 'zero' && s === 0) ||
          (filter === 'negative' && s < 0);

        return matchFilter &&
          (!q || V.norm(
            (p.name || '') + ' ' + (p.code || '')
          ).includes(q));
      });

      list.replaceChildren(
        ...(rows.length
          ? rows.map(p =>
              V.h('div', { class: 'iv-row' },
                V.h('div', { class: 'iv-info' },
                  V.h('b', {}, p.name || 'کالای بدون نام'),
                  V.h('div', { class: 'iv-muted' },
                    (p.code || 'بدون کد') +
                    ' • ' + (p.unit || 'عدد')
                  )
                ),
                V.h('button', {
                  class: 'ist-n' +
                    (stock(p) < 0 ? ' iv-neg' :
                      stock(p) <= 5 ? ' iv-low' : ''),
                  onclick: () => movementForm('adjust')
                }, V.fa(stock(p)))
              )
            )
          : [
              V.h('div', { class: 'empty' },
                'کالایی پیدا نشد'
              )
            ])
      );
    };

    search.oninput = draw;

    const actions = V.h('div', { class: 'iv-actions' },
      V.h('button', {
        class: 'btn',
        onclick: () => movementForm('in')
      }, '+ ورود / خرید کالا'),

      V.h('button', {
        class: 'btn sec',
        onclick: () => movementForm('out')
      }, '− خروج کالا'),

      V.h('button', {
        class: 'btn sec',
        onclick: () => movementForm('adjust')
      }, 'اصلاح موجودی'),

      V.h('button', {
        class: 'btn sec',
        onclick: showMovementHistory
      }, 'تاریخچه گردش')
    );

    V.sheet(
      'مدیریت انبار',
      stats,
      actions,
      search,
      filters,
      list
    );

    draw();
  };

  // منوی بیشتر
  const oldMore = V.views.more;

  V.views.more = function () {
    const root = oldMore();
    const page = root.querySelector('.pg');

    if (page) {
      page.prepend(
        V.h('div', {
          class: 'row cu',
          onclick: () => V.inv()
        },
          V.h('span', { class: 'rl' },
            V.ic('box'),
            'مدیریت انبار'
          ),
          V.h('span', {}, '›')
        )
      );
    }

    return root;
  };

  // نمایش موجودی روی کارت کالاها
  const main = document.getElementById('main');

  if (main) {
    new MutationObserver(() => {
      if (!V.S || !V.S.products) return;

      document.querySelectorAll('.card .ci').forEach(ci => {
        if (ci.dataset.st) return;

        const name = ci.querySelector('.nm');
        if (!name) return;

        const p = V.S.products.find(
          x => x.name === name.textContent
        );

        if (!p) return;

        ci.dataset.st = '1';

        ci.append(V.h('div', {
          class: 'stk' + (stock(p) < 0 ? ' neg' : '')
        }, 'موجودی: ' + V.fa(stock(p))));
      });
    }).observe(main, {
      childList: true,
      subtree: true
    });
  }

})();
