
// گزارش فروش و مدیریت هزینه‌ها — ذخیره در kv بدون تغییر ساختار دیتابیس
(function () {
  'use strict';

  const STORE_KEY = 'expenses';
  const CATEGORIES = [
    'خرید و تأمین کالا',
    'حمل‌ونقل',
    'حقوق و دستمزد',
    'اجاره و قبوض',
    'تبلیغات',
    'تجهیزات و لوازم',
    'سایر'
  ];

  async function readExpenses() {
    const rows = await V.db.all('kv');
    const found = rows.find(x => x.k === STORE_KEY);
    return Array.isArray(found && found.v) ? found.v : [];
  }

  async function writeExpenses(rows) {
    await V.db.put('kv', { k: STORE_KEY, v: rows });
  }

  const sum = rows => rows.reduce((n, x) => n + (Number(x.amount) || 0), 0);
  const money = n => V.rial(n);

  const line = (label, value) => V.h('div', { class: 'ln' },
    V.h('span', {}, label),
    V.h('b', {}, value)
  );

  V.expenseForm = async function (onSaved) {
    const title = V.h('input', { placeholder: 'مثلاً هزینه ارسال سفارش' });
    const amount = V.h('input', {
      inputmode: 'numeric',
      placeholder: 'مبلغ به ریال'
    });
    const date = V.h('input', { type: 'date', value: V.today() });
    const category = V.h('select', {},
      ...CATEGORIES.map(c => V.h('option', { value: c }, c))
    );
    const note = V.h('textarea', { rows: 2, placeholder: 'توضیحات (اختیاری)' });

    const close = V.sheet('ثبت هزینه',
      V.h('div', { class: 'fld' }, V.h('label', {}, 'عنوان هزینه *'), title),
      V.h('div', { class: 'fld' }, V.h('label', {}, 'مبلغ (ریال) *'), amount),
      V.h('div', { class: 'fld' }, V.h('label', {}, 'تاریخ'), date),
      V.h('div', { class: 'fld' }, V.h('label', {}, 'دسته‌بندی'), category),
      V.h('div', { class: 'fld' }, V.h('label', {}, 'یادداشت'), note),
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
            V.toast('ذخیره هزینه انجام نشد');
          }
        }
      }, 'ثبت هزینه')
    );
  };

  V.expensesShow = async function () {
    let rows = [];
    const box = V.h('div', {});
    const total = V.h('div', { class: 'box' });

    const draw = () => {
      const ordered = rows.slice().sort((a, b) =>
        String(b.date || '').localeCompare(String(a.date || ''))
      );

      total.replaceChildren(
        V.h('div', { class: 'mu' }, 'جمع هزینه‌های ثبت‌شده'),
        V.h('b', {}, money(sum(rows)))
      );

      box.replaceChildren(...(ordered.length
        ? ordered.slice(0, 60).map(item => V.h('div', { class: 'row' },
            V.h('div', { class: 'inf' },
              V.h('b', {}, item.title || 'هزینه'),
              V.h('div', { class: 'mu' },
                [V.jd(item.date), item.category].filter(Boolean).join(' • ')
              ),
              item.note ? V.h('div', { class: 'mu' }, item.note) : null
            ),
            V.h('div', { class: 'rt' },
              V.h('b', {}, money(item.amount)),
              V.h('button', {
                class: 'chip',
                onclick: async () => {
                  if (!confirm('این هزینه حذف شود؟')) return;
                  rows = rows.filter(x => x.id !== item.id);
                  await writeExpenses(rows);
                  draw();
                  V.toast('هزینه حذف شد');
                }
              }, 'حذف')
            )
          ))
        : [V.h('div', { class: 'empty' }, 'هنوز هزینه‌ای ثبت نشده است')]
      ));
    };

    try {
      rows = await readExpenses();
      const close = V.sheet('مدیریت هزینه‌ها',
        V.h('button', {
          class: 'btn full',
          onclick: () => { close(); V.expenseForm(V.expensesShow); }
        }, '+ ثبت هزینه جدید'),
        total,
        box
      );
      draw();
    } catch (e) {
      V.toast('خواندن هزینه‌ها انجام نشد');
    }
  };

  V.salesReport = async function () {
    let expenses = [];

    try {
      expenses = await readExpenses();
    } catch (e) {
      V.toast('خواندن هزینه‌ها انجام نشد');
      return;
    }

    const month = V.h('input', {
      type: 'month',
      value: V.today().slice(0, 7)
    });

    const content = V.h('div', {});

    const draw = () => {
      const key = month.value;
      const invoices = (V.S.inv || []).filter(i =>
        String(i.date || '').slice(0, 7) === key
      );
      const costs = expenses.filter(e =>
        String(e.date || '').slice(0, 7) === key
      );

      const sales = sum(invoices.map(i => ({ amount: i.pay })));
      const cost = sum(costs);
      const customerTotals = {};
      const productTotals = {};

      invoices.forEach(inv => {
        const customer = (inv.cust && (inv.cust.name || inv.cust.shop)) ||
                         (inv.buyer && inv.buyer.name) || 'مشتری نقدی';

        customerTotals[customer] = (customerTotals[customer] || 0) +
          (Number(inv.pay) || 0);

        (inv.items || inv.rows || []).forEach(item => {
          const name = item.name || 'کالای بدون نام';
          const qty = Number(item.qty ?? item.q) || 0;
          productTotals[name] = (productTotals[name] || 0) + qty;
        });
      });

      const topCustomers = Object.entries(customerTotals)
        .sort((a, b) => b[1] - a[1]).slice(0, 5);

      const topProducts = Object.entries(productTotals)
        .sort((a, b) => b[1] - a[1]).slice(0, 5);

      content.replaceChildren(
        V.h('div', { class: 'mts' },
          V.h('div', { class: 'mt' },
            V.h('div', { class: 'mu' }, 'فروش ماه'),
            V.h('b', {}, money(sales))
          ),
          V.h('div', { class: 'mt' },
            V.h('div', { class: 'mu' }, 'هزینه ماه'),
            V.h('b', {}, money(cost))
          ),
          V.h('div', { class: 'mt' },
            V.h('div', { class: 'mu' }, 'مانده فروش پس از هزینه‌ها'),
            V.h('b', {}, money(sales - cost))
          )
        ),
        V.h('div', { class: 'box' },
          line('تعداد فاکتور', V.fa(invoices.length)),
          line('تعداد هزینه ثبت‌شده', V.fa(costs.length)),
          line('میانگین مبلغ هر فاکتور',
            money(invoices.length ? Math.round(sales / invoices.length) : 0))
        ),
        V.h('div', { class: 'box' },
          V.h('b', {}, 'پرفروش‌ترین کالاها'),
          ...(topProducts.length
            ? topProducts.map(([name, qty]) => line(name, V.fa(qty) + ' عدد'))
            : [V.h('div', { class: 'mu' }, 'در این ماه فروشی ثبت نشده است')])
        ),
        V.h('div', { class: 'box' },
          V.h('b', {}, 'مشتریان برتر'),
          ...(topCustomers.length
            ? topCustomers.map(([name, value]) => line(name, money(value)))
            : [V.h('div', { class: 'mu' }, 'اطلاعاتی برای این ماه وجود ندارد')])
        ),
        V.h('div', { class: 'hint' },
          'مانده فروش پس از هزینه‌ها، سود خالص نیست؛ چون بهای تمام‌شده کالاها هنوز در محاسبه ثبت نمی‌شود.'
        )
      );
    };

    const close = V.sheet('گزارش فروش و هزینه‌ها',
      V.h('div', { class: 'fld' },
        V.h('label', {}, 'ماه گزارش'),
        month
      ),
      content
    );

    month.addEventListener('change', draw);
    draw();
  };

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
          V.h('span', { class: 'rl' }, V.ic('chart'), 'گزارش فروش و هزینه‌ها'),
          V.h('span', {}, '›')
        ),
        V.h('div', {
          class: 'row cu',
          onclick: () => V.expensesShow()
        },
          V.h('span', { class: 'rl' }, V.ic('receipt'), 'مدیریت هزینه‌ها'),
          V.h('span', {}, '›')
        )
      );
    }

    return root;
  };
})();
