"use client";

import React, { useState, useEffect, useRef } from "react";
import PageHeader from "@/components/PageHeader";
import VoiceButton, { speak, SPEECH_STATE_EVENT } from "@/components/VoiceButton";
import Markdown from "@/components/Markdown";
import { useAuth } from "@/lib/AuthContext";
import { useLanguage } from "@/lib/LanguageContext";
import { mockDb, ChatSession } from "@/lib/supabase";
import { Send, Volume2, VolumeX, Trash2, MessageSquare, Plus, Menu, X } from "lucide-react";

interface Message {
  role: "user" | "assistant";
  content: string;
  timestamp: string;
}

export default function AgriGptPage() {
  const { user } = useAuth();
  const { t, locale } = useLanguage();

  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const [speakingText, setSpeakingText] = useState("");

  useEffect(() => {
    const handleSpeech = (e: any) => {
      setSpeakingText(e.detail.text || "");
    };
    if (typeof window !== "undefined") {
      setSpeakingText((window as any).__currentlySpeakingText || "");
    }
    window.addEventListener(SPEECH_STATE_EVENT, handleSpeech);
    return () => window.removeEventListener(SPEECH_STATE_EVENT, handleSpeech);
  }, []);

  // Load chat history on mount
  useEffect(() => {
    if (!user) return;
    loadSessions();
  }, [user]);

  // Scroll to bottom on messages update
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const loadSessions = async () => {
    if (!user) return;
    const history = await mockDb.getChatSessionsByUser(user.id);
    setSessions(history);
    if (history.length > 0) {
      // select most recent by default
      setActiveSessionId(history[0].id);
      setMessages(history[0].messages.map(m => ({
        role: m.role as "user" | "assistant",
        content: m.content,
        timestamp: m.timestamp
      })));
    } else {
      startNewChat();
    }
  };

  const startNewChat = () => {
    setMessages([
      {
        role: "assistant",
        content: locale === "bn" 
          ? "আসসালামু আলাইকুম! আমি এগ্রিজিপিটি কৃষি সহায়ক। ফসলের সমস্যা বা সার-কীটনাশক সম্পর্কে যেকোনো প্রশ্ন করুন।" 
          : "Assalamu Alaikum! I am AgriGPT. Ask me any questions about crop diseases, pest control, fertilizers, or prices.",
        timestamp: new Date().toLocaleTimeString(locale === "bn" ? "bn-BD" : "en-US", { hour: "2-digit", minute: "2-digit" }),
      },
    ]);
    setActiveSessionId(null);
    setInput("");
    setErrorMsg("");
  };

  const handleSelectSession = (session: ChatSession) => {
    setActiveSessionId(session.id);
    setMessages(session.messages.map(m => ({
      role: m.role as "user" | "assistant",
      content: m.content,
      timestamp: m.timestamp
    })));
    setSidebarOpen(false);
    setErrorMsg("");
  };

  const handleDeleteSession = async (sessionId: string) => {
    const confirmDelete = window.confirm(
      locale === "bn"
        ? "আপনি কি নিশ্চিতভাবে এই চ্যাটটি মুছে ফেলতে চান?"
        : "Are you sure you want to delete this chat session?"
    );
    if (!confirmDelete) return;

    try {
      const success = await mockDb.deleteChatSession(sessionId);
      if (success) {
        if (activeSessionId === sessionId) {
          const remainingSessions = sessions.filter((s) => s.id !== sessionId);
          if (remainingSessions.length > 0) {
            handleSelectSession(remainingSessions[0]);
          } else {
            startNewChat();
          }
        }
        const history = await mockDb.getChatSessionsByUser(user!.id);
        setSessions(history);
      } else {
        alert(locale === "bn" ? "চ্যাট মুছতে সমস্যা হয়েছে।" : "Failed to delete chat session.");
      }
    } catch (e) {
      console.error(e);
      alert(locale === "bn" ? "একটি সমস্যা হয়েছে।" : "An error occurred.");
    }
  };

  const handleDeleteActiveChat = async () => {
    if (!activeSessionId) {
      startNewChat();
      return;
    }

    const confirmDelete = window.confirm(
      locale === "bn"
        ? "আপনি কি নিশ্চিতভাবে এই চ্যাটটি মুছে ফেলতে চান?"
        : "Are you sure you want to delete this chat session?"
    );
    if (!confirmDelete) return;

    try {
      const success = await mockDb.deleteChatSession(activeSessionId);
      if (success) {
        startNewChat();
        const history = await mockDb.getChatSessionsByUser(user!.id);
        setSessions(history);
      } else {
        alert(locale === "bn" ? "চ্যাট মুছতে সমস্যা হয়েছে।" : "Failed to delete chat session.");
      }
    } catch (e) {
      console.error(e);
      alert(locale === "bn" ? "একটি সমস্যা হয়েছে।" : "An error occurred.");
    }
  };

  const handleSend = async (textToSend?: string) => {
    const text = (textToSend || input).trim();
    if (!text || !user) return;

    setErrorMsg("");
    const userMsg: Message = {
      role: "user",
      content: text,
      timestamp: new Date().toLocaleTimeString(locale === "bn" ? "bn-BD" : "en-US", { hour: "2-digit", minute: "2-digit" }),
    };

    const updatedMessages = [...messages, userMsg];
    setMessages(updatedMessages);
    setInput("");
    setLoading(true);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: updatedMessages.map((m) => ({ role: m.role, content: m.content })),
          userId: user.id,
          locale,
        }),
      });

      const data = await res.json();

      if (res.ok && data.reply) {
        const assistantMsg: Message = {
          role: "assistant",
          content: data.reply,
          timestamp: new Date().toLocaleTimeString(locale === "bn" ? "bn-BD" : "en-US", { hour: "2-digit", minute: "2-digit" }),
        };

        const finalMessages = [...updatedMessages, assistantMsg];
        setMessages(finalMessages);

        // Save session in database
        if (activeSessionId) {
          await mockDb.createChatSession(user.id, finalMessages); // will overwrite/create
        } else {
          const newSession = await mockDb.createChatSession(user.id, finalMessages);
          setActiveSessionId(newSession.id);
          loadSessions();
        }
      } else {
        setErrorMsg(data.error || t("common.error"));
      }
    } catch {
      setErrorMsg(t("common.error"));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="font-bangla flex h-[calc(100vh-125px)] bg-slate-50 overflow-hidden">
      {/* Desktop Sidebar (visible on md and larger) */}
      <aside className="hidden md:flex flex-col w-64 border-r border-emerald-100 bg-white p-4 shrink-0">
        <div className="flex justify-between items-center mb-6">
          <h3 className="text-sm font-bold text-gray-800">{t("chat.historySidebar")}</h3>
        </div>

        <button
          onClick={startNewChat}
          className="tap flex items-center justify-center gap-2 border-2 border-emerald-500 border-dashed text-emerald-700 text-xs font-bold rounded-2xl bg-emerald-50/50 mb-4 hover:bg-emerald-50 py-2.5"
        >
          <Plus size={16} />
          <span>{t("chat.clearHistory")}</span>
        </button>

        <div className="flex-1 overflow-y-auto space-y-1.5 no-scrollbar">
          {sessions.map((s) => {
            const lastMsg = s.messages[s.messages.length - 1]?.content || "";
            return (
              <div
                key={s.id}
                className={`group flex items-center justify-between rounded-xl text-xs font-semibold transition-all ${
                  activeSessionId === s.id
                    ? "bg-emerald-600 text-white"
                    : "bg-slate-50 hover:bg-slate-100 text-gray-600"
                }`}
              >
                <button
                  onClick={() => handleSelectSession(s)}
                  className="flex-1 text-left p-3 truncate block text-xs"
                >
                  <div className="flex items-center gap-1.5">
                    <MessageSquare size={13} className="shrink-0" />
                    <span className="truncate">{lastMsg}</span>
                  </div>
                </button>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    handleDeleteSession(s.id);
                  }}
                  className={`p-2 mr-1 rounded-lg transition-colors hover:bg-black/15 shrink-0 ${
                    activeSessionId === s.id ? "text-emerald-100 hover:text-white" : "text-gray-400 hover:text-rose-600"
                  }`}
                  title={locale === "bn" ? "চ্যাট মুছুন" : "Delete Chat"}
                >
                  <Trash2 size={14} />
                </button>
              </div>
            );
          })}
        </div>
      </aside>

      {/* Main Chat Dialog Container */}
      <div className="flex-1 flex flex-col relative h-full overflow-hidden">
        {/* Mobile Sidebar Drawer (hidden on desktop) */}
        {sidebarOpen && (
          <div className="absolute inset-0 z-50 bg-black/40 flex justify-start md:hidden">
            <div className="w-64 bg-white h-full p-4 flex flex-col shadow-xl animate-in slide-in-from-left duration-200">
              <div className="flex justify-between items-center mb-6">
                <h3 className="text-sm font-bold text-gray-800">{t("chat.historySidebar")}</h3>
                <button onClick={() => setSidebarOpen(false)} className="p-1.5 text-gray-400 hover:text-gray-600 rounded-lg">
                  <X size={18} />
                </button>
              </div>

              <button
                onClick={() => {
                  startNewChat();
                  setSidebarOpen(false);
                }}
                className="tap flex items-center justify-center gap-2 border-2 border-emerald-500 border-dashed text-emerald-700 text-xs font-bold rounded-2xl bg-emerald-50/50 mb-4 hover:bg-emerald-50"
              >
                <Plus size={16} />
                <span>{t("chat.clearHistory")}</span>
              </button>

              <div className="flex-1 overflow-y-auto space-y-1.5 no-scrollbar">
                {sessions.map((s) => {
                  const lastMsg = s.messages[s.messages.length - 1]?.content || "";
                  return (
                    <div
                      key={s.id}
                      className={`group flex items-center justify-between rounded-xl text-xs font-semibold ${
                        activeSessionId === s.id
                          ? "bg-emerald-600 text-white"
                          : "bg-slate-50 hover:bg-slate-100 text-gray-600"
                      }`}
                    >
                      <button
                        onClick={() => handleSelectSession(s)}
                        className="flex-1 text-left p-3 truncate block text-xs"
                      >
                        <div className="flex items-center gap-1.5">
                          <MessageSquare size={13} className="shrink-0" />
                          <span className="truncate">{lastMsg}</span>
                        </div>
                      </button>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDeleteSession(s.id);
                        }}
                        className={`p-2 mr-1 rounded-lg transition-colors hover:bg-black/15 shrink-0 ${
                          activeSessionId === s.id ? "text-emerald-100 hover:text-white" : "text-gray-400 hover:text-rose-600"
                        }`}
                        title={locale === "bn" ? "চ্যাট মুছুন" : "Delete Chat"}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
            <div className="flex-1" onClick={() => setSidebarOpen(false)}></div>
          </div>
        )}

        {/* Chat header */}
        <header className="sticky top-0 z-30 flex items-center justify-between border-b border-emerald-100 bg-white/95 px-4 py-3 backdrop-blur shadow-sm">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSidebarOpen(true)}
              className="tap flex h-9 w-9 items-center justify-center rounded-xl bg-slate-50 text-gray-600 md:hidden"
            >
              <Menu size={20} />
            </button>
            <div>
              <h1 className="text-md font-bold text-emerald-800">{t("chat.title")}</h1>
              <p className="text-[10px] text-gray-500">{t("chat.subtitle")}</p>
            </div>
          </div>

          <button
            onClick={handleDeleteActiveChat}
            title={t("chat.clearHistory")}
            className="tap flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
          >
            <Trash2 size={16} />
          </button>
        </header>

        {/* Messages listing */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4 no-scrollbar">
          {messages.map((m, idx) => (
            <div key={idx} className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
              <div
                className={`max-w-[85%] md:max-w-[70%] rounded-3xl p-4 card-shadow ${
                  m.role === "user"
                    ? "bg-white text-gray-800 rounded-tr-none border border-emerald-50"
                    : "bg-emerald-600 text-white rounded-tl-none"
                }`}
              >
                {m.role === "assistant" ? (
                  <Markdown content={m.content} className="text-sm leading-relaxed" />
                ) : (
                  <p className="text-sm leading-relaxed whitespace-pre-line">{m.content}</p>
                )}
                <div className="mt-2 flex items-center justify-between gap-4 text-[10px]">
                  <span className={m.role === "user" ? "text-gray-400" : "text-emerald-100"}>{m.timestamp}</span>
                  {m.role === "assistant" && (
                    <button
                      onClick={() => speak(m.content, locale === "bn" ? "bn-BD" : "en-US")}
                      className={`flex items-center justify-center p-1 rounded-full text-white active:scale-95 transition-all ${
                        speakingText === m.content ? "bg-rose-500 hover:bg-rose-600 animate-pulse" : "bg-emerald-500 hover:bg-emerald-700"
                      }`}
                      title={speakingText === m.content ? (locale === "bn" ? "মিউট করুন" : "Mute") : (locale === "bn" ? "শুনুন" : "Listen")}
                    >
                      {speakingText === m.content ? <VolumeX size={13} /> : <Volume2 size={13} />}
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}

          {loading && (
            <div className="flex justify-start">
              <div className="bg-emerald-600 text-white rounded-3xl rounded-tl-none p-4 card-shadow max-w-[80%] flex items-center gap-2">
                <span className="h-2 w-2 bg-white rounded-full animate-bounce"></span>
                <span className="h-2 w-2 bg-white rounded-full animate-bounce delay-100"></span>
                <span className="h-2 w-2 bg-white rounded-full animate-bounce delay-200"></span>
              </div>
            </div>
          )}

          {errorMsg && (
            <div className="bg-rose-50 text-rose-700 p-3 rounded-2xl text-xs font-semibold border border-rose-100 text-center">
              ⚠️ {errorMsg}
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Input panel */}
        <footer className="p-3 border-t border-emerald-100 bg-white flex items-center gap-2 shadow-[0_-4px_16px_rgba(29,158,117,0.04)]">
          <VoiceButton
            onResult={(t) => handleSend(t)}
            onError={(msg) => setErrorMsg(msg)}
          />

          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSend();
            }}
            className="flex-1 flex gap-2"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={t("chat.placeholder")}
              className="flex-1 px-4 py-2.5 rounded-2xl border border-gray-200 text-sm outline-none focus:border-emerald-500 transition-colors"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              className="tap flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-white disabled:opacity-40 active:scale-95 hover:bg-emerald-700 shadow-md transition-all"
            >
              <Send size={16} />
            </button>
          </form>
        </footer>
      </div>
    </div>
  );
}
