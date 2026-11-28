# Plano de Implementação: Sistema de Gestão de Estoque (Vanilla JS)

Este documento serve como guia de arquitetura e roteiro de execução passo a passo para desenvolver um sistema de gestão de estoque modular utilizando **HTML5, CSS3 e JavaScript ES6+** no **Antigravity IDE**.

---

## 1. Estrutura de Pastas do Projeto

Crie esta árvore de diretórios antes de iniciar a geração de código para garantir a separação de responsabilidades:

```text
gestao-estoque/
├── gemini.md               # Regras de arquitetura e padrões para o agente
├── index.html              # Estrutura semântica, dashboard e modais
├── css/
│   ├── variables.css       # Tokens de cores, espaçamentos e tipografia
│   └── style.css           # Layout (Grid/Flex), tabelas, badges e responsividade
└── js/
    ├── storage.js          # Camada de persistência (CRUD assíncrono no localStorage)
    ├── state.js            # Estado centralizado e regras de negócio (cálculos, alertas)
    ├── ui.js               # Manipulação do DOM, renderização de tabelas, cards e modais
    └── app.js              # Inicialização, orquestração e Event Listeners
```

---

## 2. Arquivo de Contexto (`gemini.md`)

Crie um arquivo chamado `gemini.md` na raiz do projeto com o conteúdo abaixo. Ele guiará o agente do Antigravity para manter a consistência arquitetural durante todas as fases:

```markdown
# Diretrizes do Projeto: Sistema de Gestão de Estoque

## Stack & Padrões Arquiteturais
- **Tecnologias:** HTML5 semântico, CSS3 moderno (CSS Variables, Flexbox/Grid) e JavaScript ES6+ (Vanilla, sem frameworks ou bibliotecas externas pesadas).
- **Modularização:** Utilizar ES Modules nativos (`type="module"`), separando estritamente:
  - `storage.js`: Persistência de dados.
  - `state.js`: Regras de negócio e estado da aplicação.
  - `ui.js`: Renderização e manipulação do DOM.
  - `app.js`: Controlador principal e eventos.
- **Persistência:** Utilizar `localStorage` com a chave `estoque_mvp_v1`. Todos os métodos de leitura e escrita devem ser estruturados como funções `async` (simulando chamadas de rede) para facilitar a futura migração para uma API REST ou Supabase.

## Modelo de Dados e Regras de Negócio
1. **Entidade Produto:**
   - `id`: String (UUID ou timestamp único)
   - `sku`: String (Código único do item)
   - `nome`: String
   - `categoria`: String
   - `quantidade`: Number (inteiro >= 0)
   - `estoqueMinimo`: Number (inteiro >= 0)
   - `precoUnitario`: Number (float >= 0)
   - `ultimaAtualizacao`: String (ISO Date)
2. **Entidade Movimentação (Histórico):**
   - `id`: String
   - `produtoId`: String
   - `produtoNome`: String
   - `tipo`: `'ENTRADA' | 'SAIDA'`
   - `quantidade`: Number
   - `motivo`: String
   - `data`: String (ISO Date)
3. **Alertas Visuais de Status:**
   - **Normal:** `quantidade > estoqueMinimo` (Badge verde)
   - **Estoque Baixo:** `quantidade > 0 && quantidade <= estoqueMinimo` (Badge amarelo/laranja)
   - **Esgotado:** `quantidade === 0` (Badge vermelho)
4. **Integridade:** O sistema deve bloquear qualquer saída de estoque que resulte em saldo negativo e impedir o cadastro de SKUs duplicados.
```

---

## 3. Cronograma de Execução (Prompts por Fase)

Execute uma fase por vez no Antigravity, validando o resultado visual e funcional no navegador antes de avançar para a próxima etapa.

### Fase 1: Estrutura e Design System
* **Arquivos:** `index.html`, `css/variables.css`, `css/style.css`
* **Prompt sugerido:**
  > *"Com base nas diretrizes do `gemini.md`, crie a estrutura base do projeto (`index.html`, `css/variables.css` e `css/style.css`). O layout deve ser limpo e moderno, contendo: cabeçalho com título e botão 'Novo Produto'; seção de 4 cards de KPIs (Total de Itens, Valor Total em Estoque, Itens com Estoque Baixo e Itens Esgotados); barra de ferramentas com campo de busca e filtros (Categoria e Status); tabela responsiva para listagem dos produtos; e estrutura HTML oculta para os modais de Cadastro/Edição e Movimentação."*

### Fase 2: Camada de Dados e Estado
* **Arquivos:** `js/storage.js`, `js/state.js`
* **Prompt sugerido:**
  > *"Implemente `js/storage.js` e `js/state.js` seguindo o `gemini.md`. No `storage.js`, crie métodos assíncronos para ler e salvar produtos e histórico no `localStorage`, incluindo uma função de `seed` que popule 5 produtos fictícios caso o banco esteja vazio. No `state.js`, implemente o gerenciamento de estado em memória, validação de SKU único, cálculo dos KPIs e regras de movimentação impedindo saldo negativo."*

### Fase 3: Renderização e CRUD Completo
* **Arquivos:** `js/ui.js`, `js/app.js`
* **Prompt sugerido:**
  > *"Conecte a interface aos dados criando `js/ui.js` e `js/app.js`. Renderize dinamicamente os KPIs e as linhas da tabela com badges de status. Implemente a abertura/fechamento do modal de produto para criar e editar itens, a exclusão com confirmação, e os filtros em tempo real por texto (nome ou SKU), categoria e status de estoque."*

### Fase 4: Movimentações Rápidas e Histórico
* **Arquivos:** `index.html`, `js/ui.js`, `js/app.js`, `js/state.js`
* **Prompt sugerido:**
  > *"Adicione botões de ação rápida (`+` Entrada e `-` Saída) em cada linha da tabela. Ao clicar, abra o modal de movimentação solicitando a quantidade e o motivo. Ao confirmar, atualize o saldo do produto, registre o log no histórico e adicione uma aba ou modal para visualizar o histórico recente de movimentações."*

### Fase 5: Exportação e Backup (Opcional / Acabamento)
* **Arquivos:** `js/storage.js`, `js/ui.js`, `js/app.js`
* **Prompt sugerido:**
  > *"Adicione botões no cabeçalho para exportar a tabela atual filtrada em formato `.csv` (compatível com Excel/Google Sheets) e opções para fazer download e restauração de backup completo dos dados em formato `.json`."*

---

## 4. Boas Práticas para Escalabilidade Futura
* **Desacoplamento de Banco:** Como o `storage.js` foi desenhado com métodos assíncronos (`async/await`), caso decida migrar do `localStorage` para um backend real (como **Supabase**, **Firebase** ou uma API Node/Python), basta reescrever apenas as funções internas de `storage.js` sem alterar uma linha de `ui.js` ou `state.js`.
* **Formatação:** Utilize a API nativa `Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })` no `ui.js` para exibição de valores monetários.