"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { MessageCircle, Send, X } from "lucide-react";

const MAX_HISTORY = 12;

const GREETING =
  "Cześć! Jestem asystentem AI firmy STALINK. Zapytaj mnie o strony internetowe, automatyzację AI, projekty lub wycenę.";

type ChatMessage = {
  role: "user" | "assistant";
  content: string;
};

export function ChatWidget() {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    { role: "assistant", content: GREETING },
  ]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  // Pamietamy, czy panel byl otwarty, zeby po zamknieciu oddac fokus
  // przyciskowi (WCAG 2.4.3 Kolejnosc fokusu).
  const wasOpenRef = useRef(false);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight });
  }, [messages, isOpen]);

  // WCAG 2.4.3 — po otwarciu fokus trafia do pola wiadomosci,
  // po zamknieciu wraca na przycisk otwierajacy czat.
  useEffect(() => {
    if (isOpen) {
      wasOpenRef.current = true;
      inputRef.current?.focus();
    } else if (wasOpenRef.current) {
      wasOpenRef.current = false;
      triggerRef.current?.focus();
    }
  }, [isOpen]);

  // Escape zamyka panel (wzorzec WAI-ARIA dla dialogu).
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.stopPropagation();
        setIsOpen(false);
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [isOpen]);

  useEffect(() => {
    const handleOpenChat = () => setIsOpen(true);
    window.addEventListener("open-chat", handleOpenChat);
    return () => window.removeEventListener("open-chat", handleOpenChat);
  }, []);

  const sendMessage = useCallback(async () => {
    const content = input.trim();
    if (!content || isLoading) return;

    const nextMessages = [...messages, { role: "user", content } as const];
    setMessages(nextMessages);
    setInput("");
    setIsLoading(true);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        // Wysylamy tylko ogon rozmowy - serwer i tak odrzuca dluzsza historie.
        body: JSON.stringify({ messages: nextMessages.slice(-MAX_HISTORY) }),
      });

      const data = (await res.json().catch(() => null)) as {
        message?: string;
      } | null;

      if (!data?.message) {
        throw new Error("Request failed");
      }

      setMessages((prev) => [
        ...prev,
        { role: "assistant", content: data.message as string },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content:
            "Przepraszam, coś poszło nie tak. Napisz na seweryn.stalinger@stalink.pl lub zadzwoń +48 531 087 939.",
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  }, [input, isLoading, messages]);

  return (
    <div
      className={
        isOpen
          ? "fixed inset-0 z-[1000] sm:inset-auto sm:bottom-6 sm:right-6"
          : "fixed bottom-6 right-6 z-[1000]"
      }
    >
      {isOpen && (
        <div
          ref={panelRef}
          role="dialog"
          aria-label="Czat z asystentem AI firmy STALINK"
          className="flex h-[100dvh] w-full flex-col overflow-hidden border border-cyan-400/15 bg-[#070a17] shadow-2xl shadow-black/60 sm:mb-4 sm:h-[480px] sm:w-[380px] sm:rounded-3xl"
          style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
        >
          <div
            className="flex items-center justify-between border-b border-cyan-400/15 bg-white/[0.03] px-5 py-4"
            style={{ paddingTop: "calc(env(safe-area-inset-top) + 1rem)" }}
          >
            <h2
              id="stalink-chat-title"
              className="text-sm font-black uppercase tracking-[0.2em] text-white"
            >
              Asystent <span className="text-cyan-400">STALINK</span>
            </h2>

            <button
              type="button"
              onClick={() => setIsOpen(false)}
              aria-label="Zamknij czat"
              className="flex h-11 w-11 items-center justify-center rounded-full text-slate-300 transition hover:text-white"
            >
              <X size={22} aria-hidden="true" focusable="false" />
            </button>
          </div>

          {/* WCAG 4.1.3 Komunikaty o stanie — nowe wiadomosci sa ogłaszane
              przez czytnik ekranu. */}
          <div
            ref={scrollRef}
            role="log"
            aria-live="polite"
            aria-relevant="additions text"
            aria-label="Historia rozmowy"
            className="flex-1 space-y-3 overflow-y-auto px-4 py-4"
          >
            {messages.map((message, index) => (
              <div
                key={index}
                className={`max-w-[88%] rounded-2xl px-4 py-3 text-[15px] leading-6 sm:max-w-[85%] sm:text-sm ${
                  message.role === "user"
                    ? "ml-auto bg-cyan-500 text-[#05060f]"
                    : "bg-white/[0.06] text-slate-200"
                }`}
              >
                <span className="sr-only">
                  {message.role === "user" ? "Ty: " : "Asystent: "}
                </span>
                {message.content}
              </div>
            ))}

            {isLoading && (
              <div
                role="status"
                className="max-w-[88%] rounded-2xl bg-white/[0.06] px-4 py-3 text-[15px] text-slate-300 sm:max-w-[85%] sm:text-sm"
              >
                Piszę odpowiedź...
              </div>
            )}
          </div>

          <div className="flex items-center gap-2 border-t border-cyan-400/15 p-3">
            {/* WCAG 1.3.1 / 4.1.2 — pole ma etykiete, nie tylko placeholder. */}
            <label htmlFor="stalink-chat-input" className="sr-only">
              Treść wiadomości do asystenta
            </label>
            <input
              id="stalink-chat-input"
              ref={inputRef}
              value={input}
              onChange={(event) => setInput(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  event.preventDefault();
                  void sendMessage();
                }
              }}
              placeholder="Napisz wiadomość..."
              autoComplete="off"
              className="flex-1 rounded-full border border-white/40 bg-black/40 px-4 py-3 text-base text-white placeholder:text-slate-400 focus:border-cyan-400 sm:text-sm"
            />

            <button
              type="button"
              onClick={() => void sendMessage()}
              disabled={isLoading || !input.trim()}
              aria-label="Wyślij wiadomość"
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-cyan-500 text-[#05060f] transition hover:bg-cyan-400 disabled:opacity-40"
            >
              <Send size={18} aria-hidden="true" focusable="false" />
            </button>
          </div>
        </div>
      )}

      {/* Przycisk zostaje w DOM takze przy otwartym panelu, zeby fokus mial
          gdzie wrocic po zamknieciu (WCAG 2.4.3). Na malych ekranach panel
          zajmuje caly ekran, wiec przycisk jest wtedy ukryty. */}
      <button
        type="button"
        ref={triggerRef}
        onClick={() => setIsOpen((prev) => !prev)}
        aria-expanded={isOpen}
        aria-label={isOpen ? "Zamknij czat" : "Otwórz czat z asystentem AI"}
        className={`${
          isOpen ? "hidden sm:flex" : "flex"
        } h-14 w-14 items-center justify-center rounded-full bg-cyan-500 text-[#05060f] shadow-[0_0_25px_rgba(34,211,238,0.5)] transition hover:bg-cyan-400 sm:ml-auto`}
      >
        {isOpen ? (
          <X size={26} aria-hidden="true" focusable="false" />
        ) : (
          <MessageCircle size={26} aria-hidden="true" focusable="false" />
        )}
      </button>
    </div>
  );
}
