<?php
declare(strict_types=1);
require_once __DIR__ . '/config/database.php';
require_once __DIR__ . '/src/LivroRepository.php';

header('Content-Type: application/json; charset=utf-8');

function responder(bool $ok, mixed $dados = null, ?string $erro = null, int $status = 200): never
{
    http_response_code($status);
    echo json_encode(['sucesso' => $ok, 'dados' => $dados, 'erro' => $erro], JSON_UNESCAPED_UNICODE);
    exit;
}

// Compatibilidade caso a hospedagem não tenha a extensão mbstring
if (!function_exists('mb_strlen')) {
    function mb_strlen(string $s): int { return preg_match_all('/./us', $s) ?: 0; }
}
if (!function_exists('mb_substr')) {
    function mb_substr(string $s, int $ini, ?int $tam = null): string {
        preg_match_all('/./us', $s, $m);
        return implode('', array_slice($m[0], $ini, $tam));
    }
}

/** Valida e normaliza os dados recebidos do JavaScript. */
function validar(array $in, LivroRepository $repo): array
{
    $titulo = trim((string) ($in['titulo'] ?? ''));
    $autor  = trim((string) ($in['autor'] ?? ''));
    $ano    = ($in['ano'] ?? '') === '' ? null : (int) $in['ano'];
    $cat    = (int) ($in['categoria_id'] ?? 0);

    if ($titulo === '' || mb_strlen($titulo) > 150) throw new InvalidArgumentException('Informe o título (até 150 caracteres).');
    if ($autor === '' || mb_strlen($autor) > 100)   throw new InvalidArgumentException('Informe o autor (até 100 caracteres).');
    if ($ano !== null && ($ano < 0 || $ano > (int) date('Y') + 1)) throw new InvalidArgumentException('Ano inválido.');
    if (!$repo->existeCategoria($cat))              throw new InvalidArgumentException('Escolha uma categoria válida.');

    return [
        'titulo' => $titulo, 'autor' => $autor, 'ano' => $ano,
        'sinopse' => mb_substr(trim((string) ($in['sinopse'] ?? '')), 0, 1000),
        'categoria_id' => $cat,
    ];
}

try {
    $repo   = new LivroRepository(getConnection());
    $acao   = $_GET['acao'] ?? 'listar';
    $metodo = $_SERVER['REQUEST_METHOD'];
    $entrada = json_decode(file_get_contents('php://input') ?: '[]', true) ?? [];
    $id = (int) ($_GET['id'] ?? 0);

    if ($acao === 'listar' && $metodo === 'GET') {
        responder(true, $repo->listar(trim($_GET['busca'] ?? ''), (int) ($_GET['categoria_id'] ?? 0)));
    }
    if ($metodo !== 'POST') {
        responder(false, null, 'Método não permitido.', 405);
    }

    switch ($acao) {
        case 'criar':
            $novo = $repo->criar(validar($entrada, $repo));
            responder(true, ['id' => $novo], null, 201);
        case 'atualizar':
            if ($id <= 0) responder(false, null, 'Livro inválido.', 400);
            $repo->atualizar($id, validar($entrada, $repo));
            responder(true, ['id' => $id]);
        case 'excluir':
            if ($id <= 0 || !$repo->excluir($id)) responder(false, null, 'Livro não encontrado.', 404);
            responder(true, ['id' => $id]);
        default:
            responder(false, null, 'Ação desconhecida.', 400);
    }
} catch (InvalidArgumentException $e) {
    responder(false, null, $e->getMessage(), 422);
} catch (Throwable $e) {
    error_log($e->getMessage());
    responder(false, null, 'Erro interno ao acessar o banco de dados.', 500);
}
