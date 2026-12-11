<?php
declare(strict_types=1);

/** Camada de acesso a dados: todo SQL do projeto fica aqui (PDO + prepared statements). */
class LivroRepository
{
    public function __construct(private PDO $pdo) {}

    public function categorias(): array
    {
        return $this->pdo->query('SELECT id, nome FROM categorias ORDER BY nome')->fetchAll();
    }

    public function listar(string $busca = '', int $categoriaId = 0): array
    {
        $sql = 'SELECT l.id, l.titulo, l.autor, l.ano, l.sinopse, l.categoria_id, c.nome AS categoria
                FROM livros l JOIN categorias c ON c.id = l.categoria_id WHERE 1=1';
        $params = [];
        if ($busca !== '') {
            $sql .= ' AND (l.titulo LIKE :b1 OR l.autor LIKE :b2)';
            $params[':b1'] = $params[':b2'] = '%' . $busca . '%';
        }
        if ($categoriaId > 0) {
            $sql .= ' AND l.categoria_id = :cat';
            $params[':cat'] = $categoriaId;
        }
        $sql .= ' ORDER BY l.titulo';
        $st = $this->pdo->prepare($sql);
        $st->execute($params);
        return $st->fetchAll();
    }

    public function existeCategoria(int $id): bool
    {
        $st = $this->pdo->prepare('SELECT 1 FROM categorias WHERE id = ?');
        $st->execute([$id]);
        return (bool) $st->fetchColumn();
    }

    public function criar(array $d): int
    {
        $st = $this->pdo->prepare('INSERT INTO livros (titulo, autor, ano, sinopse, categoria_id)
                                   VALUES (:titulo, :autor, :ano, :sinopse, :categoria_id)');
        $st->execute($d);
        return (int) $this->pdo->lastInsertId();
    }

    public function atualizar(int $id, array $d): bool
    {
        $st = $this->pdo->prepare('UPDATE livros SET titulo=:titulo, autor=:autor, ano=:ano,
                                   sinopse=:sinopse, categoria_id=:categoria_id WHERE id=:id');
        $st->execute($d + ['id' => $id]);
        return $st->rowCount() > 0;
    }

    public function excluir(int $id): bool
    {
        $st = $this->pdo->prepare('DELETE FROM livros WHERE id = ?');
        $st->execute([$id]);
        return $st->rowCount() > 0;
    }
}
