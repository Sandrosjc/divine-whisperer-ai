import { createFileRoute, Outlet } from "@tanstack/react-router";

export const Route = createFileRoute("/jornal/brasil")({
  component: JornalBrasilLayout,
});

function JornalBrasilLayout() {
  return <Outlet />;
}
