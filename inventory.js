
/* VISIT — انبارداری، گردش کالا و لغو امن فاکتور */

(function () {
  'use strict';

  if (window.__VISIT_INVENTORY_V7__) return;
  window.__VISIT_INVENTORY_V7__ = true;

  const KEY = 'inventory_movements';

  const stock = p => {
    if (!p || p.stock === undefined || p.stock === null ||
        p.stock === '') return null;
    const n = Number(p.stock);
    return Number.isFinite(n) ? n : null;
  };

  async function readMovements() {
    const rows = await V.db.all('kv');
    const item = rows.find(x => x.k === KEY);
    return Array.isArray(item && item.v) ? item.v : [];
  }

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
    .iv-move{padding:10px 0;border-bottom:1px solid var(--ln)}
    .iv-pill{font-size:11px;border-radius:999px;padding:3px 8px;background:var(--bg);border:1px solid var(--ln)}
  `;
  document.head.append(style);

  function showMovementHistory() {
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

        const ordered = rows
          .filter(x => filter.value === 'all' ||
            (filter.value === 'cancel'
              ? x.type === 'cancel'
              : x.direction === filter.value ||
                (filter.value === 'adjust' && x.type === 'adjust')))
          .sort((a, b) =>
            String(b.createdAt || '').localeCompare(
              String(a.createdAt || '')
            )
          );

        list.replaceChildren(
          ...(ordered.length
            ? ordered.slice(0, 150).map(m => {
                const incoming =
                  m.direction === 'in' || m.type === 'cancel';

                return V.h('div', { class: 'iv-move' },
                  V.h('div', { class: 'ln' },
                    V.h('b', {}, m.productName || 'کالا'),
                    V.h('span', { class: 'iv-pill' },
                      m.type === 'cancel' ? 'برگشت فاکتور' :
                      m.type === 'sale' ? 'فروش' :
                      m.type === 'purchase' ? 'خرید' :
                      m.type === 'adjust' ? 'اصلاح موجودی' :
                      incoming ? 'ورود' : 'خروج'
                    )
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
                    'موجودی قبل: ' +
                    (m.before === null ? 'نامشخص' : V.fa(m.before)) +
                    ' | بعد: ' + V.fa(m.after)
                  ),
                  ...(m.costAmount !== undefined ? [
                    V.h('div', { class: 'iv-muted' },
                      m.costKnown
                        ? 'مبلغ خرید: ' + V.rial(m.costAmount)
                        : 'مبلغ خرید ثبت نشده'
                    )
                  ] : [])
                );
              })
            : [V.h('div', { class: 'empty' },
                'گردشی برای نمایش وجود ندارد'
              )])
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

  function movementForm(type, selectedId) {
    const products = V.S.products || [];

    if (!products.length) {
      V.toast('هنوز کالایی ثبت نشده است');
      return;
    }

    const productSelect = V.h('select', {},
      ...products.map(p =>
        V.h('option', {
          value: String(p.id),
          selected: selectedId !== undefined &&
            String(p.id) === String(selectedId)
        }, p.name || 'کالای بدون نام')
      )
    );

    const qtyInput = V.h('input', {
      inputmode: 'decimal',
      placeholder: type === 'adjust' ? 'موجودی نهایی' : 'تعداد'
    });

    const costInput = type === 'in' ? V.h('input', {
      inputmode: 'decimal',
      placeholder: 'قیمت خرید هر واحد به ریال (اختیاری)'
    }) : null;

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
      ...(costInput ? [
        V.h('div', { class: 'fld' },
          V.h('label', {}, 'قیمت خرید هر واحد'),
          costInput
        )
      ] : []),
      V.h('div', { class: 'fld' },
        V.h('label', {}, 'توضیحات'),
        noteInput
      ),
      V.h('button', {
        class: 'btn full',
        onclick: async () => {
          const selected = products.find(
            p => String(p.id) === productSelect.value
          );

          const value = V.num(qtyInput.value);

          if (!selected || !qtyInput.value.trim() ||
              !Number.isFinite(value) || value < 0 ||
              (type !== 'adjust' && value <= 0)) {
            V.toast('مقدار معتبر وارد کن');
            return;
          }

          const enteredCost = costInput && costInput.value.trim()
            ? V.num(costInput.value) : null;

          if (costInput && costInput.value.trim() &&
              (!Number.isFinite(enteredCost) || enteredCost < 0)) {
            V.toast('قیمت خرید معتبر وارد کن');
            return;
          }

          const existingCost =
            selected.costPrice !== undefined &&
            selected.costPrice !== null &&
            selected.costPrice !== '' &&
            Number.isFinite(Number(selected.costPrice)) &&
            Number(selected.costPrice) >= 0
              ? Number(selected.costPrice) : null;

          const unitCost = enteredCost !== null
            ? enteredCost : existingCost;

          try {
            let updatedProduct = null;

            await new Promise((resolve, reject) => {
              const tx = V.db.d.transaction(
                ['products', 'kv'],
                'readwrite'
              );

              const ps = tx.objectStore('products');
              const ks = tx.objectStore('kv');

              const getProduct = ps.get(selected.id);
              const getHistory = ks.get(KEY);

              let productLoaded = false;
              let historyLoaded = false;
              let history = [];
              let failed = false;

              const finish = () => {
                if (failed || !productLoaded || !historyLoaded) return;

                const p = getProduct.result;

                if (!p) {
                  failed = true;
                  try { tx.abort(); } catch (_) {}
                  return;
                }

                const before = stock(p);

                if (before === null && type !== 'adjust') {
                  failed = true;
                  V.toast(
                    'ابتدا موجودی اولیه را از بخش اصلاح موجودی ثبت کن'
                  );
                  try { tx.abort(); } catch (_) {}
                  return;
                }

                const after = before === null
                  ? value
                  : type === 'in'
                    ? before + value
                    : type === 'out'
                      ? before - value
                      : value;

                updatedProduct = { ...p, stock: after };

                if (type === 'in' && enteredCost !== null) {
                  updatedProduct.costPrice = enteredCost;
                }

                ps.put(updatedProduct);

                const delta = before === null
                  ? value
                  : after - before;

                const movement = {
                  id: 'manual-' + Date.now() + '-' + String(p.id),
                  type: type === 'adjust' ? 'adjust' :
                    type === 'in' ? 'purchase' : 'out',
                  direction: before === null
                    ? 'in' : delta >= 0 ? 'in' : 'out',
                  productId: p.id,
                  productName: p.name || '',
                  quantity: Math.abs(delta),
                  before,
                  after,
                  date: V.today(),
                  createdAt: new Date().toISOString(),
                  description: noteInput.value.trim() || labels[type]
                };

                if (type === 'in') {
                  movement.unitCost = unitCost;
                  movement.costAmount = unitCost === null
                    ? null : value * unitCost;
                  movement.costKnown = unitCost !== null;
                }

                history.push(movement);
                ks.put({ k: KEY, v: history });
              };

              getProduct.onsuccess = () => {
                productLoaded = true;
                finish();
              };

              getHistory.onsuccess = () => {
                const old = getHistory.result;
                history = old && Array.isArray(old.v) ? old.v : [];
                historyLoaded = true;
                finish();
              };

              getProduct.onerror = getHistory.onerror = () => {
                failed = true;
                try { tx.abort(); } catch (_) {}
              };

              tx.oncomplete = () => resolve();
              tx.onerror = () => reject(
                tx.error || new Error('خطای ذخیره')
              );
              tx.onabort = () => reject(
                tx.error || new Error('تراکنش لغو شد')
              );
            });

            V.S.products = (V.S.products || []).map(p =>
              String(p.id) === String(updatedProduct.id)
                ? updatedProduct : p
            );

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

  // لغو فاکتور: کنترل اتمیک و برگشت فقط خروجی واقعی انبار
  V.cancelInvoice = async function (invoice) {
    if (!invoice || invoice.id === undefined || invoice.id === null) {
      V.toast('اطلاعات فاکتور معتبر نیست');
      return;
    }

    if (invoice.status === 'cancelled') {
      V.toast('این فاکتور قبلاً لغو شده است');
      return;
    }

    const reason = window.prompt('علت لغو فاکتور را وارد کن:');
    if (reason === null) return;

    if (!reason.trim()) {
      V.toast('علت لغو را وارد کن');
      return;
    }

    if (!window.confirm(
      'فاکتور شماره ' + V.fa(invoice.no) +
      ' لغو شود؟ فقط موجودی‌ای که واقعاً هنگام فروش کم شده برمی‌گردد.'
    )) return;

    let moneyState = 'not_paid';

    if (invoice.paymentStatus === 'paid') {
      moneyState = window.confirm(
        'آیا وجه دریافتی به مشتری پس داده شده است؟\n\n' +
        'تأیید: وجه برگشت داده شده\n' +
        'لغو: وجه هنوز برگشت داده نشده و باید پیگیری شود'
      ) ? 'refunded' : 'credit_due';
    }

    let cancelledRecord = null;
    const restored = [];

    try {
      await new Promise((resolve, reject) => {
        const tx = V.db.d.transaction(
          ['invoices', 'products', 'kv'],
          'readwrite'
        );

        const invoiceStore = tx.objectStore('invoices');
        const productStore = tx.objectStore('products');
        const kvStore = tx.objectStore('kv');

        const invoiceRequest = invoiceStore.get(invoice.id);
        const historyRequest = kvStore.get(KEY);

        let currentInvoice = null;
        let history = [];
        let invoiceLoaded = false;
        let historyLoaded = false;
        let productsPending = 0;
        let failed = false;
        let finished = false;

        const abort = message => {
          if (failed) return;
          failed = true;
          try { tx.abort(); } catch (_) {}
          if (message) console.warn(message);
        };

        const finish = () => {
          if (failed || finished ||
              !invoiceLoaded || !historyLoaded ||
              productsPending !== 0) return;

          finished = true;

          if (!currentInvoice) {
            abort('Invoice not found');
            return;
          }

          if (currentInvoice.status === 'cancelled') {
            abort('Invoice already cancelled');
            return;
          }

          // فقط گردش‌های فروش ثبت‌شده برای همین فاکتور
          const alreadyCancelled = history.some(m =>
            m.type === 'cancel' &&
            String(m.invoiceId) === String(currentInvoice.id)
          );

          if (alreadyCancelled) {
            abort('Cancellation movement already exists');
            return;
          }

          cancelledRecord = {
            ...currentInvoice,
            status: 'cancelled',
            cancelledAt: new Date().toISOString(),
            cancellationDate: V.today(),
            cancellationReason: reason.trim(),
            cancellationPaymentStatus:
              currentInvoice.paymentStatus === 'paid'
                ? moneyState : 'not_paid'
          };

          invoiceStore.put(cancelledRecord);
          kvStore.put({ k: KEY, v: history });
        };

        invoiceRequest.onsuccess = () => {
          currentInvoice = invoiceRequest.result || null;
          invoiceLoaded = true;

          if (currentInvoice &&
              currentInvoice.status === 'cancelled') {
            abort('Invoice already cancelled');
            return;
          }

          if (invoiceLoaded && historyLoaded) {
            processMovements();
          }
        };

        historyRequest.onsuccess = () => {
          const old = historyRequest.result;
          history = old && Array.isArray(old.v) ? old.v : [];
          historyLoaded = true;

          if (invoiceLoaded) processMovements();
        };

        invoiceRequest.onerror = historyRequest.onerror = () => {
          abort('Could not read invoice or movement history');
        };

        const processMovements = () => {
          if (failed || !invoiceLoaded || !historyLoaded ||
              productsPending !== 0 || finished) return;

          if (!currentInvoice) {
            abort('Invoice not found');
            return;
          }

          if (currentInvoice.status === 'cancelled') {
            abort('Invoice already cancelled');
            return;
          }

          const alreadyCancelled = history.some(m =>
            m.type === 'cancel' &&
            String(m.invoiceId) === String(currentInvoice.id)
          );

          if (alreadyCancelled) {
            abort('Cancellation movement already exists');
            return;
          }

          // مبنای برگشت، گردش خروج واقعی است؛ نه تعداد کل فاکتور
          const sales = history.filter(m =>
            m.type === 'sale' &&
            String(m.invoiceId) === String(currentInvoice.id)
          );

          const quantities = new Map();

          sales.forEach(m => {
            const id = m.productId;
            const qty = Number(m.quantity);

            if (id === undefined || id === null ||
                !Number.isFinite(qty) || qty <= 0) return;

            const key = String(id);
            const old = quantities.get(key);

            if (old) old.qty += qty;
            else quantities.set(key, { id, qty });
          });

          productsPending = quantities.size;

          const completeProductReads = () => {
            if (productsPending === 0) finish();
          };

          if (!productsPending) {
            finish();
            return;
          }

          for (const entry of quantities.values()) {
            const request = productStore.get(entry.id);

            request.onsuccess = () => {
              if (failed) return;

              const p = request.result;

              if (p) {
                const before = stock(p);

                // موجودی نامشخص را با حدس تغییر نمی‌دهیم
                if (before !== null) {
                  const after = before + entry.qty;
                  const updated = { ...p, stock: after };

                  productStore.put(updated);
                  restored.push(updated);

                  history.push({
                    id: 'cancel-' + String(currentInvoice.id) +
                      '-' + String(p.id),
                    type: 'cancel',
                    direction: 'in',
                    productId: p.id,
                    productName: p.name || '',
                    quantity: entry.qty,
                    before,
                    after,
                    date: V.today(),
                    createdAt: new Date().toISOString(),
                    invoiceId: currentInvoice.id,
                    invoiceNo: currentInvoice.no,
                    description: 'برگشت خروج واقعی کالا بابت لغو فاکتور'
                  });
                }
              }

              productsPending--;
              completeProductReads();
            };

            request.onerror = () => {
              abort('Could not read product');
            };
          }
        };

        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(
          tx.error || new Error('خطا در لغو فاکتور')
        );
        tx.onabort = () => reject(
          tx.error || new Error('لغو فاکتور انجام نشد')
        );
      });

      if (!cancelledRecord) {
        throw new Error('Cancellation did not complete');
      }

      V.S.inv = (V.S.inv || []).map(x =>
        String(x.id) === String(cancelledRecord.id)
          ? cancelledRecord : x
      );

      const restoredMap = new Map(
        restored.map(p => [String(p.id), p])
      );

      V.S.products = (V.S.products || []).map(p =>
        restoredMap.get(String(p.id)) || p
      );

      V.toast(
        restored.length
          ? 'فاکتور لغو و موجودی واقعی برگشت داده شد'
          : 'فاکتور لغو شد؛ موجودی قابل برگشتی ثبت نشده بود'
      );

      V.refresh();

    } catch (e) {
      console.error('Cancel invoice failed:', e);

      V.toast(
        String(e.message || '').includes('already cancelled')
          ? 'این فاکتور قبلاً لغو شده است'
          : 'لغو فاکتور انجام نشد؛ اطلاعات تغییر نکرد'
      );
    }
  };

  // داشبورد انبار
  V.inv = function () {
    let filter = 'all';

    const search = V.h('input', {
      placeholder: 'جستجوی نام یا کد کالا'
    });
    const stats = V.h('div', { class: 'iv-head' });
    const filters = V.h('div', { class: 'iv-filters' });
    const list = V.h('div', {});

    const draw = () => {
      const products = V.S.products || [];
      const known = products.filter(p => stock(p) !== null);
      const negative = known.filter(p => stock(p) < 0).length;
      const empty = known.filter(p => stock(p) === 0).length;
      const low = known.filter(p =>
        stock(p) > 0 && stock(p) <= 5
      ).length;
      const unknown = products.length - known.length;

      stats.replaceChildren(
        ...[
          ['تعداد کالاها', products.length, ''],
          ['موجودی منفی', negative, 'iv-neg'],
          ['ناموجود', empty, 'iv-neg'],
          ['رو به اتمام', low, 'iv-low'],
          ['موجودی ثبت‌نشده', unknown, '']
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
          ['negative', 'منفی'],
          ['unknown', 'ثبت‌نشده']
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
          (filter === 'low' && s !== null && s > 0 && s <= 5) ||
          (filter === 'zero' && s === 0) ||
          (filter === 'negative' && s !== null && s < 0) ||
          (filter === 'unknown' && s === null);

        return matchFilter &&
          (!q || V.norm(
            (p.name || '') + ' ' + (p.code || '')
          ).includes(q));
      });

      list.replaceChildren(
        ...(rows.length
          ? rows.map(p => {
              const s = stock(p);

              return V.h('div', { class: 'iv-row' },
                V.h('div', { class: 'iv-info' },
                  V.h('b', {}, p.name || 'کالای بدون نام'),
                  V.h('div', { class: 'iv-muted' },
                    (p.code || 'بدون کد') +
                    ' • ' + (p.unit || 'عدد')
                  )
                ),
                V.h('button', {
                  class: 'ist-n' +
                    (s !== null && s < 0 ? ' iv-neg' :
                      s !== null && s <= 5 ? ' iv-low' : ''),
                  onclick: () => movementForm('adjust', p.id)
                }, s === null ? 'ثبت موجودی' : V.fa(s))
              );
            })
          : [V.h('div', { class: 'empty' },
              'کالایی پیدا نشد'
            )])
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

  // افزودن انبارداری به منوی بیشتر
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

        const s = stock(p);

        ci.append(V.h('div', {
          class: 'stk' + (s !== null && s < 0 ? ' neg' : '')
        }, s === null
          ? 'موجودی: ثبت‌نشده'
          : 'موجودی: ' + V.fa(s)));
      });
    }).observe(main, {
      childList: true,
      subtree: true
    });
  }

})();
