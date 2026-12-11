# Estante

Catálogo de livros feito para a atividade de desenvolvimento web com dois bancos de dados. Dá para cadastrar livros, pesquisar, favoritar e escrever resenhas.

- Site publicado:(https://filiperubs.infinityfree.me/?i=1)
- Vídeo de apresentação: 

## O que dá para fazer

- Criar conta e entrar no sistema (Firebase Authentication)
- Cadastrar, editar e excluir livros
- Ver a lista de livros e pesquisar por título ou autor
- Filtrar por categoria
- Favoritar livros e ver só os favoritos
- Escrever e apagar resenhas dos livros

## Por que dois bancos

Separei os dados pelo tipo de coisa que cada um guarda.

**Firebase** fica com tudo que é ligado ao usuário: as contas (Authentication) e os favoritos e resenhas (Firestore). Escolhi assim porque o login já vem pronto e o Firestore é acessado direto pelo JavaScript, com regras de segurança por usuário.

**SQLite com PDO** fica com o catálogo de livros, que são dados mais estruturados. Tem duas tabelas, `categorias` e `livros`, ligadas por chave estrangeira. Como a busca usa JOIN e LIKE e os dados precisam ser validados antes de salvar, fez mais sentido deixar isso no servidor, em PHP.

## Como as partes conversam

Para o catálogo, o caminho é este:

1. O JavaScript (`js/api.js`) manda uma requisição com `fetch()`.
2. O PHP (`api/livros.php`) valida os dados.
3. A classe `LivroRepository` executa o SQL com PDO e prepared statements.
4. O PHP devolve um JSON e o JavaScript atualiza a tela sem recarregar a página.

Para login, favoritos e resenhas o PHP não participa. O `js/firebase-service.js` fala direto com o Firebase.

## Estrutura

```
index.html
css/style.css
js/
  firebase-config.js    configuração do projeto Firebase
  firebase-service.js   login, favoritos e resenhas
  api.js                requisições AJAX para o PHP
  app.js                lógica da interface
api/
  livros.php            endpoints do catálogo
  categorias.php        lista de categorias
  config/database.php   conexão PDO e criação das tabelas
  src/LivroRepository.php
data/                   onde o arquivo SQLite é criado
database/schema.sql     esquema das tabelas
firestore.rules         regras do Firestore
```

## Como rodar

1. Crie um projeto no Firebase, registre um app web e cole a configuração em `js/firebase-config.js` (só o objeto `firebaseConfig`, com `export`).
2. Em Authentication, ative o login por e-mail e senha.
3. Crie o banco no Firestore e cole o conteúdo de `firestore.rules` na aba Regras.
4. Coloque a pasta no `htdocs` do XAMPP, ligue o Apache e abra `http://localhost/estante`.

O banco SQLite e as tabelas são criados sozinhos na primeira requisição. Se a hospedagem não aceitar SQLite, dá para trocar para MySQL em `api/config/database.php`.

Para publicar, o domínio do site precisa estar na lista de domínios autorizados do Firebase Authentication.

## Limitações

Os arquivos PHP não conferem o token do Firebase, então a proteção de login vale só para a interface. Num projeto de verdade o servidor deveria verificar o token em cada requisição. Também não apaguei as resenhas e favoritos de um livro quando ele é excluído do catálogo.
