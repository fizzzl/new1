/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Plus, PanelLeft, Settings, Trash2 } from "lucide-react";
import { getAI, MODELS } from "./services/gemini";
import { ChatMessage } from "./components/ChatMessage";
import { ChatInput } from "./components/ChatInput";
import { cn } from "./lib/utils";

interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
}

interface ChatSession {
  id: string;
  title: string;
  messages: Message[];
  updatedAt: number;
}

export default function App() {
  const [sessions, setSessions] = useState<ChatSession[]>(() => {
    const saved = localStorage.getItem("aura-sessions");
    return saved ? JSON.parse(saved) : [];
  });
  const [currentSessionId, setCurrentSessionId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [streamingMessage, setStreamingMessage] = useState("");
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  const currentSession = sessions.find(s => s.id === currentSessionId) || null;

  useEffect(() => {
    localStorage.setItem("aura-sessions", JSON.stringify(sessions));
  }, [sessions]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [currentSession?.messages, streamingMessage]);

  const createNewSession = () => {
    const newSession: ChatSession = {
      id: crypto.randomUUID(),
      title: "New Chat",
      messages: [],
      updatedAt: Date.now(),
    };
    setSessions([newSession, ...sessions]);
    setCurrentSessionId(newSession.id);
  };

  const handleSend = async (content: string) => {
    let activeSessionId = currentSessionId;
    
    // Create session if none exists
    if (!activeSessionId) {
      const newSession: ChatSession = {
        id: crypto.randomUUID(),
        title: content.slice(0, 30) + (content.length > 30 ? "..." : ""),
        messages: [],
        updatedAt: Date.now(),
      };
      setSessions([newSession, ...sessions]);
      activeSessionId = newSession.id;
      setCurrentSessionId(newSession.id);
    }

    const userMessage: Message = { id: crypto.randomUUID(), role: "user", content };
    
    setSessions(prev => prev.map(s => 
      s.id === activeSessionId 
        ? { ...s, messages: [...s.messages, userMessage], title: s.messages.length === 0 ? content.slice(0, 30) : s.title, updatedAt: Date.now() }
        : s
    ).sort((a, b) => b.updatedAt - a.updatedAt));

    setIsLoading(true);
    setStreamingMessage("");
    
    try {
      const ai = getAI();
      const chat = ai.chats.create({
        model: MODELS.flash,
        history: currentSession?.messages.map(m => ({
          role: m.role === "user" ? "user" : "model",
          parts: [{ text: m.content }]
        })) || []
      });

      const response = await chat.sendMessageStream({ message: content });
      
      let fullContent = "";
      for await (const chunk of response) {
        const text = chunk.text;
        fullContent += text;
        setStreamingMessage(fullContent);
      }

      const assistantMessage: Message = { id: crypto.randomUUID(), role: "assistant", content: fullContent };
      setSessions(prev => prev.map(s => 
        s.id === activeSessionId 
          ? { ...s, messages: [...s.messages, assistantMessage], updatedAt: Date.now() }
          : s
      ));
    } catch (error) {
      console.error("AI Error:", error);
      const errorMessage: Message = { 
        id: crypto.randomUUID(), 
        role: "assistant", 
        content: "I'm sorry, I encountered an error. Please try again or check your configuration." 
      };
      setSessions(prev => prev.map(s => 
        s.id === activeSessionId ? { ...s, messages: [...s.messages, errorMessage] } : s
      ));
    } finally {
      setIsLoading(false);
      setStreamingMessage("");
    }
  };

  const deleteSession = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setSessions(prev => prev.filter(s => s.id !== id));
    if (currentSessionId === id) setCurrentSessionId(null);
  };

  return (
    <div className="flex h-screen w-full bg-white text-zinc-900 overflow-hidden font-sans">
      {/* Sidebar */}
      <AnimatePresence initial={false}>
        {isSidebarOpen && (
          <motion.aside
            initial={{ width: 0, opacity: 0 }}
            animate={{ width: 280, opacity: 1 }}
            exit={{ width: 0, opacity: 0 }}
            className="group flex flex-col border-r border-zinc-100 bg-zinc-50/30"
          >
            <div className="flex items-center justify-between p-4 px-6 mt-4">
              <h1 className="text-xl font-medium tracking-tight">Aura</h1>
              <button 
                onClick={createNewSession}
                className="rounded-lg p-2 hover:bg-zinc-200/50 transition-colors"
                title="New Chat"
              >
                <Plus size={18} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-4 py-2 space-y-1">
              {sessions.map(session => (
                <button
                  key={session.id}
                  onClick={() => setCurrentSessionId(session.id)}
                  className={cn(
                    "group relative flex w-full items-center gap-3 rounded-xl px-4 py-3 text-left text-sm transition-all",
                    currentSessionId === session.id 
                      ? "bg-zinc-200/60 shadow-sm" 
                      : "hover:bg-zinc-200/30"
                  )}
                >
                  <span className="flex-1 truncate pr-8">{session.title}</span>
                  <button
                    onClick={(e) => deleteSession(session.id, e)}
                    className="absolute right-3 opacity-0 group-hover:opacity-100 p-1 hover:text-red-500 transition-all"
                  >
                    <Trash2 size={14} />
                  </button>
                </button>
              ))}
            </div>

            <div className="mt-auto border-t border-zinc-100 p-4">
              <button className="flex w-full items-center gap-3 rounded-lg px-4 py-2 text-sm text-zinc-500 hover:bg-zinc-200/30 transition-colors">
                <Settings size={18} />
                Settings
              </button>
            </div>
          </motion.aside>
        )}
      </AnimatePresence>

      {/* Main Content */}
      <main className="flex flex-1 flex-col relative h-full">
        {/* Navbar */}
        <header className="flex h-16 items-center justify-between border-b border-zinc-100 px-6 backdrop-blur-md bg-white/80 z-10 sticky top-0">
          <div className="flex items-center gap-4">
            <button 
              onClick={() => setIsSidebarOpen(!isSidebarOpen)}
              className="rounded-lg p-2 hover:bg-zinc-100 transition-colors"
            >
              <PanelLeft size={20} className="text-zinc-500" />
            </button>
            {!isSidebarOpen && <span className="font-medium">Aura</span>}
          </div>
          <div className="flex items-center gap-4">
             {currentSession && <span className="text-xs text-zinc-400 font-mono tracking-widest uppercase">Flash 3</span>}
          </div>
        </header>

        {/* Message area */}
        <div className="flex-1 overflow-y-auto">
          {!currentSession || currentSession.messages.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center p-8 text-center max-w-2xl mx-auto">
              <motion.div
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ duration: 0.5, ease: "easeOut" }}
                className="mb-8 h-20 w-20 flex items-center justify-center rounded-3xl bg-zinc-900 text-white shadow-2xl"
              >
                <Plus size={32} />
              </motion.div>
              <h2 className="mb-3 text-3xl font-medium tracking-tight">How can I help you today?</h2>
              <p className="text-zinc-500 leading-relaxed">
                Connect with Aura to brainstorm, code, or just explore ideas. 
                Your personal AI workspace is ready.
              </p>
              
              <div className="mt-12 grid grid-cols-1 md:grid-cols-2 gap-4 w-full">
                {[
                  "Write a React hook for debouncing",
                  "Explain quantum entanglement simply",
                  "Design a minimalist workspace",
                  "Help me debug a CSS issue"
                ].map((prompt, idx) => (
                  <button
                    key={idx}
                    onClick={() => handleSend(prompt)}
                    className="flex flex-col items-start gap-2 rounded-2xl border border-zinc-100 bg-zinc-50/50 p-4 text-left transition-all hover:border-zinc-200 hover:bg-zinc-100"
                  >
                    <span className="text-sm font-medium">{prompt}</span>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="mx-auto max-w-3xl py-8">
              {currentSession.messages.map((m) => (
                <ChatMessage key={m.id} role={m.role} content={m.content} />
              ))}
              {streamingMessage && (
                <ChatMessage role="assistant" content={streamingMessage} isStreaming={true} />
              )}
              <div ref={messagesEndRef} />
            </div>
          )}
        </div>

        {/* Input area */}
        <ChatInput 
          onSend={handleSend} 
          isLoading={isLoading} 
          onStop={() => {}} // Not implemented yet
        />
      </main>
    </div>
  );
}

