-- Execute este script no SQL Editor do seu projeto Supabase

create table if not exists public.produtos (
  id text primary key,
  sku text not null unique,
  nome text not null,
  categoria text not null,
  quantidade integer not null default 0 check (quantidade >= 0),
  estoque_minimo integer not null default 0 check (estoque_minimo >= 0),
  preco_unitario numeric(12, 2) not null default 0 check (preco_unitario >= 0),
  ultima_atualizacao timestamptz not null default now()
);

create table if not exists public.movimentacoes (
  id text primary key,
  produto_id text references public.produtos(id) on delete set null,
  produto_nome text not null,
  tipo text not null check (tipo in ('ENTRADA', 'SAIDA')),
  quantidade integer not null check (quantidade > 0),
  motivo text not null,
  data timestamptz not null default now()
);

-- Índices úteis para ordenação e filtros
create index if not exists idx_produtos_sku on public.produtos (sku);
create index if not exists idx_movimentacoes_data on public.movimentacoes (data desc);

-- Habilita RLS (Row Level Security) com política aberta para o MVP
-- (Em produção, restrinja para usuários autenticados)
alter table public.produtos enable row level security;
alter table public.movimentacoes enable row level security;

create policy "Acesso publico produtos"
  on public.produtos for all
  using (true)
  with check (true);

create policy "Acesso publico movimentacoes"
  on public.movimentacoes for all
  using (true)
  with check (true);
