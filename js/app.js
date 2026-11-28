import {
  initState,
  getKPIs,
  getCategories,
  getFilteredProducts,
  getProductById,
  getProductStatus,
  setFilters,
  addProduct,
  updateProduct,
  deleteProduct,
  registerMovement,
  getMovements,
  getBackupData,
  restoreBackup,
} from './state.js';
import {
  renderKPIs,
  renderCategoryOptions,
  renderProductsTable,
  openProductModal,
  openMovementModal,
  renderHistoryModal,
  closeModal,
  showFormError,
  clearFormError,
  exportFilteredProductsToCSV,
  downloadJsonBackup,
} from './ui.js';

function refreshUI() {
  const categorySelect = document.getElementById('filter-category');
  renderKPIs(getKPIs());
  renderCategoryOptions(getCategories(), categorySelect.value);
  renderProductsTable(getFilteredProducts(), getProductStatus);
}

function bindModalCloseEvents() {
  document.querySelectorAll('[data-close-modal]').forEach((btn) => {
    btn.addEventListener('click', () => {
      closeModal(btn.dataset.closeModal);
    });
  });

  document.querySelectorAll('.modal-backdrop').forEach((backdrop) => {
    backdrop.addEventListener('click', (event) => {
      if (event.target === backdrop) {
        closeModal(backdrop.id);
      }
    });
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      document.querySelectorAll('.modal-backdrop:not(.hidden)').forEach((modal) => {
        closeModal(modal.id);
      });
    }
  });
}

function bindEvents() {
  document.getElementById('btn-new-product').addEventListener('click', () => {
    openProductModal();
  });

  document.getElementById('btn-history').addEventListener('click', () => {
    renderHistoryModal(getMovements());
  });

  document.getElementById('btn-export-csv').addEventListener('click', () => {
    const filtered = getFilteredProducts();
    if (!filtered.length) {
      window.alert('Não há produtos filtrados para exportar.');
      return;
    }
    exportFilteredProductsToCSV(filtered, getProductStatus);
  });

  document.getElementById('btn-backup-json').addEventListener('click', () => {
    downloadJsonBackup(getBackupData());
  });

  const restoreInput = document.getElementById('restore-file-input');
  document.getElementById('btn-restore-json').addEventListener('click', () => {
    restoreInput.click();
  });

  restoreInput.addEventListener('change', async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    try {
      const content = await file.text();
      const parsed = JSON.parse(content);
      const confirmed = window.confirm(
        'A restauração substituirá todos os produtos e movimentações atuais. Deseja continuar?'
      );
      if (!confirmed) return;

      const result = await restoreBackup(parsed);
      refreshUI();
      window.alert(
        `Backup restaurado com sucesso! (${result.produtosCount} produtos e ${result.movimentacoesCount} movimentações)`
      );
    } catch (error) {
      window.alert(error.message || 'Erro ao restaurar arquivo JSON.');
    } finally {
      restoreInput.value = '';
    }
  });

  document.getElementById('search-input').addEventListener('input', (event) => {
    setFilters({ busca: event.target.value });
    refreshUI();
  });

  document.getElementById('filter-category').addEventListener('change', (event) => {
    setFilters({ categoria: event.target.value });
    refreshUI();
  });

  document.getElementById('filter-status').addEventListener('change', (event) => {
    setFilters({ status: event.target.value });
    refreshUI();
  });

  document.getElementById('products-tbody').addEventListener('click', async (event) => {
    const button = event.target.closest('button[data-action]');
    if (!button) return;

    const { action, id } = button.dataset;
    const product = getProductById(id);
    if (!product) return;

    if (action === 'entry') {
      openMovementModal(product, 'ENTRADA');
      return;
    }

    if (action === 'exit') {
      openMovementModal(product, 'SAIDA');
      return;
    }

    if (action === 'edit') {
      openProductModal(product);
      return;
    }

    if (action === 'delete') {
      const confirmed = window.confirm(
        `Deseja realmente excluir o produto "${product.nome}" (${product.sku})?`
      );
      if (!confirmed) return;

      try {
        await deleteProduct(id);
        refreshUI();
      } catch (error) {
        window.alert(error.message || 'Erro ao excluir o produto.');
      }
    }
  });

  document.getElementById('product-form').addEventListener('submit', async (event) => {
    event.preventDefault();
    clearFormError('product-form-error');

    const id = document.getElementById('product-id').value.trim();
    const payload = {
      sku: document.getElementById('product-sku').value,
      nome: document.getElementById('product-name').value,
      categoria: document.getElementById('product-category').value,
      quantidade: document.getElementById('product-quantity').value,
      estoqueMinimo: document.getElementById('product-min-stock').value,
      precoUnitario: document.getElementById('product-price').value,
    };

    try {
      if (id) {
        await updateProduct(id, payload);
      } else {
        await addProduct(payload);
      }
      closeModal('product-modal');
      refreshUI();
    } catch (error) {
      showFormError('product-form-error', error.message || 'Erro ao salvar produto.');
    }
  });

  document.getElementById('movement-form').addEventListener('submit', async (event) => {
    event.preventDefault();
    clearFormError('movement-form-error');

    const payload = {
      produtoId: document.getElementById('movement-product-id').value.trim(),
      tipo: document.getElementById('movement-type').value.trim(),
      quantidade: document.getElementById('movement-quantity').value,
      motivo: document.getElementById('movement-reason').value,
    };

    try {
      await registerMovement(payload);
      closeModal('movement-modal');
      refreshUI();
    } catch (error) {
      showFormError('movement-form-error', error.message || 'Erro ao registrar movimentação.');
    }
  });

  bindModalCloseEvents();
}

async function bootstrap() {
  try {
    await initState();
    bindEvents();
    refreshUI();
  } catch (error) {
    console.error('Erro ao inicializar o sistema:', error);
    const tbody = document.getElementById('products-tbody');
    if (tbody) {
      const tr = document.createElement('tr');
      const td = document.createElement('td');
      td.colSpan = 8;
      td.className = 'empty-state';
      td.textContent = `Erro ao carregar dados: ${error.message}`;
      tr.appendChild(td);
      tbody.replaceChildren(tr);
    }
  }
}

document.addEventListener('DOMContentLoaded', bootstrap);
