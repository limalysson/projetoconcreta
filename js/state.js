import {
  seedIfEmpty,
  createProductRecord,
  updateProductRecord,
  deleteProductRecord,
  createMovementRecord,
  restoreDatabase,
} from './storage.js';

const state = {
  produtos: [],
  movimentacoes: [],
  filtros: {
    busca: '',
    categoria: '',
    status: '',
  },
};

function generateId(prefix = 'id') {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function normalizeSku(sku) {
  return String(sku ?? '').trim().toUpperCase();
}

function validateProductPayload(payload, ignoreProductId = null) {
  const sku = normalizeSku(payload.sku);
  const nome = String(payload.nome ?? '').trim();
  const categoria = String(payload.categoria ?? '').trim();
  const quantidade = Number(payload.quantidade);
  const estoqueMinimo = Number(payload.estoqueMinimo);
  const precoUnitario = Number(payload.precoUnitario);

  if (!sku) {
    throw new Error('O código SKU é obrigatório.');
  }
  if (!nome) {
    throw new Error('O nome do produto é obrigatório.');
  }
  if (!categoria) {
    throw new Error('A categoria é obrigatória.');
  }
  if (!Number.isInteger(quantidade) || quantidade < 0) {
    throw new Error('A quantidade deve ser um número inteiro maior ou igual a zero.');
  }
  if (!Number.isInteger(estoqueMinimo) || estoqueMinimo < 0) {
    throw new Error('O estoque mínimo deve ser um número inteiro maior ou igual a zero.');
  }
  if (!Number.isFinite(precoUnitario) || precoUnitario < 0) {
    throw new Error('O preço unitário deve ser um valor maior ou igual a zero.');
  }

  const duplicateSku = state.produtos.some(
    (item) => item.id !== ignoreProductId && normalizeSku(item.sku) === sku
  );
  if (duplicateSku) {
    throw new Error(`Já existe um produto cadastrado com o SKU "${sku}".`);
  }

  return {
    sku,
    nome,
    categoria,
    quantidade,
    estoqueMinimo,
    precoUnitario: Math.round(precoUnitario * 100) / 100,
  };
}

export async function initState() {
  const data = await seedIfEmpty();
  state.produtos = data.produtos;
  state.movimentacoes = data.movimentacoes;
}

export function getProductStatus(produto) {
  if (produto.quantidade === 0) {
    return 'ESGOTADO';
  }
  if (produto.quantidade <= produto.estoqueMinimo) {
    return 'BAIXO';
  }
  return 'NORMAL';
}

export function getAllProducts() {
  return [...state.produtos];
}

export function getProductById(id) {
  return state.produtos.find((p) => p.id === id);
}

export function getCategories() {
  const categories = new Set(state.produtos.map((p) => p.categoria).filter(Boolean));
  return [...categories].sort((a, b) => a.localeCompare(b, 'pt-BR'));
}

export function setFilters(partialFilters) {
  state.filtros = {
    ...state.filtros,
    ...partialFilters,
  };
}

export function getFilteredProducts() {
  const busca = state.filtros.busca.trim().toLowerCase();
  const categoria = state.filtros.categoria;
  const status = state.filtros.status;

  return state.produtos.filter((produto) => {
    const matchBusca =
      !busca ||
      produto.nome.toLowerCase().includes(busca) ||
      produto.sku.toLowerCase().includes(busca);

    const matchCategoria = !categoria || produto.categoria === categoria;
    const matchStatus = !status || getProductStatus(produto) === status;

    return matchBusca && matchCategoria && matchStatus;
  });
}

export function getKPIs() {
  return state.produtos.reduce(
    (acc, produto) => {
      acc.totalItens += 1;
      acc.valorTotal += produto.quantidade * produto.precoUnitario;

      const status = getProductStatus(produto);
      if (status === 'BAIXO') {
        acc.estoqueBaixo += 1;
      } else if (status === 'ESGOTADO') {
        acc.esgotados += 1;
      }

      return acc;
    },
    {
      totalItens: 0,
      valorTotal: 0,
      estoqueBaixo: 0,
      esgotados: 0,
    }
  );
}

export async function addProduct(payload) {
  const validated = validateProductPayload(payload);
  const newProduct = {
    id: generateId('prod'),
    ...validated,
    ultimaAtualizacao: new Date().toISOString(),
  };

  const nextProducts = [newProduct, ...state.produtos];
  await createProductRecord(newProduct, nextProducts);
  state.produtos = nextProducts;
  return newProduct;
}

export async function updateProduct(id, payload) {
  const index = state.produtos.findIndex((p) => p.id === id);
  if (index === -1) {
    throw new Error('Produto não encontrado.');
  }

  const validated = validateProductPayload(payload, id);
  const updatedProduct = {
    ...state.produtos[index],
    ...validated,
    ultimaAtualizacao: new Date().toISOString(),
  };

  const nextProducts = [...state.produtos];
  nextProducts[index] = updatedProduct;
  await updateProductRecord(updatedProduct, nextProducts);
  state.produtos = nextProducts;
  return updatedProduct;
}

export async function deleteProduct(id) {
  const exists = state.produtos.some((p) => p.id === id);
  if (!exists) {
    throw new Error('Produto não encontrado.');
  }

  const nextProducts = state.produtos.filter((p) => p.id !== id);
  await deleteProductRecord(id, nextProducts);
  state.produtos = nextProducts;
}

export async function registerMovement({ produtoId, tipo, quantidade, motivo }) {
  const index = state.produtos.findIndex((p) => p.id === produtoId);
  if (index === -1) {
    throw new Error('Produto não encontrado para movimentação.');
  }

  if (tipo !== 'ENTRADA' && tipo !== 'SAIDA') {
    throw new Error('Tipo de movimentação inválido.');
  }

  const qty = Number(quantidade);
  if (!Number.isInteger(qty) || qty <= 0) {
    throw new Error('A quantidade movimentada deve ser um número inteiro maior que zero.');
  }

  const cleanReason = String(motivo ?? '').trim();
  if (!cleanReason) {
    throw new Error('Informe o motivo da movimentação.');
  }

  const produto = state.produtos[index];
  const novoSaldo = tipo === 'ENTRADA' ? produto.quantidade + qty : produto.quantidade - qty;

  if (novoSaldo < 0) {
    throw new Error(
      `Saldo insuficiente para "${produto.nome}". Disponível: ${produto.quantidade}, solicitado: ${qty}.`
    );
  }

  const now = new Date().toISOString();
  const updatedProduct = {
    ...produto,
    quantidade: novoSaldo,
    ultimaAtualizacao: now,
  };

  const movimentacao = {
    id: generateId('mov'),
    produtoId: produto.id,
    produtoNome: produto.nome,
    tipo,
    quantidade: qty,
    motivo: cleanReason,
    data: now,
  };

  const nextProducts = [...state.produtos];
  nextProducts[index] = updatedProduct;
  const nextMovements = [movimentacao, ...state.movimentacoes];

  await createMovementRecord(movimentacao, updatedProduct, {
    produtos: nextProducts,
    movimentacoes: nextMovements,
  });

  state.produtos = nextProducts;
  state.movimentacoes = nextMovements;

  return { produto: updatedProduct, movimentacao };
}

export function getMovements() {
  return [...state.movimentacoes];
}

export function getBackupData() {
  return {
    exportedAt: new Date().toISOString(),
    produtos: [...state.produtos],
    movimentacoes: [...state.movimentacoes],
  };
}

export async function restoreBackup(rawBackup) {
  const restored = await restoreDatabase(rawBackup);
  state.produtos = restored.produtos;
  state.movimentacoes = restored.movimentacoes;
  return {
    produtosCount: restored.produtos.length,
    movimentacoesCount: restored.movimentacoes.length,
  };
}
