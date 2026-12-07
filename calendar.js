
/* تقویم شمسی و حفظ تاریخ میلادی در دیتابیس */
(function () {
  'use strict';

  const nativeH = V.h;
  const nativeValue = Object.getOwnPropertyDescriptor(
    HTMLInputElement.prototype, 'value'
  );

  const fmt = new Intl.DateTimeFormat('en-u-ca-persian', {
    timeZone: 'UTC',
    year: 'numeric',
    month: 'numeric',
    day: 'numeric'
  });

  const digits = s => String(s || '')
    .replace(/[۰-۹]/g, d => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d))
    .replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d))
    .replace(/[٫]/g, '.');

  function parts(date) {
    const out = {};
    fmt.formatToParts(date).forEach(p => {
      if (p.type !== 'literal') out[p.type] = Number(p.value);
    });
    return out;
  }

  function toJalali(iso, type) {
    if (!iso) return '';
    const d = new Date(iso.length === 7 ? iso + '-15T12:00:00Z' : iso + 'T12:00:00Z');
    if (isNaN(d.getTime())) return '';
    const p = parts(d);
    const y = String(p.year).padStart(4, '0');
    const m = String(p.month).padStart(2, '0');
    const day = String(p.day).padStart(2, '0');
    return type === 'month' ? `${y}/${m}` : `${y}/${m}/${day}`;
  }

  function toGregorian(value, type) {
    const nums = digits(value).trim().split(/[\/\-.]/).map(Number);
    if (nums.length < (type === 'month' ? 2 : 3) || nums.some(n => !n)) return '';

    const [jy, jm, jd] = nums;
    if (jm < 1 || jm > 12 || (jd && (jd < 1 || jd > 31))) return '';

    const start = Date.UTC(jy + 621, 0, 1) - 100 * 86400000;
    const end = start + 500 * 86400000;

    for (let time = start; time <= end; time += 86400000) {
      const p = parts(new Date(time));
      if (p.year === jy && p.month === jm &&
          (type === 'month' || p.day === jd)) {
        const d = new Date(time);
        const y = d.getUTCFullYear();
        const m = String(d.getUTCMonth() + 1).padStart(2, '0');
        const day = String(d.getUTCDate()).padStart(2, '0');
        return type === 'month' ? `${y}-${m}` : `${y}-${m}-${day}`;
      }
    }
    return '';
  }

  V.toJalali = toJalali;
  V.fromJalali = toGregorian;

  V.h = function (tag, attrs, ...children) {
    attrs = attrs || {};

    if (tag === 'input' && (attrs.type === 'date' || attrs.type === 'month')) {
      const type = attrs.type;
      const initial = attrs.value || '';
      const next = { ...attrs, type: 'text', inputmode: 'numeric',
        placeholder: attrs.placeholder || (type === 'month' ? 'سال/ماه' : 'سال/ماه/روز'),
        autocomplete: 'off' };
      delete next.value;

      const el = nativeH(tag, next, ...children);

      Object.defineProperty(el, 'value', {
        configurable: true,
        get() {
          return toGregorian(nativeValue.get.call(this), type);
        },
        set(value) {
          nativeValue.set.call(this, toJalali(String(value || ''), type));
        }
      });

      el.value = initial;
      el.dataset.jalaliCalendar = type;

      el.addEventListener('blur', () => {
        const iso = toGregorian(nativeValue.get.call(el), type);
        if (iso) nativeValue.set.call(el, toJalali(iso, type));
      });

      return el;
    }

    return nativeH(tag, attrs, ...children);
  };

})();
