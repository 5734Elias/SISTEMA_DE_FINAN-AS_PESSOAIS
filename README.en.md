<p align="right">
  <a href="README.md">Português</a> | <strong>English</strong>
</p>

# Personal Finance System (Local Demo)

> Feature-based front-end web application built with **React 19**, **Vite**, and **Sass** for organizing and visualizing personal finances.

> **Important notice:** this project is an **educational demonstration / local client-side prototype** (data stored strictly in browser `localStorage`). Do not enter real financial data or personal passwords.

---

## Implemented Features
- **Dashboard:** summary cards and consolidated overview.
- **Transactions (`useTransactions`):** income and expense tracking with local persistence.
- **Accounts & Cards (`useAccounts`):** demo management of accounts and invoices.
- **Budgets (`useBudgets`):** category budget tracking.
- **Investments (`useInvestments`):** demo asset tracking.
- **Theme Switcher (`ThemeContext`)** and **Demo Auth Flow (`AuthContext`)** using a fictitious user (`demo@example.com`).

## Tech Stack
- **Frontend:** React `19.2.8`, Vite `8.3.0`, JavaScript (ES6+), React Router `7.18.3`, Sass (`SCSS`)
- **Quality & Testing:** Vitest `4.1.11`, Testing Library (`@testing-library/react`), `jsdom`, Oxlint, Prettier
- **CI:** GitHub Actions (`.github/workflows/ci.yml`)

## Local Setup & Tests
```bash
npm ci
npm run dev      # Local Vite dev server
npm run lint     # Static check (Oxlint)
npm run test     # Automated test suite (Vitest — 13 tests)
npm run build    # Production bundle build
```

## Security & Limitations
- Client-side auth is strictly demonstrative; no passwords are stored in session or "remember email" storage.
- Production financial usage would require a dedicated backend with server-side authentication, per-user database isolation, and LGPD compliance. See [SECURITY.md](SECURITY.md).

## Author
**Elias Ribeiro dos Reis** — [GitHub](https://github.com/5734Elias) · [LinkedIn](https://www.linkedin.com/in/elias-ribeiro-dos-reis-3b289a43) · [Portfolio](https://frontend-three-khaki-46.vercel.app/)
