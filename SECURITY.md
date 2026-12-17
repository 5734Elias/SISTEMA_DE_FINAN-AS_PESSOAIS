# Política de Segurança e Privacidade — Sistema de Finanças Pessoais

## Natureza do Projeto (Importante)
Este repositório é uma **demonstração educacional / protótipo local client-side** (sem backend).
- **Não** utilize dados financeiros reais, senhas pessoais ou informações sensíveis.
- Toda a persistência ocorre exclusivamente no `localStorage` do navegador do usuário.
- A tela de login (`AuthContext`) é apenas uma simulação demonstrativa de fluxo de interface — **não** representa autenticação segura de produção.

## Controles Aplicados
- Nenhuma senha é armazenada na sessão (`@finances:current_user`) ou em "lembrar e-mail" (`@finances:remembered_credentials`).
- Dados padrão utilizam identidade exclusivamente fictícia (`demo@example.com`).
- Leitura de `localStorage` protegida contra JSON corrompido.
