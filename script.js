(function () {
  'use strict';

  const PREVIEW = document.getElementById('invoicePreview');
  const FORM = document.getElementById('invoiceForm');
  const TEMPLATE_GRID = document.getElementById('templateGrid');
  const UPDATE_BTN = document.getElementById('updatePreview');
  const DOWNLOAD_BTN = document.getElementById('downloadPdf');

  // US letter 8.5 x 11 inch in mm (for jsPDF)
  const PDF_W = 215.9;
  const PDF_H = 279.4;

  // Invoice content size in px (matches 8.5x11 at 96dpi)
  const INVOICE_W = 816;
  const INVOICE_H = 1056;

  function getSelectedTemplate() {
    const card = TEMPLATE_GRID.querySelector('.template-card.active');
    return card ? card.getAttribute('data-template') : '1';
  }

  function getItemRowHtml() {
    return (
      '<div class="item-row">' +
        '<input type="text" class="item-desc" placeholder="Item description">' +
        '<input type="number" class="item-amount" placeholder="Amount" min="0" step="0.01" value="">' +
        '<button type="button" class="btn-remove-row" title="Remove this row" aria-label="Remove row">−</button>' +
      '</div>'
    );
  }

  function addItemRow() {
    const container = document.getElementById('itemsContainer');
    const div = document.createElement('div');
    div.innerHTML = getItemRowHtml();
    container.appendChild(div.firstElementChild);
    renderPreview();
  }

  function removeItemRow() {
    const container = document.getElementById('itemsContainer');
    const rows = container.querySelectorAll('.item-row');
    if (rows.length > 1) {
      rows[rows.length - 1].remove();
      renderPreview();
    }
  }

  function getFormData() {
    const items = [];
    document.querySelectorAll('#itemsContainer .item-row').forEach(function (row) {
      const desc = row.querySelector('.item-desc').value.trim();
      const amount = parseFloat(row.querySelector('.item-amount').value) || 0;
      items.push({ description: desc, amount: amount });
    });

    let grandTotal = 0;
    items.forEach(function (item) {
      grandTotal += item.amount;
    });

    return {
      logoUrl: document.getElementById('logoUrl').value.trim(),
      companyName: document.getElementById('companyName').value.trim() || 'Your Company Name',
      clientName: document.getElementById('clientName').value.trim() || '—',
      clientAddress: document.getElementById('clientAddress').value.trim() || '—',
      clientEmail: document.getElementById('clientEmail').value.trim() || '—',
      invoiceNumber: document.getElementById('invoiceNumber').value.trim() || '—',
      invoiceDate: document.getElementById('invoiceDate').value || '—',
      items: items,
      grandTotal: grandTotal,
      accountName: document.getElementById('accountName').value.trim() || '—',
      bankName: document.getElementById('bankName').value.trim() || '—',
      accountNumber: document.getElementById('accountNumber').value.trim() || '—',
      signatureUrl: document.getElementById('signatureUrl').value.trim(),
      signatureName: document.getElementById('signatureName').value.trim() || 'Authorized Signatory'
    };
  }

  function formatCurrency(amount) {
    if (amount === 0 && amount !== 0) return '—';
    return typeof amount === 'number' && !isNaN(amount)
      ? amount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
      : '0.00';
  }

  function escapeHtml(text) {
    if (!text) return '';
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }

  function renderPreview() {
    const d = getFormData();
    const template = getSelectedTemplate();

    PREVIEW.className = 'invoice-preview template-' + template;

    const logoHtml = d.logoUrl
      ? '<img class="invoice-logo" src="' + escapeHtml(d.logoUrl) + '" alt="Logo" onerror="this.style.visibility=\'hidden\'">'
      : '';

    let rowsHtml = '';
    for (let i = 0; i < d.items.length; i++) {
      const item = d.items[i] || { description: '', amount: 0 };
      rowsHtml +=
        '<tr><td>' + escapeHtml(item.description || '') + '</td><td class="amount">' + formatCurrency(item.amount) + '</td></tr>';
    }
    rowsHtml +=
      '<tr class="grand-total-row"><td>Grand Total</td><td class="amount">' + formatCurrency(d.grandTotal) + '</td></tr>';

    const sigNameEscaped = escapeHtml(d.signatureName);
    const signatureHtml = d.signatureUrl
      ? '<img src="' + escapeHtml(d.signatureUrl) + '" alt="Signature" onerror="this.style.display=\'none\';this.nextElementSibling.style.display=\'block\'"><span class="signature-line" style="display:none">' + sigNameEscaped + '</span>'
      : '<span class="signature-line">' + sigNameEscaped + '</span>';

    PREVIEW.innerHTML =
      '<div class="invoice-header">' +
        '<div class="invoice-header-left"><div class="invoice-company-name">' + escapeHtml(d.companyName) + '</div></div>' +
        '<div class="invoice-header-right">' + logoHtml + '</div>' +
      '</div>' +
      '<div class="invoice-bill-to">' +
        '<div class="invoice-meta-block"><span class="label">Issue To</span><div class="value">' + escapeHtml(d.clientName) + '</div></div>' +
        '<div class="invoice-meta-block"><span class="label">Address</span><div class="value">' + (escapeHtml(d.clientAddress).replace(/\n/g, '<br>')) + '</div></div>' +
        '<div class="invoice-meta-block"><span class="label">Email</span><div class="value">' + escapeHtml(d.clientEmail) + '</div></div>' +
      '</div>' +
      '<div class="invoice-meta-block" style="margin-bottom:20px">' +
        '<span class="label">Invoice Number</span><div class="value">' + escapeHtml(d.invoiceNumber) + '</div>' +
      '</div>' +
      '<div class="invoice-meta-block" style="margin-bottom:24px">' +
        '<span class="label">Date</span><div class="value">' + escapeHtml(d.invoiceDate) + '</div>' +
      '</div>' +
      '<table class="invoice-table">' +
        '<thead><tr><th>Description</th><th class="amount">Amount</th></tr></thead>' +
        '<tbody>' + rowsHtml + '</tbody>' +
      '</table>' +
      '<div class="invoice-footer">' +
        '<div class="bank-details">' +
          '<div class="label">Account Name</div><div>' + escapeHtml(d.accountName) + '</div>' +
          '<div class="label" style="margin-top:6px">Bank Name</div><div>' + escapeHtml(d.bankName) + '</div>' +
          '<div class="label" style="margin-top:6px">Account Number</div><div>' + escapeHtml(d.accountNumber) + '</div>' +
        '</div>' +
        '<div class="signature-block">' + signatureHtml + '</div>' +
      '</div>';

    return d;
  }

  function setDefaultDate() {
    const dateInput = document.getElementById('invoiceDate');
    if (dateInput && !dateInput.value) {
      const today = new Date();
      dateInput.value = today.getFullYear() + '-' + String(today.getMonth() + 1).padStart(2, '0') + '-' + String(today.getDate()).padStart(2, '0');
    }
  }

  function initTemplates() {
    TEMPLATE_GRID.addEventListener('click', function (e) {
      const card = e.target.closest('.template-card');
      if (!card) return;
      TEMPLATE_GRID.querySelectorAll('.template-card').forEach(function (c) {
        c.classList.remove('active');
      });
      card.classList.add('active');
      renderPreview();
    });
  }

  function initPreview() {
    UPDATE_BTN.addEventListener('click', function () {
      renderPreview();
    });
    FORM.addEventListener('input', function () {
      renderPreview();
    });
    FORM.addEventListener('change', function () {
      renderPreview();
    });
  }

  function downloadPdf() {
    renderPreview();

    const opt = {
      scale: 2,
      useCORS: true,
      allowTaint: true,
      logging: false,
      width: INVOICE_W,
      height: INVOICE_H,
      windowWidth: INVOICE_W,
      windowHeight: INVOICE_H
    };

    PREVIEW.style.width = INVOICE_W + 'px';
    PREVIEW.style.minHeight = INVOICE_H + 'px';
    PREVIEW.style.height = INVOICE_H + 'px';
    PREVIEW.style.overflow = 'hidden';

    html2canvas(PREVIEW, opt).then(function (canvas) {
      const imgData = canvas.toDataURL('image/jpeg', 0.92);

      const { jsPDF } = window.jspdf;
      const doc = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: [PDF_W, PDF_H]
      });

      doc.addImage(imgData, 'JPEG', 0, 0, PDF_W, PDF_H, undefined, 'FAST');
      doc.save('invoice.pdf');

      PREVIEW.style.width = '';
      PREVIEW.style.minHeight = '';
      PREVIEW.style.height = '';
      PREVIEW.style.overflow = '';
    }).catch(function (err) {
      console.error(err);
      alert('PDF generation failed. Try again or check the browser console.');
    });
  }

  function initDownload() {
    DOWNLOAD_BTN.addEventListener('click', function () {
      downloadPdf();
    });
  }

  function initItemRows() {
    document.getElementById('addItemRow').addEventListener('click', addItemRow);
    document.getElementById('removeItemRow').addEventListener('click', removeItemRow);
    document.getElementById('itemsContainer').addEventListener('click', function (e) {
      if (e.target.classList.contains('btn-remove-row')) {
        const container = document.getElementById('itemsContainer');
        const rows = container.querySelectorAll('.item-row');
        if (rows.length > 1) {
          e.target.closest('.item-row').remove();
          renderPreview();
        }
      }
    });
  }

  setDefaultDate();
  initTemplates();
  initPreview();
  initDownload();
  initItemRows();
  renderPreview();
})();
