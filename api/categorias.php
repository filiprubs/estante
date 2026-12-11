<?php
declare(strict_types=1);
require_once __DIR__ . '/config/database.php';
require_once __DIR__ . '/src/LivroRepository.php';

header('Content-Type: application/json; charset=utf-8');
try {
    $repo = new LivroRepository(getConnection());
    echo json_encode(['sucesso' => true, 'dados' => $repo->categorias()], JSON_UNESCAPED_UNICODE);
} catch (Throwable $e) {
    http_response_code(500);
    echo json_encode(['sucesso' => false, 'erro' => 'Erro ao acessar o banco de dados.']);
}
