# Estante — catálogo de livros com dois bancos de dados

Aplicação web com **Firebase (cliente)** + **PHP/PDO (servidor)** + **AJAX (fetch)**.

## Requisitos funcionais
| Código | Funcionalidade | Tecnologia |
|---|---|---|
| RF01 | Cadastro de livros | JS → fetch → PHP → PDO |
| RF02 | Consulta/listagem de livros | JS → fetch → PHP → PDO |
| RF03 | Edição e exclusão de livros | JS → fetch → PHP → PDO |
| RF04 | Autenticação (login/cadastro) | Firebase Authentication |
| RF05 | Pesquisa por título/autor e filtro por categoria | fetch → PHP (LIKE) |
| RF06 | Favoritos e resenhas por usuário | Firebase Firestore |

## Divisão dos bancos de dados
**Firebase** guarda dados do *usuário*: contas (Authentication), favoritos e resenhas (Firestore). São dados ligados a quem está logado, que se beneficiam de login pronto, regras de segurança e acesso direto do navegador.

**SQLite/MySQL via PDO** guarda o *catálogo*: tabelas `categorias` e `livros` (relacionadas por chave estrangeira). São dados estruturados que pedem consultas relacionais (JOIN, LIKE, filtros) e validação no servidor.

**Fluxo:** interface (HTML/CSS/JS) → `fetch()` em `js/api.js` → `api/livros.php` (valida) → `LivroRepository` (PDO) → banco → JSON → JS atualiza a tela sem recarregar. Já o Firebase é chamado direto pelo `js/firebase-service.js`, sem passar pelo PHP.

## Estrutura
```
index.html
css/style.css
js/  firebase-config.js · firebase-service.js · api.js · app.js
api/ livros.php · categorias.php · config/database.php · src/LivroRepository.php
data/ (SQLite gerado automaticamente)
database/schema.sql · firestore.rules
```

## Como configurar
1. **Firebase:** crie um projeto em console.firebase.google.com → adicione um app Web → copie o `firebaseConfig` para `js/firebase-config.js`.
2. Em *Authentication → Método de login*, ative **E-mail/senha**.
3. Em *Firestore Database*, crie o banco e cole o conteúdo de `firestore.rules` na aba Regras.
4. Em *Authentication → Configurações → Domínios autorizados*, adicione o domínio da hospedagem.
5. **Rodar local:** na pasta do projeto, `php -S localhost:8000` e abra http://localhost:8000 (precisa de PHP com `pdo_sqlite`).

## Publicar no InfinityFree
- Envie todos os arquivos para `htdocs/` (File Manager ou FTP).
- Se o SQLite não funcionar, crie um banco MySQL no painel, ajuste `DB_DRIVER` e as credenciais em `api/config/database.php`. As tabelas são criadas sozinhas.

## Limitação conhecida
Os endpoints PHP não validam o token do Firebase; a proteção de login existe só na interface. Para um sistema real, o PHP deveria verificar o ID token em cada requisição.
