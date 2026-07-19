import React, { useState } from "react";
import { 
  Search, Laptop, Smartphone, Headphones, Watch, Sparkles, 
  ExternalLink, TrendingDown, ArrowRight, ShieldCheck, 
  ThumbsUp, ThumbsDown, ListFilter, AlertCircle, X, BellRing, Video, RefreshCw
} from "lucide-react";
import { 
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer 
} from "recharts";
import { Product, SearchIntent } from "../types";

// Helper to determine the best lucide icon for a product based on category or imageQuery
const getProductIcon = (query: string = "") => {
  const q = query.toLowerCase();
  if (q.includes("laptop") || q.includes("macbook")) return <Laptop className="w-8 h-8 text-blue-400" />;
  if (q.includes("phone") || q.includes("smartphone") || q.includes("galaxy") || q.includes("mobile")) return <Smartphone className="w-8 h-8 text-purple-400" />;
  if (q.includes("headphone") || q.includes("audio") || q.includes("earbud")) return <Headphones className="w-8 h-8 text-emerald-400" />;
  return <Watch className="w-8 h-8 text-amber-400" />;
};

interface SearchModuleProps {
  onAddNotification: (title: string, message: string, type: "price_drop" | "alert_triggered" | "general") => void;
  triggerRefreshAnalytics: () => void;
}

export default function SearchModule({ onAddNotification, triggerRefreshAnalytics }: SearchModuleProps) {
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [products, setProducts] = useState<Product[]>([]);
  const [intent, setIntent] = useState<SearchIntent | null>(null);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [activeTab, setActiveTab] = useState<"overview" | "compare" | "history" | "specs" | "alerts">("overview");
  
  // Alert form states
  const [alertEmail, setAlertEmail] = useState("");
  const [alertPrice, setAlertPrice] = useState("");
  const [alertStore, setAlertStore] = useState("");
  const [alertSuccess, setAlertSuccess] = useState(false);
  const [settingAlert, setSettingAlert] = useState(false);

  const sampleQueries = [
    "Best laptop under 100000",
    "Airpods Pro alternative with ANC",
    "Samsung Galaxy S24 Ultra comparison",
  ];

  const handleSearch = async (searchQuery: string) => {
    if (!searchQuery.trim()) return;
    setLoading(true);
    setQuery(searchQuery);
    try {
      const response = await fetch("/api/search", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: searchQuery }),
      });
      const data = await response.json();
      setProducts(data.products || []);
      setIntent(data.intent || null);
      triggerRefreshAnalytics();
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleBuyClick = async (product: Product, storeName: string, originalUrl: string) => {
    try {
      const response = await fetch("/api/affiliate/click", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productId: product.id,
          productName: product.name,
          store: storeName,
          originalUrl,
        }),
      });
      const data = await response.json();
      if (data.redirectUrl) {
        // Open the gateway page in a new tab
        window.open(data.redirectUrl, "_blank");
        triggerRefreshAnalytics();
      }
    } catch (err) {
      console.error("Affiliate link error:", err);
      window.open(originalUrl, "_blank");
    }
  };

  const handleCreateAlert = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProduct || !alertEmail || !alertPrice) return;

    setSettingAlert(true);
    try {
      const res = await fetch("/api/alerts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productId: selectedProduct.id,
          productName: selectedProduct.name,
          targetPrice: Number(alertPrice),
          currentPrice: getLowestPrice(selectedProduct).price,
          store: alertStore || selectedProduct.stores[0]?.store,
          email: alertEmail,
        }),
      });

      if (res.ok) {
        setAlertSuccess(true);
        onAddNotification(
          "🔔 Price Alert Created",
          `Alert set for ${selectedProduct.name} at ₹${Number(alertPrice).toLocaleString()} (sent to ${alertEmail}).`,
          "general"
        );
        setTimeout(() => {
          setAlertSuccess(false);
          setAlertEmail("");
        }, 3000);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setSettingAlert(false);
    }
  };

  const openProductModal = (product: Product) => {
    setSelectedProduct(product);
    const lowest = getLowestPrice(product);
    setAlertPrice(lowest.price.toString());
    setAlertStore(lowest.store);
    setActiveTab("overview");
  };

  const getLowestPrice = (product: Product) => {
    return product.stores.reduce((prev, curr) => (prev.price < curr.price ? prev : curr));
  };

  return (
    <div className="space-y-8" id="search_module">
      {/* Search Header Banner */}
      <div className="bg-white/5 border border-white/10 rounded-2xl p-8 backdrop-blur-xl relative overflow-hidden shadow-2xl">
        <div className="absolute top-0 right-0 w-80 h-80 bg-brand/10 rounded-full blur-3xl pointer-events-none -mr-16 -mt-16 animate-pulse-glow" />
        <div className="absolute bottom-0 left-0 w-80 h-80 bg-amber-500/5 rounded-full blur-3xl pointer-events-none -ml-16 -mb-16 animate-pulse-glow" />
        
        <div className="relative z-10 max-w-3xl mx-auto text-center space-y-4">
          <div className="inline-flex items-center gap-2 bg-brand/10 border border-brand/20 text-brand px-3 w-fit py-1 rounded-full text-xs font-semibold uppercase tracking-wider">
            <Sparkles className="w-3 h-3" /> Real-time Aggregation & AI Analysis
          </div>
          <h1 className="text-3xl md:text-4xl font-light tracking-tight text-white font-display">
            Aggregated Smart Product Search
          </h1>
          <p className="text-slate-400 text-sm md:text-base max-w-2xl mx-auto leading-relaxed">
            Compare live specifications, ratings, and pricing across major e-commerce platforms using real-time search grounding and advanced AI recommendations.
          </p>

          {/* Large Search Bar */}
          <div className="pt-4 max-w-2xl mx-auto">
            <div className="relative flex items-center bg-[#151515] border border-white/10 focus-within:border-brand/50 rounded-full transition-all shadow-xl">
              <div className="absolute left-4 w-2 h-2 rounded-full bg-brand animate-pulse"></div>
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleSearch(query)}
                placeholder="What product are you researching today? (e.g. Best coding laptop)"
                className="w-full bg-transparent pl-10 pr-4 py-4 text-slate-200 outline-none placeholder-slate-500 text-sm md:text-base"
              />
              <button
                onClick={() => handleSearch(query)}
                disabled={loading}
                className="bg-brand hover:bg-brand-hover text-white font-bold text-sm md:text-base px-6 py-3 rounded-full mr-1.5 cursor-pointer disabled:opacity-50 transition-all active:scale-95 shadow-[0_4px_15px_rgba(255,78,0,0.3)] inline-flex items-center gap-2"
              >
                {loading ? <RefreshCw className="w-4 h-4 animate-spin" /> : "Analyze"}
              </button>
            </div>
          </div>

          {/* Quick links */}
          <div className="flex flex-wrap items-center justify-center gap-2 pt-2 text-xs">
            <span className="text-slate-500 font-medium">Try searching:</span>
            {sampleQueries.map((sq, i) => (
              <button
                key={i}
                onClick={() => {
                  setQuery(sq);
                  handleSearch(sq);
                }}
                className="bg-slate-800/40 hover:bg-slate-800 text-slate-300 border border-slate-700/60 rounded-full px-3 py-1 cursor-pointer transition-colors"
              >
                "{sq}"
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Loading state */}
      {loading && (
        <div className="flex flex-col items-center justify-center py-20 space-y-4">
          <div className="relative">
            <div className="w-16 h-16 border-4 border-brand/20 border-t-brand rounded-full animate-spin"></div>
            <div className="absolute inset-0 flex items-center justify-center">
              <Sparkles className="w-6 h-6 text-brand animate-pulse" />
            </div>
          </div>
          <div className="text-center space-y-1">
            <h3 className="text-lg font-medium text-white">Aggregating Store Data...</h3>
            <p className="text-sm text-slate-500 max-w-xs mx-auto">
              Grounding via Google Search to pull live products, price structures, and expert specifications.
            </p>
          </div>
        </div>
      )}

      {/* Results Content */}
      {!loading && products.length > 0 && (
        <div className="space-y-8">
          
          {/* AI Search Intent Analysis (Bento Card) */}
          {intent && (
            <div className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-2xl p-6 relative overflow-hidden">
              <div className="absolute top-0 right-0 bg-brand/10 px-4 py-1.5 rounded-bl-xl border-l border-b border-white/10 text-brand text-xs font-mono flex items-center gap-1.5">
                <Sparkles className="w-3 h-3" /> INTENT_EXTRACTOR_v2.5
              </div>
              <h2 className="text-lg font-semibold text-slate-200 font-display mb-4 flex items-center gap-2">
                <ListFilter className="w-4 h-4 text-brand" /> AI Intent Breakdown
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="bg-white/5 border border-white/5 rounded-lg p-4 space-y-1">
                  <span className="text-slate-500 text-xs font-mono uppercase">Detected Category</span>
                  <p className="text-white font-medium text-base">{intent.category || "Electronics"}</p>
                </div>
                <div className="bg-white/5 border border-white/5 rounded-lg p-4 space-y-1">
                  <span className="text-slate-500 text-xs font-mono uppercase">Analyzed Budget</span>
                  <p className="text-white font-medium text-base">
                    {intent.budget > 0 ? `Under ₹${intent.budget.toLocaleString()}` : "No budget limit specified"}
                  </p>
                </div>
                <div className="bg-white/5 border border-white/5 rounded-lg p-4 space-y-1">
                  <span className="text-slate-500 text-xs font-mono uppercase">Target Use Case / Purpose</span>
                  <p className="text-white font-medium text-base">{intent.purpose || "General Research"}</p>
                </div>
              </div>
            </div>
          )}

          {/* Product Cards Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {products.map((product) => {
              const lowestPriceObj = getLowestPrice(product);
              return (
                <div 
                  key={product.id}
                  className="bg-white/5 border border-white/10 hover:border-brand/30 rounded-2xl overflow-hidden flex flex-col justify-between transition-all group"
                >
                  {/* Top segment with Info */}
                  <div className="p-6 space-y-4">
                    <div className="flex items-start justify-between gap-4">
                      <div className="bg-white/5 p-3 rounded-lg border border-white/10 group-hover:border-brand/20 transition-colors">
                        {getProductIcon(product.imageQuery || product.category)}
                      </div>
                      <div className="text-right">
                        <span className="text-[10px] uppercase tracking-wider font-semibold font-mono bg-brand/10 text-brand border border-brand/20 px-2 py-0.5 rounded">
                          {product.brand}
                        </span>
                        <div className="flex items-center justify-end gap-1 text-amber-400 text-xs mt-1.5">
                          <span>★</span>
                          <span className="font-semibold text-slate-200">{product.rating}</span>
                          <span className="text-slate-500">({product.reviewCount})</span>
                        </div>
                      </div>
                    </div>

                    <div className="space-y-1">
                      <h3 className="text-base font-semibold text-white group-hover:text-brand transition-colors line-clamp-2">
                        {product.name}
                      </h3>
                      <p className="text-xs text-slate-500">{product.category}</p>
                    </div>

                    <p className="text-xs text-slate-400 leading-relaxed line-clamp-3 bg-black/40 p-3 border border-white/5 rounded">
                      {product.aiSummary}
                    </p>

                    {/* Compact Store Comparison Slider */}
                    <div className="space-y-2">
                      <span className="text-[10px] uppercase font-bold tracking-wider font-mono text-slate-500 block">
                        Platform Pricing (INR)
                      </span>
                      <div className="grid grid-cols-3 gap-2">
                        {product.stores.slice(0, 3).map((st) => (
                          <div 
                            key={st.store}
                            className={`p-2 rounded border text-center transition-all ${
                              st.store === lowestPriceObj.store 
                                ? "bg-emerald-500/10 border-emerald-500/25" 
                                : "bg-black/40 border-white/5"
                            }`}
                          >
                            <span className="text-[9px] font-mono text-slate-400 block">{st.store}</span>
                            <span className={`text-xs font-semibold ${st.store === lowestPriceObj.store ? "text-emerald-400" : "text-white"}`}>
                              ₹{st.price.toLocaleString()}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Bottom Action Footer */}
                  <div className="bg-black/60 border-t border-white/5 px-6 py-4 flex items-center justify-between gap-4">
                    <div className="space-y-0.5">
                      <span className="text-[10px] text-slate-500 block uppercase font-mono">Cheapest Deal</span>
                      <span className="text-emerald-400 font-bold text-sm">
                        ₹{lowestPriceObj.price.toLocaleString()} <span className="text-[10px] text-slate-400 font-medium font-sans">on {lowestPriceObj.store}</span>
                      </span>
                    </div>

                    <button 
                      onClick={() => openProductModal(product)}
                      className="bg-brand text-white text-xs font-bold uppercase rounded-lg shadow-[0_4px_15px_rgba(255,78,0,0.3)] px-4 py-2.5 cursor-pointer transition-transform active:scale-95 inline-flex items-center gap-1.5"
                    >
                      Compare & Detail <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Detailed Overlaid Modal */}
      {selectedProduct && (
        <div className="fixed inset-0 bg-[#050505]/85 backdrop-blur-md z-50 flex items-center justify-center p-4">
          <div 
            className="bg-[#0a0a0a] border border-white/10 rounded-3xl w-full max-w-4xl max-h-[90vh] overflow-hidden shadow-2xl flex flex-col justify-between relative"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Best Value Match Indicator */}
            <div className="absolute top-0 right-0 p-4 mr-10">
              <div className="px-3 py-1 bg-brand text-white text-[10px] font-bold uppercase rounded-full shadow-lg">
                Best Value Match
              </div>
            </div>

            {/* Modal Header */}
            <div className="border-b border-white/5 px-6 py-4 flex items-start justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="bg-brand/10 border border-brand/20 text-brand text-[10px] font-bold font-mono px-2 py-0.5 rounded">
                    {selectedProduct.brand}
                  </span>
                  <span className="text-slate-500 text-xs font-mono">• {selectedProduct.category}</span>
                </div>
                <h3 className="text-base md:text-lg font-light text-white font-display leading-tight">{selectedProduct.name}</h3>
              </div>
              <button 
                onClick={() => setSelectedProduct(null)}
                className="p-1.5 hover:bg-white/5 rounded-lg text-slate-400 hover:text-white transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Navigation Tabs */}
            <div className="bg-black/40 px-6 border-b border-white/5 flex overflow-x-auto gap-2">
              {[
                { id: "overview", label: "Overview & AI" },
                { id: "compare", label: "Store Deals" },
                { id: "history", label: "Price History" },
                { id: "specs", label: "Specifications" },
                { id: "alerts", label: "Set Alerts" },
              ].map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id as any)}
                  className={`py-3.5 px-3 text-xs md:text-sm font-semibold tracking-wide border-b-2 transition-all cursor-pointer whitespace-nowrap ${
                    activeTab === tab.id 
                      ? "border-brand text-brand" 
                      : "border-transparent text-slate-400 hover:text-slate-200"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Modal Body Container */}
            <div className="p-6 overflow-y-auto flex-1 max-h-[50vh] text-slate-300 text-sm">
              
              {/* TAB 1: Overview */}
              {activeTab === "overview" && (
                <div className="space-y-6">
                  {/* AI Summary Block */}
                  <div className="bg-white/5 p-5 border border-white/10 rounded-xl space-y-2 relative overflow-hidden">
                    <div className="absolute top-0 right-0 bg-brand/10 px-3 py-1 rounded-bl-lg border-l border-b border-white/10 text-brand text-[10px] font-semibold flex items-center gap-1">
                      <Sparkles className="w-3 h-3" /> COGNITIVE_SUMMARY
                    </div>
                    <h4 className="text-sm font-bold text-white flex items-center gap-1.5 font-display">
                      <ShieldCheck className="w-4 h-4 text-brand" /> AI Balanced Assessment
                    </h4>
                    <p className="text-slate-300 text-xs md:text-sm leading-relaxed pt-1 italic">"{selectedProduct.aiSummary}"</p>
                  </div>

                  {/* Pros & Cons side-by-side */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="bg-emerald-500/5 border border-emerald-500/10 rounded-xl p-4 space-y-2">
                      <h4 className="text-xs font-bold text-emerald-400 font-mono uppercase tracking-wider flex items-center gap-1.5">
                        <ThumbsUp className="w-3.5 h-3.5" /> High Points / Pros
                      </h4>
                      <ul className="space-y-1.5 text-xs">
                        {selectedProduct.pros.map((pro, i) => (
                          <li key={i} className="flex items-start gap-2 text-slate-300">
                            <span className="text-emerald-400 font-bold">✓</span>
                            <span>{pro}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="bg-red-500/5 border border-red-500/10 rounded-xl p-4 space-y-2">
                      <h4 className="text-xs font-bold text-red-400 font-mono uppercase tracking-wider flex items-center gap-1.5">
                        <ThumbsDown className="w-3.5 h-3.5" /> Weak Points / Cons
                      </h4>
                      <ul className="space-y-1.5 text-xs">
                        {selectedProduct.cons.map((con, i) => (
                          <li key={i} className="flex items-start gap-2 text-slate-300">
                            <span className="text-red-400 font-bold">✗</span>
                            <span>{con}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  {/* YouTube reviews summary section */}
                  {selectedProduct.videoReviews && selectedProduct.videoReviews.length > 0 && (
                    <div className="space-y-2">
                      <h4 className="text-xs font-bold text-slate-400 font-mono uppercase tracking-wider flex items-center gap-1">
                        <Video className="w-3.5 h-3.5 text-red-400" /> Professional YouTube Insights
                      </h4>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        {selectedProduct.videoReviews.map((title, idx) => (
                          <div key={idx} className="bg-slate-950/40 border border-slate-800 p-3 rounded-lg flex items-center gap-2 text-xs">
                            <span className="w-2 h-2 rounded-full bg-red-500"></span>
                            <span className="text-slate-300 font-medium">{title}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* TAB 2: Compare Retailers */}
              {activeTab === "compare" && (
                <div className="space-y-4">
                  <p className="text-slate-400 text-xs">
                    We aggregate live pricing directly from top e-commerce platforms. Clicks below are safely redirected via our affiliate tracking links.
                  </p>
                  <div className="border border-slate-800 rounded-xl overflow-hidden bg-slate-950/60">
                    <table className="w-full text-left text-xs md:text-sm border-collapse">
                      <thead>
                        <tr className="border-b border-slate-800 bg-slate-900/60 font-mono text-[10px] uppercase text-slate-400 tracking-wider">
                          <th className="p-4">Online Retailer</th>
                          <th className="p-4">Availability</th>
                          <th className="p-4">Price Offer</th>
                          <th className="p-4 text-right">Redirect Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800/60">
                        {selectedProduct.stores.map((st) => {
                          const lowestObj = getLowestPrice(selectedProduct);
                          return (
                            <tr key={st.store} className="hover:bg-slate-900/40 transition-colors">
                              <td className="p-4 font-semibold text-white flex items-center gap-2">
                                <span className={`w-2.5 h-2.5 rounded-full ${
                                  st.store === "Amazon" ? "bg-amber-500" :
                                  st.store === "Flipkart" ? "bg-blue-500" :
                                  st.store === "Croma" ? "bg-teal-500" : "bg-red-500"
                                }`} />
                                {st.store}
                                {st.store === lowestObj.store && (
                                  <span className="bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-[9px] font-bold font-mono px-1.5 py-0.5 rounded">
                                    BEST DEAL
                                  </span>
                                )}
                              </td>
                              <td className="p-4">
                                <span className={`inline-flex items-center gap-1 text-[11px] font-semibold ${st.inStock ? "text-emerald-400" : "text-red-400"}`}>
                                  {st.inStock ? "✓ In Stock" : "✗ Out of Stock"}
                                </span>
                              </td>
                              <td className="p-4">
                                <div className="space-y-0.5">
                                  <span className="text-white font-bold text-sm">₹{st.price.toLocaleString()}</span>
                                  {st.originalPrice > st.price && (
                                    <span className="text-[10px] text-slate-500 line-through block">
                                      MRP: ₹{st.originalPrice.toLocaleString()}
                                    </span>
                                  )}
                                </div>
                              </td>
                              <td className="p-4 text-right">
                                <button
                                  onClick={() => handleBuyClick(selectedProduct, st.store, st.url)}
                                  className="bg-brand hover:bg-brand-hover text-white font-bold text-xs px-3.5 py-2 rounded-lg cursor-pointer transition-colors inline-flex items-center gap-1 shadow-[0_4px_12px_rgba(255,78,0,0.25)]"
                                >
                                  Buy on {st.store} <ExternalLink className="w-3 h-3" />
                                </button>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* TAB 3: Price History Trend */}
              {activeTab === "history" && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="text-xs font-bold text-slate-400 font-mono uppercase tracking-wider">
                        6-Day Price Trend Analysis
                      </h4>
                      <p className="text-slate-500 text-[11px] mt-0.5">
                        Interactive history tracking showing micro-fluctuations over the previous week.
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs px-2.5 py-1 rounded-full font-semibold">
                      <TrendingDown className="w-3.5 h-3.5" /> High Price Volatility
                    </div>
                  </div>

                  <div className="w-full h-64 bg-slate-950 p-4 rounded-xl border border-slate-800">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={selectedProduct.priceHistory}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" />
                        <XAxis dataKey="date" stroke="#9ca3af" fontSize={11} tickLine={false} />
                        <YAxis 
                          stroke="#9ca3af" 
                          fontSize={11} 
                          tickLine={false} 
                          domain={['auto', 'auto']}
                          tickFormatter={(val) => `₹${(val / 1000).toFixed(0)}k`}
                        />
                        <Tooltip 
                          contentStyle={{ backgroundColor: '#111827', borderColor: '#374151', borderRadius: '8px' }}
                          labelStyle={{ color: '#ffffff', fontWeight: 'bold' }}
                          formatter={(value: any) => [`₹${Number(value).toLocaleString()}`]}
                        />
                        <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '10px' }} />
                        {selectedProduct.stores.some(s => s.store === "Amazon") && (
                          <Line type="monotone" dataKey="Amazon" stroke="#f59e0b" strokeWidth={2.5} activeDot={{ r: 6 }} />
                        )}
                        {selectedProduct.stores.some(s => s.store === "Flipkart") && (
                          <Line type="monotone" dataKey="Flipkart" stroke="#FF8C00" strokeWidth={2.5} activeDot={{ r: 6 }} />
                        )}
                        {selectedProduct.stores.some(s => s.store === "Croma") && (
                          <Line type="monotone" dataKey="Croma" stroke="#00FF41" strokeWidth={2.5} activeDot={{ r: 6 }} />
                        )}
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              )}

              {/* TAB 4: Technical Specs */}
              {activeTab === "specs" && (
                <div className="space-y-3">
                  <h4 className="text-xs font-bold text-slate-400 font-mono uppercase tracking-wider">
                    Full Technical Matrix
                  </h4>
                  <div className="border border-slate-800 rounded-xl overflow-hidden bg-slate-950/40">
                    <div className="divide-y divide-slate-800">
                      {Object.entries(selectedProduct.specifications).map(([key, value]) => (
                        <div key={key} className="grid grid-cols-1 sm:grid-cols-3 p-4 gap-2 sm:gap-4 hover:bg-slate-900/20 transition-colors">
                          <span className="text-slate-400 text-xs font-mono font-medium">{key}</span>
                          <span className="sm:col-span-2 text-white font-medium text-xs md:text-sm">{value}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 5: Set Price Alert */}
              {activeTab === "alerts" && (
                <div className="space-y-6">
                  <div>
                    <h4 className="text-xs font-bold text-slate-400 font-mono uppercase tracking-wider">
                      Create Intelligent Price Alert
                    </h4>
                    <p className="text-slate-500 text-[11px] mt-0.5">
                      We monitor prices continuously. When the listing drops below your threshold, we instantly send a notifications trigger.
                    </p>
                  </div>

                  {alertSuccess ? (
                    <div className="bg-emerald-500/10 border border-emerald-500/30 p-6 rounded-xl text-center space-y-2">
                      <div className="w-12 h-12 bg-emerald-500/20 text-emerald-400 rounded-full flex items-center justify-center mx-auto text-xl font-bold">✓</div>
                      <h3 className="text-white font-bold">Price Alert Saved!</h3>
                      <p className="text-slate-400 text-xs">We will alert you at {alertEmail} once the price drops to or below ₹{Number(alertPrice).toLocaleString()}.</p>
                    </div>
                  ) : (
                    <form onSubmit={handleCreateAlert} className="space-y-4 max-w-md mx-auto bg-slate-950/60 p-5 border border-slate-800 rounded-xl">
                      <div className="space-y-1.5">
                        <label className="text-[10px] uppercase font-bold tracking-wider font-mono text-slate-400">Target Notification Price (INR)</label>
                        <div className="relative flex items-center bg-black/60 border border-white/10 focus-within:border-brand/50 rounded-lg">
                          <span className="text-slate-500 pl-3.5 font-bold">₹</span>
                          <input
                            type="number"
                            value={alertPrice}
                            onChange={(e) => setAlertPrice(e.target.value)}
                            required
                            placeholder="Target price"
                            className="w-full bg-transparent px-2 py-2.5 text-white outline-none text-sm font-semibold"
                          />
                        </div>
                        <span className="text-[10px] text-slate-500">
                          Current lowest price is ₹{getLowestPrice(selectedProduct).price.toLocaleString()}
                        </span>
                      </div>

                      <div className="space-y-1.5">
                        <label className="text-[10px] uppercase font-bold tracking-wider font-mono text-slate-400">Retailer Target</label>
                        <select
                          value={alertStore}
                          onChange={(e) => setAlertStore(e.target.value)}
                          className="w-full bg-black/60 border border-white/10 rounded-lg px-3 py-2.5 text-white text-xs md:text-sm outline-none focus:border-brand/50 font-medium"
                        >
                          {selectedProduct.stores.map(s => (
                            <option key={s.store} value={s.store}>{s.store}</option>
                          ))}
                        </select>
                      </div>

                      <div className="space-y-1.5">
                        <label className="text-[10px] uppercase font-bold tracking-wider font-mono text-slate-400">Your Email Address</label>
                        <input
                          type="email"
                          value={alertEmail}
                          onChange={(e) => setAlertEmail(e.target.value)}
                          required
                          placeholder="name@domain.com"
                          className="w-full bg-black/60 border border-white/10 rounded-lg px-3.5 py-2.5 text-white text-sm outline-none focus:border-brand/50"
                        />
                      </div>

                      <button
                        type="submit"
                        disabled={settingAlert}
                        className="w-full bg-brand hover:bg-brand-hover text-white font-bold py-2.5 rounded-lg text-xs tracking-wider uppercase cursor-pointer disabled:opacity-50 transition-colors inline-flex items-center justify-center gap-1.5 shadow-[0_4px_15px_rgba(255,78,0,0.3)]"
                      >
                        <BellRing className="w-4 h-4" /> {settingAlert ? "Saving alert..." : "Activate Price Alert"}
                      </button>
                    </form>
                  )}
                </div>
              )}

            </div>

            {/* Modal Footer */}
            <div className="border-t border-white/5 bg-[#0a0a0a] px-6 py-4 flex items-center justify-between">
              <div className="flex items-center gap-1 text-slate-500 text-xs">
                <AlertCircle className="w-3.5 h-3.5 text-brand" />
                <span>Affiliate clicks generate 4-8% developer commission.</span>
              </div>
              <button 
                onClick={() => setSelectedProduct(null)}
                className="bg-white/5 hover:bg-white/10 text-slate-300 border border-white/10 px-4 py-2 rounded-lg text-xs font-semibold cursor-pointer transition-colors"
              >
                Close Panel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
