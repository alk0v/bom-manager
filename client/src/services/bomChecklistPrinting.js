import { escapeHtml } from './labelPrinting';

/**
 * Builds the standalone HTML document for a printable BOM assembly checklist.
 * @param {Object} project - Project metadata object
 * @param {Array} items - BOM items array
 * @param {Object} options - Localization & formatting options ({ t, locale })
 * @returns {string} Complete HTML document string
 */
export function buildBomChecklistHtml(project, items = [], options = {}) {
  const t = typeof options.t === 'function' ? options.t : (key) => key;
  const locale = options.locale || 'en';

  const projectName = project?.projectName || 'Project';
  const projectId = project?.id ?? '';
  const totalUnique = items.length;
  const totalPieces = items.reduce((sum, item) => sum + (Number(item.requiredQuantity) || 0), 0);
  const inStockCount = items.filter(
    (item) => Math.max(0, Number(item.stockQuantity ?? 0)) >= (Number(item.requiredQuantity) || 0)
  ).length;

  const printedAt = new Date().toLocaleString(locale === 'uk' ? 'uk-UA' : 'en-US', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit'
  });

  const rowsHtml = items.map((item, idx) => {
    const qty = Number(item.requiredQuantity) || 0;
    const stock = Math.max(0, Number(item.stockQuantity ?? 0));
    const hasShortage = stock < qty;

    const subDetails = [];
    if (item.marking) {
      subDetails.push(`${escapeHtml(t('bomChecklist.marking'))}: <span class="mono">${escapeHtml(item.marking)}</span>`);
    }
    if (item.shortDescription) {
      subDetails.push(escapeHtml(item.shortDescription));
    }

    const notesParts = [];
    if (item.comment) {
      notesParts.push(`<div class="designators">${escapeHtml(item.comment)}</div>`);
    } else {
      notesParts.push(`<div class="muted">—</div>`);
    }

    if (hasShortage) {
      notesParts.push(
        `<div class="shortage-note">${escapeHtml(t('bomChecklist.stock'))}: ${stock} / ${qty}</div>`
      );
    }

    if (Array.isArray(item.substitutes) && item.substitutes.length > 0) {
      const subNames = item.substitutes.map((s) => escapeHtml(s.component)).join(', ');
      notesParts.push(
        `<div class="analog-note">${escapeHtml(t('bomChecklist.analogs'))}: ${subNames}</div>`
      );
    }

    return `
      <tr class="${hasShortage ? 'row-shortage' : ''}">
        <td class="col-check"><span class="check-box"></span></td>
        <td class="col-num">${idx + 1}</td>
        <td class="col-part">
          <div class="part-name">${escapeHtml(item.component || '')}</div>
          ${subDetails.length > 0 ? `<div class="part-sub">${subDetails.join(' · ')}</div>` : ''}
        </td>
        <td class="col-pkg">
          ${item.package ? `<span class="pkg-name">${escapeHtml(item.package)}</span>` : '<span class="muted">—</span>'}
        </td>
        <td class="col-cat">${item.category ? escapeHtml(item.category) : '<span class="muted">—</span>'}</td>
        <td class="col-qty">${qty}</td>
        <td class="col-notes">${notesParts.join('')}</td>
      </tr>
    `;
  }).join('');

  return `<!DOCTYPE html>
<html lang="${escapeHtml(locale)}">
  <head>
    <meta charset="utf-8" />
    <title>${escapeHtml(t('bomChecklist.title'))} - ${escapeHtml(projectName)}</title>
    <style>
      @page {
        size: A4 portrait;
        margin: 8mm 8mm;
      }

      * {
        box-sizing: border-box;
      }

      body {
        margin: 0;
        padding: 0;
        font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Arial, sans-serif;
        font-size: 8pt;
        line-height: 1.25;
        color: #0f172a;
        background: #ffffff;
        -webkit-print-color-adjust: exact !important;
        print-color-adjust: exact !important;
      }

      .mono {
        font-family: "Courier New", Consolas, monospace;
      }

      .header {
        display: flex;
        justify-content: space-between;
        align-items: flex-start;
        gap: 12px;
        padding-bottom: 6px;
        margin-bottom: 8px;
        border-bottom: 1.5px solid #0f172a;
      }

      .header-left {
        flex: 1;
      }

      .doc-kicker {
        font-size: 7pt;
        font-weight: 700;
        text-transform: uppercase;
        letter-spacing: 0.08em;
        color: #475569;
        margin-bottom: 1px;
      }

      .project-title {
        font-size: 13pt;
        font-weight: 800;
        margin: 0 0 2px 0;
        color: #0f172a;
      }

      .project-meta {
        font-size: 7.5pt;
        color: #475569;
      }

      .stats-grid {
        display: flex;
        gap: 6px;
        flex-shrink: 0;
      }

      .stat-box {
        border: 1px solid #cbd5e1;
        padding: 3px 8px;
        text-align: center;
        min-width: 60px;
        background: #f8fafc;
      }

      .stat-label {
        font-size: 6.5pt;
        text-transform: uppercase;
        letter-spacing: 0.04em;
        color: #64748b;
        display: block;
      }

      .stat-value {
        font-size: 9.5pt;
        font-weight: 800;
        font-family: "Courier New", Consolas, monospace;
        color: #0f172a;
      }

      table {
        width: 100%;
        border-collapse: collapse;
        table-layout: fixed;
      }

      thead {
        display: table-header-group;
      }

      th {
        background: #f1f5f9;
        color: #0f172a;
        font-size: 7pt;
        font-weight: 700;
        text-transform: uppercase;
        letter-spacing: 0.03em;
        padding: 4px 5px;
        border-top: 1px solid #94a3b8;
        border-bottom: 1.5px solid #334155;
        text-align: left;
      }

      td {
        padding: 3.5px 5px;
        border-bottom: 1px solid #cbd5e1;
        vertical-align: top;
        word-wrap: break-word;
        overflow-wrap: break-word;
      }

      tr {
        break-inside: avoid;
        page-break-inside: avoid;
      }

      tr.row-shortage td {
        background-color: #fff5f5;
      }

      .col-check {
        width: 22px;
        text-align: center;
        vertical-align: middle;
      }

      .check-box {
        display: inline-block;
        width: 11px;
        height: 11px;
        border: 1.25px solid #1e293b;
        border-radius: 2px;
        background: #ffffff;
      }

      .col-num {
        width: 24px;
        text-align: center;
        font-family: "Courier New", Consolas, monospace;
        font-size: 7.5pt;
        color: #64748b;
      }

      .col-part {
        width: 25%;
      }

      .part-name {
        font-family: "Courier New", Consolas, monospace;
        font-weight: 700;
        font-size: 8pt;
        color: #0f172a;
      }

      .part-sub {
        font-size: 6.8pt;
        color: #475569;
        margin-top: 1px;
      }

      .col-pkg {
        width: 13%;
      }

      .pkg-name {
        font-family: "Courier New", Consolas, monospace;
        font-size: 7.5pt;
      }

      .col-cat {
        width: 13%;
        font-size: 7.5pt;
      }

      th.col-qty,
      td.col-qty {
        width: 38px;
        text-align: center;
      }

      td.col-qty {
        font-family: "Courier New", Consolas, monospace;
        font-weight: 800;
        font-size: 8.5pt;
      }

      .col-notes {
        width: auto;
      }

      .designators {
        font-family: "Courier New", Consolas, monospace;
        font-size: 7.5pt;
        color: #0f172a;
        white-space: pre-wrap;
      }

      .shortage-note {
        font-size: 6.8pt;
        font-weight: 700;
        color: #b91c1c;
        margin-top: 1px;
      }

      .analog-note {
        font-size: 6.8pt;
        color: #475569;
        margin-top: 1px;
      }

      .muted {
        color: #94a3b8;
      }

      .signoff-footer {
        margin-top: 12px;
        padding-top: 6px;
        border-top: 1px solid #94a3b8;
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 16px;
        font-size: 7.5pt;
        color: #334155;
        break-inside: avoid;
        page-break-inside: avoid;
      }

      .signoff-field {
        display: flex;
        align-items: center;
        gap: 6px;
      }

      .signoff-line {
        display: inline-block;
        width: 130px;
        border-bottom: 1px solid #475569;
        height: 12px;
      }
    </style>
  </head>
  <body>
    <header class="header">
      <div class="header-left">
        <div class="doc-kicker">${escapeHtml(t('bomChecklist.title'))}</div>
        <h1 class="project-title">${escapeHtml(projectName)}</h1>
        <div class="project-meta">
          ${projectId !== '' ? `ID #${escapeHtml(String(projectId))} · ` : ''}${escapeHtml(t('bomChecklist.printedAt'))}: ${escapeHtml(printedAt)}
        </div>
      </div>

      <div class="stats-grid">
        <div class="stat-box">
          <span class="stat-label">${escapeHtml(t('bomChecklist.uniqueParts'))}</span>
          <span class="stat-value">${totalUnique}</span>
        </div>
        <div class="stat-box">
          <span class="stat-label">${escapeHtml(t('bomChecklist.totalPieces'))}</span>
          <span class="stat-value">${totalPieces}</span>
        </div>
        <div class="stat-box">
          <span class="stat-label">${escapeHtml(t('projectDetail.partsInStock'))}</span>
          <span class="stat-value">${inStockCount}/${totalUnique}</span>
        </div>
      </div>
    </header>

    <table>
      <thead>
        <tr>
          <th class="col-check"></th>
          <th class="col-num">#</th>
          <th class="col-part">${escapeHtml(t('bomChecklist.colPart'))}</th>
          <th class="col-pkg">${escapeHtml(t('bomChecklist.colPackage'))}</th>
          <th class="col-cat">${escapeHtml(t('bomChecklist.colCategory'))}</th>
          <th class="col-qty">${escapeHtml(t('bomChecklist.colQty'))}</th>
          <th class="col-notes">${escapeHtml(t('bomChecklist.colDesignators'))}</th>
        </tr>
      </thead>
      <tbody>
        ${rowsHtml}
      </tbody>
    </table>

    <footer class="signoff-footer">
      <div class="signoff-field">
        <span>${escapeHtml(t('bomChecklist.assembledBy'))}:</span>
        <span class="signoff-line"></span>
      </div>
      <div class="signoff-field">
        <span>${escapeHtml(t('bomChecklist.date'))}:</span>
        <span class="signoff-line"></span>
      </div>
      <div class="signoff-field">
        <span>${escapeHtml(t('bomChecklist.tested'))}:</span>
        <span class="check-box"></span>
      </div>
    </footer>
  </body>
</html>`;
}

/**
 * Opens an isolated hidden iframe, renders the BOM assembly checklist,
 * and triggers the browser print dialog.
 * @param {Object} project - Project metadata object
 * @param {Array} items - BOM items array
 * @param {Object} options - Localization options ({ t, locale })
 */
export function executeBomChecklistPrint(project, items = [], options = {}) {
  if (!Array.isArray(items) || items.length === 0) return;

  const html = buildBomChecklistHtml(project, items, options);

  const iframe = document.createElement('iframe');
  iframe.style.position = 'fixed';
  iframe.style.right = '0';
  iframe.style.bottom = '0';
  iframe.style.width = '0';
  iframe.style.height = '0';
  iframe.style.border = '0';
  document.body.appendChild(iframe);

  const cleanup = () => {
    if (iframe.parentNode) {
      iframe.parentNode.removeChild(iframe);
    }
  };

  const doc = iframe.contentWindow.document;
  doc.open();
  doc.write(html);
  doc.close();

  const fallbackTimer = setTimeout(cleanup, 60000);
  iframe.contentWindow.addEventListener('afterprint', () => {
    clearTimeout(fallbackTimer);
    setTimeout(cleanup, 250);
  });

  setTimeout(() => {
    iframe.contentWindow.focus();
    iframe.contentWindow.print();
  }, 200);
}
