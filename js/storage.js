import { SUPABASE_URL, SUPABASE_ANON_KEY, isSupabaseConfigured } from './supabase-config.js';

const STORAGE_KEY = 'estoque_mvp_v1';

const INITIAL_PRODUCTS = [
  {
    id: 'prod-seed-1',
    sku: 'TEC-001',
    nome: 'Teclado Mecânico RGB',
    categoria: 'Periféricos',
    quantidade: 18,
    estoqueMinimo: 5,
    precoUnitario: 349.9,
    ultimaAtualizacao: '2026-11-20T10:00:00.000Z',
  },
  {
    id: 'prod-seed-2',
    sku: 'MOU-002',
    nome: 'Mouse Sem Fio Ergonômico',
    categoria: 'Periféricos',
    quantidade: 4,
    estoqueMinimo: 6,
    precoUnitario: 189.5,
    ultimaAtualizacao: '2026-11-22T14:30:00.000Z',
  },
  {
    id: 'prod-seed-3',
    sku: 'MON-003',
    nome: 'Monitor 27" IPS Full HD',
    categoria: 'Monitores',
    quantidade: 0,
    estoqueMinimo: 3,
    precoUnitario: 1299.0,
    ultimaAtualizacao: '2026-11-25T09:15:00.000Z',
  },
  {
    id: 'prod-seed-4',
    sku: 'CAB-004',
    nome: 'Cabo HDMI 2.1 2m',
    categoria: 'Acessórios',
    quantidade: 32,
    estoqueMinimo: 10,
    precoUnitario: 54.9,
    ultimaAtualizacao: '2026-11-26T16:45:00.000Z',
  },
  {
    id: 'prod-seed-5',
    sku: 'SSD-005',
    nome: 'SSD NVMe 1TB',
    categoria: 'Armazenamento',
    quantidade: 3,
    estoqueMinimo: 5,
    precoUnitario: 429.0,
    ultimaAtualizacao: '2026-11-27T11:20:00.000Z',
  },
];

function mapProductFromDb(row) {
  return {
    id: row.id,
    sku: row.sku,
    nome: row.nome,
    categoria: row.categoria,
    quantidade: Number(row.quantidade),
    estoqueMinimo: Number(row.estoque_minimo),
    precoUnitario: Number(row.preco_unitario),
    ultimaAtualizacao: row.ultima_atualizacao,
  };
}

function mapProductToDb(product) {
  return {
    id: product.id,
    sku: product.sku,
    nome: product.nome,
    categoria: product.categoria,
    quantidade: product.quantidade,
    estoque_minimo: product.estoqueMinimo,
    preco_unitario: product.precoUnitario,
    ultima_atualizacao: product.ultimaAtualizacao,
  };
}

function mapMovementFromDb(row) {
  return {
    id: row.id,
    produtoId: row.produto_id,
    produtoNome: row.produto_nome,
    tipo: row.tipo,
    quantidade: Number(row.quantidade),
    motivo: row.motivo,
    data: row.data,
  };
}

function mapMovementToDb(mov) {
  return {
    id: mov.id,
    produto_id: mov.produtoId,
    produto_nome: mov.produtoNome,
    tipo: mov.tipo,
    quantidade: mov.quantidade,
    motivo: mov.motivo,
    data: mov.data,
  };
}

async function supabaseRequest(path, options = {}) {
  const baseUrl = SUPABASE_URL.replace(/\/+$/, '');
  const response = await fetch(`${baseUrl}/rest/v1/${path}`, {
    ...options,
    headers: {
      apikey: SUPABASE_ANON_KEY,
      Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Erro Supabase (${response.status}): ${errorText || response.statusText}`);
  }

  if (response.status === 204) {
    return null;
  }

  const text = await response.text();
  return text ? JSON.parse(text) : null;
}

/**
 * Lê o objeto completo do banco (Supabase se configurado, caso contrário localStorage).
 * @returns {Promise<{ produtos: Array, movimentacoes: Array }>}
 */
export async function loadDatabase() {
  if (isSupabaseConfigured()) {
    const [produtosRows, movRows] = await Promise.all([
      supabaseRequest('produtos?select=*&order=ultima_atualizacao.desc'),
      supabaseRequest('movimentacoes?select=*&order=data.desc'),
    ]);

    return {
      produtos: (produtosRows || []).map(mapProductFromDb),
      movimentacoes: (movRows || []).map(mapMovementFromDb),
    };
  }

  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) {
    return { produtos: [], movimentacoes: [] };
  }

  try {
    const parsed = JSON.parse(raw);
    return {
      produtos: Array.isArray(parsed.produtos) ? parsed.produtos : [],
      movimentacoes: Array.isArray(parsed.movimentacoes) ? parsed.movimentacoes : [],
    };
  } catch {
    return { produtos: [], movimentacoes: [] };
  }
}

/**
 * Salva o objeto completo no localStorage (usado no modo offline/local).
 * @param {{ produtos: Array, movimentacoes: Array }} data
 * @returns {Promise<void>}
 */
export async function saveDatabase(data) {
  const payload = {
    produtos: Array.isArray(data?.produtos) ? data.produtos : [],
    movimentacoes: Array.isArray(data?.movimentacoes) ? data.movimentacoes : [],
  };
  localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
}

/**
 * Inicializa o banco: no modo local popula 5 produtos iniciais se vazio;
 * no Supabase lê os dados existentes (e faz seed apenas se a tabela estiver vazia).
 * @returns {Promise<{ produtos: Array, movimentacoes: Array }>}
 */
export async function seedIfEmpty() {
  if (isSupabaseConfigured()) {
    const db = await loadDatabase();
    if (db.produtos.length === 0 && db.movimentacoes.length === 0) {
      await supabaseRequest('produtos', {
        method: 'POST',
        headers: { Prefer: 'return=minimal' },
        body: JSON.stringify(INITIAL_PRODUCTS.map(mapProductToDb)),
      });
      return loadDatabase();
    }
    return db;
  }

  const existingRaw = localStorage.getItem(STORAGE_KEY);
  if (existingRaw !== null) {
    return loadDatabase();
  }

  const initialData = {
    produtos: INITIAL_PRODUCTS.map((item) => ({ ...item })),
    movimentacoes: [],
  };

  await saveDatabase(initialData);
  return initialData;
}

export async function createProductRecord(product, allProducts) {
  if (isSupabaseConfigured()) {
    await supabaseRequest('produtos', {
      method: 'POST',
      headers: { Prefer: 'return=minimal' },
      body: JSON.stringify(mapProductToDb(product)),
    });
    return;
  }
  await saveProdutos(allProducts);
}

export async function updateProductRecord(product, allProducts) {
  if (isSupabaseConfigured()) {
    await supabaseRequest(`produtos?id=eq.${encodeURIComponent(product.id)}`, {
      method: 'PATCH',
      headers: { Prefer: 'return=minimal' },
      body: JSON.stringify(mapProductToDb(product)),
    });
    return;
  }
  await saveProdutos(allProducts);
}

export async function deleteProductRecord(id, allProducts) {
  if (isSupabaseConfigured()) {
    await supabaseRequest(`produtos?id=eq.${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
    return;
  }
  await saveProdutos(allProducts);
}

export async function createMovementRecord(movimentacao, updatedProduct, stateSnapshot) {
  if (isSupabaseConfigured()) {
    await supabaseRequest(`produtos?id=eq.${encodeURIComponent(updatedProduct.id)}`, {
      method: 'PATCH',
      headers: { Prefer: 'return=minimal' },
      body: JSON.stringify({
        quantidade: updatedProduct.quantidade,
        ultima_atualizacao: updatedProduct.ultimaAtualizacao,
      }),
    });

    await supabaseRequest('movimentacoes', {
      method: 'POST',
      headers: { Prefer: 'return=minimal' },
      body: JSON.stringify(mapMovementToDb(movimentacao)),
    });
    return;
  }
  await saveDatabase(stateSnapshot);
}

export async function getProdutos() {
  const db = await loadDatabase();
  return db.produtos;
}

export async function saveProdutos(produtos) {
  const db = await loadDatabase();
  await saveDatabase({
    produtos,
    movimentacoes: db.movimentacoes,
  });
}

export async function getMovimentacoes() {
  const db = await loadDatabase();
  return db.movimentacoes;
}

export async function saveMovimentacoes(movimentacoes) {
  const db = await loadDatabase();
  await saveDatabase({
    produtos: db.produtos,
    movimentacoes,
  });
}

function validateBackupPayload(data) {
  if (!data || typeof data !== 'object' || !Array.isArray(data.produtos) || !Array.isArray(data.movimentacoes)) {
    throw new Error('Arquivo de backup inválido. Esperado JSON com listas "produtos" e "movimentacoes".');
  }

  const produtos = data.produtos.map((item, idx) => {
    if (!item || typeof item !== 'object' || !item.id || !item.sku || !item.nome) {
      throw new Error(`Produto inválido no backup (índice ${idx}).`);
    }
    return {
      id: String(item.id),
      sku: String(item.sku).trim().toUpperCase(),
      nome: String(item.nome).trim(),
      categoria: String(item.categoria ?? 'Geral').trim() || 'Geral',
      quantidade: Math.max(0, Math.trunc(Number(item.quantidade) || 0)),
      estoqueMinimo: Math.max(0, Math.trunc(Number(item.estoqueMinimo) || 0)),
      precoUnitario: Math.max(0, Number(item.precoUnitario) || 0),
      ultimaAtualizacao: item.ultimaAtualizacao || new Date().toISOString(),
    };
  });

  const movimentacoes = data.movimentacoes.map((mov, idx) => {
    if (!mov || typeof mov !== 'object' || !mov.id || !mov.produtoNome || (mov.tipo !== 'ENTRADA' && mov.tipo !== 'SAIDA')) {
      throw new Error(`Movimentação inválida no backup (índice ${idx}).`);
    }
    return {
      id: String(mov.id),
      produtoId: mov.produtoId ? String(mov.produtoId) : null,
      produtoNome: String(mov.produtoNome),
      tipo: mov.tipo,
      quantidade: Math.max(1, Math.trunc(Number(mov.quantidade) || 1)),
      motivo: String(mov.motivo ?? '').trim() || 'Restauração de backup',
      data: mov.data || new Date().toISOString(),
    };
  });

  return { produtos, movimentacoes };
}

/**
 * Restaura um backup completo substituindo os dados atuais.
 * @param {{ produtos: Array, movimentacoes: Array }} rawBackup
 * @returns {Promise<{ produtos: Array, movimentacoes: Array }>}
 */
export async function restoreDatabase(rawBackup) {
  const validated = validateBackupPayload(rawBackup);

  if (isSupabaseConfigured()) {
    await supabaseRequest('movimentacoes?id=not.is.null', { method: 'DELETE' });
    await supabaseRequest('produtos?id=not.is.null', { method: 'DELETE' });

    if (validated.produtos.length > 0) {
      await supabaseRequest('produtos', {
        method: 'POST',
        headers: { Prefer: 'return=minimal' },
        body: JSON.stringify(validated.produtos.map(mapProductToDb)),
      });
    }

    if (validated.movimentacoes.length > 0) {
      await supabaseRequest('movimentacoes', {
        method: 'POST',
        headers: { Prefer: 'return=minimal' },
        body: JSON.stringify(validated.movimentacoes.map(mapMovementToDb)),
      });
    }

    return validated;
  }

  await saveDatabase(validated);
  return validated;
}
