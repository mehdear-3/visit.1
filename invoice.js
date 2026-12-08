
/* VISIT — نمایش و چاپ فاکتور با وضعیت پرداخت و لغو */
window.V = window.V || {};
V.invoice = V.invoice || {};

(function () {
  'use strict';

  const esc = value =>
    String(value ?? '').replace(/[&<>"']/g, ch => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;'
    })[ch]);

  const fmtNum = n =>
    (Number(n) || 0).toLocaleString('en-US');

  function underThousandWords(num) {
    const ones = [
      '', 'یک', 'دو', 'سه', 'چهار',
      'پنج', 'شش', 'هفت', 'هشت', 'نه'
    ];

    const teens = [
      'ده', 'یازده', 'دوازده', 'سیزده',
      'چهارده', 'پانزده', 'شانزده',
      'هفده', 'هجده', 'نوزده'
    ];

    const tens = [
      '', '', 'بیست', 'سی', 'چهل',
      'پنجاه', 'شصت', 'هفتاد', 'هشتاد', 'نود'
    ];

    const hundreds = [
      '', 'صد', 'دویست', 'سیصد', 'چهارصد',
      'پانصد', 'ششصد', 'هفتصد', 'هشتصد', 'نهصد'
    ];

    const parts = [];
    const h = Math.floor(num / 100);
    const rem = num % 100;

    if (h) parts.push(hundreds[h]);

    if (rem >= 10 && rem <= 19) {
      parts.push(teens[rem - 10]);
    } else {
      const t = Math.floor(rem / 10);
      const o = rem % 10;

      if (t) parts.push(tens[t]);
      if (o) parts.push(ones[o]);
    }

    return parts.join(' و ');
  }

  function toPersianWords(amount) {
    const n = Math.floor(Number(amount) || 0);

    if (!n) return 'صفر';

    if (n < 0) {
      return 'منفی ' + toPersianWords(Math.abs(n));
    }

    const scales = [
      '', 'هزار', 'میلیون', 'میلیارد', 'تریلیون'
    ];

    let temp = n;
    let idx = 0;
    const chunks = [];

    while (temp > 0) {
      const chunk = temp % 1000;

      if (chunk) {
        const w = underThousandWords(chunk);

        chunks.unshift(
          scales[idx] ? `${w} ${scales[idx]}` : w
        );
      }

      temp = Math.floor(temp / 1000);
      idx++;
    }

    return chunks.join(' و ');
  }

  function formatDisplayDate(date) {
    if (typeof V.jd === 'function') {
      return V.jd(date) || date || '';
    }

    return date || '';
  }

  function paymentLabel(inv) {
    if (inv.status === 'cancelled') {
      return 'فاکتور لغوشده';
    }

    return inv.paymentStatus === 'paid'
      ? 'پرداخت‌شده'
      : inv.paymentStatus === 'unpaid'
        ? 'پرداخت‌نشده'
        : 'وضعیت پرداخت ثبت‌نشده';
  }

  function cancellationLabel(inv) {
    if (inv.cancellationPaymentStatus === 'refunded') {
      return 'وجه به مشتری برگشت داده شده است';
    }

    if (inv.cancellationPaymentStatus === 'credit_due') {
      return 'برگشت وجه نیازمند پیگیری است';
    }

    if (inv.cancellationPaymentStatus === 'not_paid') {
      return 'وجهی بابت این فاکتور دریافت نشده است';
    }

    return 'وضعیت برگشت وجه مشخص نشده است';
  }

  function buildHtml(inv) {
    inv = inv || {};

    const currency = esc(inv.currency || 'ریال');
    const seller = inv.seller || {};
    const buyer = inv.cust || inv.buyer || {};

    const items = Array.isArray(inv.items)
      ? inv.items
      : Array.isArray(inv.rows) ? inv.rows : [];

    const cancelled = inv.status === 'cancelled';

    const rowsHtml = items.map((it, i) => {
      const qty = Number(it.qty ?? it.q) || 0;
      const price = Number(it.price) || 0;
      const discPct = Number(it.discPct ?? it.d) || 0;
      const lineTotal = Number(it.total ?? it.net) || 0;

      const discText = discPct > 0
        ? `${fmtNum(discPct)}٪`
        : '-';

      const codePart = it.code
        ? ` (${esc(it.code)})`
        : '';

      const backorderBadge = it.backorder
        ? '<span class="bo-badge">کسری انبار</span>'
        : '';

      return `
        <tr>
          <td>${i + 1}</td>
          <td class="r">
            ${esc(it.name)}${codePart}${backorderBadge}
          </td>
          <td>${esc(it.unit || 'عدد')}</td>
          <td>${fmtNum(qty)}</td>
          <td>${fmtNum(price)}</td>
          <td>${discText}</td>
          <td>${fmtNum(lineTotal)}</td>
        </tr>`;
    }).join('');

    const words =
      `${toPersianWords(inv.pay)} ${currency}`;

    const dateLabel = esc(formatDisplayDate(inv.date));

    const statusHtml = cancelled
      ? `
        <div class="status cancelled">
          فاکتور لغو شده است
        </div>
        <div class="cancel-info">
          <div>
            <strong>تاریخ لغو:</strong>
            ${esc(formatDisplayDate(
              inv.cancellationDate || ''
            ) || '-')}
          </div>
          <div>
            <strong>علت لغو:</strong>
            ${esc(inv.cancellationReason || 'ثبت نشده')}
          </div>
          <div>
            <strong>وضعیت وجه:</strong>
            ${esc(cancellationLabel(inv))}
          </div>
        </div>`
      : `
        <div class="status ${
          inv.paymentStatus === 'paid' ? 'paid' : 'unpaid'
        }">
          ${esc(paymentLabel(inv))}
        </div>`;

    const sellerNote = seller.note
      ? `<div class="seller-note">${esc(seller.note)}</div>`
      : '';

    return `<!DOCTYPE html>
<html lang="fa" dir="rtl">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>فاکتور فروش - ${esc(inv.no)}</title>

<style>
:root{
  --dark:#222831;
  --orange:#f97316;
  --orange-d:#ea580c;
  --soft:#fff7ed;
  --border:#e5e7eb;
  --ink:#111827;
  --muted:#6b7280;
  --red:#b91c1c;
  --green:#15803d;
}

*{box-sizing:border-box}

body{
  margin:0;
  padding:20px;
  background:#f3f4f6;
  font-family:Tahoma,sans-serif;
  color:var(--ink);
}

.bar{
  max-width:820px;
  margin:0 auto 12px;
  display:flex;
  justify-content:flex-end;
}

.btn{
  background:var(--orange);
  color:#fff;
  border:0;
  padding:10px 18px;
  border-radius:8px;
  font-weight:bold;
  cursor:pointer;
}

.sheet{
  max-width:820px;
  margin:auto;
  background:#fff;
  border-radius:10px;
  overflow:hidden;
  box-shadow:0 8px 24px #0001;
}

.hd{
  background:var(--dark);
  color:#fff;
  padding:18px 22px;
  display:flex;
  justify-content:space-between;
  align-items:center;
  border-bottom:4px solid var(--orange);
}

.brand{
  display:flex;
  align-items:center;
  gap:12px;
}

.logo{
  width:52px;
  height:52px;
  border-radius:10px;
  overflow:hidden;
  flex-shrink:0;
}

.logo img{
  width:100%;
  height:100%;
  object-fit:cover;
  display:block;
}

.hd h1{
  margin:0;
  font-size:20px;
}

.meta{
  text-align:left;
  font-size:13px;
  line-height:1.8;
}

.meta span{color:#fdba74}

.body{padding:18px 22px}

.parties{
  display:grid;
  grid-template-columns:1fr 1fr;
  gap:12px;
  margin-bottom:16px;
}

.card{
  border:1px solid var(--border);
  border-right:4px solid var(--dark);
  border-radius:8px;
  padding:10px 12px;
  font-size:13px;
  line-height:1.8;
  overflow-wrap:anywhere;
}

.card-t{
  font-weight:bold;
  color:var(--orange-d);
  margin-bottom:4px;
}

table{
  width:100%;
  border-collapse:collapse;
  font-size:13px;
  margin-bottom:16px;
}

th{
  background:var(--dark);
  color:#fff;
  padding:9px 8px;
  text-align:center;
}

th.r,td.r{text-align:right}

td{
  padding:9px 8px;
  border-bottom:1px solid var(--border);
  text-align:center;
}

tr:nth-child(even) td{background:#fafafa}

.bo-badge{
  display:inline-block;
  margin-right:6px;
  padding:2px 7px;
  font-size:11px;
  border-radius:999px;
  background:var(--soft);
  color:var(--orange-d);
  border:1px solid #fdba74;
}

.sum-wrap{
  display:flex;
  justify-content:flex-end;
  margin-bottom:12px;
}

.sum-box{
  width:330px;
  border:1px solid var(--border);
  border-radius:8px;
  overflow:hidden;
  font-size:13px;
}

.sum-row,.sum-tot{
  display:flex;
  justify-content:space-between;
  padding:9px 12px;
}

.sum-row{border-bottom:1px solid var(--border)}

.sum-tot{
  background:var(--orange);
  color:#fff;
  font-weight:bold;
  font-size:14px;
}

.words{
  background:#f9fafb;
  border:1px dashed #d1d5db;
  border-radius:8px;
  padding:9px 12px;
  font-size:13px;
  margin-bottom:18px;
}

.status{
  display:inline-block;
  padding:7px 13px;
  border-radius:8px;
  font-size:12px;
  font-weight:bold;
  margin-bottom:14px;
}

.status.paid{
  background:#dcfce7;
  color:var(--green);
}

.status.unpaid{
  background:#fff7ed;
  color:var(--orange-d);
}

.status.cancelled{
  background:#fee2e2;
  color:var(--red);
  border:1px solid #fecaca;
}

.cancel-info{
  border:1px solid #fecaca;
  background:#fff7f7;
  color:#7f1d1d;
  border-radius:8px;
  padding:11px 13px;
  font-size:12px;
  line-height:2;
  margin-bottom:15px;
  overflow-wrap:anywhere;
}

.seller-note{
  border:1px dashed var(--border);
  border-radius:8px;
  padding:10px;
  margin-bottom:15px;
  font-size:12px;
  line-height:1.8;
  white-space:pre-wrap;
}

.signs{
  display:grid;
  grid-template-columns:1fr 1fr;
  gap:14px;
}

.sign{
  border:1px solid var(--border);
  border-radius:8px;
  height:80px;
  padding:8px 10px;
  font-size:12px;
  color:var(--muted);
}

.ft{
  text-align:center;
  font-size:11px;
  color:var(--muted);
  padding:10px;
  border-top:1px solid var(--border);
}

@media(max-width:560px){
  body{padding:8px}
  .body{padding:12px}
  .hd{padding:12px}
  .parties{gap:6px}
  .card{font-size:11px;padding:7px}
  table{font-size:10px}
  th,td{padding:6px 3px}
  .hd h1{font-size:16px}
}

@media print{
  body{background:#fff;padding:0}
  .bar{display:none}
  .sheet{
    box-shadow:none;
    border-radius:0;
    max-width:100%;
  }
}
</style>
</head>

<body>
<div class="bar">
  <button class="btn" onclick="window.print()">
    چاپ / ذخیره PDF
  </button>
</div>

<div class="sheet">

  <div class="hd">
    <div class="brand">
      <div class="logo">
        <img src="logo.png" alt="لوگو">
      </div>
      <h1>${cancelled ? 'نسخه فاکتور لغوشده' : 'فاکتور فروش'}</h1>
    </div>

    <div class="meta">
      <div><span>شماره:</span> ${esc(inv.no)}</div>
      <div><span>تاریخ:</span> ${dateLabel}</div>
    </div>
  </div>

  <div class="body">

    ${statusHtml}

    <div class="parties">
      <div class="card">
        <div class="card-t">فروشنده</div>
        <div>${esc(seller.name || 'فروشنده / ویزیتور')}</div>
        <div>تلفن: ${esc(seller.phone || '-')}</div>
        <div>نشانی: ${esc(seller.address || '-')}</div>
      </div>

      <div class="card">
        <div class="card-t">خریدار</div>
        <div>${esc(buyer.name || buyer.shop || 'مشتری نقدی')}</div>
        <div>تلفن: ${esc(buyer.phone || '-')}</div>
        <div>نشانی: ${esc(buyer.address || '-')}</div>
      </div>
    </div>

    <table>
      <thead>
        <tr>
          <th>ردیف</th>
          <th class="r">شرح کالا</th>
          <th>واحد</th>
          <th>تعداد</th>
          <th>قیمت واحد</th>
          <th>تخفیف</th>
          <th>جمع</th>
        </tr>
      </thead>
      <tbody>${rowsHtml}</tbody>
    </table>

    <div class="sum-wrap">
      <div class="sum-box">
        <div class="sum-row">
          <span>جمع کالاها</span>
          <span>${fmtNum(inv.sub)} ${currency}</span>
        </div>

        <div class="sum-tot">
          <span>مبلغ قابل پرداخت</span>
          <span>${fmtNum(inv.pay)} ${currency}</span>
        </div>
      </div>
    </div>

    <div class="words">
      <strong>مبلغ به حروف:</strong>
      ${esc(words)}
    </div>

    ${sellerNote}

    <div class="signs">
      <div class="sign">امضا و مهر فروشنده</div>
      <div class="sign">امضای خریدار</div>
    </div>

  </div>

  <div class="ft">مبالغ به ${currency}</div>
</div>
</body>
</html>`;
  }

  V.invoice.show = V.invoice.open = function (inv, target) {
    if (!inv) {
      if (typeof V.toast === 'function') {
        V.toast('اطلاعات فاکتور در دسترس نیست');
      }
      return false;
    }

    const w = target || window.open('', '_blank');

    if (!w) {
      if (typeof V.toast === 'function') {
        V.toast('مرورگر اجازه باز کردن فاکتور را نداد');
      }
      return false;
    }

    try {
      w.document.open();
      w.document.write(buildHtml(inv));
      w.document.close();
      return true;
    } catch (e) {
      console.error('Invoice display failed:', e);

      if (typeof V.toast === 'function') {
        V.toast('نمایش فاکتور انجام نشد');
      }

      return false;
    }
  };

})();
