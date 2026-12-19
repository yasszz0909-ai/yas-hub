"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import {
  Ban,
  EyeOff,
  Flag,
  Lock,
  MessageSquare,
  Plus,
  Send,
} from "lucide-react";

interface ConversationItem {
  id: string;
  peerUserId: string | null;
  lastReadAt: string | null;
  updatedAt: string;
}

interface MessageItem {
  id: string;
  conversation_id: string;
  sender_id: string;
  body: string;
  status: "sent" | "read";
  created_at: string;
}

export default function ChatPage() {
  const [conversations, setConversations] = useState<ConversationItem[]>([]);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [messages, setMessages] = useState<MessageItem[]>([]);
  const [peerInput, setPeerInput] = useState("");
  const [draft, setDraft] = useState("");
  const [schemaReady, setSchemaReady] = useState(true);
  const [statusMessage, setStatusMessage] = useState("");

  const activeConversation = conversations.find((c) => c.id === activeId) ?? null;

  const loadConversations = useCallback(async () => {
    const res = await fetch("/api/chat/conversations", { cache: "no-store" });
    if (!res.ok) return;
    const payload = (await res.json()) as {
      schemaReady?: boolean;
      currentUserId?: string | null;
      data?: ConversationItem[];
    };
    setSchemaReady(payload.schemaReady !== false);
    setCurrentUserId(payload.currentUserId ?? null);
    setConversations(payload.data ?? []);
  }, []);

  const loadMessages = useCallback(async (conversationId: string) => {
    const res = await fetch(`/api/chat/conversations/${conversationId}/messages`, {
      cache: "no-store",
    });
    if (!res.ok) return;
    const payload = (await res.json()) as { data?: MessageItem[] };
    setMessages(payload.data ?? []);
  }, []);

  useEffect(() => {
    const t = window.setTimeout(() => void loadConversations(), 0);
    return () => window.clearTimeout(t);
  }, [loadConversations]);

  useEffect(() => {
    if (!activeId) return;
    const t = window.setTimeout(() => void loadMessages(activeId), 0);
    return () => window.clearTimeout(t);
  }, [activeId, loadMessages]);

  const handleStartChat = async (e: FormEvent) => {
    e.preventDefault();
    setStatusMessage("");
    const res = await fetch("/api/chat/conversations", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ peerUserId: peerInput.trim() }),
    });
    const payload = (await res.json().catch(() => ({}))) as {
      data?: { id: string };
      error?: string;
    };
    if (!res.ok) {
      setStatusMessage(payload.error || "Gagal memulai percakapan.");
      return;
    }
    setPeerInput("");
    await loadConversations();
    if (payload.data?.id) setActiveId(payload.data.id);
  };

  const handleSend = async (e: FormEvent) => {
    e.preventDefault();
    if (!activeId || !draft.trim()) return;
    setStatusMessage("");
    const res = await fetch(`/api/chat/conversations/${activeId}/messages`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ body: draft.trim() }),
    });
    const payload = (await res.json().catch(() => ({}))) as { error?: string };
    if (!res.ok) {
      setStatusMessage(payload.error || "Gagal mengirim pesan.");
      return;
    }
    setDraft("");
    await loadMessages(activeId);
  };

  const handleHide = async (id: string) => {
    const res = await fetch(`/api/chat/conversations/${id}`, { method: "DELETE" });
    if (res.ok) {
      if (activeId === id) {
        setActiveId(null);
        setMessages([]);
      }
      setStatusMessage("Percakapan disembunyikan dari tampilan Anda.");
      await loadConversations();
    }
  };

  const handleBlock = async (peerUserId: string) => {
    const res = await fetch("/api/chat/block", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ blockedUserId: peerUserId }),
    });
    setStatusMessage(res.ok ? "Pengguna diblokir." : "Gagal memblokir pengguna.");
  };

  const handleReport = async (peerUserId: string) => {
    const res = await fetch("/api/chat/report", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        reportedUserId: peerUserId,
        reason: "harassment",
        details: "Dilaporkan melalui halaman Chat Pribadi.",
      }),
    });
    setStatusMessage(
      res.ok
        ? "Laporan keamanan terkirim (tanpa membuka isi pesan pribadi Anda)."
        : "Gagal mengirim laporan."
    );
  };

  return (
    <section className="min-h-screen pb-24 pt-8 md:pb-32 lg:pt-10">
      <div className="mx-auto w-full max-w-6xl space-y-6 px-4 sm:px-6 lg:px-8">
        <header className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="flex items-center gap-2.5 text-3xl font-bold text-[var(--yh-text-primary)]">
              <MessageSquare className="h-7 w-7 text-[var(--yh-accent-text)]" aria-hidden="true" />
              Chat Pribadi 1:1
            </h1>
            <p className="mt-1 flex items-center gap-1.5 text-sm text-[var(--yh-text-secondary)]">
              <Lock className="h-3.5 w-3.5 text-[var(--yh-accent-text)]" aria-hidden="true" />
              Hanya anggota percakapan yang dapat membaca pesan. Admin tidak memiliki akses baca otomatis.
            </p>
          </div>
        </header>

        {statusMessage && (
          <p
            role="status"
            className="rounded-[var(--yh-radius-control)] border border-[var(--yh-accent)]/30 bg-[var(--yh-accent-soft)] px-4 py-2.5 text-sm text-[var(--yh-accent-text)]"
          >
            {statusMessage}
          </p>
        )}

        {!schemaReady ? (
          <div className="rounded-[var(--yh-radius-card)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] p-6 text-sm text-[var(--yh-text-secondary)]">
            Tabel chat pribadi belum tersedia di Supabase. Tinjau lalu jalankan{" "}
            <code>supabase/migrations/20261218_012_private_chat.sql</code>.
          </div>
        ) : (
          <div className="grid gap-4 lg:grid-cols-3">
            {/* Sidebar Conversations */}
            <aside className="space-y-4 rounded-[var(--yh-radius-card)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] p-4">
              <form onSubmit={handleStartChat} className="space-y-2">
                <label className="block text-xs font-semibold text-[var(--yh-text-secondary)]">
                  Mulai Percakapan (UUID Pengguna)
                </label>
                <div className="flex gap-1.5">
                  <input
                    type="text"
                    required
                    value={peerInput}
                    onChange={(e) => setPeerInput(e.target.value)}
                    placeholder="xxxxxxxx-xxxx-..."
                    className="min-w-0 flex-1 rounded-[var(--yh-radius-control)] border border-[var(--yh-input-border)] bg-[var(--yh-input-bg)] px-3 py-1.5 font-mono text-xs text-[var(--yh-text-primary)]"
                  />
                  <button
                    type="submit"
                    aria-label="Mulai percakapan"
                    className="rounded-[var(--yh-radius-control)] bg-[var(--yh-btn-primary-bg)] p-2 text-[var(--yh-btn-primary-fg)]"
                  >
                    <Plus className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </form>

              <div className="space-y-1.5 border-t border-[var(--yh-border-surface)] pt-3">
                {conversations.length === 0 ? (
                  <p className="text-xs text-[var(--yh-text-muted)]">Belum ada percakapan.</p>
                ) : (
                  conversations.map((conv) => (
                    <button
                      key={conv.id}
                      type="button"
                      onClick={() => setActiveId(conv.id)}
                      className={`w-full rounded-[var(--yh-radius-control)] p-2.5 text-left text-xs transition-colors ${
                        activeId === conv.id
                          ? "bg-[var(--yh-accent-soft)] text-[var(--yh-accent-text)]"
                          : "hover:bg-[var(--yh-bg-secondary)]"
                      }`}
                    >
                      <p className="truncate font-mono font-medium">
                        {conv.peerUserId ?? "Percakapan"}
                      </p>
                      <p className="mt-0.5 text-[10px] text-[var(--yh-text-muted)]">
                        Diperbarui {new Date(conv.updatedAt).toLocaleDateString("id-ID")}
                      </p>
                    </button>
                  ))
                )}
              </div>
            </aside>

            {/* Message Pane */}
            <div className="flex min-h-[420px] flex-col rounded-[var(--yh-radius-card)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] lg:col-span-2">
              {activeConversation ? (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--yh-border-surface)] px-4 py-3">
                    <span className="truncate font-mono text-xs font-medium text-[var(--yh-text-primary)]">
                      {activeConversation.peerUserId ?? activeConversation.id}
                    </span>
                    <div className="flex gap-1.5">
                      {activeConversation.peerUserId && (
                        <>
                          <button
                            type="button"
                            onClick={() => void handleBlock(activeConversation.peerUserId!)}
                            className="inline-flex items-center gap-1 rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] px-2.5 py-1 text-xs text-[var(--yh-text-secondary)] hover:text-red-600"
                          >
                            <Ban className="h-3.5 w-3.5" aria-hidden="true" />
                            Blokir
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleReport(activeConversation.peerUserId!)}
                            className="inline-flex items-center gap-1 rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] px-2.5 py-1 text-xs text-[var(--yh-text-secondary)] hover:text-amber-600"
                          >
                            <Flag className="h-3.5 w-3.5" aria-hidden="true" />
                            Laporkan
                          </button>
                        </>
                      )}
                      <button
                        type="button"
                        onClick={() => void handleHide(activeConversation.id)}
                        className="inline-flex items-center gap-1 rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] px-2.5 py-1 text-xs text-[var(--yh-text-secondary)]"
                      >
                        <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                        Sembunyikan
                      </button>
                    </div>
                  </div>

                  <div className="flex-1 space-y-2.5 overflow-y-auto p-4">
                    {messages.length === 0 ? (
                      <p className="text-center text-xs text-[var(--yh-text-muted)]">
                        Belum ada pesan. Mulai obrolan di bawah.
                      </p>
                    ) : (
                      messages.map((m) => {
                        const mine = m.sender_id === currentUserId;
                        return (
                          <div
                            key={m.id}
                            className={`flex ${mine ? "justify-end" : "justify-start"}`}
                          >
                            <div
                              className={`max-w-[78%] rounded-[var(--yh-radius-control)] px-3.5 py-2 text-sm ${
                                mine
                                  ? "bg-[var(--yh-btn-primary-bg)] text-[var(--yh-btn-primary-fg)]"
                                  : "bg-[var(--yh-bg-secondary)] text-[var(--yh-text-primary)]"
                              }`}
                            >
                              <p>{m.body}</p>
                              <p className="mt-1 text-right text-[10px] opacity-75">
                                {m.status === "read" ? "Dibaca" : "Terkirim"}
                              </p>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>

                  <form
                    onSubmit={handleSend}
                    className="flex gap-2 border-t border-[var(--yh-border-surface)] p-3"
                  >
                    <input
                      type="text"
                      maxLength={2000}
                      value={draft}
                      onChange={(e) => setDraft(e.target.value)}
                      placeholder="Tulis pesan pribadi..."
                      className="flex-1 rounded-[var(--yh-radius-control)] border border-[var(--yh-input-border)] bg-[var(--yh-input-bg)] px-3.5 py-2 text-sm text-[var(--yh-text-primary)]"
                    />
                    <button
                      type="submit"
                      aria-label="Kirim pesan"
                      className="inline-flex items-center gap-1.5 rounded-[var(--yh-radius-control)] bg-[var(--yh-btn-primary-bg)] px-4 py-2 text-sm font-medium text-[var(--yh-btn-primary-fg)]"
                    >
                      <Send className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </form>
                </>
              ) : (
                <div className="flex flex-1 items-center justify-center p-8 text-center text-sm text-[var(--yh-text-muted)]">
                  Pilih percakapan atau mulai chat baru dengan UUID pengguna.
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
