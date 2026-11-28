# Diretrizes do Projeto: Sistema de Gestão de Estoque

## Stack & Padrões Arquiteturais
- **Tecnologias:** HTML5 semântico, CSS3 moderno (CSS Variables, Flexbox/Grid) e JavaScript ES6+ (Vanilla, sem frameworks ou bibliotecas externas pesadas).
- **Modularização:** Utilizar ES Modules nativos (`type="module"`), separando estritamente:
  - `storage.js`: Persistência de dados.
  - `state.js`: Regras de negócio e estado da aplicação.
  - `ui.js`: Renderização e manipulação do DOM.
  - `app.js`: Controlador principal e eventos.
- **Execução Local:** Por utilizar ES Modules (`type="module"`), o projeto deve ser servido via servidor HTTP local (ex.: Live Server, `npx serve` ou `python -m http.server`), e não via protocolo `file://`.
- **Persistência:** Utilizar `localStorage` com a chave `estoque_mvp_v1` armazenando `{ produtos: [], movimentacoes: [] }`. Todos os métodos de leitura e escrita devem ser estruturados como funções `async` (simulando chamadas de rede) para facilitar a futura migração para uma API REST ou Supabase.

## Modelo de Dados e Regras de Negócio
1. **Entidade Produto:**
   - `id`: String (UUID ou timestamp único)
   - `sku`: String (Código único do item, normalizado com `trim().toUpperCase()` na validação)
   - `nome`: String
   - `categoria`: String
   - `quantidade`: Number (inteiro >= 0)
   - `estoqueMinimo`: Number (inteiro >= 0)
   - `precoUnitario`: Number (float >= 0)
   - `ultimaAtualizacao`: String (ISO Date)
2. **Entidade Movimentação (Histórico):**
   - `id`: String
   - `produtoId`: String
   - `produtoNome`: String (snapshot do nome no momento da movimentação)
   - `tipo`: `'ENTRADA' | 'SAIDA'`
   - `quantidade`: Number (inteiro > 0)
   - `motivo`: String
   - `data`: String (ISO Date)
3. **Alertas Visuais de Status:**
   - **Normal:** `quantidade > estoqueMinimo` (Badge verde)
   - **Estoque Baixo:** `quantidade > 0 && quantidade <= estoqueMinimo` (Badge amarelo/laranja)
   - **Esgotado:** `quantidade === 0` (Badge vermelho)
4. **Integridade e Segurança:**
   - Bloquear qualquer saída de estoque que resulte em saldo negativo.
   - Impedir o cadastro ou edição com SKUs duplicados (comparação case-insensitive).
   - No `ui.js`, evitar interpolar dados digitados pelo usuário diretamente em `innerHTML`; usar `textContent` ou criação segura de elementos DOM para prevenir XSS.
   - Formatar valores monetários com `Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })`.
