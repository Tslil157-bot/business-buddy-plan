import { createFileRoute } from "@tanstack/react-router";
import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport, type UIMessage } from "ai";
import { useEffect, useMemo, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import { Sparkles } from "lucide-react";
import {
  getLocalThread,
  loadProfile,
  saveThreadMessages,
  type ChatThread,
  type StoredMessage,
} from "@/lib/local-store";
import {
  Conversation,
  ConversationContent,
  ConversationScrollButton,
} from "@/components/ai-elements/conversation";
import { Message, MessageContent } from "@/components/ai-elements/message";
import {
  PromptInput,
  PromptInputTextarea,
  PromptInputFooter,
  PromptInputSubmit,
} from "@/components/ai-elements/prompt-input";
import { Shimmer } from "@/components/ai-elements/shimmer";

export const Route = createFileRoute("/chat/$threadId")({
  head: () => ({
    meta: [
      { title: "שיחה | תוכנית עסקית AI" },
      { name: "description", content: "שיחה עם היועץ העסקי לבניית תוכנית עסקית מותאמת אישית." },
      { property: "og:title", content: "שיחה | תוכנית עסקית AI" },
      { property: "og:description", content: "שיחה עם היועץ העסקי לבניית תוכנית עסקית מותאמת אישית." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ChatPage,
});

function ChatPage() {
  const { threadId } = Route.useParams();
  const [thread, setThread] = useState<ChatThread | null>(null);

  useEffect(() => {
    const found = getLocalThread(threadId);
    setThread(found ?? null);
  }, [threadId]);

  if (!thread) {
    return (
      <div className="h-full grid place-items-center text-muted-foreground">טוען שיחה…</div>
    );
  }

  return (
    <ChatWindow
      key={threadId}
      threadId={threadId}
      initial={thread.messages}
      initialTitle={thread.title}
    />
  );
}

function ChatWindow({
  threadId,
  initial,
  initialTitle,
}: {
  threadId: string;
  initial: StoredMessage[];
  initialTitle: string;
}) {
  const [title, setTitle] = useState(initialTitle);

  const initialMessages = useMemo<UIMessage[]>(
    () =>
      initial.map((m) => ({
        id: m.id,
        role: m.role,
        parts: [{ type: "text", text: m.content }],
      })),
    [initial],
  );

  const transport = useMemo(
    () =>
      new DefaultChatTransport({
        api: "/api/chat",
        body: () => ({ profile: loadProfile() }),
      }),
    [],
  );

  const { messages, sendMessage, status } = useChat({
    id: threadId,
    messages: initialMessages,
    transport,
  });

  const [input, setInput] = useState("");
  const taRef = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    taRef.current?.focus();
  }, [threadId, status]);

  useEffect(() => {
    if (messages.length === 0) return;
    const stored: StoredMessage[] = messages
      .filter((m) => m.role === "user" || m.role === "assistant")
      .map((m) => ({
        id: m.id,
        role: m.role as "user" | "assistant",
        content: m.parts.map((p) => (p.type === "text" ? p.text : "")).join(""),
        created_at: new Date().toISOString(),
      }));
    saveThreadMessages(threadId, stored);
    const updated = getLocalThread(threadId);
    if (updated) setTitle(updated.title);
  }, [messages, threadId]);

  const isLoading = status === "submitted" || status === "streaming";

  const handleSubmit = async (message: { text?: string }) => {
    const text = (message.text ?? input).trim();
    if (!text || isLoading) return;
    setInput("");
    await sendMessage({ text });
  };

  return (
    <div className="flex h-full flex-col">
      <header className="border-b border-border bg-background/80 backdrop-blur px-6 py-4">
        <h1 className="text-lg font-semibold truncate">{title}</h1>
      </header>

      <Conversation className="flex-1">
        <ConversationContent className="max-w-3xl mx-auto w-full">
          {messages.length === 0 && (
            <EmptyState onPick={(text) => handleSubmit({ text })} />
          )}
          {messages.map((m) => {
            const text = m.parts.map((p) => (p.type === "text" ? p.text : "")).join("");
            if (m.role === "assistant") {
              return (
                <Message key={m.id} from="assistant">
                  <MessageContent>
                    <article className="prose prose-sm max-w-none prose-headings:text-foreground prose-p:text-foreground prose-strong:text-foreground prose-li:text-foreground">
                      <ReactMarkdown>{text}</ReactMarkdown>
                    </article>
                  </MessageContent>
                </Message>
              );
            }
            return (
              <Message key={m.id} from="user">
                <MessageContent>
                  <p className="whitespace-pre-wrap">{text}</p>
                </MessageContent>
              </Message>
            );
          })}
          {status === "submitted" && (
            <Message from="assistant">
              <MessageContent>
                <Shimmer>חושב…</Shimmer>
              </MessageContent>
            </Message>
          )}
        </ConversationContent>
        <ConversationScrollButton />
      </Conversation>

      <div className="border-t border-border bg-background/80 backdrop-blur p-4">
        <div className="max-w-3xl mx-auto">
          <PromptInput onSubmit={handleSubmit}>
            <PromptInputTextarea
              ref={taRef}
              value={input}
              onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => setInput(e.target.value)}
              placeholder="ספר לי על העסק שלך, או שאל אותי כל שאלה על תוכנית עסקית…"
            />
            <PromptInputFooter className="justify-end">
              <PromptInputSubmit status={status} disabled={!input.trim() || isLoading} />
            </PromptInputFooter>
          </PromptInput>
        </div>
      </div>
    </div>
  );
}

function EmptyState({ onPick }: { onPick: (text: string) => void }) {
  const prompts = [
    "אני רוצה לפתוח בית קפה בתל אביב",
    "עזור לי לכתוב תקציר מנהלים",
    "מה צריך להיכלל בניתוח שוק?",
    "איך מתמחרים מוצר חדש?",
  ];
  return (
    <div className="text-center py-12 space-y-6">
      <div className="size-16 mx-auto rounded-2xl bg-hero-gradient grid place-items-center text-primary-foreground shadow-elegant">
        <Sparkles className="size-7" />
      </div>
      <div className="space-y-2">
        <h2 className="text-2xl font-bold">בואו נכתוב תוכנית עסקית</h2>
        <p className="text-muted-foreground">
          ספר לי על הרעיון שלך ואני אוביל אותך שלב אחר שלב.
        </p>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-w-xl mx-auto">
        {prompts.map((p) => (
          <button
            key={p}
            type="button"
            onClick={() => onPick(p)}
            className="border border-border rounded-lg p-3 text-sm text-right bg-card hover:border-primary/40 hover:bg-secondary/40 transition-colors cursor-pointer"
          >
            {p}
          </button>
        ))}
      </div>
    </div>
  );
}