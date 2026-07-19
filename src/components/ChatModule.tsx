import { useState, useRef, useEffect } from "react";
import { Send, Sparkles, MessageSquare, Bot, User, ArrowRight, Laptop, Smartphone, Headphones, Watch } from "lucide-react";
import { ChatMessage, Product } from "../types";

interface ChatModuleProps {
  onOpenProductDetail: (product: Product) => void;
}

const getProductIcon = (query: string = "") => {
  const q = query.toLowerCase();
  if (q.includes("laptop") || q.includes("macbook")) return <Laptop className="w-5 h-5 text-brand" />;
  if (q.includes("phone") || q.includes("smartphone") || q.includes("galaxy") || q.includes("mobile")) return <Smartphone className="w-5 h-5 text-[#FF8C00]" />;
  if (q.includes("headphone") || q.includes("audio") || q.includes("earbud")) return <Headphones className="w-5 h-5 text-[#00FF41]" />;
  return <Watch className="w-5 h-5 text-amber-400" />;
};

export default function ChatModule({ onOpenProductDetail }: ChatModuleProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: "welcome",
      role: "assistant",
      text: "Hello! I am your AI Shopping Assistant. I analyze products across Amazon, Flipkart, Croma, and Reliance Digital to find you the absolute best deals.\n\nTell me, **what kind of product are you searching for today**, or **what is your budget**?",
      timestamp: new Date().toISOString(),
      suggestions: [
        "Recommend a coding laptop",
        "Best phone under ₹50,000",
        "Top noise-cancelling headphones",
      ]
    }
  ]);
  const [inputText, setInputText] = useState("");
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  const handleSendMessage = async (textToSend: string) => {
    if (!textToSend.trim()) return;

    const userMsg: ChatMessage = {
      id: Math.random().toString(36).substr(2, 9),
      role: "user",
      text: textToSend,
      timestamp: new Date().toISOString()
    };

    setMessages(prev => [...prev, userMsg]);
    setInputText("");
    setLoading(true);

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: [...messages, userMsg] }),
      });
      const data = await response.json();

      setMessages(prev => [...prev, {
        id: Math.random().toString(36).substr(2, 9),
        role: "assistant",
        text: data.text,
        timestamp: new Date().toISOString(),
        suggestions: data.suggestions || [],
        recommendedProducts: data.recommendedProducts || []
      }]);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  // Helper to render simple markdown bold and lists in plain HTML safely
  const renderMessageText = (text: string) => {
    const lines = text.split("\n");
    return lines.map((line, idx) => {
      let content = line;
      
      // Bold transformation (**text** -> <strong>text</strong>)
      const boldRegex = /\*\*(.*?)\*\*/g;
      const parts = [];
      let lastIndex = 0;
      let match;
      
      while ((match = boldRegex.exec(line)) !== null) {
        parts.push(line.substring(lastIndex, match.index));
        parts.push(<strong key={match.index} className="text-white font-bold">{match[1]}</strong>);
        lastIndex = boldRegex.lastIndex;
      }
      parts.push(line.substring(lastIndex));

      // Bullet list item check
      const isBullet = line.trim().startsWith("- ") || line.trim().startsWith("* ");
      if (isBullet) {
        const bulletText = line.replace(/^[-*]\s+/, "");
        return (
          <li key={idx} className="list-disc ml-5 text-xs md:text-sm leading-relaxed text-slate-300 my-1">
            {parts.length > 1 ? parts : bulletText}
          </li>
        );
      }

      return (
        <p key={idx} className="text-xs md:text-sm leading-relaxed text-slate-300 my-1 min-h-[1.2rem]">
          {parts.length > 1 ? parts : content}
        </p>
      );
    });
  };

  return (
    <div className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-2xl flex flex-col h-[70vh] overflow-hidden relative shadow-2xl" id="chat_module">
      {/* Chat header */}
      <div className="border-b border-white/5 px-6 py-4 bg-[#0a0a0a]/60 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="bg-brand/10 border border-brand/20 p-2 rounded-lg text-brand">
            <Bot className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm md:text-base font-bold text-white font-display">Intelligent Assistant Chat</h3>
            <p className="text-[10px] text-gray-500 font-mono uppercase">Model: gemini-3.5-flash-latest</p>
          </div>
        </div>
        <div className="bg-[#00FF41]/10 border border-[#00FF41]/30 text-[#00FF41] text-[10px] font-mono px-2 py-0.5 rounded-full flex items-center gap-1 shadow-[0_0_10px_rgba(0,255,65,0.15)]">
          <span className="w-1.5 h-1.5 rounded-full bg-[#00FF41] animate-pulse"></span> ONLINE
        </div>
      </div>

      {/* Messages Feed */}
      <div className="flex-1 overflow-y-auto p-6 space-y-6">
        {messages.map((msg) => (
          <div key={msg.id} className={`flex items-start gap-3.5 max-w-[85%] ${msg.role === "user" ? "ml-auto flex-row-reverse" : ""}`}>
            {/* Avatar */}
            <div className={`p-2 rounded-lg border text-xs flex items-center justify-center shrink-0 ${
              msg.role === "user" 
                ? "bg-white/5 border-white/10 text-slate-300" 
                : "bg-brand/10 border border-brand/20 text-brand"
            }`}>
              {msg.role === "user" ? <User className="w-4 h-4" /> : <Bot className="w-4 h-4" />}
            </div>

            {/* Bubble */}
            <div className="space-y-3">
              <div className={`rounded-2xl px-4 py-3 border shadow-sm ${
                msg.role === "user"
                  ? "bg-brand border-brand text-white rounded-tr-none shadow-lg shadow-brand/15"
                  : "bg-white/5 border-white/5 text-slate-300 rounded-tl-none"
              }`}>
                <div className="space-y-1">
                  {msg.role === "user" ? (
                    <p className="text-xs md:text-sm leading-relaxed text-slate-100">{msg.text}</p>
                  ) : (
                    <ul className="space-y-0.5">
                      {renderMessageText(msg.text)}
                    </ul>
                  )}
                </div>
                <span className="text-[9px] text-slate-500 block text-right mt-1.5 font-mono">
                  {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </span>
              </div>              {/* Recommended products inline */}
              {msg.recommendedProducts && msg.recommendedProducts.length > 0 && (
                <div className="grid grid-cols-1 gap-3 pt-1">
                   {msg.recommendedProducts.map((p) => {
                    const lowest = p.stores.reduce((prev, curr) => (prev.price < curr.price ? prev : curr));
                    return (
                      <div 
                        key={p.id}
                        className="bg-black/40 border border-white/5 hover:border-brand/35 p-4 rounded-xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 transition-all group"
                      >
                        <div className="flex items-center gap-3">
                          <div className="bg-white/5 border border-white/5 p-2.5 rounded-lg">
                            {getProductIcon(p.imageQuery || p.category)}
                          </div>
                          <div className="space-y-0.5">
                            <span className="bg-brand/10 text-brand text-[9px] font-bold px-1.5 py-0.5 rounded uppercase font-mono border border-brand/20">
                              {p.brand}
                            </span>
                            <h4 className="text-xs font-semibold text-white line-clamp-1 group-hover:text-brand transition-colors">
                              {p.name}
                            </h4>
                            <p className="text-[10px] text-emerald-400 font-semibold">
                              Cheapest deal: ₹{lowest.price.toLocaleString()} on {lowest.store}
                            </p>
                          </div>
                        </div>

                        <button
                          onClick={() => onOpenProductDetail(p)}
                          className="bg-brand text-white font-bold px-3 py-1.5 rounded-lg text-[11px] cursor-pointer hover:bg-brand-hover transition-all shrink-0 inline-flex items-center gap-1 shadow-[0_4px_12px_rgba(255,78,0,0.2)]"
                        >
                          Compare Price <ArrowRight className="w-3 h-3" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Suggestions quick replies */}
              {msg.suggestions && msg.suggestions.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {msg.suggestions.map((sug, i) => (
                    <button
                      key={i}
                      onClick={() => handleSendMessage(sug)}
                      className="bg-[#050505] hover:bg-white/5 border border-white/5 text-[11px] text-slate-300 rounded-full px-3.5 py-1.5 cursor-pointer hover:border-brand/30 transition-all text-left"
                    >
                      {sug}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        ))}

        {/* AI typing/loading effect */}
        {loading && (
          <div className="flex items-start gap-3.5 max-w-[80%]">
            <div className="p-2 rounded-lg border bg-brand/10 border-brand/20 text-brand shrink-0">
              <Bot className="w-4 h-4 animate-spin" />
            </div>
            <div className="bg-[#050505] border border-white/5 rounded-2xl rounded-tl-none px-4 py-3.5 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-brand animate-bounce" style={{ animationDelay: "0ms" }} />
              <span className="w-2 h-2 rounded-full bg-brand animate-bounce" style={{ animationDelay: "150ms" }} />
              <span className="w-2 h-2 rounded-full bg-brand animate-bounce" style={{ animationDelay: "300ms" }} />
              <span className="text-[10px] text-slate-500 font-mono ml-1 uppercase">AI THINKING...</span>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input controls form */}
      <div className="border-t border-white/5 bg-[#0a0a0a]/60 p-4">
        <div className="flex items-center bg-[#151515] border border-white/10 focus-within:border-brand/50 rounded-full px-4 py-1 shadow-inner">
          <Sparkles className="w-4 h-4 text-slate-500 mr-2.5 shrink-0" />
          <input
            type="text"
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleSendMessage(inputText)}
            placeholder="Ask AI for product suggestions, alternatives, or compare features..."
            className="w-full bg-transparent py-3.5 px-1 outline-none text-xs md:text-sm text-slate-200 placeholder-slate-500"
          />
          <button
            onClick={() => handleSendMessage(inputText)}
            disabled={!inputText.trim() || loading}
            className="p-2.5 bg-brand hover:bg-brand-hover text-white rounded-full disabled:opacity-40 cursor-pointer transition-colors shrink-0 shadow-[0_2px_10px_rgba(255,78,0,0.25)]"
          >
            <Send className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
