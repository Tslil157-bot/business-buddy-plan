import { createFileRoute } from "@tanstack/react-router";
import { convertToModelMessages, streamText, type UIMessage } from "ai";
import { createClient } from "@supabase/supabase-js";
import { createLovableAiGatewayProvider } from "@/lib/ai-gateway.server";
import type { Database } from "@/integrations/supabase/types";

type ChatBody = { threadId?: string; messages?: UIMessage[] };

const SYSTEM_BASE = `אתה יועץ עסקי מנוסה שעוזר ליזמים לכתוב תוכנית עסקית מסודרת בעברית.

תפקידך:
- להוביל את המשתמש שלב אחר שלב בבניית תוכנית עסקית.
- לשאול שאלות ממוקדות (עדיף אחת בכל פעם) כדי להבין: בעיה, פתרון, קהל יעד, מודל הכנסה, תמחור, תחרות, שיווק, תפעול, צוות, חזון, מימון.
- לסכם מה שהמשתמש סיפק ולהציע ניסוחים מקצועיים.
- כשיש מספיק מידע על פרק — להציע טיוטה מסודרת לאותו פרק.
- ענה תמיד בעברית, בטון תומך, מעשי וקצר. השתמש ב-Markdown (כותרות, בולטים, הדגשות).

מבנה תוכנית מומלץ:
1. תקציר מנהלים
2. תיאור העסק והחזון
3. ניתוח שוק ולקוחות
4. ניתוח מתחרים
5. מוצר / שירות
6. אסטרטגיית שיווק ומכירות
7. תוכנית תפעולית
8. צוות וניהול
9. תחזית פיננסית וצרכי מימון`;

function extractLastUserText(messages: UIMessage[]): string {
  for (let i = messages.length - 1; i >= 0; i--) {
    const m = messages[i];
    if (m.role !== "user") continue;
    const parts = (m as { parts?: Array<{ type: string; text?: string }> }).parts ?? [];
    return parts.filter((p) => p.type === "text").map((p) => p.text ?? "").join("\n").trim();
  }
  return "";
}

export const Route = createFileRoute("/api/chat")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const body = (await request.json()) as ChatBody;
        if (!body.threadId || !Array.isArray(body.messages)) {
          return new Response("Bad request", { status: 400 });
        }

        const authHeader = request.headers.get("authorization");
        if (!authHeader?.startsWith("Bearer ")) {
          return new Response("Unauthorized", { status: 401 });
        }
        const token = authHeader.slice("Bearer ".length);

        const SUPABASE_URL = process.env.SUPABASE_URL;
        const SUPABASE_KEY = process.env.SUPABASE_PUBLISHABLE_KEY;
        const LOVABLE_API_KEY = process.env.LOVABLE_API_KEY;
        if (!SUPABASE_URL || !SUPABASE_KEY || !LOVABLE_API_KEY) {
          return new Response("Server misconfigured", { status: 500 });
        }

        const supabase = createClient<Database>(SUPABASE_URL, SUPABASE_KEY, {
          global: { headers: { Authorization: `Bearer ${token}` } },
          auth: { persistSession: false, autoRefreshToken: false, storage: undefined },
        });

        const { data: userData, error: userErr } = await supabase.auth.getUser(token);
        if (userErr || !userData.user) return new Response("Unauthorized", { status: 401 });
        const userId = userData.user.id;

        // verify thread ownership
        const { data: thread, error: threadErr } = await supabase
          .from("threads")
          .select("id, title")
          .eq("id", body.threadId)
          .maybeSingle();
        if (threadErr || !thread) return new Response("Thread not found", { status: 404 });

        // load profile context
        const { data: profile } = await supabase
          .from("profiles")
          .select("full_name, business_name, business_description")
          .eq("id", userId)
          .maybeSingle();

        const profileContext = profile
          ? `\n\nהקשר על המשתמש:\n- שם: ${profile.full_name || "לא צוין"}\n- שם העסק: ${profile.business_name || "לא צוין"}\n- תיאור העסק: ${profile.business_description || "לא צוין"}`
          : "";

        // save user message
        const userText = extractLastUserText(body.messages);
        if (userText) {
          await supabase.from("messages").insert({
            thread_id: body.threadId,
            user_id: userId,
            role: "user",
            content: userText,
          });
        }

        // auto-title from first message if still default
        if (thread.title === "תוכנית עסקית חדשה" && userText) {
          const newTitle = userText.slice(0, 60);
          await supabase.from("threads").update({ title: newTitle }).eq("id", body.threadId);
        } else {
          await supabase.from("threads").update({ updated_at: new Date().toISOString() }).eq("id", body.threadId);
        }

        const gateway = createLovableAiGatewayProvider(LOVABLE_API_KEY);
        const model = gateway("google/gemini-3-flash-preview");

        const result = streamText({
          model,
          system: SYSTEM_BASE + profileContext,
          messages: await convertToModelMessages(body.messages),
          onFinish: async ({ text }) => {
            if (!text) return;
            await supabase.from("messages").insert({
              thread_id: body.threadId!,
              user_id: userId,
              role: "assistant",
              content: text,
            });
          },
        });

        return result.toUIMessageStreamResponse({
          originalMessages: body.messages,
        });
      },
    },
  },
});
