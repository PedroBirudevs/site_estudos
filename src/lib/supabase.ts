import "server-only";
import { createClient, type SupabaseClient, type User } from "@supabase/supabase-js";
import { cache } from "react";

export const BUCKET = "materiais";

export type Subject = {
  id: string;
  name: string;
  description: string | null;
  created_at: string;
};

export type Material = {
  id: string;
  // Matéria própria (subject_id) ou matéria do catálogo (materia_id); nunca as duas.
  subject_id: string | null;
  materia_id: string | null;
  file_name: string;
  storage_path: string;
  mime_type: string;
  size_bytes: number;
  created_at: string;
};

export type Summary = {
  subject_id: string;
  content: string;
  material_count: number;
  updated_at: string;
};

let admin: SupabaseClient | null = null;

// Cliente com a service role key (só no servidor): banco e arquivos.
function cliente() {
  if (!admin) {
    const url = process.env.SUPABASE_URL;
    const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!url || !key) {
      throw new Error("Defina SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY no .env.local");
    }
    admin = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
  }
  return admin;
}

// Arquivos do bucket privado.
export function arquivos() {
  return cliente().storage.from(BUCKET);
}

// Site sem login, de uma pessoa só: tudo é gravado no nome do dono.
// O dono é DONO_USER_ID (Supabase > Authentication > Users) ou, se não estiver definido,
// a conta mais antiga do projeto. As consultas continuam filtrando por userId.
let dono: User | null = null;

async function buscarDono(db: SupabaseClient) {
  const id = process.env.DONO_USER_ID;
  if (id) {
    const { data, error } = await db.auth.admin.getUserById(id);
    if (error || !data.user) throw new Error("DONO_USER_ID não encontrado no Supabase.");
    return data.user;
  }
  const { data, error } = await db.auth.admin.listUsers({ page: 1, perPage: 1000 });
  if (error) throw error;
  const maisAntigo = [...data.users].sort((a, b) => a.created_at.localeCompare(b.created_at))[0];
  if (!maisAntigo) {
    throw new Error("Nenhuma conta no Supabase. Crie um usuário em Authentication > Users ou defina DONO_USER_ID.");
  }
  return maisAntigo;
}

export const sessao = cache(async () => {
  const db = cliente();
  if (!dono) dono = await buscarDono(db);
  return { db, userId: dono.id, user: dono };
});

export async function getSubject(id: string) {
  const { db, userId } = await sessao();
  const { data, error } = await db.from("subjects").select("*").eq("id", id).eq("user_id", userId).maybeSingle();
  if (error) throw error;
  return data as Subject | null;
}

export async function listMaterials(subjectId: string) {
  const { db, userId } = await sessao();
  const { data, error } = await db
    .from("materials")
    .select("*")
    .eq("subject_id", subjectId)
    .eq("user_id", userId)
    .order("created_at", { ascending: true });
  if (error) throw error;
  return (data ?? []) as Material[];
}
