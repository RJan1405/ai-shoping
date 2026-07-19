import { useState, useEffect } from "react";
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
  PieChart, Pie, Cell
} from "recharts";
import { 
  DollarSign, MousePointerClick, Search, RefreshCw, BarChart3,
  Calendar, Layers, Link2, ExternalLink
} from "lucide-react";

export default function AdminModule() {
  const [analytics, setAnalytics] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  const fetchAnalytics = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/analytics");
      const data = await res.json();
      setAnalytics(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAnalytics();
  }, []);

  if (!analytics) {
    return (
      <div className="flex flex-col items-center justify-center py-24 space-y-3">
        <RefreshCw className="w-8 h-8 text-brand animate-spin" />
        <p className="text-slate-400 text-sm">Synchronizing live affiliate logs...</p>
      </div>
    );
  }

  // Formatting chart data
  const storeChartData = Object.entries(analytics.storeBreakdown).map(([name, val]: any) => ({
    name,
    Clicks: val.clicks,
    Commission: val.revenue
  }));

  const COLORS = ['#FF4E00', '#FF8C00', '#00FF41', '#ef4444'];

  const categoryChartData = Object.entries(analytics.categoryBreakdown).map(([name, count]: any) => ({
    name,
    value: count
  }));

  return (
    <div className="space-y-8" id="admin_module">
      
      {/* Overview Metric Bento Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Metric 1 */}
        <div className="bg-white/5 border border-white/10 p-6 rounded-2xl space-y-4 backdrop-blur-xl hover:border-brand/30 transition-colors">
          <div className="flex items-center justify-between">
            <span className="text-[10px] uppercase font-bold tracking-wider font-mono text-gray-500">Total Queries Analyzed</span>
            <Search className="w-5 h-5 text-brand" />
          </div>
          <div className="space-y-1">
            <h3 className="text-2xl md:text-3xl font-light text-white tracking-tight">{analytics.totalSearches}</h3>
            <p className="text-[10px] text-gray-500">Cognitive searches grounded</p>
          </div>
        </div>

        {/* Metric 2 */}
        <div className="bg-white/5 border border-white/10 p-6 rounded-2xl space-y-4 backdrop-blur-xl hover:border-brand/30 transition-colors">
          <div className="flex items-center justify-between">
            <span className="text-[10px] uppercase font-bold tracking-wider font-mono text-gray-500">Affiliate Redirections</span>
            <MousePointerClick className="w-5 h-5 text-[#FF8C00]" />
          </div>
          <div className="space-y-1">
            <h3 className="text-2xl md:text-3xl font-light text-white tracking-tight">{analytics.totalClicks}</h3>
            <p className="text-[10px] text-gray-500">Outbound store clicks logged</p>
          </div>
        </div>

        {/* Metric 3 */}
        <div className="bg-white/5 border border-white/10 p-6 rounded-2xl space-y-4 backdrop-blur-xl hover:border-brand/30 transition-colors">
          <div className="flex items-center justify-between">
            <span className="text-[10px] uppercase font-bold tracking-wider font-mono text-gray-500">Click-Through Rate (CTR)</span>
            <BarChart3 className="w-5 h-5 text-[#00FF41]" />
          </div>
          <div className="space-y-1">
            <h3 className="text-2xl md:text-3xl font-light text-white tracking-tight">{analytics.ctr}%</h3>
            <p className="text-[10px] text-gray-500">Interaction conversion ratio</p>
          </div>
        </div>

        {/* Metric 4 */}
        <div className="bg-white/5 border border-white/10 p-6 rounded-2xl space-y-4 backdrop-blur-xl hover:border-brand/30 transition-colors">
          <div className="flex items-center justify-between">
            <span className="text-[10px] uppercase font-bold tracking-wider font-mono text-gray-500">Accrued Commission</span>
            <DollarSign className="w-5 h-5 text-[#00FF41]" />
          </div>
          <div className="space-y-1">
            <h3 className="text-2xl md:text-3xl font-bold text-[#00FF41] tracking-tight">₹{analytics.totalCommission.toLocaleString()}</h3>
            <p className="text-[10px] text-gray-500">Estimated affiliate revenue</p>
          </div>
        </div>
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Store Performance Chart */}
        <div className="lg:col-span-2 bg-white/5 border border-white/10 p-6 rounded-2xl space-y-4 backdrop-blur-xl">
          <div className="flex items-center justify-between">
            <h4 className="text-xs font-bold text-gray-400 font-mono uppercase tracking-wider">
              E-commerce Store Breakdown
            </h4>
            <span className="text-[10px] text-gray-500 font-mono">AFFILIATE_LOGS</span>
          </div>

          <div className="w-full h-64">
            {storeChartData.every(d => d.Clicks === 0 && d.Commission === 0) ? (
              <div className="h-full flex items-center justify-center text-gray-500 text-xs font-mono">
                No store click logs found. Trigger clicks in Store Deals to populate.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={storeChartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                  <XAxis dataKey="name" stroke="#9ca3af" fontSize={11} tickLine={false} />
                  <YAxis stroke="#9ca3af" fontSize={11} tickLine={false} />
                  <Tooltip 
                    contentStyle={{ backgroundColor: '#0a0a0a', borderColor: 'rgba(255,255,255,0.1)', borderRadius: '12px' }}
                    labelStyle={{ color: '#ffffff', fontWeight: 'bold' }}
                  />
                  <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '10px' }} />
                  <Bar dataKey="Clicks" fill="#FF4E00" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="Commission" fill="#00FF41" radius={[4, 4, 0, 0]} name="Commission (₹)" />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Category Interest Pie */}
        <div className="bg-white/5 border border-white/10 p-6 rounded-2xl space-y-4 backdrop-blur-xl">
          <div className="flex items-center justify-between">
            <h4 className="text-xs font-bold text-gray-400 font-mono uppercase tracking-wider">
              Search Demand breakdown
            </h4>
            <span className="text-[10px] text-gray-500 font-mono">DEMAND_METRIC</span>
          </div>

          <div className="w-full h-64 flex flex-col justify-between items-center">
            {categoryChartData.length === 0 ? (
              <div className="h-full flex items-center justify-center text-slate-500 text-xs font-mono text-center">
                No categories cataloged yet.<br />Submit a comparison query first.
              </div>
            ) : (
              <>
                <div className="w-full h-48">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={categoryChartData}
                        cx="50%"
                        cy="50%"
                        innerRadius={50}
                        outerRadius={70}
                        paddingAngle={5}
                        dataKey="value"
                      >
                        {categoryChartData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip 
                        contentStyle={{ backgroundColor: '#0a0a0a', borderColor: 'rgba(255,255,255,0.1)', borderRadius: '12px' }}
                        labelStyle={{ color: '#ffffff', fontWeight: 'bold' }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 text-[10px] font-mono">
                  {categoryChartData.map((d, index) => (
                    <div key={d.name} className="flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full" style={{ backgroundColor: COLORS[index % COLORS.length] }} />
                      <span className="text-gray-400">{d.name} ({d.value})</span>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>

      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* Search History Intent Log */}
        <div className="bg-white/5 border border-white/10 p-6 rounded-2xl space-y-4 backdrop-blur-xl">
          <div className="flex items-center justify-between">
            <h4 className="text-xs font-bold text-gray-400 font-mono uppercase tracking-wider flex items-center gap-1.5">
              <Layers className="w-4 h-4 text-brand" /> Cognitive Queries Log
            </h4>
            <span className="text-[10px] text-gray-500 font-mono">SEARCH_RECORDS</span>
          </div>

          <div className="border border-white/5 rounded-xl overflow-hidden max-h-[40vh] overflow-y-auto bg-black/40">
            {analytics.searchHistoryLog.length === 0 ? (
              <p className="p-8 text-center text-xs text-gray-500 font-mono">No searches logged yet.</p>
            ) : (
              <div className="divide-y divide-white/5">
                {analytics.searchHistoryLog.map((sh: any) => (
                  <div key={sh.id} className="p-3.5 space-y-1.5 hover:bg-white/5 transition-colors">
                    <div className="flex justify-between items-center">
                      <span className="text-white font-semibold text-xs">"{sh.query}"</span>
                      <span className="text-[9px] font-mono text-gray-500">
                        {new Date(sh.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-2 text-[10px] font-mono text-gray-400">
                      <span className="bg-white/5 px-2 py-0.5 rounded border border-white/5">
                        Category: {sh.intent?.category || "Unknown"}
                      </span>
                      {sh.intent?.budget > 0 && (
                        <span className="bg-white/5 px-2 py-0.5 rounded border border-white/5">
                          Budget: ₹{sh.intent.budget.toLocaleString()}
                        </span>
                      )}
                      <span className="bg-white/5 px-2 py-0.5 rounded border border-white/5">
                        Use: {sh.intent?.purpose || "General"}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Live Click Tracker Log */}
        <div className="bg-white/5 border border-white/10 p-6 rounded-2xl space-y-4 backdrop-blur-xl">
          <div className="flex items-center justify-between">
            <h4 className="text-xs font-bold text-gray-400 font-mono uppercase tracking-wider flex items-center gap-1.5">
              <Link2 className="w-4 h-4 text-brand" /> Outbound Redirections Log
            </h4>
            <button 
              onClick={fetchAnalytics}
              className="text-[10px] text-brand hover:text-white flex items-center gap-1 cursor-pointer transition-colors font-mono font-bold"
            >
              <RefreshCw className="w-3 h-3" /> RELOAD
            </button>
          </div>

          <div className="border border-white/5 rounded-xl overflow-hidden max-h-[40vh] overflow-y-auto bg-black/40">
            {analytics.clicksLog.length === 0 ? (
              <p className="p-8 text-center text-xs text-gray-500 font-mono">No redirections logged yet.</p>
            ) : (
              <div className="divide-y divide-white/5">
                {analytics.clicksLog.map((click: any) => (
                  <div key={click.id} className="p-3.5 space-y-1.5 hover:bg-white/5 transition-colors">
                    <div className="flex justify-between items-center gap-2">
                      <span className="text-white font-medium text-xs truncate max-w-[180px]">{click.productName}</span>
                      <span className="text-[#00FF41] font-bold text-xs shrink-0">+₹{click.commission.toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between items-center text-[10px] font-mono">
                      <span className={`px-1.5 py-0.5 rounded ${
                        click.store === "Amazon" ? "bg-brand/10 text-brand border border-brand/20" :
                        click.store === "Flipkart" ? "bg-blue-500/10 text-blue-400 border border-blue-500/20" : "bg-teal-500/10 text-teal-400 border border-teal-500/20"
                      }`}>
                        {click.store} Redirect
                      </span>
                      <span className="text-gray-500">
                        {new Date(click.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

      </div>

    </div>
  );
}
