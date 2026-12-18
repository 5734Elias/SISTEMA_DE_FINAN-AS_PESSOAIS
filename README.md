<p align="right">
  <strong>Português</strong> | <a href="README.en.md">English</a>
</p>

# Sistema de Finanças Pessoais (Demonstração Local)

> Aplicação web front-end em **React 19**, **Vite** e **Sass** para organização e visualização de finanças pessoais com arquitetura modular por funcionalidades.

> **Aviso importante:** este projeto é uma **demonstração educacional / protótipo local client-side** (dados persistidos apenas no `localStorage` do navegador). Não utilize dados financeiros reais ou senhas pessoais.

---

## Funcionalidades Implementadas
- **Dashboard:** cartões de resumo financeiro e visão consolidada.
- **Transações (`useTransactions`):** cadastro e remoção de receitas e despesas com persistência local.
- **Contas e Cartões (`useAccounts`):** gestão demonstrativa de contas e faturas.
- **Orçamentos (`useBudgets`):** definição e acompanhamento de limites por categoria.
- **Investimentos (`useInvestments`):** acompanhamento demonstrativo de ativos.
- **Tema Claro/Escuro (`ThemeContext`)** e **Fluxo de Login Demonstrativo (`AuthContext`)** usando usuário fictício (`demo@example.com`).

## Stack Tecnológica
- **Frontend:** React `19.2.8`, Vite `8.3.0`, JavaScript (ES6+), React Router `7.18.3`, Sass (`SCSS`)
- **Qualidade & Testes:** Vitest `4.1.11`, Testing Library (`@testing-library/react`), `jsdom`, Oxlint, Prettier
- **CI:** GitHub Actions (`.github/workflows/ci.yml`)

## Execução Local e Testes
```bash
npm ci
npm run dev      # Servidor local Vite
npm run lint     # Verificação estática (Oxlint)
npm run test     # Suíte automatizada (Vitest — 22 testes em 5 arquivos)
npm run build    # Build de produção
```

## Segurança, Privacidade e Limitações
- **Implementado:** autenticação client-side exclusivamente demonstrativa (Opção A — seleção explícita de perfis fictícios); nenhuma senha é persistida em `@finances:registered_users`, `@finances:current_user` ou `@finances:remembered_credentials`; migração por allowlist e logout persistente entre recarregamentos.
- **Documentação técnica:** [SECURITY.md](SECURITY.md), [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md), [docs/PRIVACY.md](docs/PRIVACY.md) e [DESIGN.md](DESIGN.md).
- **Limitações / Produção:** não é um sistema financeiro de produção nem possui conformidade LGPD validada para dados reais. Para uso real, seria necessário backend dedicado com autenticação server-side, banco relacional isolado por usuário e gestão de segredos.
- Consulte [SECURITY.md](SECURITY.md) e [DESIGN.md](DESIGN.md).

## Autor
**Elias Ribeiro dos Reis** — [GitHub](https://github.com/5734Elias) · [LinkedIn](https://www.linkedin.com/in/elias-ribeiro-dos-reis-3b289a43) · [Portfólio](https://frontend-three-khaki-46.vercel.app/)
