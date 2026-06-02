import { createFileRoute, Link } from "@tanstack/react-router";
import { Sparkles, ArrowLeft, MessageSquare, FileText, Target, TrendingUp } from "lucide-react";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "תוכנית עסקית AI — כתוב תוכנית עסקית מקצועית בעזרת בינה מלאכותית" },
      {
        name: "description",
        content:
          "מערכת חכמה שמובילה אותך שלב אחר שלב לכתיבת תוכנית עסקית מקצועית — בעברית, ובחינם להתחלה.",
      },
      { property: "og:title", content: "תוכנית עסקית AI" },
      {
        property: "og:description",
        content: "צ'אט אחד שמנחה אותך לכתוב תוכנית עסקית מסודרת מההתחלה עד הסוף.",
      },
    ],
  }),
  component: Landing,
});

function Landing() {
  return (
    <div className="min-h-screen">
      <header className="container mx-auto px-6 py-6 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2">
          <div className="size-9 rounded-xl bg-hero-gradient grid place-items-center text-primary-foreground shadow-glow">
            <Sparkles className="size-4" />
          </div>
          <span className="font-bold">תוכנית עסקית AI</span>
        </Link>
        <div className="flex gap-2">
          <Button variant="ghost" asChild>
            <Link to="/auth">התחברות</Link>
          </Button>
          <Button asChild>
            <Link to="/auth">להתחיל בחינם</Link>
          </Button>
        </div>
      </header>

      <main>
        <section className="container mx-auto px-6 pt-12 pb-20 text-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-4 py-1.5 text-xs text-muted-foreground mb-6">
            <span className="size-1.5 rounded-full bg-accent" />
            יועץ עסקי וירטואלי בעברית
          </div>
          <h1 className="text-4xl sm:text-6xl font-bold tracking-tight text-balance mb-6">
            תוכנית עסקית מקצועית
            <br />
            <span className="bg-hero-gradient bg-clip-text text-transparent">
              שנכתבת תוך כדי שיחה
            </span>
          </h1>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto text-balance mb-10">
            ספר ל-AI על הרעיון שלך, ענה על כמה שאלות — וקבל תוכנית עסקית מסודרת,
            פרק אחרי פרק, מותאמת בדיוק לעסק שלך.
          </p>
          <div className="flex justify-center gap-3">
            <Button size="lg" className="gap-2" asChild>
              <Link to="/auth">
                להתחיל עכשיו
                <ArrowLeft className="size-4" />
              </Link>
            </Button>
          </div>
        </section>

        <section className="container mx-auto px-6 pb-20">
          <div className="grid sm:grid-cols-3 gap-6">
            {[
              {
                icon: MessageSquare,
                title: "שיחה טבעית",
                desc: "פשוט דבר עם היועץ כמו בוואטסאפ. הוא ישאל אותך את כל השאלות החשובות.",
              },
              {
                icon: FileText,
                title: "מבנה מקצועי",
                desc: "כל הפרקים המקובלים: תקציר, ניתוח שוק, מתחרים, תפעול, פיננסים ועוד.",
              },
              {
                icon: TrendingUp,
                title: "מותאם אישית",
                desc: "ה-AI זוכר את הפרטים על העסק שלך ומשתמש בהם בכל תשובה ובכל פרק.",
              },
            ].map((f) => (
              <div
                key={f.title}
                className="bg-card border border-border rounded-2xl p-6 hover:shadow-elegant transition-shadow"
              >
                <div className="size-10 rounded-lg bg-secondary text-primary grid place-items-center mb-4">
                  <f.icon className="size-5" />
                </div>
                <h3 className="font-semibold mb-2">{f.title}</h3>
                <p className="text-sm text-muted-foreground">{f.desc}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="container mx-auto px-6 pb-24">
          <div className="bg-hero-gradient rounded-3xl p-12 text-center shadow-elegant">
            <Target className="size-10 mx-auto mb-4 text-primary-foreground" />
            <h2 className="text-3xl font-bold text-primary-foreground mb-3">
              מהרעיון לתוכנית עסקית — בשעה אחת
            </h2>
            <p className="text-primary-foreground/90 mb-8 max-w-xl mx-auto">
              בלי דפים ריקים, בלי תבניות מסובכות. רק שיחה אחת ממוקדת.
            </p>
            <Button size="lg" variant="secondary" asChild>
              <Link to="/auth">להתחיל בחינם</Link>
            </Button>
          </div>
        </section>
      </main>

      <footer className="container mx-auto px-6 py-8 text-center text-sm text-muted-foreground border-t border-border">
        © {new Date().getFullYear()} תוכנית עסקית AI
      </footer>
    </div>
  );
}
