# Privacidade e Tratamento de Dados — Sistema de Finanças Pessoais

## Escopo e Natureza
Esta aplicação é um **protótipo educacional / demonstração local** que opera 100% no navegador (`localStorage`). **Não** deve ser utilizada para armazenar dados financeiros reais, documentos ou senhas pessoais.

## Inventário de Chaves `localStorage`
| Chave | Finalidade | Dados Armazenados |
| :--- | :--- | :--- |
| `@finances:registered_users` | Lista de perfis demonstrativos | Allowlist estrita: `{ id, name, email, isDemo }` |
| `@finances:current_user` | Sessão demonstrativa ativa | `{ id, name, email }` |
| `@finances:remembered_credentials` | E-mail lembrado opcionalmente | `{ email, remember }` (nunca armazena senha) |
| `@finances:demo_logged_out` | Controle de logout explícito | `'true'` quando desconectado |
| `@finances:transactions`, `accounts`, `cards`, `budgets`, `goals`, `investments` | Dados financeiros fictícios | Registros locais de demonstração |
| `@finances:theme` | Preferência visual | `'light'` ou `'dark'` |

## Controles de Privacidade Implementados
- **Zero armazenamento de senhas ou tokens:** `migrateLegacyAuthStorage` remove propriedades legadas (`password`, `pass`, `senha`, `token`) e quaisquer chaves fora da allowlist.
- **Preservação de dados na migração:** nunca executa `localStorage.clear()`.
- **Sem telemetria externa:** não envia dados de usuário para servidores de terceiros.

## Limitações (Não-Conformidade para Produção)
- Como os dados residem no `localStorage` do navegador, não há criptografia em repouso nem isolamento multiusuário real.
- Este protótipo **não** possui avaliação formal ou controles completos de conformidade LGPD para dados pessoais reais em produção.
