import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { ArrowRight } from "lucide-react";
import { getProfile, updateProfile } from "@/lib/profile.functions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/profile")({
  head: () => ({ meta: [{ title: "הפרופיל שלי | תוכנית עסקית AI" }] }),
  component: ProfilePage,
});

function ProfilePage() {
  const get = useServerFn(getProfile);
  const update = useServerFn(updateProfile);
  const qc = useQueryClient();
  const { data } = useQuery({ queryKey: ["profile"], queryFn: () => get() });

  const [form, setForm] = useState({
    full_name: "",
    business_name: "",
    business_description: "",
  });

  useEffect(() => {
    if (data) {
      setForm({
        full_name: data.full_name ?? "",
        business_name: data.business_name ?? "",
        business_description: data.business_description ?? "",
      });
    }
  }, [data]);

  const mut = useMutation({
    mutationFn: () => update({ data: form }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["profile"] });
      toast.success("הפרופיל נשמר");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <div className="min-h-screen py-12 px-4">
      <div className="max-w-2xl mx-auto">
        <Link
          to="/chat"
          className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground mb-6"
        >
          חזרה לשיחות
          <ArrowRight className="size-4" />
        </Link>

        <div className="bg-card border border-border rounded-2xl p-8 shadow-elegant">
          <h1 className="text-2xl font-bold mb-2">הפרופיל שלי</h1>
          <p className="text-muted-foreground mb-6 text-sm">
            המידע הזה עוזר ל-AI להתאים את התוכנית העסקית במיוחד אליך.
          </p>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              mut.mutate();
            }}
            className="space-y-5"
          >
            <div className="space-y-2">
              <Label htmlFor="full_name">שם מלא</Label>
              <Input
                id="full_name"
                value={form.full_name}
                onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                placeholder="ישראל ישראלי"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="business_name">שם העסק</Label>
              <Input
                id="business_name"
                value={form.business_name}
                onChange={(e) => setForm({ ...form, business_name: e.target.value })}
                placeholder="העסק שלי"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="business_description">תיאור העסק</Label>
              <Textarea
                id="business_description"
                rows={5}
                value={form.business_description}
                onChange={(e) =>
                  setForm({ ...form, business_description: e.target.value })
                }
                placeholder="מה העסק עושה, למי הוא פונה, מה ייחודי בו…"
              />
            </div>

            <Button type="submit" disabled={mut.isPending} className="w-full">
              {mut.isPending ? "שומר…" : "שמירה"}
            </Button>
          </form>
        </div>
      </div>
    </div>
  );
}
