
// صدور فاکتور ویزیت — ذخیره امن، تاریخ انتخابی و جلوگیری از ثبت ناقص

window.V = window.V || {};
V.invoice = V.invoice || {};

(function () {
  const esc = value => String(value ?? "").replace(/[&<>"']/g, ch => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;",
    '"': "&quot;", "'": "&#39;"
  })[ch]);

  const fmtNum = n => (Number(n) || 0).toLocaleString("en-US");

  function underThousandWords(num) {
    const ones = ["", "یک", "دو", "سه", "چهار", "پنج", "شش", "هفت", "هشت", "نه"];
    const teens = ["ده", "یازده", "دوازده", "سیزده", "چهارده", "پانزده", "شانزده", "هفده", "هجده", "نوزده"];
    const tens = ["", "", "بیست", "سی", "چهل", "پنجاه", "شصت", "هفتاد", "هشتاد", "نود"];
    const hundreds = ["", "صد", "دویست", "سیصد", "چهارصد", "پانصد", "ششصد", "هفتصد", "هشتصد", "نهصد"];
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
    return parts.join(" و ");
  }

  function toPersianWords(amount) {
    const n = Math.floor(Number(amount) || 0);
    if (!n) return "صفر";
    if (n < 0) return "منفی " + toPersianWords(Math.abs(n));

    const scales = ["", "هزار", "میلیون", "میلیارد", "تریلیون"];
    let temp = n, idx = 0;
    const chunks = [];

    while (temp > 0) {
      const chunk = temp % 1000;
      if (chunk) {
        const w = underThousandWords(chunk);
        chunks.unshift(scales[idx] ? `${w} ${scales[idx]}` : w);
      }
      temp = Math.floor(temp / 1000);
      idx++;
    }
    return chunks.join(" و ");
  }

  function formatDisplayDate(date) {
    if (typeof V.jd === "function") return V.jd(date) || date;
    return date || "";
  }

  function validDate(value) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(String(value || ""))) return false;
    const d = new Date(value + "T12:00:00");
    return !isNaN(d.getTime()) && d.toISOString().slice(0, 10) === value;
  }

  function buildHtml(inv) {
    const currency = esc(inv.currency || "ریال");
    const seller = inv.seller || {};
    const buyer = inv.cust || inv.buyer || {};
    const items = Array.isArray(inv.items) ? inv.items : [];

    const rowsHtml = items.map((it, i) => {
      const qty = Number(it.qty ?? it.q) || 0;
      const price = Number(it.price) || 0;
      const discPct = Number(it.discPct ?? it.d) || 0;
      const lineTotal = Number(it.total ?? it.net) || 0;
      const discText = discPct > 0 ? `${fmtNum(discPct)}٪` : "-";
      const codePart = it.code ? ` (${esc(it.code)})` : "";
      const backorderBadge = it.backorder
        ? `<span class="bo-badge">کسری انبار</span>` : "";

      return `
        <tr>
          <td>${i + 1}</td>
          <td class="r">${esc(it.name)}${codePart}${backorderBadge}</td>
          <td>${esc(it.unit || "عدد")}</td>
          <td>${fmtNum(qty)}</td>
          <td>${fmtNum(price)}</td>
          <td>${discText}</td>
          <td>${fmtNum(lineTotal)}</td>
        </tr>`;
    }).join("");

    const words = `${toPersianWords(inv.pay)} ${currency}`;
    const dateLabel = esc(formatDisplayDate(inv.date));

    return `<!DOCTYPE html>
<html lang="fa" dir="rtl">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>فاکتور فروش - ${esc(inv.no)}</title>
<style>
:root{--dark:#222831;--orange:#f97316;--orange-d:#ea580c;--soft:#fff7ed;--border:#e5e7eb;--ink:#111827;--muted:#6b7280}
*{box-sizing:border-box}
body{margin:0;padding:20px;background:#f3f4f6;font-family:Tahoma,sans-serif;color:var(--ink)}
.bar{max-width:820px;margin:0 auto 12px;display:flex;justify-content:flex-end}
.btn{background:var(--orange);color:#fff;border:0;padding:10px 18px;border-radius:8px;font-weight:bold;cursor:pointer}
.sheet{max-width:820px;margin:auto;background:#fff;border-radius:10px;overflow:hidden;box-shadow:0 8px 24px #0001}
.hd{background:var(--dark);color:#fff;padding:18px 22px;display:flex;justify-content:space-between;align-items:center;border-bottom:4px solid var(--orange)}
.brand{display:flex;align-items:center;gap:12px}
.logo{width:52px;height:52px;border-radius:10px;overflow:hidden;flex-shrink:0}
.logo img{width:100%;height:100%;object-fit:cover;display:block}
.hd h1{margin:0;font-size:20px}
.meta{text-align:left;font-size:13px;line-height:1.8}
.meta span{color:#fdba74}
.body{padding:18px 22px}
.parties{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-bottom:16px}
.card{border:1px solid var(--border);border-right:4px solid var(--dark);border-radius:8px;padding:10px 12px;font-size:13px;line-height:1.8;overflow-wrap:anywhere}
.card-t{font-weight:bold;color:var(--orange-d);margin-bottom:4px}
table{width:100%;border-collapse:collapse;font-size:13px;margin-bottom:16px}
th{background:var(--dark);color:#fff;padding:9px 8px;text-align:center}
th.r,td.r{text-align:right}
td{padding:9px 8px;border-bottom:1px solid var(--border);text-align:center}
tr:nth-child(even) td{background:#fafafa}
.bo-badge{display:inline-block;margin-right:6px;padding:2px 7px;font-size:11px;border-radius:999px;background:var(--soft);color:var(--orange-d);border:1px solid #fdba74}
.sum-wrap{display:flex;justify-content:flex-end;margin-bottom:12px}
.sum-box{width:330px;border:1px solid var(--border);border-radius:8px;overflow:hidden;font-size:13px}
.sum-row,.sum-tot{display:flex;justify-content:space-between;padding:9px 12px}
.sum-row{border-bottom:1px solid var(--border)}
.sum-tot{background:var(--orange);color:#fff;font-weight:bold;font-size:14px}
.words{background:#f9fafb;border:1px dashed #d1d5db;border-radius:8px;padding:9px 12px;font-size:13px;margin-bottom:18px}
.signs{display:grid;grid-template-columns:1fr 1fr;gap:14px}
.sign{border:1px solid var(--border);border-radius:8px;height:80px;padding:8px 10px;font-size:12px;color:var(--muted)}
.ft{text-align:center;font-size:11px;color:var(--muted);padding:10px;border-top:1px solid var(--border)}
@media(max-width:560px){body{padding:8px}.body{padding:12px}.hd{padding:12px}.parties{gap:6px}.card{font-size:11px;padding:7px}table{font-size:10px}th,td{padding:6px 3px}.hd h1{font-size:16px}}
@media print{body{background:#fff;padding:0}.bar{display:none}.sheet{box-shadow:none;border-radius:0;max-width:100%}}
</style>
</head>
<body>
<div class="bar"><button class="btn" onclick="window.print()">چاپ / ذخیره PDF</button></div>
<div class="sheet">
<div class="hd">
<div class="brand"><div class="logo"><img src="logo.png" alt="لوگو"></div><h1>فاکتور فروش</h1></div>
<div class="meta"><div><span>شماره:</span> ${esc(inv.no)}</div><div><span>تاریخ:</span> ${dateLabel}</div></div>
</div>
<div class="body">
<div class="parties">
<div class="card"><div class="card-t">فروشنده</div><div>${esc(seller.name || "فروشنده / ویزیتور")}</div><div>تلفن: ${esc(seller.phone || "-")}</div><div>نشانی: ${esc(seller.address || "-")}</div></div>
<div class="card"><div class="card-t">خریدار</div><div>${esc(buyer.name || buyer.shop || "مشتری نقدی")}</div><div>تلفن: ${esc(buyer.phone || "-")}</div><div>نشانی: ${esc(buyer.address || "-")}</div></div>
</div>
<table>
<thead><tr><th>ردیف</th><th class="r">شرح کالا</th><th>واحد</th><th>تعداد</th><th>قیمت واحد</th><th>تخفیف</th><th>جمع</th></tr></thead>
<tbody>${rowsHtml}</tbody>
</table>
<div class="sum-wrap"><div class="sum-box">
<div class="sum-row"><span>جمع کالاها</span><span>${fmtNum(inv.sub)} ${currency}</span></div>
<div class="sum-tot"><span>مبلغ قابل پرداخت</span><span>${fmtNum(inv.pay)} ${currency}</span></div>
</div></div>
<div class="words"><strong>مبلغ به حروف:</strong> ${esc(words)}</div>
<div class="signs"><div class="sign">امضا و مهر فروشنده</div><div class="sign">امضای خریدار</div></div>
</div>
<div class="ft">مبالغ به ${currency}</div>
</div>
</body>
</html>`;
  }

  V.invoice.show = V.invoice.open = function (inv, target) {
    const w = target || window.open("", "_blank");
    if (!w) {
      if (typeof V.toast === "function") V.toast("مرورگر اجازه باز کردن فاکتور را نداد");
      return false;
    }
    w.document.open();
    w.document.write(buildHtml(inv));
    w.document.close();
    return true;
  };

  // نمایش فرم انتخاب تاریخ پیش از ثبت نهایی
  V.invoice.make = function () {
    const c = typeof V.calc === "function" ? V.calc() : null;

    if (!c || !Array.isArray(c.rows) || !c.rows.length) {
      V.toast("سبد خرید خالی است");
      return;
    }

    const dateInput = V.h("input", {
      type: "date",
      value: typeof V.today === "function"
        ? V.today()
        : new Date().toLocaleDateString("en-CA")
    });

    const field = V.h("div", { class: "fld" },
      V.h("label", {}, "تاریخ فاکتور"),
      dateInput
    );

    const hint = V.h("div", { class: "mu" },
      "تاریخی که انتخاب می‌کنی روی فاکتور ثبت می‌شود."
    );

    let close;
    const cancel = V.h("button", {
      class: "btn sec",
      type: "button",
      onclick: () => close()
    }, "انصراف");

    const confirm = V.h("button", {
      class: "btn",
      type: "button",
      onclick: async () => {
        if (!validDate(dateInput.value)) {
          V.toast("تاریخ فاکتور معتبر نیست");
          return;
        }
        close();
        await V.invoice.commit(dateInput.value);
      }
    }, "تأیید و صدور فاکتور");

    close = V.sheet("تاریخ فاکتور", field, hint,
      V.h("div", { class: "acts" }, cancel, confirm)
    );
  };

  // ذخیره تمام تغییرات در یک تراکنش اتمی IndexedDB
  V.invoice.commit = async function (invoiceDate) {
    if (!validDate(invoiceDate)) {
      V.toast("تاریخ فاکتور معتبر نیست");
      return;
    }

    const c = typeof V.calc === "function" ? V.calc() : null;
    if (!c || !Array.isArray(c.rows) || !c.rows.length) {
      V.toast("سبد خرید خالی است");
      return;
    }

    // پنجره باید داخل رویداد کلیک باز شود تا مرورگر مسدودش نکند
    const invoiceWindow = window.open("", "_blank");
    if (!invoiceWindow) {
      V.toast("برای نمایش فاکتور، اجازه باز شدن پنجره را بده");
      return;
    }

    invoiceWindow.document.write(
      "<meta charset='utf-8'><title>در حال ثبت فاکتور</title><p style='font-family:Tahoma;text-align:center;margin-top:40px'>در حال ثبت امن فاکتور...</p>"
    );

    const cart = V.S.cart || {};
    const cust = (V.S.custs || []).find(x => x.id === cart.cust) || {};
    const currentSettings = V.S.set || {};
    const nextNo = (Number(currentSettings.no) || 1000) + 1;

    const updatedProducts = [];
    const items = c.rows.map(r => {
      const p = r.p || {};
      const qty = Number(r.q) || 0;
      const stock = Number(p.stock);
      const backorder = Number.isFinite(stock) ? qty > stock : false;
      const cartItem = cart.items && cart.items[p.id]
        ? cart.items[p.id] : {};

      const updated = { ...p };
      if (Number.isFinite(stock)) updated.stock = stock - qty;
      updatedProducts.push(updated);

      return {
        id: p.id,
        productId: p.id,
        code: p.code || "",
        name: p.name || "",
        unit: p.unit || "عدد",
        q: qty,
        qty,
        price: Number(p.price) || 0,
        d: Number(cartItem.d) || 0,
        discPct: Number(cartItem.d) || 0,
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
      date: invoiceDate,
      currency: "ریال",
      seller: { ...(currentSettings.seller || {}) },
      cust: buyerObj,
      buyer: buyerObj,
      items,
      sub: Number(c.sub) || 0,
      pay: Number(c.pay) || 0
    };

    const nextSettings = { ...currentSettings, no: nextNo };
    const nextCart = {
      items: {},
      td: { t: "p", v: 0 },
      cust: cart.cust || ""
    };

    try {
      if (!V.db || !V.db.d) throw new Error("پایگاه داده در دسترس نیست");

      await new Promise((resolve, reject) => {
        const tx = V.db.d.transaction(
          ["invoices", "kv", "products"],
          "readwrite"
        );

        tx.objectStore("invoices").put(inv);
        tx.objectStore("kv").put({ k: "settings", v: nextSettings });
        tx.objectStore("kv").put({ k: "cart", v: nextCart });

        updatedProducts.forEach(p => {
          tx.objectStore("products").put(p);
        });

        tx.oncomplete = resolve;
        tx.onerror = () => reject(tx.error || new Error("خطا در ذخیره اطلاعات"));
        tx.onabort = () => reject(tx.error || new Error("ذخیره فاکتور لغو شد"));
      });

      // فقط بعد از موفقیت کامل تراکنش، حافظه برنامه تغییر می‌کند
      const updatedMap = new Map(updatedProducts.map(p => [p.id, p]));
      V.S.products = V.S.products.map(p => updatedMap.get(p.id) || p);
      V.S.set = nextSettings;
      V.S.inv = [inv, ...(V.S.inv || [])];
      V.S.cart = nextCart;

      if (typeof V.refresh === "function") V.refresh();

      V.invoice.show(inv, invoiceWindow);
    } catch (error) {
      try { invoiceWindow.close(); } catch (_) {}
      console.error("Invoice save failed:", error);
      V.toast("فاکتور ذخیره نشد؛ اطلاعات سبد خرید حفظ شده است");
    }
  };
})();
