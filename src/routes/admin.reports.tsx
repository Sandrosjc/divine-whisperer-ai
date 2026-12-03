import { createFileRoute } from "@tanstack/react-router";
import { AdminSection } from "@/components/admin/AdminSection";
export const Route=createFileRoute("/admin/reports")({component:()=> <AdminSection section="reports"/>});
