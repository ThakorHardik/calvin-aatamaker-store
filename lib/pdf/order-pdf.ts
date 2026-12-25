export interface PdfOrderItem {
  product_name: string;
  sku: string | null;
  variant_name: string | null;
  unit_price: number;
  quantity: number;
  line_total: number;
  customisation_details: Record<string, unknown> | null;
}

export interface PdfOrderData {
  order_number: string;
  created_at: string;
  order_status: string;
  payment_status: string;
  payment_provider: string | null;
  customer_name: string;
  email: string;
  phone: string;
  shipping_address_line1: string;
  shipping_address_line2: string | null;
  city: string;
  state: string;
  postal_code: string;
  country: string;
  subtotal: number;
  discount_amount: number;
  shipping_amount: number;
  tax_amount: number;
  total_amount: number;
  customer_notes: string | null;
  isTestOrder?: boolean;
  order_items: PdfOrderItem[];
}

function pdfEscape(text: string): string {
  return text
    .replace(/\\/g, "\\\\")
    .replace(/\(/g, "\\(")
    .replace(/\)/g, "\\)")
    .replace(/[^\x20-\x7E]/g, " ");
}

function formatINR(amount: number): string {
  return `INR ${Number(amount || 0).toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;
}

export function downloadOrderPdf(order: PdfOrderData): void {
  const lines: string[] = [];
  let y = 760;

  const addText = (text: string, size = 10, bold = false, x = 50) => {
    if (y < 60) return;
    const font = bold ? "/F2" : "/F1";
    lines.push(`BT ${font} ${size} Tf ${x} ${y} Td (${pdfEscape(text)}) Tj ET`);
    y -= size + 6;
  };

  const addLine = () => {
    if (y < 60) return;
    lines.push(`0.85 0.85 0.85 RG 1 w 50 ${y + 4} m 545 ${y + 4} l S`);
    y -= 10;
  };

  // Header
  addText("CALVIN AATAMAKER - ORDER SUMMARY", 15, true);
  if (order.isTestOrder || order.order_number.startsWith("TEST-LOCAL-")) {
    addText("[LOCAL TEST ORDER - PAYMENT SKIPPED / UNPAID]", 10, true);
  }
  addText(`Order Reference: ${order.order_number}`, 11, true);
  addText(`Date: ${new Date(order.created_at).toLocaleString("en-IN")}`, 10, false);
  addText(`Order Status: ${order.order_status.toUpperCase()}   |   Payment Status: ${(order.payment_status || "pending").toUpperCase()}`, 10, false);
  addLine();

  // Customer & Delivery
  addText("CUSTOMER & DELIVERY", 11, true);
  addText(`Name: ${order.customer_name}`, 10);
  addText(`Email: ${order.email}   |   Phone: ${order.phone}`, 10);
  const addr = [
    order.shipping_address_line1,
    order.shipping_address_line2,
    `${order.city}, ${order.state} ${order.postal_code}`,
    order.country,
  ]
    .filter(Boolean)
    .join(", ");
  addText(`Shipping Address: ${addr.slice(0, 85)}`, 10);
  if (order.customer_notes) {
    addText(`Notes: ${order.customer_notes.slice(0, 85)}`, 10);
  }
  addLine();

  // Ordered Products
  addText("ORDERED PRODUCTS", 11, true);
  for (const item of order.order_items) {
    const isCust = Boolean(item.customisation_details && Object.keys(item.customisation_details).length > 0);
    addText(
      `- ${item.product_name}${item.variant_name ? ` (${item.variant_name})` : ""} [${isCust ? "Customized" : "Standard"}]`,
      10,
      true
    );
    addText(
      `  Qty: ${item.quantity} x ${formatINR(item.unit_price)} = ${formatINR(item.line_total)}${item.sku ? `  |  SKU: ${item.sku}` : ""}`,
      9
    );
    if (isCust && item.customisation_details) {
      const summary = item.customisation_details._customization_summary;
      if (typeof summary === "string" && summary.trim()) {
        addText(`  Customization: ${summary.slice(0, 85)}`, 9);
      }
      const finish = item.customisation_details._finish || item.customisation_details.finish;
      if (typeof finish === "string" && finish.trim()) {
        addText(`  Finish: ${finish}`, 9);
      }
    }
  }
  addLine();

  // Financial Summary
  addText("FINANCIAL SUMMARY", 11, true);
  addText(`Subtotal: ${formatINR(order.subtotal)}`, 10);
  if (order.discount_amount > 0) {
    addText(`Discount: -${formatINR(order.discount_amount)}`, 10);
  }
  addText(`Shipping: ${order.shipping_amount > 0 ? formatINR(order.shipping_amount) : "FREE"}`, 10);
  addText(`Tax: ${formatINR(order.tax_amount)}`, 10);
  addText(`Total Amount: ${formatINR(order.total_amount)}`, 12, true);
  addText(`Payment Method: ${order.payment_provider || "Standard"}`, 9);

  const streamContent = lines.join("\n");
  const objects: string[] = [
    "1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n",
    "2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n",
    "3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R /Resources << /Font << /F1 5 0 R /F2 6 0 R >> >> >>\nendobj\n",
    `4 0 obj\n<< /Length ${streamContent.length} >>\nstream\n${streamContent}\nendstream\nendobj\n`,
    "5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n",
    "6 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>\nendobj\n",
  ];

  let pdf = "%PDF-1.4\n";
  const offsets: number[] = [0];
  for (const obj of objects) {
    offsets.push(pdf.length);
    pdf += obj;
  }
  const xrefOffset = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (let i = 1; i <= objects.length; i++) {
    pdf += `${String(offsets[i]).padStart(10, "0")} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`;

  const blob = new Blob([pdf], { type: "application/pdf" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `CALVIN-Order-${order.order_number}.pdf`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
