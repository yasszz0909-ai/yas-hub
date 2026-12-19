"use client";

import {
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
} from "react";
import { useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  Ban,
  Check,
  CheckCheck,
  Copy,
  EyeOff,
  Flag,
  Lock,
  MessageSquare,
  Plus,
  Search,
  Send,
  ShieldCheck,
  UserPlus,
  X,
} from "lucide-react";

interface ConversationItem {
  id: string;
  peerUserId: string | null;
  peerDisplayName: string;
  peerAvatarUrl: string | null;
  lastReadAt: string | null;
  lastMessagePreview: string | null;
  lastMessageAt: string;
  lastMessageSenderId: string | null;
  unreadCount: number;
  isBlockedByMe: boolean;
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

interface DirectoryUser {
  id: string;
  displayName: string;
  avatarUrl: string | null;
}

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function formatShortTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleTimeString("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

function formatDateHeading(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const target = new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
  const diffDays = Math.round((today - target) / 86400000);
  if (diffDays === 0) return "Hari ini";
  if (diffDays === 1) return "Kemarin";
  return date.toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function parseStoryReplyMessage(body: string): {
  quote: string | null;
  text: string;
} {
  const match = body.match(/^\[Balas Story:\s*"([^"]*)"\]\n?([\s\S]*)$/);
  if (!match) return { quote: null, text: body };
  return {
    quote: match[1],
    text: match[2].trim() || "Membalas story",
  };
}

function AvatarBadge({
  name,
  avatarUrl,
  size = "md",
}: {
  name: string;
  avatarUrl: string | null;
  size?: "sm" | "md";
}) {
  const [imgErr, setImgErr] = useState(false);
  const dim = size === "sm" ? "h-8 w-8 text-xs" : "h-10 w-10 text-sm";

  return (
    <div
      className={`flex ${dim} shrink-0 items-center justify-center overflow-hidden rounded-full bg-[var(--yh-accent-soft)] font-bold text-[var(--yh-accent-text)]`}
    >
      {avatarUrl && !imgErr ? (
        <img
          src={avatarUrl}
          alt={name}
          referrerPolicy="no-referrer"
          onError={() => setImgErr(true)}
          className="h-full w-full object-cover"
        />
      ) : (
        <span>{name.charAt(0).toUpperCase() || "U"}</span>
      )}
    </div>
  );
}

function ChatWorkspace() {
  const searchParams = useSearchParams();
  const initialConversationParam = searchParams.get("c");

  const [conversations, setConversations] = useState<ConversationItem[]>([]);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [activeId, setActiveId] = useState<string | null>(initialConversationParam);
  const [messages, setMessages] = useState<MessageItem[]>([]);
  const [peerInput, setPeerInput] = useState("");
  const [convFilter, setConvFilter] = useState("");
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [schemaReady, setSchemaReady] = useState(true);
  const [statusMessage, setStatusMessage] = useState("");
  const [copiedId, setCopiedId] = useState(false);

  const [showDirectory, setShowDirectory] = useState(false);
  const [directoryConfigured, setDirectoryConfigured] = useState(true);
  const [directoryQuery, setDirectoryQuery] = useState("");
  const [directoryUsers, setDirectoryUsers] = useState<DirectoryUser[]>([]);
  const [loadingDirectory, setLoadingDirectory] = useState(false);

  const [reportTargetId, setReportTargetId] = useState<string | null>(null);
  const [reportReason, setReportReason] = useState<"spam" | "harassment" | "impersonation" | "abuse" | "other">("harassment");
  const [reportDetails, setReportDetails] = useState("");

  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  const activeConversation = useMemo(
    () => conversations.find((c) => c.id === activeId) ?? null,
    [conversations, activeId]
  );

  const filteredConversations = useMemo(() => {
    const q = convFilter.trim().toLowerCase();
    if (!q) return conversations;
    return conversations.filter(
      (c) =>
        c.peerDisplayName.toLowerCase().includes(q) ||
        (c.peerUserId?.toLowerCase().includes(q) ?? false) ||
        (c.lastMessagePreview?.toLowerCase().includes(q) ?? false)
    );
  }, [conversations, convFilter]);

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

  const loadMessages = useCallback(
    async (conversationId: string) => {
      const res = await fetch(`/api/chat/conversations/${conversationId}/messages`, {
        cache: "no-store",
      });
      if (!res.ok) return;
      const payload = (await res.json()) as { data?: MessageItem[] };
      setMessages(payload.data ?? []);
      setConversations((prev) =>
        prev.map((item) =>
          item.id === conversationId ? { ...item, unreadCount: 0 } : item
        )
      );
    },
    []
  );

  const loadDirectory = useCallback(async (q: string) => {
    setLoadingDirectory(true);
    try {
      const res = await fetch(`/api/chat/users?q=${encodeURIComponent(q)}`, {
        cache: "no-store",
      });
      if (!res.ok) return;
      const payload = (await res.json()) as {
        configured?: boolean;
        data?: DirectoryUser[];
      };
      setDirectoryConfigured(payload.configured !== false);
      setDirectoryUsers(payload.data ?? []);
    } finally {
      setLoadingDirectory(false);
    }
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

  // Smooth periodic refresh while tab is visible
  useEffect(() => {
    const convTimer = window.setInterval(() => {
      if (document.visibilityState === "visible") {
        void loadConversations();
      }
    }, 10000);
    return () => window.clearInterval(convTimer);
  }, [loadConversations]);

  useEffect(() => {
    if (!activeId) return;
    const msgTimer = window.setInterval(() => {
      if (document.visibilityState === "visible") {
        void loadMessages(activeId);
      }
    }, 4500);
    return () => window.clearInterval(msgTimer);
  }, [activeId, loadMessages]);

  useEffect(() => {
    if (!showDirectory) return;
    const t = window.setTimeout(() => {
      void loadDirectory(directoryQuery);
    }, 220);
    return () => window.clearTimeout(t);
  }, [showDirectory, directoryQuery, loadDirectory]);



  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages.length, activeId]);

  const startChatWithUser = async (targetUserId: string) => {
    setStatusMessage("");
    const res = await fetch("/api/chat/conversations", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ peerUserId: targetUserId.trim() }),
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
    setShowDirectory(false);
    await loadConversations();
    if (payload.data?.id) setActiveId(payload.data.id);
  };

  const handleStartChatForm = async (e: FormEvent) => {
    e.preventDefault();
    const cleaned = peerInput.trim();
    if (!cleaned) return;
    if (UUID_REGEX.test(cleaned)) {
      await startChatWithUser(cleaned);
    } else {
      setDirectoryQuery(cleaned);
      setShowDirectory(true);
    }
  };

  const submitMessage = async () => {
    if (!activeId || !draft.trim() || sending) return;
    const bodyContent = draft.trim();
    setDraft("");
    setSending(true);
    setStatusMessage("");

    const tempId = "opt-" + Date.now();
    const optimisticMsg: MessageItem = {
      id: tempId,
      conversation_id: activeId,
      sender_id: currentUserId || "",
      body: bodyContent,
      status: "sent",
      created_at: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, optimisticMsg]);

    try {
      const res = await fetch(`/api/chat/conversations/${activeId}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ body: bodyContent }),
      });
      const payload = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        setStatusMessage(payload.error || "Gagal mengirim pesan.");
      }
      await Promise.all([loadMessages(activeId), loadConversations()]);
    } finally {
      setSending(false);
    }
  };

  const handleSend = (e: FormEvent) => {
    e.preventDefault();
    void submitMessage();
  };

  const handleComposerKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      void submitMessage();
    }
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

  const handleToggleBlock = async (peerUserId: string, currentlyBlocked: boolean) => {
    const res = await fetch("/api/chat/block", {
      method: currentlyBlocked ? "DELETE" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ blockedUserId: peerUserId }),
    });
    if (res.ok) {
      setStatusMessage(
        currentlyBlocked ? "Blokir pengguna dibuka." : "Pengguna diblokir."
      );
      await loadConversations();
    } else {
      setStatusMessage("Gagal memperbarui status blokir.");
    }
  };

  const handleSubmitReport = async (e: FormEvent) => {
    e.preventDefault();
    if (!reportTargetId) return;
    const res = await fetch("/api/chat/report", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        reportedUserId: reportTargetId,
        reason: reportReason,
        details: reportDetails.trim() || "Dilaporkan melalui Chat Pribadi.",
      }),
    });
    setReportTargetId(null);
    setReportDetails("");
    setStatusMessage(
      res.ok
        ? "Laporan keamanan terkirim (tanpa membuka isi pesan pribadi Anda)."
        : "Gagal mengirim laporan."
    );
  };

  const handleCopyMyId = async () => {
    if (!currentUserId || !navigator.clipboard) return;
    try {
      await navigator.clipboard.writeText(currentUserId);
      setCopiedId(true);
      window.setTimeout(() => setCopiedId(false), 2000);
    } catch {
      // Ignore clipboard permission errors
    }
  };

  return (
    <section className="min-h-screen pb-24 pt-6 md:pb-12 lg:pt-8">
      <div className="mx-auto w-full max-w-6xl space-y-5 px-4 sm:px-6 lg:px-8">
        <header className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="flex items-center gap-2.5 text-2xl font-bold text-[var(--yh-text-primary)] sm:text-3xl">
              <MessageSquare className="h-7 w-7 text-[var(--yh-accent-text)]" aria-hidden="true" />
              Chat Pribadi 1:1
            </h1>
            <p className="mt-1 flex items-center gap-1.5 text-xs text-[var(--yh-text-secondary)] sm:text-sm">
              <Lock className="h-3.5 w-3.5 shrink-0 text-[var(--yh-accent-text)]" aria-hidden="true" />
              Hanya anggota percakapan yang dapat membaca pesan. Admin tidak memiliki akses baca.
            </p>
          </div>

          {currentUserId && (
            <button
              type="button"
              onClick={() => void handleCopyMyId()}
              className="inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] px-3 py-1.5 text-xs text-[var(--yh-text-secondary)] transition-colors hover:border-[var(--yh-accent)] hover:text-[var(--yh-text-primary)]"
            >
              {copiedId ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-500" aria-hidden="true" />
                  <span>ID Tersalin</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Salin ID Saya ({currentUserId.slice(0, 8)}…)</span>
                </>
              )}
            </button>
          )}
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
            Tabel chat pribadi belum tersedia di Supabase. Jalankan{" "}
            <code>supabase/yashub-all-in-one.sql</code> terlebih dahulu.
          </div>
        ) : (
          <div className="grid gap-4 lg:grid-cols-12">
            {/* Sidebar Conversations */}
            <aside
              className={`flex flex-col space-y-3 rounded-[var(--yh-radius-card)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] p-4 shadow-[var(--yh-shadow-card)] lg:col-span-4 ${
                activeId ? "hidden lg:flex" : "flex"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-semibold text-[var(--yh-text-primary)]">
                  Percakapan
                </h2>
                <button
                  type="button"
                  onClick={() => setShowDirectory((prev) => !prev)}
                  className="inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-[var(--yh-radius-control)] bg-[var(--yh-accent-soft)] px-3 py-1 text-xs font-medium text-[var(--yh-accent-text)] transition-colors hover:bg-[var(--yh-btn-primary-bg)] hover:text-[var(--yh-btn-primary-fg)]"
                >
                  <UserPlus className="h-3.5 w-3.5" aria-hidden="true" />
                  Chat Baru
                </button>
              </div>

              {showDirectory && (
                <div className="space-y-2.5 rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-secondary)]/45 p-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-[var(--yh-text-primary)]">
                      Cari Pengguna atau UUID
                    </span>
                    <button
                      type="button"
                      onClick={() => setShowDirectory(false)}
                      aria-label="Tutup pencarian pengguna"
                      className="cursor-pointer rounded p-1 text-[var(--yh-text-muted)] hover:text-[var(--yh-text-primary)]"
                    >
                      <X className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>

                  <form onSubmit={handleStartChatForm} className="flex gap-1.5">
                    <input
                      type="text"
                      value={peerInput}
                      onChange={(e) => {
                        setPeerInput(e.target.value);
                        setDirectoryQuery(e.target.value);
                      }}
                      placeholder="Nama atau tempel UUID..."
                      className="min-w-0 flex-1 rounded-[var(--yh-radius-control)] border border-[var(--yh-input-border)] bg-[var(--yh-input-bg)] px-3 py-1.5 text-xs text-[var(--yh-text-primary)]"
                    />
                    <button
                      type="submit"
                      aria-label="Mulai percakapan"
                      className="cursor-pointer rounded-[var(--yh-radius-control)] bg-[var(--yh-btn-primary-bg)] px-2.5 py-1.5 text-xs font-medium text-[var(--yh-btn-primary-fg)]"
                    >
                      <Plus className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </form>

                  {loadingDirectory ? (
                    <p className="text-[11px] text-[var(--yh-text-muted)]">Mencari pengguna...</p>
                  ) : !directoryConfigured ? (
                    <p className="text-[11px] text-[var(--yh-text-muted)]">
                      Direktori nama memerlukan <code>SUPABASE_SERVICE_ROLE_KEY</code>. Anda tetap dapat menempel UUID teman langsung di atas.
                    </p>
                  ) : directoryUsers.length === 0 ? (
                    <p className="text-[11px] text-[var(--yh-text-muted)]">
                      Tidak ada pengguna cocok. Coba kata kunci lain atau tempel UUID langsung.
                    </p>
                  ) : (
                    <div className="max-h-44 space-y-1 overflow-y-auto">
                      {directoryUsers.map((u) => (
                        <button
                          key={u.id}
                          type="button"
                          onClick={() => void startChatWithUser(u.id)}
                          className="flex w-full cursor-pointer items-center gap-2.5 rounded-[var(--yh-radius-control)] px-2 py-1.5 text-left transition-colors hover:bg-[var(--yh-accent-soft)]"
                        >
                          <AvatarBadge name={u.displayName} avatarUrl={u.avatarUrl} size="sm" />
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-xs font-medium text-[var(--yh-text-primary)]">
                              {u.displayName}
                            </p>
                            <p className="truncate font-mono text-[10px] text-[var(--yh-text-muted)]">
                              {u.id.slice(0, 8)}…
                            </p>
                          </div>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Conversation Filter */}
              <div className="relative">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--yh-text-muted)]"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={convFilter}
                  onChange={(e) => setConvFilter(e.target.value)}
                  placeholder="Cari obrolan..."
                  aria-label="Cari percakapan"
                  className="w-full rounded-[var(--yh-radius-control)] border border-[var(--yh-input-border)] bg-[var(--yh-input-bg)] py-1.5 pl-8 pr-3 text-xs text-[var(--yh-text-primary)]"
                />
              </div>

              <div className="flex-1 space-y-1.5 overflow-y-auto border-t border-[var(--yh-border-surface)] pt-3">
                {filteredConversations.length === 0 ? (
                  <p className="py-6 text-center text-xs text-[var(--yh-text-muted)]">
                    Belum ada percakapan. Tekan <strong>Chat Baru</strong> untuk memulai.
                  </p>
                ) : (
                  filteredConversations.map((conv) => (
                    <button
                      key={conv.id}
                      type="button"
                      onClick={() => setActiveId(conv.id)}
                      className={`flex w-full cursor-pointer items-center gap-3 rounded-[var(--yh-radius-control)] p-2.5 text-left transition-colors ${
                        activeId === conv.id
                          ? "bg-[var(--yh-accent-soft)]"
                          : "hover:bg-[var(--yh-bg-secondary)]"
                      }`}
                    >
                      <AvatarBadge
                        name={conv.peerDisplayName}
                        avatarUrl={conv.peerAvatarUrl}
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <p className="truncate text-xs font-semibold text-[var(--yh-text-primary)]">
                            {conv.peerDisplayName}
                          </p>
                          <span className="shrink-0 text-[10px] text-[var(--yh-text-muted)] tabular-nums">
                            {formatShortTime(conv.lastMessageAt || conv.updatedAt)}
                          </span>
                        </div>
                        <div className="mt-0.5 flex items-center justify-between gap-2">
                          <p className="truncate text-[11px] text-[var(--yh-text-secondary)]">
                            {conv.lastMessagePreview
                              ? `${
                                  conv.lastMessageSenderId === currentUserId ? "Anda: " : ""
                                }${conv.lastMessagePreview}`
                              : "Belum ada pesan"}
                          </p>
                          {conv.unreadCount > 0 && (
                            <span className="flex h-4 min-w-4 shrink-0 items-center justify-center rounded-full bg-[var(--yh-btn-primary-bg)] px-1 text-[10px] font-bold text-[var(--yh-btn-primary-fg)] tabular-nums">
                              {conv.unreadCount}
                            </span>
                          )}
                        </div>
                      </div>
                    </button>
                  ))
                )}


              </div>
            </aside>

            {/* Message Pane */}
            <div
              className={`flex h-[calc(100dvh-13rem)] min-h-[460px] flex-col rounded-[var(--yh-radius-card)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] shadow-[var(--yh-shadow-card)] lg:col-span-8 ${
                activeId ? "flex" : "hidden lg:flex"
              }`}
            >
              {activeConversation ? (
                <>
                  {/* Conversation Header */}
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--yh-border-surface)] px-3.5 py-3 sm:px-4">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <button
                        type="button"
                        onClick={() => setActiveId(null)}
                        aria-label="Kembali ke daftar obrolan"
                        className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-[var(--yh-radius-control)] text-[var(--yh-text-secondary)] hover:bg-[var(--yh-accent-soft)] lg:hidden"
                      >
                        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                      </button>
                      <AvatarBadge
                        name={activeConversation.peerDisplayName}
                        avatarUrl={activeConversation.peerAvatarUrl}
                        size="sm"
                      />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-[var(--yh-text-primary)]">
                          {activeConversation.peerDisplayName}
                        </p>
                        <p className="truncate font-mono text-[10px] text-[var(--yh-text-muted)]">
                          {activeConversation.peerUserId ?? activeConversation.id}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-1.5">
                      {activeConversation.peerUserId && (
                        <>
                          <button
                            type="button"
                            onClick={() =>
                              void handleToggleBlock(
                                activeConversation.peerUserId!,
                                activeConversation.isBlockedByMe
                              )
                            }
                            className={`inline-flex min-h-[36px] cursor-pointer items-center gap-1 rounded-[var(--yh-radius-control)] border px-2.5 py-1 text-xs transition-colors ${
                              activeConversation.isBlockedByMe
                                ? "border-red-500/40 bg-red-500/10 text-red-600 dark:text-red-300"
                                : "border-[var(--yh-border-surface)] text-[var(--yh-text-secondary)] hover:text-red-600"
                            }`}
                          >
                            <Ban className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>
                              {activeConversation.isBlockedByMe ? "Buka Blokir" : "Blokir"}
                            </span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setReportTargetId(activeConversation.peerUserId)}
                            className="inline-flex min-h-[36px] cursor-pointer items-center gap-1 rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] px-2.5 py-1 text-xs text-[var(--yh-text-secondary)] hover:text-amber-600"
                          >
                            <Flag className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Laporkan</span>
                          </button>
                        </>
                      )}
                      <button
                        type="button"
                        onClick={() => void handleHide(activeConversation.id)}
                        className="inline-flex min-h-[36px] cursor-pointer items-center gap-1 rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] px-2.5 py-1 text-xs text-[var(--yh-text-secondary)] hover:text-[var(--yh-text-primary)]"
                      >
                        <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Sembunyikan</span>
                      </button>
                    </div>
                  </div>

                  {/* Messages Feed */}
                  <div className="flex-1 space-y-3 overflow-y-auto p-4">
                    {messages.length === 0 ? (
                      <div className="flex h-full flex-col items-center justify-center gap-2 text-center">
                        <ShieldCheck
                          className="h-8 w-8 text-[var(--yh-accent-text)]/70"
                          aria-hidden="true"
                        />
                        <p className="text-xs text-[var(--yh-text-muted)]">
                          Belum ada pesan. Mulailah obrolan pribadi Anda di bawah.
                        </p>
                      </div>
                    ) : (
                      messages.map((m, idx) => {
                        const mine = m.sender_id === currentUserId;
                        const prev = idx > 0 ? messages[idx - 1] : null;
                        const currentHeading = formatDateHeading(m.created_at);
                        const prevHeading = prev ? formatDateHeading(prev.created_at) : null;
                        const showDateHeading = currentHeading !== prevHeading;
                        const parsed = parseStoryReplyMessage(m.body);

                        return (
                          <div key={m.id} className="space-y-2">
                            {showDateHeading && (
                              <div className="flex justify-center py-1">
                                <span className="rounded-full bg-[var(--yh-bg-secondary)] px-3 py-0.5 text-[11px] font-medium text-[var(--yh-text-muted)]">
                                  {currentHeading}
                                </span>
                              </div>
                            )}

                            <div className={`flex ${mine ? "justify-end" : "justify-start"}`}>
                              <div
                                className={`max-w-[82%] space-y-1.5 rounded-[var(--yh-radius-control)] px-3.5 py-2.5 text-sm shadow-xs sm:max-w-[72%] ${
                                  mine
                                    ? "bg-[var(--yh-btn-primary-bg)] text-[var(--yh-btn-primary-fg)]"
                                    : "border border-[var(--yh-border-surface)] bg-[var(--yh-bg-secondary)] text-[var(--yh-text-primary)]"
                                }`}
                              >
                                {parsed.quote !== null && (
                                  <div
                                    className={`rounded-md border-l-2 px-2.5 py-1 text-xs ${
                                      mine
                                        ? "border-white/70 bg-black/15 text-white/90"
                                        : "border-[var(--yh-accent)] bg-[var(--yh-bg-card)]/70 text-[var(--yh-text-secondary)]"
                                    }`}
                                  >
                                    <span className="block text-[10px] font-semibold uppercase tracking-wide opacity-80">
                                      Balasan Story
                                    </span>
                                    <span className="line-clamp-2 italic">“{parsed.quote}”</span>
                                  </div>
                                )}

                                <p className="whitespace-pre-wrap break-words leading-relaxed">
                                  {parsed.text}
                                </p>

                                <div className="flex items-center justify-end gap-1 text-[10px] opacity-80 tabular-nums">
                                  <span>{formatShortTime(m.created_at)}</span>
                                  {mine &&
                                    (m.status === "read" ? (
                                      <CheckCheck className="h-3 w-3" aria-label="Dibaca" />
                                    ) : (
                                      <Check className="h-3 w-3" aria-label="Terkirim" />
                                    ))}
                                </div>
                              </div>
                            </div>
                          </div>
                        );
                      })
                    )}
                    <div ref={messagesEndRef} />
                  </div>

                  {/* Composer */}
                  {activeConversation.isBlockedByMe ? (
                    <div className="flex items-center justify-between gap-3 border-t border-[var(--yh-border-surface)] px-4 py-3 text-xs text-[var(--yh-text-secondary)]">
                      <span>Anda memblokir pengguna ini. Buka blokir untuk mengirim pesan lagi.</span>
                      <button
                        type="button"
                        onClick={() =>
                          void handleToggleBlock(activeConversation.peerUserId!, true)
                        }
                        className="cursor-pointer font-semibold text-[var(--yh-accent-text)] hover:underline whitespace-nowrap"
                      >
                        Buka Blokir
                      </button>
                    </div>
                  ) : (
                    <div className="border-t border-[var(--yh-border-surface)]">
                      <div className="flex items-center gap-1.5 px-3 pt-2 overflow-x-auto text-xs">
                        {["👍", "❤️", "🔥", "Halo!", "Terima kasih!"].map((chip) => (
                          <button
                            key={chip}
                            type="button"
                            onClick={() => setDraft(chip)}
                            className="shrink-0 cursor-pointer rounded-full border border-[var(--yh-border-surface)] bg-[var(--yh-bg-secondary)] px-2.5 py-1 text-[var(--yh-text-secondary)] transition hover:bg-[var(--yh-accent-soft)] hover:text-[var(--yh-text-primary)]"
                          >
                            {chip}
                          </button>
                        ))}
                      </div>
                      <form
                        onSubmit={handleSend}
                        className="flex items-end gap-2 p-3"
                      >
                        <textarea
                          rows={1}
                          maxLength={2000}
                          value={draft}
                          onChange={(e) => setDraft(e.target.value)}
                          onKeyDown={handleComposerKeyDown}
                          placeholder="Tulis pesan pribadi... (Enter untuk kirim)"
                          className="max-h-32 min-h-[44px] flex-1 resize-none rounded-[var(--yh-radius-control)] border border-[var(--yh-input-border)] bg-[var(--yh-input-bg)] px-3.5 py-2.5 text-sm text-[var(--yh-text-primary)] focus:border-[var(--yh-accent)] focus:outline-none"
                        />
                        <button
                          type="submit"
                          disabled={sending || !draft.trim()}
                          aria-label="Kirim pesan"
                          className="inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-[var(--yh-radius-control)] bg-[var(--yh-btn-primary-bg)] text-[var(--yh-btn-primary-fg)] transition-colors hover:bg-[var(--yh-btn-primary-hover)] disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          <Send className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </form>
                    </div>
                  )}
                </>
              ) : (
                <div className="flex flex-1 flex-col items-center justify-center gap-3 p-8 text-center">
                  <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[var(--yh-accent-soft)] text-[var(--yh-accent-text)]">
                    <MessageSquare className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <div className="space-y-1">
                    <p className="text-sm font-semibold text-[var(--yh-text-primary)]">
                      Pilih percakapan atau mulai obrolan baru
                    </p>
                    <p className="max-w-sm text-xs text-[var(--yh-text-secondary)]">
                      Semua pesan terisolasi khusus untuk Anda dan lawan bicara melalui kebijakan keamanan tingkat baris.
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Report Modal */}
      {reportTargetId && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="report-dialog-title"
          onClick={() => setReportTargetId(null)}
        >
          <form
            onSubmit={handleSubmitReport}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md space-y-4 rounded-[var(--yh-radius-card)] border border-[var(--yh-border-strong)] bg-[var(--yh-bg-card)] p-5 shadow-[var(--yh-shadow-card-hover)]"
          >
            <div className="flex items-center justify-between">
              <h2
                id="report-dialog-title"
                className="text-base font-bold text-[var(--yh-text-primary)]"
              >
                Laporkan Pengguna
              </h2>
              <button
                type="button"
                onClick={() => setReportTargetId(null)}
                aria-label="Tutup dialog laporan"
                className="cursor-pointer rounded p-1.5 text-[var(--yh-text-secondary)] hover:bg-[var(--yh-accent-soft)]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            <p className="text-xs text-[var(--yh-text-secondary)]">
              Laporan hanya mengirim metadata pelanggaran kepada Admin tanpa membuka isi percakapan pribadi Anda.
            </p>
            <select
              value={reportReason}
              onChange={(e) =>
                setReportReason(
                  e.target.value as "spam" | "harassment" | "impersonation" | "abuse" | "other"
                )
              }
              className="w-full rounded-[var(--yh-radius-control)] border border-[var(--yh-input-border)] bg-[var(--yh-input-bg)] px-3 py-2 text-sm text-[var(--yh-text-primary)]"
            >
              <option value="harassment">Pelecehan / Gangguan</option>
              <option value="spam">Spam</option>
              <option value="impersonation">Peniruan Identitas</option>
              <option value="abuse">Penyalahgunaan Platform</option>
              <option value="other">Lainnya</option>
            </select>
            <textarea
              rows={3}
              maxLength={1000}
              value={reportDetails}
              onChange={(e) => setReportDetails(e.target.value)}
              placeholder="Jelaskan singkat kejadian (opsional)..."
              className="w-full rounded-[var(--yh-radius-control)] border border-[var(--yh-input-border)] bg-[var(--yh-input-bg)] px-3 py-2 text-sm text-[var(--yh-text-primary)]"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setReportTargetId(null)}
                className="min-h-[40px] cursor-pointer rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] px-4 py-1.5 text-xs font-medium text-[var(--yh-text-secondary)]"
              >
                Batal
              </button>
              <button
                type="submit"
                className="min-h-[40px] cursor-pointer rounded-[var(--yh-radius-control)] bg-amber-600 px-4 py-1.5 text-xs font-semibold text-white hover:bg-amber-700"
              >
                Kirim Laporan
              </button>
            </div>
          </form>
        </div>
      )}
    </section>
  );
}

export default function ChatPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-6xl px-4 py-10 text-sm text-[var(--yh-text-secondary)]">
          Memuat ruang Chat Pribadi...
        </div>
      }
    >
      <ChatWorkspace />
    </Suspense>
  );
}
