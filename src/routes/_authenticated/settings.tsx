import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { ArrowLeft, LogOut, UserRound } from "lucide-react";
import { getMe, setLanguage } from "@/lib/app.functions";
import { supabase } from "@/integrations/supabase/client";
import { useI18n } from "@/lib/i18n";
import { LanguageSelect } from "@/components/LanguageSelect";
import { Button } from "@/components/ui/button";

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

  async function handleSignOut() {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    navigate({ to: "/auth", replace: true });
  }

  return (
    <main className="mx-auto max-w-2xl space-y-8 px-4 py-10">
      <Link to="/chat" className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-gold">
        <ArrowLeft className="h-4 w-4" />{t("back")}
      </Link>

      <h1 className="text-3xl font-semibold">Configurações da conta</h1>

      <section className="rounded-xl border p-5">
        <div className="mb-4 flex items-center gap-2">
          <UserRound className="h-5 w-5" />
          <h2 className="text-lg font-semibold">Conta</h2>
        </div>
        <p className="text-sm text-muted-foreground">E-mail da sua conta</p>
        <p className="mt-1 break-all font-medium">{me.data?.profile?.email ?? "Carregando..."}</p>
      </section>

      <section className="rounded-xl border p-5">
        <h2 className="mb-4 text-lg font-semibold">{t("language")}</h2>
        <LanguageSelect onChange={async (language) => {
          try {
            await saveLang({ data: { language } });
            toast.success(t("saved"));
          } catch (error) {
            toast.error(error instanceof Error ? error.message : "Não foi possível salvar.");
          }
        }} />
      </section>

      <Button variant="outline" className="w-full justify-start gap-2" onClick={handleSignOut}>
        <LogOut className="h-4 w-4" />
        {t("signOut")}
      </Button>
    </main>
  );
}
