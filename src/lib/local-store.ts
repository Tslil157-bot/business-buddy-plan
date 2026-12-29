export interface BusinessProfile {
  full_name: string;
  business_name: string;
  business_description: string;
}

export interface StoredMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  created_at: string;
}

export interface ChatThread {
  id: string;
  title: string;
  updated_at: string;
  messages: StoredMessage[];
}

const THREADS_KEY = "bp_ai_threads_v1";
const PROFILE_KEY = "bp_ai_profile_v1";
export const DEFAULT_THREAD_TITLE = "תוכנית עסקית חדשה";
const STORE_EVENT = "bp-ai-store-change";

function notifyChange() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(STORE_EVENT));
  }
}

export function subscribeStore(listener: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  window.addEventListener(STORE_EVENT, listener);
  window.addEventListener("storage", listener);
  return () => {
    window.removeEventListener(STORE_EVENT, listener);
    window.removeEventListener("storage", listener);
  };
}

export function loadProfile(): BusinessProfile {
  try {
    const raw = window.localStorage.getItem(PROFILE_KEY);
    if (!raw) return { full_name: "", business_name: "", business_description: "" };
    const parsed = JSON.parse(raw) as Partial<BusinessProfile>;
    return {
      full_name: typeof parsed.full_name === "string" ? parsed.full_name : "",
      business_name: typeof parsed.business_name === "string" ? parsed.business_name : "",
      business_description:
        typeof parsed.business_description === "string" ? parsed.business_description : "",
    };
  } catch {
    return { full_name: "", business_name: "", business_description: "" };
  }
}

export function saveProfile(profile: BusinessProfile): void {
  window.localStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
  notifyChange();
}

export function loadThreads(): ChatThread[] {
  try {
    const raw = window.localStorage.getItem(THREADS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return (parsed as ChatThread[]).sort((a, b) => b.updated_at.localeCompare(a.updated_at));
  } catch {
    return [];
  }
}

function writeThreads(threads: ChatThread[]): void {
  window.localStorage.setItem(THREADS_KEY, JSON.stringify(threads));
  notifyChange();
}

export function createLocalThread(title = DEFAULT_THREAD_TITLE): ChatThread {
  const thread: ChatThread = {
    id: crypto.randomUUID(),
    title,
    updated_at: new Date().toISOString(),
    messages: [],
  };
  writeThreads([thread, ...loadThreads()]);
  return thread;
}

export function deleteLocalThread(id: string): void {
  writeThreads(loadThreads().filter((t) => t.id !== id));
}

export function getLocalThread(id: string): ChatThread | undefined {
  return loadThreads().find((t) => t.id === id);
}

export function saveThreadMessages(threadId: string, messages: StoredMessage[]): void {
  const threads = loadThreads();
  const idx = threads.findIndex((t) => t.id === threadId);
  if (idx === -1) return;
  const existing = threads[idx];
  if (!existing) return;

  const firstUser = messages.find((m) => m.role === "user" && m.content.trim().length > 0);
  const nextTitle =
    existing.title === DEFAULT_THREAD_TITLE && firstUser
      ? firstUser.content.trim().slice(0, 60)
      : existing.title;

  threads[idx] = {
    ...existing,
    title: nextTitle,
    updated_at: new Date().toISOString(),
    messages,
  };
  writeThreads(threads);
}