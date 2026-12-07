// invoice.js
// تولید فاکتور فروش با تم ذغالی و نارنجی، لوگو و پشتیبانی از فروش منفی

function formatNumberFa(num) {
  const n = Number(num) || 0;
  return n.toLocaleString("en-US");
}

function underThousandToWords(num) {
  const ones = ["", "یک", "دو", "سه", "چهار", "پنج", "شش", "هفت", "هشت", "نه"];
  const teens = [
    "ده", "یازده", "دوازده", "سیزده", "چهارده",
    "پانزده", "شانزده", "هفده", "هجده", "نوزده"
  ];
  const tens = ["", "", "بیست", "سی", "چهل", "پنجاه", "شصت", "هفتاد", " هشتاد", "نود"];
  const hundreds = [
    "", "صد", "دویست", "سیصد", "چهارصد",
    "پانصد", "ششصد", "هفتصد", "هشتصد", "نهصد"
  ];

  let parts = [];
  const h = Math.floor(num / 100);
  const rem = num % 100;

  if (h > 0) parts.push(hundreds[h]);

  if (rem >= 10 && rem <= 19) {
    parts.push(teens[rem - 10]);
  } else {
    const t = Math.floor(rem / 10);
    const o = rem % 10;
    if (t > 0) parts.push(tens[t].trim());
    if (o > 0) parts.push(ones[o]);
  }

  return parts.join(" و ");
}

function numberToPersianWords(amount) {
  const n = Math.floor(Number(amount) || 0);
  if (n === 0) return "صفر";
  if (n < 0) return "منفی " + numberToPersianWords(Math.abs(n));

  const scales = ["", "هزار", "میلیون", "میلیارد", "تریلیون"];
  let temp = n;
  let scaleIdx = 0;
  let chunks = [];

  while (temp > 0) {
    const chunk = temp % 1000;
    if (chunk > 0) {
      const words = underThousandToWords(chunk);
      chunks.unshift(scales[scaleIdx] ? `${words} ${scales[scaleIdx]}` : words);
    }
    temp = Math.floor(temp / 1000);
    scaleIdx++;
  }

  return chunks.join(" و ");
}

/**
 * تابع اصلی ساخت و باز کردن فاکتور
 * orderData شامل:
 * - invoiceNumber: شماره فاکتور (مثلاً "1001")
 * - date: تاریخ (مثلاً "1405/09/17")
 * - currency: واحد پول (پیش‌فرض "ریال")
 * - seller: { name, phone, address }
 * - buyer: { name, phone, address }
 * - items: آرایه‌ای از { code, name, unit, qty, unitPrice, discount, stock }
 */
function openInvoicePrintWindow(orderData = {}) {
  const invoiceNumber = orderData.invoiceNumber || "1001";
  const dateText = orderData.date || "";
  const currency = orderData.currency || "ریال";

  const seller = orderData.seller || {
    name: "فروشنده / ویزیتور",
    phone: "-",
    address: "-"
  };

  const buyer = orderData.buyer || {
    name: "مشتری / خریدار",
    phone: "-",
    address: "-"
  };

  const items = Array.isArray(orderData.items) ? orderData.items : [];

  let subtotal = 0;
  let totalDiscount = 0;

  const rowsHtml = items.map((item, index) => {
    const qty = Number(item.qty) || 0;
    const unitPrice = Number(item.unitPrice) || 0;
    const discount = Number(item.discount) || 0;
    const gross = qty * unitPrice;
    const lineTotal = Math.max(0, gross - discount);

    // فروش منفی مجاز است و اگر تعداد بیشتر از موجودی باشد نشان «کسری انبار» می‌خورد
    const isBackorder =
      typeof item.isBackorder === "boolean"
        ? item.isBackorder
        : (typeof item.stock === "number" ? qty > item.stock : false);

    subtotal += lineTotal;
    totalDiscount += discount;

    const codePart = item.code ? ` (${item.code})` : "";
    const backorderBadge = isBackorder
      ? `<span class="badge-backorder">کسری انبار</span>`
      : "";

    return `
      <tr>
        <td>${index + 1}</td>
        <td class="text-right">${item.name || ""}${codePart}${backorderBadge}</td>
        <td>${item.unit || "عدد"}</td>
        <td>${formatNumberFa(qty)}</td>
        <td>${formatNumberFa(unitPrice)}</td>
        <td>${discount > 0 ? formatNumberFa(discount) : "-"}</td>
        <td>${formatNumberFa(lineTotal)}</td>
      </tr>
    `;
  }).join("");

  const payable = subtotal;
  const amountInWords = `${numberToPersianWords(payable)} ${currency}`;

  const htmlContent = `
<!DOCTYPE html>
<html lang="fa" dir="rtl">
<head>
  <meta charset="UTF-8" />
  <title>فاکتور فروش - ${invoiceNumber}</title>
  <style>
    :root {
      --charcoal: #222831;
      --orange: #f97316;
      --orange-dark: #ea580c;
      --orange-bg: #fff7ed;
      --border: #e5e7eb;
      --text: #111827;
      --muted: #6b7280;
    }

    * { box-sizing: border-box; }

    body {
      margin: 0;
      padding: 20px;
      background: #f3f4f6;
      font-family: Tahoma, sans-serif;
      color: var(--text);
    }

    .toolbar {
      max-width: 820px;
      margin: 0 auto 12px;
      display: flex;
      justify-content: flex-end;
    }

    .btn-print {
      background: var(--orange);
      color: #fff;
      border: none;
      padding: 10px 18px;
      border-radius: 8px;
      font-weight: bold;
      cursor: pointer;
    }

    .btn-print:hover { background: var(--orange-dark); }

    .invoice-sheet {
      max-width: 820px;
      margin: 0 auto;
      background: #ffffff;
      border-radius: 10px;
      overflow: hidden;
      box-shadow: 0 8px 24px rgba(0, 0, 0, 0.08);
    }

    .header {
      background: var(--charcoal);
      color: #fff;
      padding: 18px 22px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      border-bottom: 4px solid var(--orange);
    }

    .brand-box {
      display: flex;
      align-items: center;
      gap: 12px;
    }

    .logo-wrap {
      width: 52px;
      height: 52px;
      border-radius: 10px;
      overflow: hidden;
      border: 1px solid rgba(249, 115, 22, 0.5);
      background: var(--charcoal);
      flex-shrink: 0;
    }

    .logo-wrap img {
      width: 100%;
      height: 100%;
      object-fit: cover;
      display: block;
    }

    .header h1 {
      margin: 0;
      font-size: 20px;
    }

    .meta-box {
      text-align: left;
      font-size: 13px;
      line-height: 1.8;
    }

    .meta-box .label { color: #fdba74; }

    .content { padding: 18px 22px; }

    .party-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 12px;
      margin-bottom: 16px;
    }

    .party-card {
      border: 1px solid var(--border);
      border-right: 4px solid var(--charcoal);
      border-radius: 8px;
      padding: 10px 12px;
      font-size: 13px;
      line-height: 1.8;
    }

    .party-title {
      font-weight: bold;
      color: var(--orange-dark);
      margin-bottom: 4px;
    }

    table {
      width: 100%;
      border-collapse: collapse;
      font-size: 13px;
      margin-bottom: 16px;
    }

    thead th {
      background: var(--charcoal);
      color: #fff;
      padding: 9px 8px;
      text-align: center;
    }

    thead th.text-right { text-align: right; }

    tbody td {
      padding: 9px 8px;
      border-bottom: 1px solid var(--border);
      text-align: center;
    }

    tbody td.text-right { text-align: right; }
    tbody tr:nth-child(even) { background: #fafafa; }

    .badge-backorder {
      display: inline-block;
      margin-right: 6px;
      padding: 2px 7px;
      font-size: 11px;
      border-radius: 999px;
      background: var(--orange-bg);
      color: var(--orange-dark);
      border: 1px solid #fdba74;
    }

    .summary-wrap {
      display: flex;
      justify-content: flex-end;
      margin-bottom: 12px;
    }

    .summary-box {
      width: 330px;
      border: 1px solid var(--border);
      border-radius: 8px;
      overflow: hidden;
      font-size: 13px;
    }

    .summary-row {
      display: flex;
      justify-content: space-between;
      padding: 8px 12px;
      border-bottom: 1px solid var(--border);
    }

    .summary-total {
      display: flex;
      justify-content: space-between;
      padding: 10px 12px;
      background: var(--orange);
      color: #fff;
      font-weight: bold;
      font-size: 14px;
    }

    .words-box {
      background: #f9fafb;
      border: 1px dashed #d1d5db;
      border-radius: 8px;
      padding: 9px 12px;
      font-size: 13px;
      margin-bottom: 18px;
    }

    .sign-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 14px;
    }

    .sign-box {
      border: 1px solid var(--border);
      border-radius: 8px;
      height: 80px;
      padding: 8px 10px;
      font-size: 12px;
      color: var(--muted);
    }

    .footer {
      text-align: center;
      font-size: 11px;
      color: var(--muted);
      padding: 10px;
      border-top: 1px solid var(--border);
    }

    @media print {
      body { background: #fff; padding: 0; }
      .toolbar { display: none; }
      .invoice-sheet { box-shadow: none; border-radius: 0; max-width: 100%; }
    }
  </style>
</head>
<body>
  <div class="toolbar">
    <button class="btn-print" onclick="window.print()">چاپ / ذخیره PDF</button>
  </div>

  <div class="invoice-sheet">
    <div class="header">
      <div class="brand-box">
        <div class="logo-wrap">
          <img src="logo.png" alt="لوگو" />
        </div>
        <h1>فاکتور فروش</h1>
      </div>
      <div class="meta-box">
        <div><span class="label">شماره:</span> ${invoiceNumber}</div>
        ${dateText ? `<div><span class="label">تاریخ:</span> ${dateText}</div>` : ""}
      </div>
    </div>

    <div class="content">
      <div class="party-grid">
        <div class="party-card">
          <div class="party-title">فروشنده</div>
          <div>${seller.name || ""}</div>
          <div>تلفن: ${seller.phone || "-"}</div>
          <div>نشانی: ${seller.address || "-"}</div>
        </div>
        <div class="party-card">
          <div class="party-title">خریدار</div>
          <div>${buyer.name || ""}</div>
          <div>تلفن: ${buyer.phone || "-"}</div>
          <div>نشانی: ${buyer.address || "-"}</div>
        </div>
      </div>

      <table>
        <thead>
          <tr>
            <th>ردیف</th>
            <th class="text-right">شرح کالا</th>
            <th>واحد</th>
            <th>تعداد</th>
            <th>قیمت واحد</th>
            <th>تخفیف</th>
            <th>جمع</th>
          </tr>
        </thead>
        <tbody>
          ${rowsHtml}
        </tbody>
      </table>

      <div class="summary-wrap">
        <div class="summary-box">
          <div class="summary-row">
            <span>جمع کالاها</span>
            <span>${formatNumberFa(subtotal)} ${currency}</span>
          </div>
          <div class="summary-total">
            <span>مبلغ قابل پرداخت</span>
            <span>${formatNumberFa(payable)} ${currency}</span>
          </div>
        </div>
      </div>

      <div class="words-box">
        <strong>مبلغ به حروف:</strong> ${amountInWords}
      </div>

      <div class="sign-grid">
        <div class="sign-box">امضا و مهر فروشنده</div>
        <div class="sign-box">امضای خریدار</div>
      </div>
    </div>

    <div class="footer">مبالغ به ${currency} | سامانه ثبت سفارش ویزیت</div>
  </div>
</body>
</html>
  `;

  const win = window.open("", "_blank");
  if (win) {
    win.document.open();
    win.document.write(htmlContent);
    win.document.close();
  }
}

// اگر کدهای فعلی شما تابع دیگری برای صدور فاکتور صدا می‌زنند، بگو اسمش چیست تا به همین وصلش کنیم
window.openInvoicePrintWindow = openInvoicePrintWindow;
