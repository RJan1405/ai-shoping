import { useState, useEffect } from "react";
import { 
  Bell, BellRing, Sparkles, Trash2, Mail, PlayCircle, 
  TrendingDown, CheckCircle, RefreshCw, Layers, Radio
} from "lucide-react";
import { PriceAlert } from "../types";

interface Notification {
  id: string;
  title: string;
  message: string;
  timestamp: string;
  read: boolean;
  type: "price_drop" | "general" | "alert_triggered";
}

interface AlertsModuleProps {
  notifications: Notification[];
  onRefreshNotifications: () => void;
  triggerRefreshAnalytics: () => void;
}

export default function AlertsModule({ notifications, onRefreshNotifications, triggerRefreshAnalytics }: AlertsModuleProps) {
  const [alerts, setAlerts] = useState<PriceAlert[]>([]);
  const [loadingAlerts, setLoadingAlerts] = useState(false);
  const [simulating, setSimulating] = useState(false);
  const [simRes, setSimRes] = useState<string | null>(null);

  const fetchAlerts = async () => {
    setLoadingAlerts(true);
    try {
      const res = await fetch("/api/alerts");
      const data = await res.json();
      setAlerts(data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingAlerts(false);
    }
  };

  useEffect(() => {
    fetchAlerts();
  }, [notifications]);

  const handleSimulateDrop = async () => {
    setSimulating(true);
    setSimRes(null);
    try {
      const res = await fetch("/api/admin/simulate-price-drop", { method: "POST" });
      const data = await res.json();
      if (data.success) {
        setSimRes(data.message);
        onRefreshNotifications();
        triggerRefreshAnalytics();
        fetchAlerts();
      }
    } catch (err) {
      console.error(err);
    } finally {
      setSimulating(false);
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await fetch("/api/notifications/read-all", { method: "POST" });
      onRefreshNotifications();
    } catch (err) {
      console.error(err);
    }
  };

  const handleMarkSingleRead = async (id: string) => {
    try {
      await fetch("/api/notifications/read", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id })
      });
      onRefreshNotifications();
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="space-y-8" id="alerts_module">
      
      {/* Simulation Playground Panel */}
      <div className="bg-white/5 border border-white/10 rounded-2xl p-6 relative overflow-hidden shadow-2xl backdrop-blur-xl">
        <div className="absolute top-0 right-0 bg-brand/10 border-l border-b border-white/10 text-brand text-[10px] font-bold font-mono px-3 py-1 rounded-bl-xl flex items-center gap-1">
          <Radio className="w-3.5 h-3.5 animate-pulse" /> LIVE SIMULATOR
        </div>
        
        <div className="max-w-2xl space-y-4">
          <div className="inline-flex items-center gap-1.5 bg-brand/10 border border-brand/20 text-brand px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wide">
            <Sparkles className="w-3 h-3" /> Production Demonstration Sandbox
          </div>
          <h2 className="text-xl font-light text-white font-display">Simulate Retailer Price Drop</h2>
          <p className="text-slate-400 text-xs md:text-sm leading-relaxed">
            In production, e-commerce crawlers fluctuate prices hourly. Pressing trigger below simulates a price drop event, matches user target thresholds, triggers automated alerts, fires emails, and pushes live notification updates!
          </p>

          <div className="pt-2 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            <button
              onClick={handleSimulateDrop}
              disabled={simulating}
              className="bg-brand hover:bg-brand-hover text-white font-bold px-6 py-3 rounded-xl text-xs md:text-sm tracking-wide uppercase flex items-center justify-center gap-2 cursor-pointer transition-all active:scale-95 shadow-[0_4px_15px_rgba(255,78,0,0.3)] disabled:opacity-50"
            >
              <PlayCircle className="w-5 h-5" /> {simulating ? "Updating Retailer Prices..." : "Trigger Live Price Drop"}
            </button>
            
            {simRes && (
              <div className="bg-black/60 border border-white/5 p-3 rounded-lg text-xs text-[#00FF41] font-mono flex items-center gap-1.5 flex-1 leading-tight animate-fade-in shadow-[0_0_10px_rgba(0,255,65,0.1)]">
                <CheckCircle className="w-4 h-4 text-[#00FF41] shrink-0" />
                <span>{simRes}</span>
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Active Alerts Table */}
        <div className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-white font-display flex items-center gap-2">
              <BellRing className="w-5 h-5 text-brand" /> Active Price Monitor Alerts ({alerts.length})
            </h3>
            <button 
              onClick={fetchAlerts}
              disabled={loadingAlerts}
              className="text-xs text-slate-400 hover:text-white flex items-center gap-1 cursor-pointer transition-colors"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loadingAlerts ? "animate-spin" : ""}`} /> Refresh
            </button>
          </div>

          {alerts.length === 0 ? (
            <div className="bg-white/5 border border-white/10 rounded-xl p-8 text-center space-y-2">
              <Bell className="w-8 h-8 text-slate-600 mx-auto" />
              <p className="text-slate-400 text-sm">No active price monitors configured.</p>
              <p className="text-slate-500 text-xs">Search for products in comparison list and configure price thresholds to see them here.</p>
            </div>
          ) : (
            <div className="space-y-4">
              {alerts.map((alert) => {
                const diff = alert.currentPrice - alert.targetPrice;
                const progressPct = alert.isTriggered 
                  ? 100 
                  : Math.max(10, Math.min(95, (alert.targetPrice / alert.currentPrice) * 100));

                return (
                  <div 
                    key={alert.id}
                    className={`bg-white/5 border rounded-2xl p-5 space-y-4 transition-all relative overflow-hidden ${
                      alert.isTriggered 
                        ? "border-emerald-500/30 bg-gradient-to-b from-transparent to-[#00FF41]/5" 
                        : "border-white/10"
                    }`}
                  >
                    {alert.isTriggered && (
                      <div className="absolute top-0 right-0 bg-[#00FF41] text-[#050505] text-[9px] font-bold font-mono px-3 py-1 rounded-bl-lg shadow-md">
                        ALERT TRIGGERED
                      </div>
                    )}

                    <div className="flex items-start justify-between gap-4">
                      <div className="space-y-1">
                        <span className="text-[9px] uppercase font-bold font-mono tracking-wider text-brand bg-brand/10 border border-brand/20 px-2 py-0.5 rounded">
                          {alert.store} Target
                        </span>
                        <h4 className="text-xs md:text-sm font-bold text-white line-clamp-1">{alert.productName}</h4>
                      </div>

                      <div className="text-right shrink-0">
                        <span className="text-[10px] text-gray-500 font-mono block">Subscribed Email</span>
                        <span className="text-xs text-slate-300 font-mono flex items-center justify-end gap-1">
                          <Mail className="w-3.5 h-3.5 text-slate-400" /> {alert.email}
                        </span>
                      </div>
                    </div>

                    {/* Progress slider showing price convergence */}
                    <div className="space-y-1.5">
                      <div className="flex justify-between text-[11px] font-mono">
                        <span className="text-slate-400">Target: ₹{alert.targetPrice.toLocaleString()}</span>
                        <span className={`${alert.isTriggered ? "text-[#00FF41] font-semibold" : "text-slate-300"}`}>
                          Current: ₹{alert.currentPrice.toLocaleString()}
                        </span>
                      </div>
                      <div className="w-full bg-black/40 h-2 rounded-full overflow-hidden border border-white/5">
                        <div 
                          className={`h-full rounded-full transition-all duration-500 ${
                            alert.isTriggered ? "bg-[#00FF41]" : "bg-brand"
                          }`}
                          style={{ width: `${progressPct}%` }}
                        />
                      </div>
                      <div className="flex justify-between text-[9px] text-slate-500 font-mono">
                        <span>Alert active since {new Date(alert.createdAt).toLocaleDateString()}</span>
                        <span>
                          {alert.isTriggered 
                            ? "Goal met!" 
                            : `Difference: ₹${diff.toLocaleString()} to drop`
                          }
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Live Notification Logs Panel */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-white font-display flex items-center gap-2">
              <Layers className="w-5 h-5 text-brand" /> Activity Notifications
            </h3>
            {notifications.some(n => !n.read) && (
              <button 
                onClick={handleMarkAllRead}
                className="text-[10px] font-bold font-mono tracking-wider uppercase text-slate-500 hover:text-white cursor-pointer transition-colors"
              >
                Mark all read
              </button>
            )}
          </div>

          <div className="bg-black/40 border border-white/5 rounded-2xl max-h-[60vh] overflow-y-auto divide-y divide-white/5 shadow-inner">
            {notifications.length === 0 ? (
              <div className="py-12 px-6 text-center space-y-1.5">
                <Bell className="w-6 h-6 text-slate-700 mx-auto" />
                <p className="text-slate-400 text-xs">No recent drop activity recorded.</p>
                <p className="text-[10px] text-slate-600">Simulate price drop event to seed logs.</p>
              </div>
            ) : (
              notifications.map((notif) => (
                <div 
                  key={notif.id}
                  className={`p-4 hover:bg-white/5 transition-colors relative flex items-start gap-3 ${
                    !notif.read ? "bg-brand/10" : ""
                  }`}
                >
                  <div className={`p-1.5 rounded-lg border shrink-0 mt-0.5 ${
                    notif.type === "alert_triggered"
                      ? "bg-[#00FF41]/10 border-[#00FF41]/20 text-[#00FF41]"
                      : notif.type === "price_drop"
                      ? "bg-brand/10 border-brand/20 text-brand"
                      : "bg-white/5 border-white/10 text-slate-400"
                  }`}>
                    <BellRing className="w-3.5 h-3.5" />
                  </div>

                  <div className="space-y-1 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <h4 className="text-xs font-bold text-white leading-snug">{notif.title}</h4>
                      {!notif.read && (
                        <button 
                          onClick={() => handleMarkSingleRead(notif.id)}
                          className="text-[9px] font-mono font-bold text-brand hover:text-white cursor-pointer tracking-wider uppercase shrink-0"
                        >
                          Dismiss
                        </button>
                      )}
                    </div>
                    <p className="text-[11px] text-slate-400 leading-relaxed">{notif.message}</p>
                    <span className="text-[9px] text-slate-500 font-mono block pt-0.5">
                      {new Date(notif.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

      </div>

    </div>
  );
}
