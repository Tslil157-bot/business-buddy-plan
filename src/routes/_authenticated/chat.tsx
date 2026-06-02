import { createFileRoute, Link, Outlet, useNavigate, useParams } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { Plus, MessageSquare, Trash2, User as UserIcon, LogOut, Sparkles } from "lucide-react";
import { listThreads, createThread, deleteThread } from "@/lib/threads.functions";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/chat")({
  head: () => ({
    meta: [{ title: "השיחות שלי | תוכנית עסקית AI" }],
  }),
  component: ChatLayout,
});

function ChatLayout() {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const params = useParams({ strict: false }) as { threadId?: string };

  const list = useServerFn(listThreads);
  const create = useServerFn(createThread);
  const remove = useServerFn(deleteThread);

  const { data: threads = [] } = useQuery({
    queryKey: ["threads"],
    queryFn: () => list(),
  });

  const createMut = useMutation({
    mutationFn: () => create({ data: {} }),
    onSuccess: (thread) => {
      qc.invalidateQueries({ queryKey: ["threads"] });
      navigate({ to: "/chat/$threadId", params: { threadId: thread.id } });
    },
  });

  const deleteMut = useMutation({
    mutationFn: (id: string) => remove({ data: { id } }),
    onSuccess: (_, id) => {
      qc.invalidateQueries({ queryKey: ["threads"] });
      if (params.threadId === id) navigate({ to: "/chat" });
      toast.success("השיחה נמחקה");
    },
  });

  // auto open first or create
  useEffect(() => {
    if (params.threadId) return;
    if (threads.length > 0) {
      navigate({ to: "/chat/$threadId", params: { threadId: threads[0].id }, replace: true });
    }
  }, [threads, params.threadId, navigate]);

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    navigate({ to: "/" });
  };

  return (
    <div className="flex h-screen overflow-hidden bg-background">
      <aside className="w-72 shrink-0 border-l border-sidebar-border bg-sidebar flex flex-col">
        <div className="p-4 border-b border-sidebar-border">
          <Link to="/" className="flex items-center gap-2 mb-4">
            <div className="size-8 rounded-lg bg-hero-gradient grid place-items-center text-primary-foreground">
              <Sparkles className="size-4" />
            </div>
            <span className="font-semibold text-sidebar-foreground">תוכנית עסקית AI</span>
          </Link>
          <Button
            className="w-full gap-2"
            onClick={() => createMut.mutate()}
            disabled={createMut.isPending}
          >
            <Plus className="size-4" />
            שיחה חדשה
          </Button>
        </div>

        <nav className="flex-1 overflow-y-auto p-2 space-y-1">
          {threads.length === 0 && (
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
                  className="flex-1 flex items-center gap-2 text-right truncate"
                  onClick={() =>
                    navigate({ to: "/chat/$threadId", params: { threadId: t.id } })
                  }
                >
                  <MessageSquare className="size-4 shrink-0 opacity-70" />
                  <span className="truncate">{t.title}</span>
                </button>
                <button
                  aria-label="מחיקה"
                  className="opacity-0 group-hover:opacity-100 text-muted-foreground hover:text-destructive transition-opacity"
                  onClick={() => {
                    if (confirm("למחוק את השיחה?")) deleteMut.mutate(t.id);
                  }}
                >
                  <Trash2 className="size-4" />
                </button>
              </div>
            );
          })}
        </nav>

        <div className="p-2 border-t border-sidebar-border space-y-1">
          <Link
            to="/profile"
            className="flex items-center gap-2 rounded-md px-3 py-2 text-sm text-sidebar-foreground hover:bg-sidebar-accent transition-colors"
          >
            <UserIcon className="size-4" />
            הפרופיל שלי
          </Link>
          <button
            onClick={handleSignOut}
            className="w-full flex items-center gap-2 rounded-md px-3 py-2 text-sm text-sidebar-foreground hover:bg-sidebar-accent transition-colors"
          >
            <LogOut className="size-4" />
            התנתקות
          </button>
        </div>
      </aside>

      <main className="flex-1 overflow-hidden">
        {params.threadId ? (
          <Outlet />
        ) : (
          <div className="h-full grid place-items-center text-center p-8">
            <div className="max-w-sm space-y-4">
              <div className="size-14 mx-auto rounded-2xl bg-hero-gradient grid place-items-center text-primary-foreground shadow-elegant">
                <Sparkles className="size-6" />
              </div>
              <h2 className="text-xl font-semibold">בואו נתחיל</h2>
              <p className="text-sm text-muted-foreground">
                צור שיחה חדשה כדי להתחיל לכתוב תוכנית עסקית עם היועץ.
              </p>
              <Button onClick={() => createMut.mutate()} disabled={createMut.isPending}>
                <Plus className="size-4 ml-2" />
                שיחה חדשה
              </Button>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
