import { createFileRoute, Link } from "@tanstack/react-router";
import { Code2 } from "lucide-react";
import { AdminSection } from "@/components/admin/AdminSection";

export const Route = createFileRoute("/admin/")({ component: AdminHome });

function AdminHome() {
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-gold/30 bg-card p-5">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold">Área exclusiva</p>
          <h1 className="mt-1 text-xl font-semibold">Chucks Chat Programador</h1>
          <p className="mt-1 text-sm text-muted-foreground">Ambiente do engenheiro Sandro: chat livre de programação, código e arquitetura sem limite de mensagens.</p>
        </div>
        <Link to="/admin/dev" className="inline-flex items-center gap-2 rounded-lg bg-gold px-4 py-2.5 text-sm font-semibold text-black transition hover:bg-gold/90">
          <Code2 size={17} /> Abrir Chucks Chat Programador
        </Link>
      </div>
      <AdminSection section="overview" />
    </div>
  );
}
