import { Bill, ShopDetails } from "@/context/AppContext";

export function generateReceiptHtml(bill: Bill, shop: ShopDetails): string {
  const date = new Date(bill.timestamp);
  const dateStr = date.toLocaleDateString("en-LK", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
  const timeStr = date.toLocaleTimeString("en-LK", {
    hour: "2-digit",
    minute: "2-digit",
  });

  const itemRows = bill.items
    .map((item) => {
      const price = item.customPrice ?? item.product.price;
      const lineTotal = price * item.quantity;
      const unitSuffix = item.product.unit === "piece" ? "" : ` ${item.product.unit}`;
      return `
      <tr>
        <td class="item-name">${item.product.nameSi}</td>
        <td class="item-qty">${item.quantity}${unitSuffix}</td>
        <td class="item-price">${price.toFixed(2)}</td>
        <td class="item-total">${lineTotal.toFixed(2)}</td>
      </tr>`;
    })
    .join("");

  const shopNameLine = shop.name || "KADE";
  const shopPhoneLine = shop.phone ? `<p class="shop-meta">${shop.phone}</p>` : "";
  const shopAddrLine = shop.address ? `<p class="shop-meta">${shop.address}</p>` : "";

  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <link href="https://fonts.googleapis.com/css2?family=Noto+Sans+Sinhala:wght@400;700&family=Roboto+Mono:wght@400;700&display=swap" rel="stylesheet">
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body {
      font-family: 'Roboto Mono', monospace;
      font-size: 13px;
      width: 320px;
      margin: 0 auto;
      padding: 16px 12px 24px;
      background: #fff;
      color: #111;
    }
    .shop-name {
      font-family: 'Roboto Mono', monospace;
      font-size: 22px;
      font-weight: bold;
      text-align: center;
      letter-spacing: 4px;
      text-transform: uppercase;
      margin-bottom: 4px;
    }
    .shop-meta {
      font-size: 11px;
      text-align: center;
      color: #555;
      margin-bottom: 2px;
    }
    .receipt-date {
      font-size: 11px;
      text-align: center;
      color: #666;
      margin-top: 6px;
    }
    .divider {
      border: none;
      border-top: 1px dashed #999;
      margin: 10px 0;
    }
    .divider-solid {
      border: none;
      border-top: 2px solid #111;
      margin: 10px 0;
    }
    table {
      width: 100%;
      border-collapse: collapse;
    }
    thead tr th {
      font-size: 10px;
      text-align: left;
      color: #555;
      padding-bottom: 4px;
      text-transform: uppercase;
      letter-spacing: 0.5px;
    }
    thead tr th:last-child { text-align: right; }
    thead tr th:nth-child(2), thead tr th:nth-child(3) { text-align: right; }
    .item-name {
      font-family: 'Noto Sans Sinhala', sans-serif;
      font-size: 14px;
      font-weight: 700;
      width: 40%;
      padding: 5px 0;
      vertical-align: top;
    }
    .item-qty {
      text-align: right;
      padding: 5px 4px;
      vertical-align: top;
      white-space: nowrap;
      font-size: 12px;
    }
    .item-price {
      text-align: right;
      padding: 5px 4px;
      vertical-align: top;
      white-space: nowrap;
      font-size: 12px;
    }
    .item-total {
      text-align: right;
      padding: 5px 0;
      vertical-align: top;
      font-weight: 700;
      white-space: nowrap;
      font-size: 13px;
    }
    .summary-table { margin-top: 6px; }
    .summary-table td { padding: 3px 0; }
    .summary-table td:last-child { text-align: right; font-weight: 700; }
    .total-row td { font-size: 16px; font-weight: 700; padding-top: 6px; }
    .balance-row td { color: #1a8b7a; }
    .footer {
      text-align: center;
      margin-top: 14px;
      font-size: 11px;
      color: #666;
      line-height: 1.6;
    }
    .footer .sinhala { font-family: 'Noto Sans Sinhala', sans-serif; }
  </style>
</head>
<body>
  <div class="shop-name">${shopNameLine}</div>
  ${shopPhoneLine}
  ${shopAddrLine}
  <div class="receipt-date">${dateStr} &nbsp; ${timeStr}</div>
  <hr class="divider-solid">
  <table>
    <thead>
      <tr>
        <th>Item</th>
        <th>Qty</th>
        <th>Price</th>
        <th>Total</th>
      </tr>
    </thead>
    <tbody>${itemRows}</tbody>
  </table>
  <hr class="divider">
  <table class="summary-table">
    <tr class="total-row">
      <td>TOTAL</td>
      <td>Rs. ${bill.total.toFixed(2)}</td>
    </tr>
    <tr>
      <td>CASH</td>
      <td>Rs. ${bill.cash.toFixed(2)}</td>
    </tr>
    <tr class="balance-row">
      <td>BALANCE</td>
      <td>Rs. ${bill.change.toFixed(2)}</td>
    </tr>
  </table>
  <hr class="divider">
  <div class="footer">
    <span class="sinhala">${shop.receiptMessage || "ස්තූතියි · Thank you"}</span><br>
    ${shop.name || "KADE"}
  </div>
</body>
</html>`;
}
