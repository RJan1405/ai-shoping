import { useState, useEffect } from "react";
import { 
  Search, Bot, Bell, Shield, Menu, Sparkles, LayoutDashboard,
  LogOut, PlayCircle, Radio, X, CheckSquare, Layers
} from "lucide-react";
import SearchModule from "./components/SearchModule";
import ChatModule from "./components/ChatModule";
import AlertsModule from "./components/AlertsModule";
import AdminModule from "./components/AdminModule";
import { Product } from "./types";

interface Notification {
  id: string;
  title: string;
  message: string;
  timestamp: string;
  read: boolean;
  type: "price_drop" | "general" | "alert_triggered";
}

export default function App() {
  const [activeTab, setActiveTab] = useState<"search" | "chat" | "alerts" | "admin">("search");
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [showNotifDropdown, setShowNotifDropdown] = useState(false);
  const [analyticsRefreshTrigger, setAnalyticsRefreshTrigger] = useState(0);

  // Floating toast states
  const [toast, setToast] = useState<{ title: string; message: string; type: string } | null>(null);

  // Handle direct modal routing from chat
  const [productDetailToOpen, setProductDetailToOpen] = useState<Product | null>(null);

  const fetchNotifications = async () => {
    try {
      const res = await fetch("/api/notifications");
      const data = await res.json();
      setNotifications(data || []);
      setUnreadCount((data || []).filter((n: Notification) => !n.read).length);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchNotifications();
    // Poll notifications every 5 seconds for simulation responsiveness
    const timer = setInterval(fetchNotifications, 5000);
    return () => clearInterval(timer);
  }, []);

  const handleAddNotification = (title: string, message: string, type: "price_drop" | "alert_triggered" | "general") => {
    setToast({ title, message, type });
    fetchNotifications();
    setTimeout(() => {
      setToast(null);
    }, 5000);
  };

  const handleMarkRead = async (id: string) => {
    try {
      await fetch("/api/notifications/read", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id })
      });
      fetchNotifications();
    } catch (err) {
      console.error(err);
    }
  };

  const triggerRefreshAnalytics = () => {
    setAnalyticsRefreshTrigger(prev => prev + 1);
  };

  return (
    <div className="min-h-screen text-slate-100 font-sans flex flex-col justify-between">
      
      {/* Dynamic Floating Toast Alert */}
      {toast && (
        <div className="fixed bottom-6 right-6 z-50 bg-[#0a0a0a]/90 backdrop-blur-md border border-brand/30 rounded-xl p-4 shadow-2xl max-w-sm animate-bounce flex items-start gap-3">
          <div className="bg-brand/10 p-2 rounded-lg text-brand shrink-0">
            <Bell className="w-5 h-5 animate-pulse" />
          </div>
          <div className="space-y-1">
            <div className="flex justify-between items-center">
              <h4 className="text-xs font-bold text-white uppercase tracking-wider font-display">Live System Alert</h4>
              <button onClick={() => setToast(null)} className="text-slate-500 hover:text-white cursor-pointer">
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
            <p className="text-xs font-semibold text-brand">{toast.title}</p>
            <p className="text-[11px] text-slate-400 leading-normal">{toast.message}</p>
          </div>
        </div>
      )}

      {/* Main Header navigation */}
      <header className="flex items-center justify-between px-8 py-4 border-b border-white/5 bg-[#0a0a0a]/80 backdrop-blur-md z-50 sticky top-0">
        <div className="max-w-7xl mx-auto w-full flex items-center justify-between gap-4">
          
          {/* Branding Left */}
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-gradient-to-tr from-[#FF4E00] to-[#FF8C00] rounded-lg flex items-center justify-center shadow-[0_0_15px_rgba(255,78,0,0.4)]">
              <span className="text-white font-bold text-lg font-display">Ω</span>
            </div>
            <div>
              <span className="font-bold text-white tracking-tight uppercase font-display text-sm md:text-base flex items-center gap-1.5">
                OmniShop <span className="text-brand">AI</span> <span className="text-[9px] font-bold font-mono px-1.5 py-0.5 rounded-full bg-brand/15 text-brand">BETA</span>
              </span>
              <p className="text-[10px] text-gray-500 font-mono tracking-wider uppercase">Multi-Retailer Aggregator</p>
            </div>
          </div>

          {/* Controls Right */}
          <div className="flex items-center gap-4">
            
            {/* Active User Email identifier */}
            <div className="hidden md:flex items-center gap-2 bg-white/5 border border-white/10 px-3 py-1.5 rounded-lg text-xs font-mono text-gray-400">
              <Shield className="w-3.5 h-3.5 text-brand" /> bhusarahardik@gmail.com
            </div>

            {/* Notifications Menu Popover */}
            <div className="relative">
              <button 
                onClick={() => setShowNotifDropdown(!showNotifDropdown)}
                className="relative bg-white/5 hover:bg-white/10 border border-white/10 p-2.5 rounded-xl cursor-pointer text-slate-300 hover:text-white transition-colors"
              >
                <Bell className="w-4 h-4" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 w-5 h-5 bg-brand text-white font-bold text-[9px] rounded-full flex items-center justify-center animate-pulse border border-[#050505]">
                    {unreadCount}
                  </span>
                )}
              </button>

              {showNotifDropdown && (
                <div className="absolute right-0 mt-3 bg-[#0a0a0a]/95 backdrop-blur-xl border border-white/10 rounded-xl w-80 shadow-2xl z-50 overflow-hidden divide-y divide-white/10">
                  <div className="px-4 py-3 flex justify-between items-center bg-[#050505]/60">
                    <span className="text-xs font-bold text-white flex items-center gap-1.5">
                      <Radio className="w-3.5 h-3.5 text-brand animate-pulse" /> System Drop Logs
                    </span>
                    <span className="text-[10px] font-mono text-gray-500">{unreadCount} UNREAD</span>
                  </div>

                  <div className="max-h-60 overflow-y-auto divide-y divide-white/5">
                    {notifications.length === 0 ? (
                      <div className="py-8 text-center text-xs text-gray-500">
                        No drop alerts logged. Try live simulation drop in panel!
                      </div>
                    ) : (
                      notifications.map(n => (
                        <div key={n.id} className={`p-3 space-y-1 hover:bg-white/5 transition-colors ${!n.read ? "bg-[#FF4E00]/10" : ""}`}>
                          <div className="flex justify-between items-start gap-2">
                            <h5 className="text-[11px] font-bold text-white leading-tight">{n.title}</h5>
                            {!n.read && (
                              <button 
                                onClick={() => handleMarkRead(n.id)}
                                className="text-[9px] font-mono text-brand uppercase font-bold"
                              >
                                Mark
                              </button>
                            )}
                          </div>
                          <p className="text-[10px] text-gray-400 line-clamp-2 leading-relaxed">{n.message}</p>
                        </div>
                      ))
                    )}
                  </div>
                  
                  <div className="p-2 bg-[#050505]/80 text-center">
                    <button 
                      onClick={() => {
                        setActiveTab("alerts");
                        setShowNotifDropdown(false);
                      }}
                      className="text-[10px] font-bold text-gray-400 hover:text-white uppercase tracking-wider font-mono cursor-pointer"
                    >
                      Configure Monitor Hub
                    </button>
                  </div>
                </div>
              )}
            </div>

          </div>
        </div>
      </header>

      {/* Main Workspace Layout */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex-1 w-full flex flex-col md:flex-row gap-8">
        
        {/* Navigation Sidebar Drawer */}
        <aside className="w-full md:w-64 shrink-0 space-y-4">
          <div className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-2xl p-4 space-y-1 shadow-sm">
            <span className="text-[9px] uppercase font-bold font-mono tracking-wider text-gray-500 px-3 pb-1 block">
              Core Workspace
            </span>
            {[
              { id: "search", label: "AI Comparison Search", icon: <Search className="w-4 h-4" /> },
              { id: "chat", label: "Conversational Bot", icon: <Bot className="w-4 h-4" /> },
              { id: "alerts", label: "Price Alerts Sandbox", icon: <Bell className="w-4 h-4" /> },
              { id: "admin", label: "Analytics Dashboard", icon: <LayoutDashboard className="w-4 h-4" /> },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`w-full flex items-center gap-3 py-3 px-3 rounded-lg text-xs md:text-sm font-semibold tracking-wide transition-all cursor-pointer ${
                  activeTab === tab.id
                    ? "bg-brand text-white shadow-lg shadow-brand/25"
                    : "text-gray-400 hover:text-slate-200 hover:bg-white/5"
                }`}
              >
                {tab.icon}
                {tab.label}
              </button>
            ))}
          </div>

          {/* Informational Help Box */}
          <div className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-2xl p-4 text-xs space-y-2.5">
            <h4 className="font-bold text-gray-300 flex items-center gap-1.5 font-display">
              <Sparkles className="w-3.5 h-3.5 text-brand" /> Affiliate Commission
            </h4>
            <p className="text-gray-500 leading-normal">
              This system intercepts outbound clicks, maps them to ASIN codes, records timestamps, and generates tracked gateway redirect links.
            </p>
            <div className="bg-black/40 p-2.5 rounded border border-white/5 font-mono text-[10px] text-gray-400">
              COMMISSION_RATE: ~6.2%<br />
              NETWORK: Amazon_India_Associates
            </div>
          </div>
        </aside>

        {/* Dynamic View Panel */}
        <div className="flex-1 bg-transparent rounded-2xl min-w-0">
          
          {activeTab === "search" && (
            <SearchModule 
              onAddNotification={handleAddNotification} 
              triggerRefreshAnalytics={triggerRefreshAnalytics}
            />
          )}

          {activeTab === "chat" && (
            <ChatModule 
              onOpenProductDetail={(prod) => {
                // Bridge: Switch to search tab and pop open modal detail
                setActiveTab("search");
                // Wait for search module to render then invoke open detail helper
                setTimeout(() => {
                  const searchComp = document.getElementById("search_module");
                  if (searchComp) {
                    // Simulating clicking detail
                    const detailBtn = document.querySelector(`button[class*="Compare & Detail"]`);
                    if (detailBtn) {
                      // Trigger click
                      (detailBtn as HTMLButtonElement).click();
                    }
                  }
                }, 100);
              }}
            />
          )}

          {activeTab === "alerts" && (
            <AlertsModule 
              notifications={notifications} 
              onRefreshNotifications={fetchNotifications}
              triggerRefreshAnalytics={triggerRefreshAnalytics}
            />
          )}

          {activeTab === "admin" && (
            <AdminModule key={analyticsRefreshTrigger} />
          )}

        </div>

      </main>

      {/* Footer Branding */}
      <footer className="border-t border-white/5 bg-[#0a0a0a] py-6 mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-gray-500">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-gray-400">OmniShop AI Solutions</span>
            <span>•</span>
            <span>Cloud Run Node Container Instance</span>
          </div>
          <div>
            Built with React 19, Tailwind CSS v4, Express, and Google Gemini 3.5.
          </div>
        </div>
      </footer>

    </div>
  );
}
