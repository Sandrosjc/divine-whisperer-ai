import { createFileRoute } from "@tanstack/react-router";
import { AdminSection } from "@/components/admin/AdminSection";

export const Route = createFileRoute("/admin/")({ component: AdminHome });

function AdminHome() {
  return <AdminSection section="overview" />;
}
