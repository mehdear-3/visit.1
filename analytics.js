
/* VISIT — گزارش مالی، خرید کالا و سود و زیان */
(function () {
  'use strict';

  const STORE_KEY = 'expenses';
  const MOVEMENT_KEY = 'inventory_movements';

  const CATEGORIES = [
    'خرید و تأمین کالا',
    'حمل‌ونقل',
    'حقوق و دستمزد',
    'اجاره و قبوض',
    'تبلیغات',
    'تجهیزات و لوازم',
    'سایر'
  ];

  const money = n => V.rial(n);

  const sum = (rows, fn) => rows.reduce(
    (s, x) => s + (fn
      ? Number(fn(x)) || 0
      : Number(x.amount) || 0),
    0
  );

  function jalaliMonth(iso) {
    if (!iso) return '';

    const d = new Date(
      String(iso).slice(0, 10) + 'T12:00:00'
    );

    if (isNaN(d.getTime())) return '';

    const parts = new Intl.DateTimeFormat(
      'en-u-ca-persian',
      { year: 'numeric', month: 'numeric' }
    ).formatToParts(d);

    const y = parts.find(x => x.type === 'year')?.value;
    const m = parts.find(x => x.type === 'month')?.value;

    return y + '-' + String(m).padStart(2, '0');
  }

  function readMonthInput(value) {
    const s = String(value || '')
      .replace(/[۰-۹]/g, d =>
        '۰۱۲۳۴۵۶۷۸۹'.indexOf(d)
      )
      .replace(/[٠-٩]/g, d =>
        '٠١٢٣٤٥٦٧٨٩'.indexOf(d)
      )
      .trim();

    const m = s.match(/^(\d{4})[\/\-](\d{1,2})$/);

    if (!m) return '';

    const y = Number(m[1]);
    const mo = Number(m[2]);

    if (mo < 1 || mo > 12) return '';

    return y + '-' + String(mo).padStart(2, '0');
  }

  async function readExpenses() {
    const rows = await V.db.all('kv');
    const found = rows.find(x => x.k === STORE_KEY);

    return Array.isArray(found && found.v)
      ? found.v
      : [];
  }

  async function writeExpenses(rows) {
    await V.db.put('kv', {
      k: STORE_KEY,
      v: rows
    });
  }

  async function readMovements() {
    const rows = await V.db.all('kv');
    const found = rows.find(x => x.k === MOVEMENT_KEY);

    return Array.isArray(found && found.v)
      ? found.v
      : [];
  }

  const line = (label, value) =>
    V.h('div', { class: 'ln' },
      V.h('span', {}, label),
      V.h('b', {}, value)
    );

  // ثبت هزینه
  V.expenseForm = async function (onSaved) {
    const title = V.h('input', {
      placeholder: 'مثلاً هزینه ارسال سفارش'
    });

    const amount = V.h('input', {
      inputmode: 'numeric',
      placeholder: 'مبلغ به ریال'
    });

    const date = V.h('input', {
      type: 'date',
      value: V.today()
    });

    const category = V.h('select', {},
      ...CATEGORIES.map(c =>
        V.h('option', { value: c }, c)
      )
    );

    const note = V.h('textarea', {
      rows: 2,
      placeholder: 'توضیحات (اختیاری)'
    });

    const close = V.sheet(
      'ثبت هزینه',

      V.h('div', { class: 'fld' },
        V.h('label', {}, 'عنوان هزینه *'),
        title
      ),

      V.h('div', { class: 'fld' },
        V.h('label', {}, 'مبلغ (ریال) *'),
        amount
      ),

      V.h('div', { class: 'fld' },
        V.h('label', {}, 'تاریخ'),
        date
      ),

      V.h('div', { class: 'fld' },
        V.h('label', {}, 'دسته‌بندی'),
        category
      ),

      V.h('div', { class: 'fld' },
        V.h('label', {}, 'یادداشت'),
        note
      ),

      V.h('button', {
        class: 'btn full',
        onclick: async () => {
          const value = V.num(amount.value);

          if (!title.value.trim() || value <= 0) {
            V.toast('عنوان و مبلغ معتبر را وارد کن');
            return;
          }

          try {
            const rows = await readExpenses();

            rows.unshift({
              id: V.id(),
              title: title.value.trim(),
              amount: value,
              date: date.value || V.today(),
              category: category.value,
              note: note.value.trim(),
              createdAt: Date.now()
            });

            await writeExpenses(rows);

            close();
            V.toast('هزینه ثبت شد');

            if (onSaved) onSaved();

          } catch (e) {
            console.error(e);
            V.toast('ذخیره هزینه انجام نشد');
          }
        }
      }, 'ثبت هزینه')
    );
  };

  // مدیریت هزینه‌ها
  V.expensesShow = async function () {
    let rows = [];

    const box = V.h('div', {});
    const total = V.h('div', { class: 'box' });

    const draw = () => {
      const ordered = rows.slice().sort((a, b) =>
        String(b.date || '').localeCompare(
          String(a.date || '')
        )
      );

      total.replaceChildren(
        V.h('div', { class: 'mu' },
          'جمع هزینه‌های ثبت‌شده'
        ),
        V.h('b', {}, money(sum(rows)))
      );

      box.replaceChildren(
        ...(ordered.length
          ? ordered.slice(0, 60).map(item =>
              V.h('div', { class: 'row' },

                V.h('div', { class: 'inf' },
                  V.h('b', {}, item.title || 'هزینه'),

                  V.h('div', { class: 'mu' }, [
                    V.jd(item.date),
                    item.category
                  ].filter(Boolean).join(' • ')),

                  item.note
                    ? V.h('div', { class: 'mu' }, item.note)
                    : null
                ),

                V.h('div', { class: 'rt' },
                  V.h('b', {}, money(item.amount)),

                  V.h('button', {
                    class: 'chip',
                    onclick: async () => {
                      if (!confirm('این هزینه حذف شود؟')) return;

                      try {
                        rows = rows.filter(
                          x => x.id !== item.id
                        );

                        await writeExpenses(rows);
                        draw();
                        V.toast('هزینه حذف شد');

                      } catch (e) {
                        console.error(e);
                        V.toast('حذف هزینه انجام نشد');
                      }
                    }
                  }, 'حذف')
                )
              )
            )
          : [
              V.h('div', { class: 'empty' },
                'هنوز هزینه‌ای ثبت نشده است'
              )
            ])
      );
    };

    try {
      rows = await readExpenses();

      const close = V.sheet(
        'مدیریت هزینه‌ها',

        V.h('button', {
          class: 'btn full',
          onclick: () => {
            close();
            V.expenseForm(V.expensesShow);
          }
        }, '+ ثبت هزینه جدید'),

        total,
        box
      );

      draw();

    } catch (e) {
      console.error(e);
      V.toast('خواندن هزینه‌ها انجام نشد');
    }
  };

  // گزارش مالی
  V.salesReport = async function () {
    let expenses = [];
    let movements = [];

    try {
      [expenses, movements] = await Promise.all([
        readExpenses(),
        readMovements()
      ]);
    } catch (e) {
      console.error(e);
      V.toast('خواندن اطلاعات گزارش انجام نشد');
      return;
    }

    const month = V.h('input', {
      value: jalaliMonth(V.today()).replace('-', '/'),
      placeholder: 'سال/ماه شمسی',
      inputmode: 'numeric'
    });

    const content = V.h('div', {});

    const draw = () => {
      const key = readMonthInput(month.value);

      if (!key) {
        content.replaceChildren(
          V.h('div', { class: 'hint' },
            'ماه را به شکل سال/ماه وارد کن؛ مثال: ۱۴۰۵/۰۹'
          )
        );
        return;
      }

      const all = V.S.inv || [];

      // فاکتورهای فعال
      const invoices = all.filter(i =>
        i.status !== 'cancelled' &&
        jalaliMonth(i.date) === key
      );

      // فاکتورهای لغوشده
      const cancelled = all.filter(i =>
        i.status === 'cancelled' &&
        jalaliMonth(i.cancellationDate || i.date) === key
      );

      const costs = expenses.filter(e =>
        jalaliMonth(e.date) === key
      );

      // فروش ثبت‌شده
      const sales = sum(invoices, i => i.pay);

      // وجه واقعاً دریافت‌شده
      const received = sum(invoices, i =>
        i.paymentStatus === 'paid' ? i.pay : 0
      );

      // مطالبات فاکتورهای فعال پرداخت‌نشده
      const receivable = sum(invoices, i =>
        i.paymentStatus === 'unpaid' ? i.pay : 0
      );

      // هزینه‌های دستی خرید کالا
      const manualPurchases = costs.filter(e =>
        e.category === 'خرید و تأمین کالا'
      );

      // هزینه‌های جاری
      const operatingCosts = costs.filter(e =>
        e.category !== 'خرید و تأمین کالا'
      );

      const manualPurchaseTotal = sum(manualPurchases);
      const operating = sum(operatingCosts);

      // خرید ثبت‌شده از گردش انبار
      const purchaseMovements = movements.filter(m =>
        m.type === 'purchase' &&
        jalaliMonth(m.date) === key
      );

      const knownPurchases = purchaseMovements.filter(m =>
        m.costKnown === true &&
        m.costAmount !== null &&
        m.costAmount !== undefined &&
        Number.isFinite(Number(m.costAmount)) &&
        Number(m.costAmount) >= 0
      );

      const unknownPurchases = purchaseMovements.filter(m =>
        m.costKnown !== true ||
        m.costAmount === null ||
        m.costAmount === undefined ||
        !Number.isFinite(Number(m.costAmount))
      );

      const inventoryPurchaseTotal = sum(
        knownPurchases,
        m => m.costAmount
      );

      // بهای تمام‌شده کالای فروخته‌شده
      let cogs = 0;
      let knownRows = 0;
      let unknownRows = 0;
      let soldQty = 0;

      const customerTotals = {};
      const productTotals = {};

      invoices.forEach(inv => {
        const customer =
          (inv.cust && (inv.cust.name || inv.cust.shop)) ||
          (inv.buyer && inv.buyer.name) ||
          'مشتری نقدی';

        customerTotals[customer] =
          (customerTotals[customer] || 0) +
          (Number(inv.pay) || 0);

        (inv.items || inv.rows || []).forEach(item => {
          const qty = Number(item.qty ?? item.q) || 0;
          const name = item.name || 'کالای بدون نام';

          productTotals[name] =
            (productTotals[name] || 0) + qty;

          soldQty += qty;

          const cost = item.costPrice;

          if (
            cost !== undefined &&
            cost !== null &&
            cost !== '' &&
            Number.isFinite(Number(cost)) &&
            Number(cost) >= 0
          ) {
            cogs += Number(cost) * qty;
            knownRows++;
          } else {
            unknownRows++;
          }
        });
      });

      const topCustomers = Object.entries(customerTotals)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 5);

      const topProducts = Object.entries(productTotals)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 5);

      // سود فقط وقتی قابل اتکاست که بهای تمام‌شده همه ردیف‌ها مشخص باشد
      const costKnown = unknownRows === 0;

      const gross = sales - cogs;
      const net = gross - operating;

      // وجه فاکتورهای لغوشده که هنوز برگشت داده نشده
      const refundPending = all.filter(i =>
        i.status === 'cancelled' &&
        i.cancellationPaymentStatus === 'credit_due' &&
        jalaliMonth(i.cancellationDate || i.date) === key
      );

      content.replaceChildren(

        // خلاصه فروش
        V.h('div', { class: 'mts' },

          V.h('div', { class: 'mt' },
            V.h('div', { class: 'mu' }, 'فروش ثبت‌شده'),
            V.h('b', {}, money(sales))
          ),

          V.h('div', { class: 'mt' },
            V.h('div', { class: 'mu' }, 'وجه دریافت‌شده'),
            V.h('b', {}, money(received))
          ),

          V.h('div', { class: 'mt' },
            V.h('div', { class: 'mu' }, 'مطالبات مشتریان'),
            V.h('b', {}, money(receivable))
          )
        ),

        // عملکرد
        V.h('div', { class: 'box' },
          V.h('b', {}, 'خلاصه عملکرد'),

          line('تعداد فاکتور فعال',
            V.fa(invoices.length)),

          line('فاکتور لغوشده',
            V.fa(cancelled.length)),

          line('تعداد کالای فروخته‌شده',
            V.fa(soldQty)),

          line('میانگین مبلغ فاکتور',
            money(
              invoices.length
                ? Math.round(sales / invoices.length)
                : 0
            ))
        ),

        // خرید کالا
        V.h('div', { class: 'box' },
          V.h('b', {}, 'خرید و تأمین کالا'),

          line('خرید ثبت‌شده در گردش انبار',
            money(inventoryPurchaseTotal)),

          line('تعداد خریدهای دارای قیمت',
            V.fa(knownPurchases.length)),

          line('خریدهای بدون قیمت ثبت‌شده',
            V.fa(unknownPurchases.length)),

          line('هزینه دستی با دسته خرید کالا',
            money(manualPurchaseTotal)),

          V.h('div', { class: 'mu' },
            'خریدهای انبار از گردش کالا محاسبه می‌شوند. هزینه‌های دستی جدا نمایش داده شده‌اند تا خرید یک کالا دوبار محاسبه نشود.'
          ),

          unknownPurchases.length
            ? V.h('div', { class: 'hint warn' },
                'برای ' +
                V.fa(unknownPurchases.length) +
                ' گردش خرید، قیمت خرید ثبت نشده است.'
              )
            : null,

          manualPurchaseTotal > 0
            ? V.h('div', { class: 'hint warn' },
                'هزینه‌های دستی خرید در محاسبه سود کسر نشده‌اند. اگر این هزینه‌ها مربوط به همان خریدهای انبار هستند، آن‌ها را دوباره به‌عنوان خرید ثبت نکن.'
              )
            : null
        ),

        // هزینه جاری
        V.h('div', { class: 'box' },
          V.h('b', {}, 'هزینه‌های جاری'),

          line('مجموع هزینه‌های جاری',
            money(operating)),

          line('تعداد هزینه‌های جاری',
            V.fa(operatingCosts.length)),

          line('مجموع تمام هزینه‌های دستی',
            money(sum(costs)))
        ),

        // سود و زیان
        V.h('div', { class: 'box' },
          V.h('b', {}, 'سود و زیان'),

          line('بهای تمام‌شده کالای فروخته‌شده',
            costKnown
              ? money(cogs)
              : 'اطلاعات ناقص'),

          line('سود ناخالص',
            costKnown
              ? money(gross)
              : 'قابل محاسبه نیست'),

          line('سود پس از هزینه‌های جاری',
            costKnown
              ? money(net)
              : 'قابل محاسبه نیست'),

          !costKnown
            ? V.h('div', { class: 'hint warn' },
                'قیمت خرید ' +
                V.fa(unknownRows) +
                ' ردیف کالای فروخته‌شده در اطلاعات فاکتور ثبت نشده است. تا تکمیل قیمت خرید، سود واقعی نمایش داده نمی‌شود.'
              )
            : V.h('div', { class: 'mu' },
                'بهای تمام‌شده از قیمت خرید ذخیره‌شده در زمان صدور هر فاکتور محاسبه شده است.'
              )
        ),

        // برگشت وجه
        refundPending.length
          ? V.h('div', { class: 'box' },
              V.h('b', {}, 'برگشت وجه‌های نیازمند پیگیری'),

              ...refundPending.map(i =>
                line(
                  'فاکتور ' + V.fa(i.no),
                  money(i.pay)
                )
              )
            )
          : null,

        // هزینه‌های ماه
        V.h('div', { class: 'box' },
          V.h('b', {}, 'هزینه‌های ثبت‌شده این ماه'),

          ...(costs.length
            ? costs.map(e =>
                line(
                  (e.title || 'هزینه') +
                  (e.category ? ' • ' + e.category : ''),
                  money(e.amount)
                )
              )
            : [
                V.h('div', { class: 'mu' },
                  'در این ماه هزینه‌ای ثبت نشده است'
                )
              ])
        ),

        // پرفروش‌ها
        V.h('div', { class: 'box' },
          V.h('b', {}, 'پرفروش‌ترین کالاها'),

          ...(topProducts.length
            ? topProducts.map(([name, qty]) =>
                line(name, V.fa(qty) + ' عدد')
              )
            : [
                V.h('div', { class: 'mu' },
                  'در این ماه فروشی ثبت نشده است'
                )
              ])
        ),

        // مشتریان برتر
        V.h('div', { class: 'box' },
          V.h('b', {}, 'مشتریان برتر'),

          ...(topCustomers.length
            ? topCustomers.map(([name, value]) =>
                line(name, money(value))
              )
            : [
                V.h('div', { class: 'mu' },
                  'اطلاعاتی برای این ماه وجود ندارد'
                )
              ])
        )
      );
    };

    V.sheet(
      'گزارش فروش و هزینه‌ها',

      V.h('div', { class: 'fld' },
        V.h('label', {}, 'ماه گزارش (شمسی)'),
        month
      ),

      content
    );

    month.addEventListener('input', draw);
    draw();
  };

  // افزودن گزارش و هزینه‌ها به منوی بیشتر
  const previousMore = V.views.more;

  V.views.more = function () {
    const root = previousMore();
    const page = root.querySelector('.pg');

    if (page) {
      page.prepend(

        V.h('div', {
          class: 'row cu',
          onclick: () => V.salesReport()
        },
          V.h('span', { class: 'rl' },
            V.ic('chart'),
            'گزارش فروش و هزینه‌ها'
          ),
          V.h('span', {}, '›')
        ),

        V.h('div', {
          class: 'row cu',
          onclick: () => V.expensesShow()
        },
          V.h('span', { class: 'rl' },
            V.ic('receipt'),
            'مدیریت هزینه‌ها'
          ),
          V.h('span', {}, '›')
        )
      );
    }

    return root;
  };

})();
