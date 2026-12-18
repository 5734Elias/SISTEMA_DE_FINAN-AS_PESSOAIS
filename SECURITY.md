# Política de Segurança e Privacidade — Sistema de Finanças Pessoais

## Natureza do Projeto (Importante)
Este repositório é uma **demonstração educacional / protótipo local client-side** (sem backend).
- **Não** utilize dados financeiros reais, senhas pessoais ou informações sensíveis.
- Toda a persistência ocorre exclusivamente no `localStorage` do navegador do usuário.
- A tela de login (`AuthContext`) é apenas uma simulação demonstrativa de fluxo de interface — **não** representa autenticação segura de produção nem possui conformidade LGPD validada para dados reais.

## Controles Efetivamente Implementados
- **Zero persistência de senhas no navegador:** `@finances:registered_users`, `@finances:current_user` e `@finances:remembered_credentials` armazenam apenas identificadores fictícios/e-mail, nunca senhas ou tokens.
- **Migração idempotente de registros legados:** `migrateLegacyAuthStorage` remove propriedades sensíveis (`password`, `pass`, `senha`, `token`) de chaves antigas na inicialização sem usar `localStorage.clear()` e preservando transações, contas, orçamentos e investimentos.
- **Logout explícito persistente:** o encerramento de sessão grava `@finances:demo_logged_out` para evitar restauração automática da sessão demonstrativa após recarregamento da página.
- **Resiliência de armazenamento:** leitura/escrita protegidas contra JSON corrompido, schemas incompatíveis e indisponibilidade/cota de `localStorage`.

## Limitações e Riscos Residuais
- **Ausência de backend:** não há autenticação server-side, controle de acesso por recurso ou isolamento criptográfico entre usuários no mesmo navegador.
- **Dependências de produção (`npm audit --omit=dev`):** o gate de CI bloqueia vulnerabilidades `critical` (`0` encontradas). Foram registradas `2` vulnerabilidades `high` e `1` `moderate` em dependências transitivas (`react-router` / `source-map-js`), documentadas como risco residual até atualização planejada de `react-router-dom`.

## Requisitos para Eventual Uso em Produção
- Backend dedicado com autenticação server-side, sessões em cookies `HttpOnly` + `Secure` + `SameSite`, validação no servidor, banco relacional com isolamento por usuário, gestão de segredos e avaliação formal de conformidade LGPD.
