import { createFileRoute, Link, Outlet, useNavigate, useParams } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Plus, MessageSquare, Trash2, User as UserIcon, Sparkles, Menu, X } from "lucide-react";
import {
  createLocalThread,
  deleteLocalThread,
  loadThreads,
  subscribeStore,
  type ChatThread,
} from "@/lib/local-store";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

export const Route = createFileRoute("/chat")({
  head: () => ({
    meta: [
      { title: "השיחות שלי | תוכנית עסקית AI" },
      { name: "description", content: "נהל שיחות עם היועץ העסקי לכתיבת תוכנית עסקית מקצועית." },
      { property: "og:title", content: "השיחות שלי | תוכנית עסקית AI" },
      { property: "og:description", content: "נהל שיחות עם היועץ העסקי לכתיבת תוכנית עסקית מקצועית." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ChatLayout,
});

function ChatLayout() {
  const navigate = useNavigate();
  const params = useParams({ strict: false }) as { threadId?: string };
  const [threads, setThreads] = useState<ChatThread[]>([]);
  const [hydrated, setHydrated] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    const sync = () => setThreads(loadThreads());
    sync();
    setHydrated(true);
    return subscribeStore(sync);
  }, []);

  useEffect(() => {
    if (!hydrated || params.threadId) return;
    const existing = loadThreads();
    const first = existing[0];
    if (first) {
      navigate({ to: "/chat/$threadId", params: { threadId: first.id }, replace: true });
    } else {
      const created = createLocalThread();
      navigate({ to: "/chat/$threadId", params: { threadId: created.id }, replace: true });
    }
  }, [hydrated, params.threadId, navigate]);

  const handleCreate = () => {
    const thread = createLocalThread();
    setSidebarOpen(false);
    navigate({ to: "/chat/$threadId", params: { threadId: thread.id } });
  };

  const handleDelete = (id: string) => {
    if (!confirm("למחוק את השיחה?")) return;
    deleteLocalThread(id);
    toast.success("השיחה נמחקה");
    if (params.threadId === id) {
      const remaining = loadThreads();
      const next = remaining[0];
      if (next) {
        navigate({ to: "/chat/$threadId", params: { threadId: next.id }, replace: true });
      } else {
        navigate({ to: "/chat", replace: true });
      }
    }
  };

  const sidebarContent = (
    <>
      <div className="p-4 border-b border-sidebar-border">
        <div className="flex items-center justify-between mb-4">
          <Link to="/" className="flex items-center gap-2">
            <div className="size-8 rounded-lg bg-hero-gradient grid place-items-center text-primary-foreground">
              <Sparkles className="size-4" />
            </div>
            <span className="font-semibold text-sidebar-foreground">תוכנית עסקית AI</span>
          </Link>
          <button
            type="button"
            aria-label="סגירת תפריט"
            onClick={() => setSidebarOpen(false)}
            className="md:hidden text-muted-foreground hover:text-foreground"
          >
            <X className="size-5" />
          </button>
        </div>
        <Button className="w-full gap-2" onClick={handleCreate}>
          <Plus className="size-4" />
          שיחה חדשה
        </Button>
      </div>

      <nav className="flex-1 overflow-y-auto p-2 space-y-1">
        {threads.length === 0 && hydrated && (
          <p className="text-sm text-muted-foreground p-3 text-center">
            עדיין אין שיחות. צור שיחה חדשה כדי להתחיל.
          </p>
        )}
        {threads.map((t) => {
          const active = params.threadId === t.id;
          return (
            <div
              key={t.id}
              className={cn(
                "group flex items-center gap-2 rounded-md px-2 py-2 text-sm transition-colors",
                active
                  ? "bg-sidebar-accent text-sidebar-accent-foreground"
                  : "hover:bg-sidebar-accent/60 text-sidebar-foreground",
              )}
            >
              <button
                type="button"
                className="flex-1 flex items-center gap-2 text-right truncate"
                onClick={() => {
                  setSidebarOpen(false);
                  navigate({ to: "/chat/$threadId", params: { threadId: t.id } });
                }}
              >
                <MessageSquare className="size-4 shrink-0 opacity-70" />
                <span className="truncate">{t.title}</span>
              </button>
              <button
                type="button"
                aria-label="מחיקה"
                className="opacity-100 md:opacity-0 md:group-hover:opacity-100 text-muted-foreground hover:text-destructive transition-opacity"
                onClick={() => handleDelete(t.id)}
              >
                <Trash2 className="size-4" />
              </button>
            </div>
          );
        })}
      </nav>

      <div className="p-2 border-t border-sidebar-border">
        <Link
          to="/profile"
          onClick={() => setSidebarOpen(false)}
          className="flex items-center gap-2 rounded-md px-3 py-2 text-sm text-sidebar-foreground hover:bg-sidebar-accent transition-colors"
        >
          <UserIcon className="size-4" />
          פרטי העסק
        </Link>
      </div>
    </>
  );

  return (
    <div className="flex h-screen overflow-hidden bg-background">
      <aside className="hidden md:flex w-72 shrink-0 border-l border-sidebar-border bg-sidebar flex-col">
        {sidebarContent}
      </aside>

      {sidebarOpen && (
        <div className="fixed inset-0 z-40 flex md:hidden">
          <aside className="w-72 max-w-[85vw] border-l border-sidebar-border bg-sidebar flex flex-col shadow-elegant">
            {sidebarContent}
          </aside>
          <button
            type="button"
            aria-label="סגירת תפריט"
            className="flex-1 bg-foreground/20 backdrop-blur-xs"
            onClick={() => setSidebarOpen(false)}
          />
        </div>
      )}

      <main className="flex-1 min-w-0 flex flex-col overflow-hidden">
        <div className="flex md:hidden items-center justify-between border-b border-border px-4 py-3 bg-background">
          <button
            type="button"
            aria-label="פתיחת תפריט שיחות"
            onClick={() => setSidebarOpen(true)}
            className="inline-flex items-center gap-2 text-sm font-medium text-foreground"
          >
            <Menu className="size-5" />
            השיחות שלי
          </button>
          <Button size="sm" variant="outline" className="gap-1" onClick={handleCreate}>
            <Plus className="size-4" />
            שיחה חדשה
          </Button>
        </div>
        <div className="flex-1 min-h-0 overflow-hidden">
          {params.threadId ? (
            <Outlet />
          ) : (
            <div className="h-full grid place-items-center text-muted-foreground">טוען שיחה…</div>
          )}
        </div>
      </main>
    </div>
  );
}