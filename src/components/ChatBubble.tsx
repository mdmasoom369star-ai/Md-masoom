import React from 'react';
import { Bot, User, ExternalLink } from 'lucide-react';
import Markdown from 'react-markdown';
import { cn } from '../lib/utils';
import { motion } from 'motion/react';

interface ChatBubbleProps {
  role: 'user' | 'model';
  content: string;
  sources?: { uri: string; title: string }[];
}

export const ChatBubble: React.FC<ChatBubbleProps> = ({ role, content, sources }) => {
  const isUser = role === 'user';

  return (
    <motion.div
      initial={{ opacity: 0, y: 20, scale: 0.95 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, scale: 0.95 }}
      transition={{ 
        type: "spring",
        stiffness: 260,
        damping: 20,
        opacity: { duration: 0.2 }
      }}
      className={cn(
        "flex w-full gap-3 mb-6 group",
        isUser ? "flex-row-reverse" : "flex-row"
      )}
    >
      <motion.div 
        initial={{ scale: 0 }}
        animate={{ scale: 1 }}
        transition={{ delay: 0.1, type: "spring", stiffness: 500, damping: 30 }}
        className={cn(
          "flex h-8 w-8 shrink-0 select-none items-center justify-center rounded-full border shadow-sm transition-transform group-hover:scale-110",
          isUser ? "bg-white border-zinc-200" : "bg-zinc-900 border-zinc-800 text-white"
        )}
      >
        {isUser ? <User size={16} /> : <Bot size={16} />}
      </motion.div>
      <div className={cn(
        "flex flex-col gap-1 max-w-[80%]",
        isUser ? "items-end" : "items-start"
      )}>
        <motion.div 
          whileHover={{ scale: 1.01 }}
          className={cn(
            "px-4 py-2.5 rounded-2xl text-sm leading-relaxed shadow-sm transition-shadow hover:shadow-md",
            isUser 
              ? "bg-zinc-900 text-white rounded-tr-none" 
              : "bg-white border border-zinc-100 text-zinc-800 rounded-tl-none"
          )}
        >
          <div className={cn(
            "markdown-body prose prose-sm max-w-none prose-zinc",
            (content.includes("# 📰") || content.includes("# 🗞️")) && "font-serif prose-headings:font-serif prose-p:leading-relaxed prose-h1:text-center prose-h1:border-b-2 prose-h1:border-zinc-800 prose-h1:pb-4 prose-h1:uppercase prose-h1:tracking-widest"
          )}>
            <Markdown>{content}</Markdown>
          </div>
        </motion.div>

        {sources && sources.length > 0 && (
          <div className="flex flex-wrap gap-2 mt-2">
            {sources.map((source, i) => (
              <a
                key={i}
                href={source.uri}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-1.5 px-2 py-1 bg-zinc-100 hover:bg-zinc-200 text-zinc-600 rounded-md text-[10px] font-medium transition-colors border border-zinc-200"
              >
                <ExternalLink size={10} />
                <span className="truncate max-w-[120px]">{source.title}</span>
              </a>
            ))}
          </div>
        )}
      </div>
    </motion.div>
  );
};

