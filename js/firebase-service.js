// Tudo que usa Firebase fica aqui, executado direto no navegador (sem PHP no meio).
// Serviços usados: Authentication (e-mail/senha) e Cloud Firestore (favoritos e resenhas).
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import {
  getAuth, onAuthStateChanged, createUserWithEmailAndPassword,
  signInWithEmailAndPassword, signOut
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import {
  getFirestore, doc, setDoc, deleteDoc, addDoc, collection,
  query, where, getDocs, serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { firebaseConfig } from "./firebase-config.js";

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

/* ---------- Autenticação (RF04) ---------- */
export const observarLogin = (cb) => onAuthStateChanged(auth, cb);
export const entrar = (email, senha) => signInWithEmailAndPassword(auth, email, senha);
export const criarConta = (email, senha) => createUserWithEmailAndPassword(auth, email, senha);
export const sair = () => signOut(auth);

/* ---------- Favoritos (Firestore) ---------- */
// Documento "favoritos/{uid}_{livroId}" guarda que este usuário favoritou aquele livro.
export async function listarFavoritos(uid) {
  const q = query(collection(db, "favoritos"), where("uid", "==", uid));
  const snap = await getDocs(q);
  return new Set(snap.docs.map(d => Number(d.data().livroId)));
}

export async function alternarFavorito(uid, livroId, ativo) {
  const ref = doc(db, "favoritos", `${uid}_${livroId}`);
  if (ativo) await setDoc(ref, { uid, livroId, criadoEm: serverTimestamp() });
  else await deleteDoc(ref);
}

/* ---------- Resenhas (Firestore) ---------- */
export async function listarResenhas(livroId) {
  const q = query(collection(db, "resenhas"), where("livroId", "==", livroId));
  const snap = await getDocs(q);
  return snap.docs
    .map(d => ({ id: d.id, ...d.data() }))
    .sort((a, b) => (b.criadoEm?.seconds ?? 0) - (a.criadoEm?.seconds ?? 0));
}

export const publicarResenha = (uid, email, livroId, nota, texto) =>
  addDoc(collection(db, "resenhas"), {
    uid, email, livroId, nota: Number(nota), texto, criadoEm: serverTimestamp()
  });

export const excluirResenha = (id) => deleteDoc(doc(db, "resenhas", id));
