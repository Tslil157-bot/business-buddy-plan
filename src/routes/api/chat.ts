import { createFileRoute } from "@tanstack/react-router";
import { convertToModelMessages, streamText, type UIMessage } from "ai";
import { z } from "zod";
import { createLovableAiGatewayProvider } from "@/lib/ai-gateway.server";

const chatBodySchema = z.object({
  messages: z.array(z.custom<UIMessage>()).min(1).max(100),
  profile: z
    .object({
      full_name: z.string().max(120).optional(),
      business_name: z.string().max(120).optional(),
      business_description: z.string().max(2000).optional(),
    })
    .optional(),
});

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

export const Route = createFileRoute("/api/chat")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        let raw: unknown;
        try {
          raw = await request.json();
        } catch {
          return new Response("Bad request", { status: 400 });
        }

        const parsed = chatBodySchema.safeParse(raw);
        if (!parsed.success) {
          return new Response("Bad request", { status: 400 });
        }
        const body = parsed.data;

        const LOVABLE_API_KEY = process.env["LOVABLE_API_KEY"];
        if (!LOVABLE_API_KEY) {
          return new Response("Server misconfigured", { status: 500 });
        }

        const p = body.profile;
        const hasProfile = Boolean(
          p && (p.full_name?.trim() || p.business_name?.trim() || p.business_description?.trim()),
        );
        const profileContext = hasProfile && p
          ? `\n\nהקשר על המשתמש:\n- שם: ${p.full_name?.trim() || "לא צוין"}\n- שם העסק: ${p.business_name?.trim() || "לא צוין"}\n- תיאור העסק: ${p.business_description?.trim() || "לא צוין"}`
          : "";

        const gateway = createLovableAiGatewayProvider(LOVABLE_API_KEY);
        const model = gateway("google/gemini-3-flash-preview");

        const result = streamText({
          model,
          system: SYSTEM_BASE + profileContext,
          messages: await convertToModelMessages(body.messages),
        });

        return result.toUIMessageStreamResponse({
          originalMessages: body.messages,
        });
      },
    },
  },
});
