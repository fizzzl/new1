import { motion } from "motion/react";
import ReactMarkdown from "react-markdown";
import { cn } from "../lib/utils";
import { Bot, User, Check, Copy } from "lucide-react";
import { useState } from "react";

interface ChatMessageProps {
  role: "user" | "assistant";
  content: string;
  isStreaming?: boolean;
}

export const ChatMessage = ({ role, content, isStreaming }: ChatMessageProps) => {
  const isAssistant = role === "assistant";
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className={cn(
        "group flex w-full gap-4 p-4 md:p-6 transition-colors",
        isAssistant ? "bg-zinc-50/50" : "bg-transparent"
      )}
    >
      <div className={cn(
        "flex h-8 w-8 shrink-0 select-none items-center justify-center rounded-lg border shadow-sm transition-transform active:scale-95",
        isAssistant ? "bg-white text-zinc-900" : "bg-zinc-900 text-white"
      )}>
        {isAssistant ? <Bot size={18} /> : <User size={18} />}
      </div>
      <div className="flex-1 space-y-2 overflow-hidden px-1 relative">
        <div className="prose prose-zinc prose-sm md:prose-base max-w-none break-words">
          <ReactMarkdown>{content}</ReactMarkdown>
          {isStreaming && <span className="inline-block h-4 w-1 animate-pulse bg-zinc-400 align-middle ml-1" />}
        </div>
        
        {isAssistant && !isStreaming && (
          <div className="absolute right-0 top-0 opacity-0 group-hover:opacity-100 transition-opacity">
            <button
              onClick={handleCopy}
              className="flex items-center gap-1.5 rounded-md border border-zinc-200 bg-white px-2 py-1 text-[10px] font-medium text-zinc-500 hover:bg-zinc-50 transition-colors shadow-sm"
              title="Copy to clipboard"
            >
              {copied ? (
                <>
                  <Check size={12} className="text-green-500" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy size={12} />
                  <span>Copy</span>
                </>
              )}
            </button>
          </div>
        )}
      </div>
    </motion.div>
  );
};
