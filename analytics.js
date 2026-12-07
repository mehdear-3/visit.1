/* تقویم شمسی نمایشی و ورودی‌های شمسی؛ تاریخ ذخیره‌شده در دیتابیس ISO باقی می‌ماند. */
(function () {
  'use strict';

  const nativeH = V.h;
  const nativeValue = Object.getOwnPropertyDescriptor(
    HTMLInputElement.prototype, 'value'
  );

  const digits = s => String(s == null ? '' : s)
    .replace(/[۰-۹]/g, d => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d))
    .replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d));

  const persianDigits = s => String(s).replace(/\d/g, d => '۰۱۲۳۴۵۶۷۸۹'[Number(d)]);

  function parts(iso) {
    let source = String(iso || '');
    if (/^\d{4}-\d{2}$/.test(source)) source += '-01';
    const m = source.match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (!m) return null;
    const date = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]), 12);
    if (isNaN(date.getTime())) return null;
    const p = new Intl.DateTimeFormat('en-u-ca-persian-nu-latn', {
      year: 'numeric', month: '2-digit', day: '2-digit'
    }).formatToParts(date);
    const out = {};
    p.forEach(x => { if (x.type !== 'literal') out[x.type] = x.value; });
    return out;
  }

  function toJalali(iso, kind) {
    const p = parts(iso);
    if (!p) return '';
    return kind === 'month'
      ? persianDigits(String(p.year).padStart(4, '0') + '/' + String(p.month).padStart(2, '0'))
      : persianDigits(String(p.year).padStart(4, '0') + '/' +
          String(p.month).padStart(2, '0') + '/' + String(p.day).padStart(2, '0'));
  }

  function fromJalali(value, kind) {
    const raw = digits(value).trim().replace(/[.-]/g, '/');
    const re = kind === 'month'
      ? /^(\d{4})\/(\d{1,2})$/
      : /^(\d{4})\/(\d{1,2})\/(\d{1,2})$/;
    const m = raw.match(re);
    if (!m) return '';
    const jy = Number(m[1]), jm = Number(m[2]), jd = kind === 'month' ? 1 : Number(m[3]);
    if (jm < 1 || jm > 12 || jd < 1 || jd > 31) return '';

    const start = new Date(jy + 621, 0, 1, 12);
    for (let i = -15; i < 390; i++) {
      const d = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i, 12);
      const p = new Intl.DateTimeFormat('en-u-ca-persian-nu-latn', {
        year: 'numeric', month: 'numeric', day: 'numeric'
      }).formatToParts(d);
      const o = {};
      p.forEach(x => { if (x.type !== 'literal') o[x.type] = Number(x.value); });
      if (o.year === jy && o.month === jm && o.day === jd) {
        const iso = d.getFullYear() + '-' +
          String(d.getMonth() + 1).padStart(2, '0') + '-' +
          String(d.getDate()).padStart(2, '0');
        return kind === 'month' ? iso.slice(0, 7) : iso;
      }
    }
    return '';
  }

  V.toJalali = toJalali;
  V.fromJalali = fromJalali;
  V.jalaliToday = () => toJalali(V.today(), 'date').replace(/\//g, '-');

  V.h = function (tag, attrs, ...children) {
    if (String(tag).toLowerCase() === 'input' && attrs &&
        (attrs.type === 'date' || attrs.type === 'month')) {
      const kind = attrs.type;
      const initial = attrs.value || '';
      const next = Object.assign({}, attrs, {
        type: 'text',
        inputmode: 'numeric',
        autocomplete: 'off',
        placeholder: kind === 'month' ? '۱۴۰۵/۰۹' : '۱۴۰۵/۰۹/۱۷',
        class: ((attrs.class || '') + ' jalali-input').trim(),
        value: toJalali(initial, kind)
      });
      const el = nativeH(tag, next, ...children);
      el.dataset.jalaliKind = kind;

      Object.defineProperty(el, 'value', {
        configurable: true,
        get() {
          const iso = fromJalali(nativeValue.get.call(el), kind);
          if (!iso) return '';
          return kind === 'month' ? toJalali(iso, kind) : iso;
        },
        set(v) {
          nativeValue.set.call(el, toJalali(v, kind));
        }
      });
      return el;
    }
    return nativeH(tag, attrs, ...children);
  };
})();
