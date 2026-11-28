const currencyFormatter = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
});

const dateTimeFormatter = new Intl.DateTimeFormat('pt-BR', {
  dateStyle: 'short',
  timeStyle: 'short',
});

const STATUS_BADGES = {
  NORMAL: { label: 'Normal', className: 'badge badge--normal' },
  BAIXO: { label: 'Estoque Baixo', className: 'badge badge--low' },
  ESGOTADO: { label: 'Esgotado', className: 'badge badge--out' },
};

export function formatCurrency(value) {
  return currencyFormatter.format(Number(value) || 0);
}

export function renderKPIs({ totalItens, valorTotal, estoqueBaixo, esgotados }) {
  document.getElementById('kpi-total-items').textContent = String(totalItens);
  document.getElementById('kpi-total-value').textContent = formatCurrency(valorTotal);
  document.getElementById('kpi-low-stock').textContent = String(estoqueBaixo);
  document.getElementById('kpi-out-of-stock').textContent = String(esgotados);
}

export function renderCategoryOptions(categories, currentSelection = '') {
  const select = document.getElementById('filter-category');
  const defaultOption = document.createElement('option');
  defaultOption.value = '';
  defaultOption.textContent = 'Todas as categorias';

  const options = [defaultOption];
  for (const category of categories) {
    const opt = document.createElement('option');
    opt.value = category;
    opt.textContent = category;
    options.push(opt);
  }

  select.replaceChildren(...options);
  select.value = categories.includes(currentSelection) ? currentSelection : '';
}

function createTextCell(text, className = '') {
  const td = document.createElement('td');
  if (className) {
    td.className = className;
  }
  td.textContent = text;
  return td;
}

function createActionButton({ label, action, id, className, title }) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = className;
  button.textContent = label;
  button.dataset.action = action;
  button.dataset.id = id;
  if (title) {
    button.title = title;
  }
  return button;
}

export function renderProductsTable(products, getStatusFn) {
  const tbody = document.getElementById('products-tbody');

  if (!products.length) {
    const tr = document.createElement('tr');
    const td = document.createElement('td');
    td.colSpan = 8;
    td.className = 'empty-state';
    td.textContent = 'Nenhum produto encontrado para os filtros atuais.';
    tr.appendChild(td);
    tbody.replaceChildren(tr);
    return;
  }

  const rows = products.map((produto) => {
    const tr = document.createElement('tr');

    tr.appendChild(createTextCell(produto.sku, 'cell-sku'));
    tr.appendChild(createTextCell(produto.nome));
    tr.appendChild(createTextCell(produto.categoria));
    tr.appendChild(createTextCell(String(produto.quantidade), 'cell-numeric'));
    tr.appendChild(createTextCell(String(produto.estoqueMinimo), 'cell-numeric'));
    tr.appendChild(createTextCell(formatCurrency(produto.precoUnitario), 'cell-numeric'));

    const status = getStatusFn(produto);
    const badgeConfig = STATUS_BADGES[status] || STATUS_BADGES.NORMAL;
    const statusTd = document.createElement('td');
    const badge = document.createElement('span');
    badge.className = badgeConfig.className;
    badge.textContent = badgeConfig.label;
    statusTd.appendChild(badge);
    tr.appendChild(statusTd);

    const actionsTd = document.createElement('td');
    const actionsWrapper = document.createElement('div');
    actionsWrapper.className = 'cell-actions';

    actionsWrapper.appendChild(
      createActionButton({
        label: '+',
        action: 'entry',
        id: produto.id,
        className: 'btn btn-entry btn-icon',
        title: 'Registrar entrada de estoque',
      })
    );
    actionsWrapper.appendChild(
      createActionButton({
        label: '-',
        action: 'exit',
        id: produto.id,
        className: 'btn btn-exit btn-icon',
        title: 'Registrar saída de estoque',
      })
    );
    actionsWrapper.appendChild(
      createActionButton({
        label: 'Editar',
        action: 'edit',
        id: produto.id,
        className: 'btn btn-secondary btn-icon',
        title: 'Editar produto',
      })
    );
    actionsWrapper.appendChild(
      createActionButton({
        label: 'Excluir',
        action: 'delete',
        id: produto.id,
        className: 'btn btn-danger btn-icon',
        title: 'Excluir produto',
      })
    );

    actionsTd.appendChild(actionsWrapper);
    tr.appendChild(actionsTd);
    return tr;
  });

  tbody.replaceChildren(...rows);
}

export function openProductModal(product = null) {
  const modal = document.getElementById('product-modal');
  const title = document.getElementById('product-modal-title');
  const form = document.getElementById('product-form');

  form.reset();
  clearFormError('product-form-error');

  if (product) {
    title.textContent = 'Editar Produto';
    document.getElementById('product-id').value = product.id;
    document.getElementById('product-sku').value = product.sku;
    document.getElementById('product-name').value = product.nome;
    document.getElementById('product-category').value = product.categoria;
    document.getElementById('product-quantity').value = String(product.quantidade);
    document.getElementById('product-min-stock').value = String(product.estoqueMinimo);
    document.getElementById('product-price').value = String(product.precoUnitario);
  } else {
    title.textContent = 'Novo Produto';
    document.getElementById('product-id').value = '';
    document.getElementById('product-quantity').value = '0';
    document.getElementById('product-min-stock').value = '5';
    document.getElementById('product-price').value = '0.00';
  }

  modal.classList.remove('hidden');
  document.getElementById('product-sku').focus();
}

export function openMovementModal(product, tipo) {
  const modal = document.getElementById('movement-modal');
  const title = document.getElementById('movement-modal-title');
  const form = document.getElementById('movement-form');

  form.reset();
  clearFormError('movement-form-error');

  title.textContent = tipo === 'ENTRADA' ? 'Registrar Entrada' : 'Registrar Saída';
  document.getElementById('movement-product-id').value = product.id;
  document.getElementById('movement-type').value = tipo;
  document.getElementById('movement-product-name').textContent = `${product.nome} (${product.sku})`;
  document.getElementById('movement-current-qty').textContent = String(product.quantidade);
  document.getElementById('movement-quantity').value = '1';

  modal.classList.remove('hidden');
  document.getElementById('movement-quantity').focus();
}

export function renderHistoryModal(movements) {
  const modal = document.getElementById('history-modal');
  const tbody = document.getElementById('history-tbody');

  if (!movements.length) {
    const tr = document.createElement('tr');
    const td = document.createElement('td');
    td.colSpan = 5;
    td.className = 'empty-state';
    td.textContent = 'Nenhuma movimentação registrada.';
    tr.appendChild(td);
    tbody.replaceChildren(tr);
  } else {
    const rows = movements.map((mov) => {
      const tr = document.createElement('tr');

      const formattedDate = mov.data ? dateTimeFormatter.format(new Date(mov.data)) : '-';
      tr.appendChild(createTextCell(formattedDate, 'cell-numeric'));
      tr.appendChild(createTextCell(mov.produtoNome));

      const tipoTd = document.createElement('td');
      const badge = document.createElement('span');
      badge.className = mov.tipo === 'ENTRADA' ? 'badge badge--normal' : 'badge badge--out';
      badge.textContent = mov.tipo === 'ENTRADA' ? 'Entrada' : 'Saída';
      tipoTd.appendChild(badge);
      tr.appendChild(tipoTd);

      const qtyPrefix = mov.tipo === 'ENTRADA' ? '+' : '-';
      tr.appendChild(createTextCell(`${qtyPrefix}${mov.quantidade}`, 'cell-numeric'));
      tr.appendChild(createTextCell(mov.motivo));

      return tr;
    });

    tbody.replaceChildren(...rows);
  }

  modal.classList.remove('hidden');
}

export function closeModal(modalId) {
  const modal = document.getElementById(modalId);
  if (modal) {
    modal.classList.add('hidden');
  }
}

export function showFormError(errorElementId, message) {
  const el = document.getElementById(errorElementId);
  if (el) {
    el.textContent = message;
  }
}

export function clearFormError(errorElementId) {
  showFormError(errorElementId, '');
}

function escapeCsvCell(value) {
  const text = String(value ?? '');
  if (/[;"\r\n]/.test(text)) {
    return `"${text.replace(/"/g, '""')}"`;
  }
  return text;
}

function triggerDownload(filename, content, mimeType) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

export function exportFilteredProductsToCSV(products, getStatusFn) {
  const header = [
    'SKU',
    'Produto',
    'Categoria',
    'Quantidade',
    'Estoque Mínimo',
    'Preço Unitário',
    'Status',
    'Última Atualização',
  ];

  const lines = [header.map(escapeCsvCell).join(';')];

  for (const produto of products) {
    const status = getStatusFn(produto);
    const statusLabel = (STATUS_BADGES[status] || STATUS_BADGES.NORMAL).label;
    const pricePtBr = (Number(produto.precoUnitario) || 0).toFixed(2).replace('.', ',');
    const updatedAt = produto.ultimaAtualizacao
      ? dateTimeFormatter.format(new Date(produto.ultimaAtualizacao))
      : '';

    const row = [
      produto.sku,
      produto.nome,
      produto.categoria,
      produto.quantidade,
      produto.estoqueMinimo,
      pricePtBr,
      statusLabel,
      updatedAt,
    ];
    lines.push(row.map(escapeCsvCell).join(';'));
  }

  const dateStamp = new Date().toISOString().slice(0, 10);
  const csvWithBom = `\uFEFF${lines.join('\r\n')}`;
  triggerDownload(`estoque_${dateStamp}.csv`, csvWithBom, 'text/csv;charset=utf-8;');
}

export function downloadJsonBackup(backupData) {
  const dateStamp = new Date().toISOString().slice(0, 10);
  const jsonContent = JSON.stringify(backupData, null, 2);
  triggerDownload(`backup_estoque_${dateStamp}.json`, jsonContent, 'application/json;charset=utf-8;');
}
