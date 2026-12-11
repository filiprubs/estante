import * as fb from "./firebase-service.js";
import * as api from "./api.js";

const $ = (s) => document.querySelector(s);
const estado = { user: null, livros: [], categorias: [], favoritos: new Set(), livroResenha: null };
const CORES = ["#0F6E6E", "#B5651D", "#6B3FA0", "#2F6FDE", "#A3304F", "#5E7D1F", "#C07F00", "#3B4A5A"];

/* ---------- utilidades ---------- */
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, c =>
  ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

let tToast;
function aviso(msg, erro = false) {
  const t = $("#toast");
  t.textContent = msg; t.className = "toast" + (erro ? " erro" : ""); t.hidden = false;
  clearTimeout(tToast); tToast = setTimeout(() => (t.hidden = true), 3000);
}

function erroFirebase(e) {
  const m = {
    "auth/invalid-credential": "E-mail ou senha incorretos.",
    "auth/invalid-email": "E-mail inválido.",
    "auth/email-already-in-use": "Este e-mail já está cadastrado.",
    "auth/weak-password": "A senha precisa ter ao menos 6 caracteres.",
    "auth/missing-password": "Informe a senha."
  };
  return m[e.code] || "Não foi possível concluir. Verifique a configuração do Firebase.";
}

/* ---------- autenticação (Firebase, no cliente) ---------- */
fb.observarLogin(async (user) => {
  estado.user = user;
  $("#tela-auth").hidden = !!user;
  $("#tela-app").hidden = !user;
  if (user) {
    $("#usuario-email").textContent = user.email;
    await iniciarApp();
  }
});

async function autenticar(criar) {
  const email = $("#auth-email").value.trim();
  const senha = $("#auth-senha").value;
  const erro = $("#auth-erro");
  erro.hidden = true;
  try {
    await (criar ? fb.criarConta(email, senha) : fb.entrar(email, senha));
  } catch (e) {
    erro.textContent = erroFirebase(e); erro.hidden = false;
  }
}
$("#form-auth").addEventListener("submit", (e) => { e.preventDefault(); autenticar(false); });
$("#btn-criar-conta").addEventListener("click", () => autenticar(true));
$("#btn-sair").addEventListener("click", () => fb.sair());

/* ---------- carga inicial ---------- */
async function iniciarApp() {
  try {
    estado.categorias = await api.listarCategorias();         // AJAX -> PHP -> PDO
    estado.favoritos = await fb.listarFavoritos(estado.user.uid); // Firestore direto
    preencherCategorias();
    await carregarLivros();
  } catch (e) { aviso(e.message, true); }
}

function preencherCategorias() {
  const opcoes = estado.categorias.map(c => `<option value="${c.id}">${esc(c.nome)}</option>`).join("");
  $("#filtro-categoria").innerHTML = `<option value="0">Todas as categorias</option>${opcoes}`;
  $("#livro-categoria").innerHTML = opcoes;
}

/* ---------- consulta e filtros (RF02 / RF05) ---------- */
async function carregarLivros() {
  try {
    estado.livros = await api.listarLivros($("#busca").value.trim(), Number($("#filtro-categoria").value));
    renderizar();
  } catch (e) { aviso(e.message, true); }
}

function renderizar() {
  const soFav = $("#filtro-favoritos").checked;
  const lista = estado.livros.filter(l => !soFav || estado.favoritos.has(l.id));
  $("#contador").textContent = `${lista.length} ${lista.length === 1 ? "livro encontrado" : "livros encontrados"}`;

  if (!lista.length) {
    $("#lista").innerHTML = `<p class="vazio">Nenhum livro por aqui. Cadastre o primeiro ou mude os filtros.</p>`;
    return;
  }
  $("#lista").innerHTML = lista.map(l => {
    const fav = estado.favoritos.has(l.id);
    const cor = CORES[(l.categoria_id || 0) % CORES.length];
    return `
    <article class="livro" style="--lombada:${cor}" data-id="${l.id}">
      <span class="tag">${esc(l.categoria || "Sem categoria")}</span>
      <h3>${esc(l.titulo)}</h3>
      <p class="autor">${esc(l.autor)}${l.ano ? ", " + esc(l.ano) : ""}</p>
      <p class="sinopse">${esc(l.sinopse || "Sem sinopse.")}</p>
      <div class="acoes">
        <button class="btn mini fav" data-acao="fav" aria-pressed="${fav}">${fav ? "Favorito" : "Favoritar"}</button>
        <button class="btn mini" data-acao="resenhas">Resenhas</button>
        <button class="btn mini" data-acao="editar">Editar</button>
        <button class="btn mini perigo" data-acao="excluir">Excluir</button>
      </div>
    </article>`;
  }).join("");
}

let tBusca;
$("#busca").addEventListener("input", () => { clearTimeout(tBusca); tBusca = setTimeout(carregarLivros, 300); });
$("#filtro-categoria").addEventListener("change", carregarLivros);
$("#filtro-favoritos").addEventListener("change", renderizar);

/* ---------- ações nos cards ---------- */
$("#lista").addEventListener("click", async (e) => {
  const btn = e.target.closest("button[data-acao]");
  if (!btn) return;
  const id = Number(btn.closest(".livro").dataset.id);
  const livro = estado.livros.find(l => l.id === id);

  if (btn.dataset.acao === "fav") {
    const ativar = !estado.favoritos.has(id);
    try {
      await fb.alternarFavorito(estado.user.uid, id, ativar);
      ativar ? estado.favoritos.add(id) : estado.favoritos.delete(id);
      renderizar();
    } catch { aviso("Não foi possível atualizar o favorito.", true); }
  }
  if (btn.dataset.acao === "editar") abrirFormulario(livro);
  if (btn.dataset.acao === "resenhas") abrirResenhas(livro);
  if (btn.dataset.acao === "excluir") {
    if (!confirm(`Excluir "${livro.titulo}"?`)) return;
    try {
      await api.excluirLivro(id);
      aviso("Livro excluído.");
      await carregarLivros();
    } catch (err) { aviso(err.message, true); }
  }
});

/* ---------- cadastro e edição (RF01 / RF03) ---------- */
function abrirFormulario(livro = null) {
  $("#dlg-livro-titulo").textContent = livro ? "Editar livro" : "Cadastrar livro";
  $("#livro-id").value = livro?.id ?? "";
  $("#livro-titulo").value = livro?.titulo ?? "";
  $("#livro-autor").value = livro?.autor ?? "";
  $("#livro-ano").value = livro?.ano ?? "";
  $("#livro-sinopse").value = livro?.sinopse ?? "";
  if (livro?.categoria_id) $("#livro-categoria").value = livro.categoria_id;
  $("#livro-erro").hidden = true;
  $("#dlg-livro").showModal();
}
$("#btn-novo").addEventListener("click", () => abrirFormulario());
$("#btn-cancelar-livro").addEventListener("click", () => $("#dlg-livro").close());

$("#form-livro").addEventListener("submit", async (e) => {
  e.preventDefault();
  const id = $("#livro-id").value;
  const dados = {
    titulo: $("#livro-titulo").value.trim(),
    autor: $("#livro-autor").value.trim(),
    ano: $("#livro-ano").value,
    categoria_id: Number($("#livro-categoria").value),
    sinopse: $("#livro-sinopse").value.trim()
  };
  try {
    if (id) await api.atualizarLivro(id, dados); else await api.criarLivro(dados);
    $("#dlg-livro").close();
    aviso(id ? "Livro atualizado." : "Livro cadastrado.");
    await carregarLivros();
  } catch (err) {
    $("#livro-erro").textContent = err.message; $("#livro-erro").hidden = false;
  }
});

/* ---------- resenhas (Firestore) ---------- */
async function abrirResenhas(livro) {
  estado.livroResenha = livro;
  $("#resenha-titulo").textContent = `Resenhas de ${livro.titulo}`;
  $("#resenha-texto").value = "";
  $("#dlg-resenhas").showModal();
  await carregarResenhas();
}

async function carregarResenhas() {
  const box = $("#resenha-lista");
  box.innerHTML = "<p>Carregando...</p>";
  try {
    const itens = await fb.listarResenhas(estado.livroResenha.id);
    box.innerHTML = itens.length ? itens.map(r => `
      <div class="resenha">
        <small>${esc(r.email)} · nota ${esc(r.nota)}/5</small>
        ${esc(r.texto)}
        ${r.uid === estado.user.uid ? `<br><button class="btn mini perigo" data-del="${esc(r.id)}">Apagar</button>` : ""}
      </div>`).join("") : "<p>Ainda não há resenhas. Seja o primeiro a escrever.</p>";
  } catch { box.innerHTML = "<p>Não foi possível carregar as resenhas.</p>"; }
}

$("#resenha-lista").addEventListener("click", async (e) => {
  const id = e.target.dataset.del;
  if (!id) return;
  try { await fb.excluirResenha(id); await carregarResenhas(); }
  catch { aviso("Não foi possível apagar.", true); }
});

$("#form-resenha").addEventListener("submit", async (e) => {
  e.preventDefault();
  const texto = $("#resenha-texto").value.trim();
  if (!texto) return;
  try {
    await fb.publicarResenha(estado.user.uid, estado.user.email, estado.livroResenha.id, $("#resenha-nota").value, texto);
    $("#resenha-texto").value = "";
    aviso("Resenha publicada.");
    await carregarResenhas();
  } catch { aviso("Não foi possível publicar a resenha.", true); }
});
$("#btn-fechar-resenhas").addEventListener("click", () => $("#dlg-resenhas").close());
