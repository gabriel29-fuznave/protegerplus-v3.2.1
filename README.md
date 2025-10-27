# Proteger v3.2 🚀

## Como rodar o sistema

1. Descompacte o arquivo: protegerplus-v3.2/
2. No terminal, dentro da pasta: docker compose up --build
3. Acesse:
   - Frontend → http://localhost:3000 (registre um usuário e faça login)
   - Backend API → http://localhost:9000

## Tecnologias
- Node.js 20 (Alpine)
- PostgreSQL 17
- Docker Compose 2+

## Estrutura
- backend/ → API Node.js com autenticação JWT e segurança
- frontend/ → React com login e dashboard
- .env → Variáveis (adicione ao .gitignore!)

## Segurança
- Segredos fortes obrigatórios. Teste login e rotas protegidas.