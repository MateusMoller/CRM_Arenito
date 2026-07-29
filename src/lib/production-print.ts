import { getProductImageUrl } from "@/lib/product-catalog";

type PrintableProductionOrder = {
  op_number: number;
  due_date: string | null;
  planned_qty: number;
  notes: string | null;
  product?: { name: string; image_path: string | null } | null;
  reservations?: Array<{
    quantity: number;
    order_item?: {
      quantity: number;
      order?: {
        id: string;
        customer?: { name: string | null } | null;
      } | null;
    } | null;
  }>;
};

function escapeHtml(value: string | number | null | undefined) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function formatDate(value: string | null) {
  if (!value) return "Não definida";
  return new Intl.DateTimeFormat("pt-BR", { timeZone: "UTC" }).format(
    new Date(`${value}T12:00:00Z`),
  );
}

function formatOrderNumber(value: number) {
  return String(value).padStart(4, "0");
}

export async function printProductionOrder(order: PrintableProductionOrder) {
  const printWindow = window.open("", "_blank", "width=960,height=760");
  if (!printWindow) throw new Error("Permita pop-ups para imprimir a ordem de produção");

  const imageUrl = await getProductImageUrl(order.product?.image_path);
  const reservations = order.reservations ?? [];
  const reservedQty = reservations.reduce(
    (sum, reservation) => sum + Number(reservation.quantity ?? 0),
    0,
  );
  const stockQty = Math.max(0, Number(order.planned_qty) - reservedQty);
  const issuedAt = new Intl.DateTimeFormat("pt-BR", {
    dateStyle: "short",
    timeStyle: "short",
  }).format(new Date());
  const rows =
    reservations.length > 0
      ? reservations
          .map(
            (reservation, index) => `
              <tr>
                <td class="center">${index + 1}</td>
                <td>
                  <strong>${escapeHtml(
                    reservation.order_item?.order?.customer?.name ?? "Cliente",
                  )}</strong>
                </td>
                <td>Pedido #${escapeHtml(reservation.order_item?.order?.id.slice(0, 8))}</td>
                <td class="number">${escapeHtml(
                  reservation.order_item?.quantity ?? reservation.quantity,
                )}</td>
                <td class="number strong">${escapeHtml(reservation.quantity)}</td>
              </tr>`,
          )
          .join("")
      : `
        <tr>
          <td colspan="5" class="empty-row">
            Esta OP não possui pedidos vinculados. Todo o lote será destinado ao estoque.
          </td>
        </tr>`;

  printWindow.document.write(`<!doctype html>
<html lang="pt-BR">
  <head>
    <meta charset="utf-8">
    <title>OP ${escapeHtml(formatOrderNumber(order.op_number))} - ${escapeHtml(
      order.product?.name ?? "Produto",
    )}</title>
    <style>
      @page { size: A4 portrait; margin: 11mm 12mm 13mm; }
      * { box-sizing: border-box; }
      :root {
        --ink: #15221b;
        --muted: #647067;
        --line: #d8dfda;
        --soft: #f3f6f4;
        --brand: #137a46;
        --brand-soft: #e8f4ed;
      }
      html { background: #eef1ef; }
      body {
        width: 100%;
        max-width: 210mm;
        margin: 0 auto;
        background: #fff;
        color: var(--ink);
        font: 11px Arial, Helvetica, sans-serif;
        line-height: 1.4;
        -webkit-print-color-adjust: exact;
        print-color-adjust: exact;
      }
      h1, h2, h3, p { margin: 0; }
      .document-header {
        display: grid;
        grid-template-columns: minmax(0, 1fr) auto;
        gap: 18px;
        align-items: start;
        padding-bottom: 15px;
        border-bottom: 3px solid var(--brand);
      }
      .brand { display: flex; align-items: center; gap: 10px; }
      .brand-mark {
        display: grid;
        width: 38px;
        height: 38px;
        place-items: center;
        border: 2px solid var(--brand);
        color: var(--brand);
        font-size: 15px;
        font-weight: 800;
      }
      .brand-name { font-size: 15px; font-weight: 800; }
      .brand-subtitle { margin-top: 1px; color: var(--muted); font-size: 9px; }
      .document-id { min-width: 205px; text-align: right; }
      .document-id .label {
        color: var(--brand);
        font-size: 9px;
        font-weight: 700;
        text-transform: uppercase;
      }
      .document-id .number {
        margin: 1px 0 2px;
        font-size: 25px;
        font-weight: 800;
        letter-spacing: 0;
        white-space: nowrap;
      }
      .document-id .issued { color: var(--muted); font-size: 9px; }
      .product-hero {
        display: grid;
        grid-template-columns: 104px minmax(0, 1fr);
        gap: 16px;
        align-items: center;
        margin-top: 16px;
        padding: 13px;
        border: 1px solid var(--line);
        background: var(--soft);
        break-inside: avoid;
      }
      .product-visual, .product-placeholder {
        width: 104px;
        height: 78px;
        border: 1px solid var(--line);
        background: #fff;
      }
      .product-visual {
        position: relative;
        display: grid;
        place-items: center;
        overflow: hidden;
        color: var(--muted);
        font-size: 9px;
      }
      .product-image {
        position: absolute;
        inset: 0;
        display: block;
        width: 100%;
        height: 100%;
        background: #fff;
        object-fit: contain;
      }
      .product-placeholder {
        display: grid;
        place-items: center;
        color: var(--muted);
        font-size: 9px;
      }
      .eyebrow {
        color: var(--brand);
        font-size: 9px;
        font-weight: 700;
        text-transform: uppercase;
      }
      .product-name { margin-top: 3px; font-size: 21px; line-height: 1.15; }
      .product-meta {
        display: flex;
        flex-wrap: wrap;
        gap: 8px 20px;
        margin-top: 10px;
        color: var(--muted);
      }
      .product-meta strong { color: var(--ink); }
      .metrics {
        display: grid;
        grid-template-columns: repeat(3, 1fr);
        margin-top: 12px;
        border: 1px solid var(--line);
        break-inside: avoid;
      }
      .metric { min-height: 65px; padding: 10px 12px; }
      .metric + .metric { border-left: 1px solid var(--line); }
      .metric-label { color: var(--muted); font-size: 9px; text-transform: uppercase; }
      .metric-value { margin-top: 2px; font-size: 22px; font-weight: 800; }
      .metric-detail { margin-top: 1px; color: var(--muted); font-size: 9px; }
      .metric.highlight { background: var(--brand-soft); }
      .section { margin-top: 16px; }
      .section-heading {
        display: flex;
        align-items: baseline;
        justify-content: space-between;
        gap: 12px;
        margin-bottom: 7px;
      }
      .section-heading h2 { font-size: 12px; }
      .section-heading span { color: var(--muted); font-size: 9px; }
      table { width: 100%; border-collapse: collapse; }
      thead { display: table-header-group; }
      tr { break-inside: avoid; }
      th {
        padding: 7px 8px;
        border: 1px solid var(--line);
        background: var(--ink);
        color: #fff;
        font-size: 8px;
        text-align: left;
        text-transform: uppercase;
      }
      td { padding: 8px; border: 1px solid var(--line); vertical-align: middle; }
      tbody tr:nth-child(even) { background: var(--soft); }
      .center { width: 27px; text-align: center; }
      .number { width: 83px; text-align: right; font-variant-numeric: tabular-nums; }
      .strong { font-weight: 800; }
      .empty-row { padding: 16px; color: var(--muted); text-align: center; }
      .notes {
        min-height: 58px;
        padding: 10px 12px;
        border: 1px solid var(--line);
        white-space: pre-wrap;
      }
      .execution {
        display: grid;
        grid-template-columns: 1.15fr .85fr;
        gap: 12px;
        margin-top: 16px;
        break-inside: avoid;
      }
      .checklist, .result {
        min-height: 82px;
        padding: 10px 12px;
        border: 1px solid var(--line);
      }
      .block-title { margin-bottom: 8px; font-size: 10px; font-weight: 700; }
      .check-row { display: flex; align-items: center; gap: 7px; margin-top: 6px; }
      .check-box { width: 11px; height: 11px; border: 1px solid var(--ink); }
      .write-line {
        display: flex;
        gap: 7px;
        align-items: flex-end;
        margin-top: 9px;
        color: var(--muted);
      }
      .write-line span:last-child { flex: 1; height: 12px; border-bottom: 1px solid var(--line); }
      .signatures {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 40px;
        margin-top: 34px;
        break-inside: avoid;
      }
      .signature { border-top: 1px solid var(--ink); padding-top: 5px; text-align: center; }
      .signature strong { display: block; font-size: 9px; }
      .signature span { color: var(--muted); font-size: 8px; }
      .document-footer {
        margin-top: 22px;
        padding-top: 7px;
        border-top: 1px solid var(--line);
        color: var(--muted);
        font-size: 8px;
        text-align: center;
      }
      @media print {
        html { background: #fff; }
        body { max-width: none; }
      }
    </style>
  </head>
  <body>
    <header class="document-header">
      <div class="brand">
        <div class="brand-mark">AM</div>
        <div>
          <div class="brand-name">Arenitos Moller</div>
          <div class="brand-subtitle">Controle interno de produção</div>
        </div>
      </div>
      <div class="document-id">
        <div class="label">Ordem de produção</div>
        <div class="number">OP #${escapeHtml(formatOrderNumber(order.op_number))}</div>
        <div class="issued">Emitida em ${escapeHtml(issuedAt)}</div>
      </div>
    </header>

    <section class="product-hero">
      ${
        imageUrl
          ? `<div class="product-visual">
              <span>Produto sem imagem</span>
              <img class="product-image" src="${escapeHtml(
                imageUrl,
              )}" alt="Imagem do produto" onerror="this.remove()">
            </div>`
          : `<div class="product-placeholder">Produto sem imagem</div>`
      }
      <div>
        <div class="eyebrow">Produto a fabricar</div>
        <h1 class="product-name">${escapeHtml(order.product?.name ?? "Produto")}</h1>
        <div class="product-meta">
          <span>Prazo previsto: <strong>${escapeHtml(formatDate(order.due_date))}</strong></span>
          <span>Destino: <strong>${
            reservations.length > 0 ? "Pedidos e estoque" : "Reposição de estoque"
          }</strong></span>
        </div>
      </div>
    </section>

    <section class="metrics">
      <div class="metric highlight">
        <div class="metric-label">Produção total</div>
        <div class="metric-value">${escapeHtml(order.planned_qty)}</div>
        <div class="metric-detail">quantidade planejada</div>
      </div>
      <div class="metric">
        <div class="metric-label">Reservado para pedidos</div>
        <div class="metric-value">${escapeHtml(reservedQty)}</div>
        <div class="metric-detail">${escapeHtml(reservations.length)} pedido(s) vinculado(s)</div>
      </div>
      <div class="metric">
        <div class="metric-label">Previsão para estoque</div>
        <div class="metric-value">${escapeHtml(stockQty)}</div>
        <div class="metric-detail">excedente planejado</div>
      </div>
    </section>

    <section class="section">
      <div class="section-heading">
        <h2>Pedidos atendidos por esta OP</h2>
        <span>Valores comerciais omitidos</span>
      </div>
      <table>
        <thead>
          <tr>
            <th class="center">#</th>
            <th>Cliente</th>
            <th>Pedido</th>
            <th class="number">Qtd. pedida</th>
            <th class="number">Qtd. nesta OP</th>
          </tr>
        </thead>
        <tbody>${rows}</tbody>
      </table>
    </section>

    <section class="section">
      <div class="section-heading"><h2>Instruções de produção</h2></div>
      <div class="notes">${escapeHtml(order.notes || "Sem instruções adicionais.")}</div>
    </section>

    <section class="execution">
      <div class="checklist">
        <div class="block-title">Conferência do processo</div>
        <div class="check-row"><span class="check-box"></span><span>Produto e acabamento conferidos</span></div>
        <div class="check-row"><span class="check-box"></span><span>Quantidade produzida conferida</span></div>
        <div class="check-row"><span class="check-box"></span><span>Pedidos separados e identificados</span></div>
      </div>
      <div class="result">
        <div class="block-title">Apontamento final</div>
        <div class="write-line"><span>Produzido:</span><span></span></div>
        <div class="write-line"><span>Perdas:</span><span></span></div>
        <div class="write-line"><span>Data:</span><span></span></div>
      </div>
    </section>

    <footer class="signatures">
      <div class="signature">
        <strong>Planejamento</strong>
        <span>Nome, assinatura e data</span>
      </div>
      <div class="signature">
        <strong>Responsável pela produção</strong>
        <span>Nome, assinatura e data</span>
      </div>
    </footer>
    <div class="document-footer">
      Documento operacional interno · Arenitos Moller · OP #${escapeHtml(
        formatOrderNumber(order.op_number),
      )}
    </div>
    <script>
      window.addEventListener("load", () => {
        const images = Array.from(document.images);
        Promise.all(images.map((image) => image.complete
          ? Promise.resolve()
          : new Promise((resolve) => {
              image.addEventListener("load", resolve, { once: true });
              image.addEventListener("error", resolve, { once: true });
            })))
          .then(() => setTimeout(() => window.print(), 150));
      });
    </script>
  </body>
</html>`);
  printWindow.document.close();
}
