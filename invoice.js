// invoice.js
// صدور و نمایش فاکتور فروش هماهنگ با ساختار V، CRM و IndexedDB

window.V = window.V || {};
V.invoice = V.invoice || {};

(function () {
  function fmtNum(n) {
    const x = Number(n) || 0;
    return x.toLocaleString("en-US");
  }

  function underThousandWords(num) {
    const ones = ["", "یک", "دو", "سه", "چهار", "پنج", "شش", "هفت", "هشت", "نه"];
    const teens = [
      "ده", "یازده", "دوازده", "سیزده", "چهارده",
      "پانزده", "شانزده", "هفده", "هجده", "نوزده"
    ];
    const tens = ["", "", "بیست", "سی", "چهل", "پنجاه", "شصت", "هفتاد", "هشتاد", "نود"];
    const hundreds = [
      "", "صد", "دویست", "سیصد", "چهارصد",
      "پانصد", "ششصد", "هفتصد", "هشتصد", "نهصد"
    ];

    const parts = [];
    const h = Math.floor(num / 100);
    const rem = num % 100;

    if (h > 0) parts.push(hundreds[h]);

    if (rem >= 10 && rem <= 19) {
      parts.push(teens[rem - 10]);
    } else {
      const t = Math.floor(rem / 10);
      const o = rem % 10;
      if (t > 0) parts.push(tens[t]);
      if (o > 0) parts.push(ones[o]);
    }

    return parts.join(" و ");
  }

  function toPersianWords(amount) {
    const n = Math.floor(Number(amount) || 0);
    if (n === 0) return "صفر";
    if (n < 0) return "منفی " + toPersianWords(Math.abs(n));

    const scales = ["", "هزار", "میلیون", "میلیارد", "تریلیون"];
    let temp = n;
    let idx = 0;
    const chunks = [];

    while (temp > 0) {
      const chunk = temp % 1000;
      if (chunk > 0) {
        const w = underThousandWords(chunk);
        chunks.unshift(scales[idx] ? `${w} ${scales[idx]}` : w);
      }
      temp = Math.floor(temp / 1000);
      idx++;
    }

    return chunks.join(" و ");
  }

  function formatDisplayDate(d) {
    if (!d) {
      try {
        return new Intl.DateTimeFormat("fa-IR", {
          year: "numeric",
          month: "2-digit",
          day: "2-digit"
        }).format(new Date());
      } catch (_) {
        return new Date().toISOString().slice(0, 10);
      }
    }
    if (typeof V.jd === "function" && /^\d{4}-\d{2}-\d{2}/.test(String(d))) {
      return V.jd(d);
    }
    return String(d);
  }

  function buildHtml(inv) {
    const currency = inv.currency || "ریال";
    const seller = inv.seller || {};
    const buyer = inv.cust || inv.buyer || {};
    const items = Array.isArray(inv.items) ? inv.items : [];

    const rowsHtml = items.map((it, i) => {
      const qty = Number(it.qty ?? it.q) || 0;
      const price = Number(it.price) || 0;
      const discPct = Number(it.discPct ?? it.d) || 0;
      const lineTotal = Number(it.total ?? it.net) || 0;
      const discText = discPct > 0 ? `${fmtNum(discPct)}٪` : "-";
      const codePart = it.code ? ` (${it.code})` : "";
      const backorderBadge = it.backorder
        ? `<span class="bo-badge">کسری انبار</span>`
        : "";

      return `
        <tr>
          <td>${i + 1}</td>
          <td class="r">${it.name || ""}${codePart}${backorderBadge}</td>
          <td>${it.unit || "عدد"}</td>
          <td>${fmtNum(qty)}</td>
          <td>${fmtNum(price)}</td>
          <td>${discText}</td>
          <td>${fmtNum(lineTotal)}</td>
        </tr>
      `;
    }).join("");

    const words = `${toPersianWords(inv.pay)} ${currency}`;
    const dateLabel = formatDisplayDate(inv.date);

    return `<!DOCTYPE html>
<html lang="fa" dir="rtl">
<head>
  <meta charset="UTF-8" />
  <title>فاکتور فروش - ${inv.no}</title>
  <style>
    :root {
      --dark: #222831;
      --orange: #f97316;
      --orange-d: #ea580c;
      --orange-soft: #fff7ed;
      --border: #e5e7eb;
      --ink: #111827;
      --muted: #6b7280;
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      padding: 20px;
      background: #f3f4f6;
      font-family: Tahoma, sans-serif;
      color: var(--ink);
    }
    .bar {
      max-width: 820px;
      margin: 0 auto 12px;
      display: flex;
      justify-content: flex-end;
    }
    .btn {
      background: var(--orange);
      color: #fff;
      border: none;
      padding: 10px 18px;
      border-radius: 8px;
      font-weight: bold;
      cursor: pointer;
    }
    .btn:hover { background: var(--orange-d); }
    .sheet {
      max-width: 820px;
      margin: 0 auto;
      background: #fff;
      border-radius: 10px;
      overflow: hidden;
      box-shadow: 0 8px 24px rgba(0,0,0,0.08);
    }
    .hd {
      background: var(--dark);
      color: #fff;
      padding: 18px 22px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      border-bottom: 4px solid var(--orange);
    }
    .brand {
      display: flex;
      align-items: center;
      gap: 12px;
    }
    .logo {
      width: 52px;
      height: 52px;
      border-radius: 10px;
      overflow: hidden;
      border: 1px solid rgba(249, 115, 22, 0.55);
      background: var(--dark);
      flex-shrink: 0;
    }
    .logo img {
      width: 100%;
      height: 100%;
      object-fit: cover;
      display: block;
    }
    .hd h1 {
      margin: 0;
      font-size: 20px;
    }
    .meta {
      text-align: left;
      font-size: 13px;
      line-height: 1.8;
    }
    .meta span { color: #fdba74; }
    .body { padding: 18px 22px; }
    .parties {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 12px;
      margin-bottom: 16px;
    }
    .card {
      border: 1px solid var(--border);
      border-right: 4px solid var(--dark);
      border-radius: 8px;
      padding: 10px 12px;
      font-size: 13px;
      line-height: 1.8;
    }
    .card-t {
      font-weight: bold;
      color: var(--orange-d);
      margin-bottom: 4px;
    }
    table {
      width: 100%;
      border-collapse: collapse;
      font-size: 13px;
      margin-bottom: 16px;
    }
    th {
      background: var(--dark);
      color: #fff;
      padding: 9px 8px;
      text-align: center;
    }
    th.r, td.r { text-align: right; }
    td {
      padding: 9px 8px;
      border-bottom: 1px solid var(--border);
      text-align: center;
    }
    tr:nth-child(even) td { background: #fafafa; }
    .bo-badge {
      display: inline-block;
      margin-right: 6px;
      padding: 2px 7px;
      font-size: 11px;
      border-radius: 999px;
      background: var(--orange-soft);
      color: var(--orange-d);
      border: 1px solid #fdba74;
    }
    .sum-wrap {
      display: flex;
      justify-content: flex-end;
      margin-bottom: 12px;
    }
    .sum-box {
      width: 330px;
      border: 1px solid var(--border);
      border-radius: 8px;
      overflow: hidden;
      font-size: 13px;
    }
    .sum-row {
      display: flex;
      justify-content: space-between;
      padding: 8px 12px;
      border-bottom: 1px solid var(--border);
    }
    .sum-tot {
      display: flex;
      justify-content: space-between;
      padding: 10px 12px;
      background: var(--orange);
      color: #fff;
      font-weight: bold;
      font-size: 14px;
    }
    .words {
      background: #f9fafb;
      border: 1px dashed #d1d5db;
      border-radius: 8px;
      padding: 9px 12px;
      font-size: 13px;
      margin-bottom: 18px;
    }
    .signs {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 14px;
    }
    .sign {
      border: 1px solid var(--border);
      border-radius: 8px;
      height: 80px;
      padding: 8px 10px;
      font-size: 12px;
      color: var(--muted);
    }
    .ft {
      text-align: center;
      font-size: 11px;
      color: var(--muted);
      padding: 10px;
      border-top: 1px solid var(--border);
    }
    @media print {
      body { background: #fff; padding: 0; }
      .bar { display: none; }
      .sheet { box-shadow: none; border-radius: 0; max-width: 100%; }
    }
  </style>
</head>
<body>
  <div class="bar">
    <button class="btn" onclick="window.print()">چاپ / ذخیره PDF</button>
  </div>
  <div class="sheet">
    <div class="hd">
      <div class="brand">
        <div class="logo"><img src="logo.png" alt="لوگو" /></div>
        <h1>فاکتور فروش</h1>
      </div>
      <div class="meta">
        <div><span>شماره:</span> ${inv.no}</div>
        <div><span>تاریخ:</span> ${dateLabel}</div>
      </div>
    </div>
    <div class="body">
      <div class="parties">
        <div class="card">
          <div class="card-t">فروشنده</div>
          <div>${seller.name || "فروشنده / ویزیتور"}</div>
          <div>تلفن: ${seller.phone || "-"}</div>
          <div>نشانی: ${seller.address || "-"}</div>
        </div>
        <div class="card">
          <div class="card-t">خریدار</div>
          <div>${buyer.name || (buyer.shop ? buyer.shop : "مشتری نقدی")}</div>
          <div>تلفن: ${buyer.phone || "-"}</div>
          <div>نشانی: ${buyer.address || "-"}</div>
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
          <div class="sum-row"><span>جمع کالاها</span><span>${fmtNum(inv.sub)} ${currency}</span></div>
          <div class="sum-tot"><span>مبلغ قابل پرداخت</span><span>${fmtNum(inv.pay)} ${currency}</span></div>
        </div>
      </div>
      <div class="words"><strong>مبلغ به حروف:</strong> ${words}</div>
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

  V.invoice.show = V.invoice.open = function (inv) {
    const w = window.open("", "_blank");
    if (!w) {
      if (typeof V.toast === "function") V.toast("پنجره جدید را مرورگر مسدود کرد");
      return;
    }
    w.document.open();
    w.document.write(buildHtml(inv));
    w.document.close();
  };

  V.invoice.make = async function () {
    const c = typeof V.calc === "function" ? V.calc() : null;
    if (!c || !c.rows || !c.rows.length) {
      if (typeof V.toast === "function") V.toast("سبد خرید خالی است");
      return;
    }

    const cart = V.S.cart || {};
    const cust = (V.S.custs || []).find((x) => x.id === cart.cust) || {};
    const nextNo = (Number(V.S.set && V.S.set.no) || 1000) + 1;
    const isoToday = new Date().toISOString().slice(0, 10);

    const items = c.rows.map((r) => {
      const p = r.p || {};
      const qty = Number(r.q) || 0;
      const curStock = Number(p.stock);
      const backorder = Number.isFinite(curStock) ? qty > curStock : false;
      const it = cart.items && cart.items[p.id] ? cart.items[p.id] : {};

      if (Number.isFinite(curStock)) {
        p.stock = curStock - qty;
      }

      return {
        id: p.id,
        productId: p.id,
        code: p.code || "",
        name: p.name || "",
        unit: p.unit || "عدد",
        q: qty,
        qty,
        price: Number(p.price) || 0,
        d: Number(it.d) || 0,
        discPct: Number(it.d) || 0,
        total: Number(r.net) || 0,
        backorder
      };
    });

    const buyerObj = {
      id: cust.id || "",
      name: cust.name || "",
      shop: cust.shop || "",
      phone: cust.phone || "",
      address: cust.address || ""
    };

    const inv = {
      id: Date.now(),
      no: nextNo,
      date: isoToday,
      currency: "ریال",
      seller: (V.S.set && V.S.set.seller) || {},
      cust: buyerObj,
      buyer: buyerObj,
      items,
      sub: Number(c.sub) || 0,
      pay: Number(c.pay) || 0
    };

    V.S.set.no = nextNo;
    V.S.inv = [inv, ...(V.S.inv || [])];
    V.S.cart = { items: {}, td: { t: "p", v: 0 }, cust: cart.cust || "" };

    try {
      if (V.db && typeof V.db.put === "function") {
        await V.db.put("invoices", inv);
        await V.db.put("kv", { k: "settings", v: V.S.set });
        await V.db.put("kv", { k: "cart", v: V.S.cart });
        for (const r of c.rows) {
          if (r.p) await V.db.put("products", r.p);
        }
      }
    } catch (_) {}

    if (typeof V.refresh === "function") V.refresh();
    V.invoice.show(inv);
  };
})();
