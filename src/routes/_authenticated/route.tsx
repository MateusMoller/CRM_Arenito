import {
  createFileRoute,
  Outlet,
  redirect,
  Link,
  useRouter,
  useLocation,
} from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import {
  Users,
  Package,
  KanbanSquare,
  MessageSquare,
  LayoutDashboard,
  LogOut,
  Tags,
  Factory,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Toaster } from "@/components/ui/sonner";

export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async () => {
    const { data, error } = await supabase.auth.getUser();
    if (error || !data.user) throw redirect({ to: "/auth" });
    return { user: data.user };
  },
  component: AuthedLayout,
});

const navItems = [
  { to: "/dashboard", label: "Painel", icon: LayoutDashboard },
  { to: "/customers", label: "Clientes", icon: Users },
  { to: "/catalog", label: "Catalogo", icon: Tags },
  { to: "/orders", label: "Pedidos", icon: KanbanSquare },
  { to: "/production", label: "Producao", icon: Factory },
  { to: "/inventory", label: "Estoque", icon: Package },
  { to: "/chat", label: "Chat WhatsApp", icon: MessageSquare },
] as const;

function AuthedLayout() {
  const router = useRouter();
  const location = useLocation();

  async function handleSignOut() {
    await supabase.auth.signOut();
    router.navigate({ to: "/auth" });
  }

  return (
    <div className="min-h-screen flex bg-background text-foreground">
      <aside className="hidden w-64 bg-sidebar text-sidebar-foreground flex-col border-r border-sidebar-border shrink-0 md:flex">
        <div className="p-6 border-b border-sidebar-border">
          <h1 className="text-lg font-semibold tracking-tight">GestãoPro</h1>
          <p className="text-xs text-sidebar-foreground/60">Painel da equipe</p>
        </div>
        <nav className="flex-1 p-3 space-y-1">
          {navItems.map((item) => {
            const active = location.pathname.startsWith(item.to);
            const Icon = item.icon;
            return (
              <Link
                key={item.to}
                to={item.to}
                className={`flex items-center gap-3 px-3 py-2 rounded-md text-sm transition ${
                  active
                    ? "bg-sidebar-accent text-sidebar-accent-foreground"
                    : "hover:bg-sidebar-accent/50"
                }`}
              >
                <Icon className="size-4" />
                {item.label}
              </Link>
            );
          })}
        </nav>
        <div className="p-3 border-t border-sidebar-border">
          <Button
            variant="ghost"
            className="w-full justify-start text-sidebar-foreground hover:bg-sidebar-accent"
            onClick={handleSignOut}
          >
            <LogOut className="size-4 mr-2" /> Sair
          </Button>
        </div>
      </aside>
      <main className="flex-1 overflow-auto pb-16 md:pb-0">
        <Outlet />
      </main>
      <nav className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-7 border-t bg-background/95 px-1 py-1 shadow-lg backdrop-blur md:hidden">
        {navItems.map((item) => {
          const active = location.pathname.startsWith(item.to);
          const Icon = item.icon;
          return (
            <Link
              key={item.to}
              to={item.to}
              className={`flex min-w-0 flex-col items-center justify-center gap-1 rounded-md px-1 py-2 text-[11px] ${
                active ? "text-primary" : "text-muted-foreground"
              }`}
            >
              <Icon className="size-4" />
              <span className="max-w-full truncate">{item.label.replace(" (Kanban)", "")}</span>
            </Link>
          );
        })}
      </nav>
      <Toaster />
    </div>
  );
}
