import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { ArrowLeft, Camera, LogOut, LockKeyhole, UserRound } from "lucide-react";
import { getMe, setLanguage } from "@/lib/app.functions";
import { supabase } from "@/integrations/supabase/client";
import { useI18n } from "@/lib/i18n";
import { LanguageSelect } from "@/components/LanguageSelect";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export const Route = createFileRoute("/_authenticated/settings")({
  head: () => ({
    meta: [
      { title: "Configurações da conta — Chequetto" },
      { name: "description", content: "Gerencie as configurações da sua conta Chequetto." },
    ],
  }),
  component: SettingsPage,
});

function SettingsPage() {
  const { t } = useI18n();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const me = useQuery({ queryKey: ["me"], queryFn: useServerFn(getMe) });
  const saveLang = useServerFn(setLanguage);
  const [name, setName] = useState("");
  const [photo, setPhoto] = useState("");
  const [password, setPassword] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (me.data?.profile) setName(me.data.profile.full_name ?? "");
    let active = true;
    supabase.auth.getUser().then(({ data }) => {
      if (active) setPhoto(typeof data.user?.user_metadata?.avatar_url === "string" ? data.user.user_metadata.avatar_url : "");
    });
    return () => { active = false; };
  }, [me.data]);

  async function saveName() {
    setSaving(true);
    try {
      const { error } = await supabase.from("profiles").update({ full_name: name.trim() }).eq("id", (await supabase.auth.getUser()).data.user!.id);
      if (error) throw error;
      await supabase.auth.updateUser({ data: { full_name: name.trim() } });
      await me.refetch();
      toast.success("Nome atualizado.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Não foi possível atualizar o nome.");
    } finally { setSaving(false); }
  }

  async function uploadPhoto(file?: File) {
    if (!file) return;
    if (!file.type.startsWith("image/")) { toast.error("Escolha uma imagem."); return; }
    if (file.size > 5 * 1024 * 1024) { toast.error("A imagem deve ter até 5 MB."); return; }
    setSaving(true);
    try {
      const { data: userData, error: userError } = await supabase.auth.getUser();
      if (userError || !userData.user) throw userError ?? new Error("Faça login novamente.");
      const path = userData.user.id + "/avatar";
      const { error: uploadError } = await supabase.storage.from("profile-photos").upload(path, file, { upsert: true, contentType: file.type });
      if (uploadError) throw uploadError;
      const { data } = supabase.storage.from("profile-photos").getPublicUrl(path);
      const avatarUrl = data.publicUrl + "?v=" + Date.now();
      const { error: updateError } = await supabase.auth.updateUser({ data: { avatar_url: avatarUrl } });
      if (updateError) throw updateError;
      setPhoto(avatarUrl);
      toast.success("Foto do perfil atualizada.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Não foi possível enviar a foto.");
    } finally { setSaving(false); }
  }

  async function changePassword() {
    if (password.length < 8) { toast.error("Use pelo menos 8 caracteres."); return; }
    setSaving(true);
    try {
      const { error } = await supabase.auth.updateUser({ password });
      if (error) throw error;
      setPassword("");
      toast.success("Senha atualizada.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Não foi possível alterar a senha.");
    } finally { setSaving(false); }
  }

  async function handleSignOut() {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    navigate({ to: "/auth", replace: true });
  }

  return (
    <main className="mx-auto max-w-2xl space-y-6 px-4 py-10">
      <Link to="/chat" className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-gold">
        <ArrowLeft className="h-4 w-4" />{t("back")}
      </Link>
      <h1 className="text-3xl font-semibold">Configurações da conta</h1>

      <section className="rounded-xl border p-5">
        <div className="mb-4 flex items-center gap-2"><UserRound className="h-5 w-5" /><h2 className="text-lg font-semibold">Perfil</h2></div>
        <div className="mb-5 flex items-center gap-4">
          {photo ? <img src={photo} alt="Foto do perfil" className="h-20 w-20 rounded-full object-cover" /> : <div className="flex h-20 w-20 items-center justify-center rounded-full bg-muted"><UserRound className="h-8 w-8 text-muted-foreground" /></div>}
          <div>
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-md border px-3 py-2 text-sm font-medium hover:bg-muted">
              <Camera className="h-4 w-4" /> {photo ? "Trocar foto" : "Adicionar foto"}
              <input className="sr-only" type="file" accept="image/*" capture="user" disabled={saving} onChange={(e) => { void uploadPhoto(e.target.files?.[0]); e.currentTarget.value = ""; }} />
            </label>
            <p className="mt-1 text-xs text-muted-foreground">Galeria ou câmera · até 5 MB</p>
          </div>
        </div>
        <label className="mb-1 block text-sm font-medium">Nome</label>
        <div className="flex gap-2"><Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Seu nome" maxLength={80} /><Button disabled={saving || !name.trim()} onClick={saveName}>Salvar</Button></div>
        <p className="mt-4 text-sm text-muted-foreground">E-mail</p>
        <p className="mt-1 break-all font-medium">{me.data?.profile?.email ?? "Carregando..."}</p>
      </section>

      <section className="rounded-xl border p-5">
        <h2 className="mb-4 text-lg font-semibold">{t("language")}</h2>
        <LanguageSelect onChange={async (language) => {
          try { await saveLang({ data: { language } }); toast.success(t("saved")); }
          catch (error) { toast.error(error instanceof Error ? error.message : "Não foi possível salvar."); }
        }} />
      </section>

      <section className="rounded-xl border p-5">
        <div className="mb-3 flex items-center gap-2"><LockKeyhole className="h-5 w-5" /><h2 className="text-lg font-semibold">Segurança</h2></div>
        <label className="mb-1 block text-sm font-medium">Alterar senha</label>
        <div className="flex gap-2"><Input type="password" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Nova senha (mínimo 8 caracteres)" /><Button disabled={saving || password.length < 8} onClick={changePassword}>Atualizar</Button></div>
      </section>

      <Button variant="outline" className="w-full justify-start gap-2" onClick={handleSignOut}><LogOut className="h-4 w-4" />{t("signOut")}</Button>
    </main>
  );
}
