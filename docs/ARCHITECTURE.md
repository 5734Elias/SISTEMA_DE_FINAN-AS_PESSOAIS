# Arquitetura — Sistema de Finanças Pessoais (Demonstração Local)

## Visão Geral
Aplicação SPA client-side construída em **React 19**, **Vite** e **Sass**, organizada por funcionalidades (`src/features/`), componentes reutilizáveis (`src/components/`), contextos (`src/context/`) e rotas (`src/routes/`).

## Diagrama de Fluxo (Client-Side)
```mermaid
flowchart LR
  User["Usuário (Navegador)"] --> Router["AppRoutes / ProtectedLayout"]
  Router -->|Não autenticado| AuthPage["AuthPage (Opção A - Perfis Demo)"]
  Router -->|Autenticado| Layout["AppLayout (Sidebar + Header)"]
  AuthPage --> AuthCtx["AuthContext + authStorage (Allowlist)"]
  Layout --> Features["Dashboard / Transações / Contas / Orçamentos / Investimentos"]
  Features --> Storage["localStorage (@finances:*)"]
```

## Módulos Principais
- `src/context/AuthContext.jsx` + `src/context/authStorage.js`: gerenciamento de perfis demonstrativos fictícios (Opção A), migração idempotente com allowlist (`id`, `name`, `email`, `isDemo`), deduplicação, garantia de `demo@example.com` e controle persistente de logout (`@finances:demo_logged_out`).
- `src/features/transactions/useTransactions.js`: receitas, despesas e persistência local (`@finances:transactions`).
- `src/features/accounts/useAccounts.js`: contas bancárias e cartões (`@finances:accounts`, `@finances:cards`).
- `src/features/budgets/useBudgets.js`: orçamentos e metas (`@finances:budgets`, `@finances:goals`).
- `src/features/investments/useInvestments.js`: portfólio demonstrativo (`@finances:investments`).

## Limitações Arquiteturais (Modo Demonstração)
- Não existe backend, banco de dados remoto ou validação server-side.
- Controles de rota (`ProtectedLayout`) e perfis são apenas demonstrações de fluxo de interface.
