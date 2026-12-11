<?php
declare(strict_types=1);

/**
 * Conexão com o segundo banco de dados via PDO.
 * Padrão: SQLite (arquivo em /data, criado automaticamente).
 * Para usar MySQL (ex.: InfinityFree), troque DB_DRIVER para 'mysql' e preencha os dados abaixo.
 */
const DB_DRIVER = 'sqlite';

const MYSQL_HOST = 'sqlXXX.infinityfree.com';
const MYSQL_BASE = 'if0_XXXXXXXX_estante';
const MYSQL_USER = 'if0_XXXXXXXX';
const MYSQL_PASS = 'SUA_SENHA';

function getConnection(): PDO
{
    static $pdo = null;
    if ($pdo instanceof PDO) {
        return $pdo;
    }

    $opcoes = [
        PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        PDO::ATTR_EMULATE_PREPARES   => false,
    ];

    if (DB_DRIVER === 'mysql') {
        $pdo = new PDO('mysql:host=' . MYSQL_HOST . ';dbname=' . MYSQL_BASE . ';charset=utf8mb4', MYSQL_USER, MYSQL_PASS, $opcoes);
    } else {
        $dir = __DIR__ . '/../../data';
        if (!is_dir($dir)) {
            mkdir($dir, 0755, true);
        }
        $pdo = new PDO('sqlite:' . $dir . '/estante.sqlite', null, null, $opcoes);
        $pdo->exec('PRAGMA foreign_keys = ON');
    }

    criarEstrutura($pdo);
    return $pdo;
}

function criarEstrutura(PDO $pdo): void
{
    $mysql = DB_DRIVER === 'mysql';
    $pk    = $mysql ? 'INT AUTO_INCREMENT PRIMARY KEY' : 'INTEGER PRIMARY KEY AUTOINCREMENT';
    $extra = $mysql ? ' ENGINE=InnoDB DEFAULT CHARSET=utf8mb4' : '';

    $pdo->exec("CREATE TABLE IF NOT EXISTS categorias (
        id $pk,
        nome VARCHAR(60) NOT NULL UNIQUE
    )$extra");

    $pdo->exec("CREATE TABLE IF NOT EXISTS livros (
        id $pk,
        titulo VARCHAR(150) NOT NULL,
        autor VARCHAR(100) NOT NULL,
        ano INT NULL,
        sinopse TEXT NULL,
        categoria_id INT NOT NULL,
        criado_em TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (categoria_id) REFERENCES categorias(id)
    )$extra");

    if ((int) $pdo->query('SELECT COUNT(*) FROM categorias')->fetchColumn() === 0) {
        $ins = $pdo->prepare('INSERT INTO categorias (nome) VALUES (?)');
        foreach (['Romance', 'Ficção científica', 'Fantasia', 'Técnico', 'Biografia', 'História', 'Outros'] as $nome) {
            $ins->execute([$nome]);
        }
    }
}
