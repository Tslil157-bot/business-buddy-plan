import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ArrowRight } from "lucide-react";
import { loadProfile, saveProfile, type BusinessProfile } from "@/lib/local-store";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";

export const Route = createFileRoute("/profile")({
  head: () => ({
    meta: [
      { title: "פרטי העסק | תוכנית עסקית AI" },
      { name: "description", content: "הגדר את פרטי העסק שלך כדי להתאים את תשובות היועץ." },
      { property: "og:title", content: "פרטי העסק | תוכנית עסקית AI" },
      { property: "og:description", content: "הגדר את פרטי העסק שלך כדי להתאים את תשובות היועץ." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ProfilePage,
});

function ProfilePage() {
  const [form, setForm] = useState<BusinessProfile>({
    full_name: "",
    business_name: "",
    business_description: "",
  });

  useEffect(() => {
    setForm(loadProfile());
  }, []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    saveProfile({
      full_name: form.full_name.trim(),
      business_name: form.business_name.trim(),
      business_description: form.business_description.trim(),
    });
    toast.success("פרטי העסק נשמרו");
  };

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
          <h1 className="text-2xl font-bold mb-2">פרטי העסק</h1>
          <p className="text-muted-foreground mb-6 text-sm">
            המידע הזה עוזר ל-AI להתאים את התוכנית העסקית במיוחד אליך.
          </p>

          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="space-y-2">
              <Label htmlFor="full_name">שם מלא</Label>
              <Input
                id="full_name"
                maxLength={120}
                value={form.full_name}
                onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                placeholder="ישראל ישראלי"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="business_name">שם העסק</Label>
              <Input
                id="business_name"
                maxLength={120}
                value={form.business_name}
                onChange={(e) => setForm({ ...form, business_name: e.target.value })}
                placeholder="העסק שלי"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="business_description">תיאור העסק</Label>
              <Textarea
                id="business_description"
                maxLength={2000}
                rows={5}
                value={form.business_description}
                onChange={(e) =>
                  setForm({ ...form, business_description: e.target.value })
                }
                placeholder="מה העסק עושה, למי הוא פונה, מה ייחודי בו…"
              />
            </div>

            <Button type="submit" className="w-full">
              שמירה
            </Button>
          </form>
        </div>
      </div>
    </div>
  );
}