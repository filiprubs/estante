// Camada AJAX: toda comunicação com o PHP passa por aqui usando fetch().
async function requisitar(url, { metodo = "GET", corpo } = {}) {
  const resposta = await fetch(url, {
    method: metodo,
    headers: corpo ? { "Content-Type": "application/json" } : {},
    body: corpo ? JSON.stringify(corpo) : undefined
  });
  let json;
  try { json = await resposta.json(); }
  catch { throw new Error("Resposta inválida do servidor."); }
  if (!json.sucesso) throw new Error(json.erro || "Erro no servidor.");
  return json.dados;
}

export const listarCategorias = () => requisitar("api/categorias.php");

export const listarLivros = (busca = "", categoriaId = 0) => {
  const qs = new URLSearchParams({ acao: "listar", busca, categoria_id: categoriaId });
  return requisitar(`api/livros.php?${qs}`);
};

export const criarLivro = (dados) =>
  requisitar("api/livros.php?acao=criar", { metodo: "POST", corpo: dados });

export const atualizarLivro = (id, dados) =>
  requisitar(`api/livros.php?acao=atualizar&id=${id}`, { metodo: "POST", corpo: dados });

export const excluirLivro = (id) =>
  requisitar(`api/livros.php?acao=excluir&id=${id}`, { metodo: "POST" });
