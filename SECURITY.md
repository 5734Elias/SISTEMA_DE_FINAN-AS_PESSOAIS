# Política de Segurança e Privacidade — Sistema de Finanças Pessoais

## Natureza do Projeto (Importante)
Este repositório é uma **demonstração educacional / protótipo local client-side** (sem backend).
- **Não** utilize dados financeiros reais, senhas pessoais ou informações sensíveis.
- Toda a persistência ocorre exclusivamente no `localStorage` do navegador do usuário.
- A tela de login (`AuthContext` / `AuthPage`) opera no **modo demonstrativo com seleção explícita de perfis fictícios (Opção A)** — **não** representa autenticação segura de produção nem possui conformidade LGPD validada para dados reais.

## Controles Efetivamente Implementados
- **Zero persistência de senhas no navegador:** `@finances:registered_users`, `@finances:current_user` e `@finances:remembered_credentials` passam por allowlist estrita (`authStorage.js`), armazenando apenas identificadores fictícios/e-mail.
- **Migração idempotente de registros legados:** `migrateLegacyAuthStorage` remove propriedades sensíveis (`password`, `pass`, `senha`, `token`) e chaves desconhecidas, deduplica registros, garante a disponibilidade de `demo@example.com`, nunca usa `localStorage.clear()` e preserva transações, contas, orçamentos, investimentos e tema.
- **Logout explícito persistente:** o encerramento de sessão grava `@finances:demo_logged_out` para evitar restauração automática da sessão demonstrativa após recarregamento da página ou remontagem do `AuthProvider`.
- **Resiliência de armazenamento:** falhas de leitura, escrita e remoção no `localStorage`, além de JSON corrompido ou schemas incompatíveis, são tratadas sem quebrar a aplicação.
- **Dependências auditadas:** `npm audit` e `npm audit --omit=dev` com `0` vulnerabilidades conhecidas após atualizações compatíveis.

## Limitações e Riscos Residuais
- **Ausência de backend:** não há autenticação server-side, controle de acesso por recurso ou isolamento criptográfico entre usuários no mesmo navegador.

## Requisitos para Eventual Uso em Produção
- Backend dedicado com autenticação server-side, sessões em cookies `HttpOnly` + `Secure` + `SameSite`, validação no servidor, banco relacional com isolamento por usuário, gestão de segredos e avaliação formal de conformidade LGPD.
