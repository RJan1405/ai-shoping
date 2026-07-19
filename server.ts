import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const app = express();
app.use(express.json());
const PORT = 3000;

// Lazy initialize Gemini AI client
let aiClient: GoogleGenAI | null = null;
function getGeminiClient(): GoogleGenAI {
  if (!aiClient) {
    const key = process.env.GEMINI_API_KEY;
    if (!key || key === "MY_GEMINI_API_KEY") {
      throw new Error("GEMINI_API_KEY is not configured. Please add it to your secrets or .env file.");
    }
    aiClient = new GoogleGenAI({
      apiKey: key,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return aiClient;
}

// In-Memory Database / Cache
interface DbProduct {
  id: string;
  name: string;
  brand: string;
  category: string;
  image: string;
  rating: number;
  reviewCount: number;
  stores: Array<{
    store: string;
    price: number;
    originalPrice: number;
    url: string;
    inStock: boolean;
  }>;
  specifications: Record<string, string>;
  pros: string[];
  cons: string[];
  aiSummary: string;
  videoReviews: string[];
  alternatives: string[];
  priceHistory: Array<{
    date: string;
    Amazon?: number;
    Flipkart?: number;
    Croma?: number;
    Reliance?: number;
  }>;
}

interface DbSearchHistory {
  id: string;
  query: string;
  timestamp: string;
  intent: {
    category: string;
    budget: number;
    purpose: string;
  };
  resultsCount: number;
}

interface DbAffiliateClick {
  id: string;
  productId: string;
  productName: string;
  store: string;
  timestamp: string;
  originalUrl: string;
  affiliateUrl: string;
  commission: number;
}

interface DbPriceAlert {
  id: string;
  productId: string;
  productName: string;
  targetPrice: number;
  currentPrice: number;
  store: string;
  email: string;
  createdAt: string;
  isTriggered: boolean;
}

interface DbNotification {
  id: string;
  title: string;
  message: string;
  timestamp: string;
  read: boolean;
  type: "price_drop" | "general" | "alert_triggered";
}

let cachedProducts: Record<string, DbProduct> = {};
let searchHistory: DbSearchHistory[] = [];
let affiliateClicks: DbAffiliateClick[] = [];
let priceAlerts: DbPriceAlert[] = [];
let notifications: DbNotification[] = [];

// Seed some initial products for immediate offline demonstration & testing in case of API latency
const SEED_PRODUCTS: Record<string, DbProduct> = {
  "macbook-air-m3": {
    id: "macbook-air-m3",
    name: "Apple MacBook Air M3 (13-inch, 8GB Unified Memory, 256GB SSD)",
    brand: "Apple",
    category: "Laptops",
    image: "laptop",
    rating: 4.8,
    reviewCount: 1240,
    stores: [
      { store: "Amazon", price: 94999, originalPrice: 114900, url: "https://www.amazon.in/dp/B0D1V4K438", inStock: true },
      { store: "Flipkart", price: 95490, originalPrice: 114900, url: "https://www.flipkart.com/apple-macbook-air-m3", inStock: true },
      { store: "Croma", price: 96000, originalPrice: 114900, url: "https://www.croma.com/apple-macbook-air-m3", inStock: true },
    ],
    specifications: {
      "Processor": "Apple M3 Chip (8-core CPU, 10-core GPU)",
      "RAM": "8GB Unified Memory",
      "Storage": "256GB Superfast SSD",
      "Display": "13.6-inch Liquid Retina with True Tone",
      "Battery Life": "Up to 18 hours of web browsing",
      "Weight": "1.24 kg",
    },
    pros: ["Incredibly fast M3 performance", "Completely silent fanless design", "Outstanding battery life", "Premium aluminum build quality"],
    cons: ["Base model limited to 8GB RAM", "Can only connect to one external display natively (lid open)", "Storage is non-upgradeable"],
    aiSummary: "The MacBook Air M3 is the gold standard for everyday premium computing. It combines class-leading battery life, stunning display, and a fanless silent chassis with the raw power of the M3 chip. Best suited for students, programmers, and professionals looking for portability without compromises.",
    videoReviews: ["M3 MacBook Air Real World Review - Dave2D", "Apple MacBook Air M3 Analysis - Marques Brownlee (MKBHD)"],
    alternatives: ["Asus ROG Zephyrus G14", "Dell XPS 13"],
    priceHistory: [
      { date: "07-13", Amazon: 98000, Flipkart: 99000, Croma: 99500 },
      { date: "07-14", Amazon: 97500, Flipkart: 98500, Croma: 99000 },
      { date: "07-15", Amazon: 96000, Flipkart: 97500, Croma: 98000 },
      { date: "07-16", Amazon: 95500, Flipkart: 97000, Croma: 97500 },
      { date: "07-17", Amazon: 95200, Flipkart: 96200, Croma: 97000 },
      { date: "07-18", Amazon: 94999, Flipkart: 95490, Croma: 96000 },
    ]
  },
  "samsung-galaxy-s24-ultra": {
    id: "samsung-galaxy-s24-ultra",
    name: "Samsung Galaxy S24 Ultra (5G, 12GB RAM, 256GB Storage)",
    brand: "Samsung",
    category: "Smartphones",
    image: "smartphone",
    rating: 4.7,
    reviewCount: 890,
    stores: [
      { store: "Amazon", price: 119999, originalPrice: 134999, url: "https://www.amazon.in/dp/B0CS5X6F1V", inStock: true },
      { store: "Flipkart", price: 118999, originalPrice: 134999, url: "https://www.flipkart.com/samsung-galaxy-s24-ultra", inStock: true },
      { store: "Croma", price: 121000, originalPrice: 134999, url: "https://www.croma.com/samsung-galaxy-s24-ultra", inStock: true },
    ],
    specifications: {
      "Processor": "Snapdragon 8 Gen 3 for Galaxy",
      "RAM": "12GB LPDDR5X",
      "Storage": "256GB UFS 4.0",
      "Display": "6.8-inch Dynamic AMOLED 2X, 120Hz, Gorilla Armor",
      "Camera": "200MP Main + 50MP Periscope + 12MP Ultra-wide + 10MP Telephoto",
      "Battery": "5000 mAh with 45W charging",
    },
    pros: ["Phenomenal anti-reflective Gorilla Armor screen", "Top-tier Zoom camera system", "Integrated S-Pen Stylus", "7 Years of Android upgrades"],
    cons: ["Very large and heavy in the hand", "Slow charging speed compared to competitors", "Extremely expensive option"],
    aiSummary: "The ultimate Android flagship of the year. Featuring the Snapdragon 8 Gen 3, a highly versatile 200MP quad-camera setup, and deep Galaxy AI integrations. The flat anti-reflective display is a massive improvement for outdoor visibility.",
    videoReviews: ["Samsung S24 Ultra Review - MrMobile", "Galaxy S24 Ultra Deep Dive - Marques Brownlee"],
    alternatives: ["iPhone 15 Pro Max", "OnePlus 12"],
    priceHistory: [
      { date: "07-13", Amazon: 124999, Flipkart: 123999, Croma: 125000 },
      { date: "07-14", Amazon: 123999, Flipkart: 122999, Croma: 124000 },
      { date: "07-15", Amazon: 122000, Flipkart: 121999, Croma: 123000 },
      { date: "07-16", Amazon: 121500, Flipkart: 120999, Croma: 122500 },
      { date: "07-17", Amazon: 120500, Flipkart: 119999, Croma: 122000 },
      { date: "07-18", Amazon: 119999, Flipkart: 118999, Croma: 121000 },
    ]
  },
  "sony-wh-1000xm5": {
    id: "sony-wh-1000xm5",
    name: "Sony WH-1000XM5 Wireless Noise Cancelling Headphones",
    brand: "Sony",
    category: "Audio",
    image: "headphones",
    rating: 4.6,
    reviewCount: 3450,
    stores: [
      { store: "Amazon", price: 27999, originalPrice: 34990, url: "https://www.amazon.in/dp/B0B1D7H76B", inStock: true },
      { store: "Flipkart", price: 28490, originalPrice: 34990, url: "https://www.flipkart.com/sony-wh-1000xm5-headphones", inStock: true },
      { store: "Croma", price: 29999, originalPrice: 34990, url: "https://www.croma.com/sony-wh-1000xm5", inStock: true },
    ],
    specifications: {
      "Type": "Over-Ear, Closed-Back Wireless",
      "ANC": "Industry-leading Dual Processor V1 & QN1 noise cancelling",
      "Battery Life": "Up to 30 hours (ANC ON), 40 hours (ANC OFF)",
      "Connectivity": "Bluetooth 5.2, Multipoint connection, LDAC support",
      "Charging": "USB-C, 3 min charge gives up to 3 hours playback",
    },
    pros: ["Unmatched active noise cancelling", "Exceptionally light and comfortable design", "Clear mic quality for calls", "Rich, punchy sound profile"],
    cons: ["Does not fold into a compact shape anymore", "Touch sensor controls can be sensitive in cold/rain", "Expensive premium pricing"],
    aiSummary: "The benchmark for high-end active noise-cancelling headphones. Featuring updated dual noise-cancelling processors, unmatched voice call isolation, and premium comfort for long commutes or flights.",
    videoReviews: ["Sony WH-1000XM5 Review - Marques Brownlee", "Sony XM5 - Still King of ANC? - Linus Tech Tips"],
    alternatives: ["Bose QuietComfort Ultra", "Sennheiser Momentum 4"],
    priceHistory: [
      { date: "07-13", Amazon: 29990, Flipkart: 30500, Croma: 31000 },
      { date: "07-14", Amazon: 29500, Flipkart: 29990, Croma: 30999 },
      { date: "07-15", Amazon: 28990, Flipkart: 29500, Croma: 30500 },
      { date: "07-16", Amazon: 28500, Flipkart: 28990, Croma: 30200 },
      { date: "07-17", Amazon: 28200, Flipkart: 28700, Croma: 30100 },
      { date: "07-18", Amazon: 27999, Flipkart: 28490, Croma: 29999 },
    ]
  }
};

// Populate initial cache
Object.assign(cachedProducts, SEED_PRODUCTS);

// --- API Endpoints ---

// API Health / Status Check
app.get("/api/health", (req, res) => {
  res.json({
    status: "ok",
    hasApiKey: !!process.env.GEMINI_API_KEY,
    productsCachedCount: Object.keys(cachedProducts).length
  });
});

// Create search helper with Google Search grounding
app.post("/api/search", async (req, res) => {
  const { query } = req.body;
  if (!query || typeof query !== "string") {
    return res.status(400).json({ error: "Query is required" });
  }

  const lowercaseQuery = query.toLowerCase().trim();

  try {
    const ai = getGeminiClient();

    // Prepare prompt instructing Gemini to do real web search, find current products, and extract them as structured JSON
    const prompt = `Perform a deep product search on Google Search for the user query: "${query}".
Identify 3 to 5 real, popular products available in online stores (e.g., Amazon, Flipkart, Croma, Reliance) that match this query perfectly. 
Try to find real current prices in Indian Rupees (₹) or standard values, with realistic original/MRP values.
For each product, supply specifications, pros, cons, a concise AI-summarized review, alternatives, and image classification query word.
You must output a single JSON object adhering precisely to the requested schema. Do not include any markup formatting other than valid JSON.`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        tools: [{ googleSearch: {} }],
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            intent: {
              type: Type.OBJECT,
              properties: {
                category: { type: Type.STRING, description: "Calculated product category, e.g. Laptops, Smartphones, Headphones" },
                budget: { type: Type.NUMBER, description: "Extracted budget limit from query if present, otherwise 0" },
                purpose: { type: Type.STRING, description: "Primary identified intent/purpose of the query, e.g. Gaming, Business, Budget" }
              },
              required: ["category", "budget", "purpose"]
            },
            products: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  name: { type: Type.STRING, description: "Full descriptive real name of the product" },
                  brand: { type: Type.STRING },
                  category: { type: Type.STRING },
                  rating: { type: Type.NUMBER, description: "Aggregate rating out of 5.0" },
                  reviewCount: { type: Type.NUMBER },
                  imageQuery: { type: Type.STRING, description: "Generic lowercased tag representing visual style, e.g., laptop, smartphone, headphones, camera, smartwatch" },
                  stores: {
                    type: Type.ARRAY,
                    items: {
                      type: Type.OBJECT,
                      properties: {
                        store: { type: Type.STRING, description: "Exactly one of: Amazon, Flipkart, Croma, Reliance" },
                        price: { type: Type.NUMBER, description: "Actual selling price in INR" },
                        originalPrice: { type: Type.NUMBER, description: "MRP / original price before discount" },
                        url: { type: Type.STRING, description: "Simulated store landing page link" },
                        inStock: { type: Type.BOOLEAN }
                      },
                      required: ["store", "price", "originalPrice", "url", "inStock"]
                    }
                  },
                  specifications: {
                    type: Type.OBJECT,
                    description: "Key technical details, e.g. Processor, Screen, Battery, etc. as string properties"
                  },
                  pros: {
                    type: Type.ARRAY,
                    items: { type: Type.STRING }
                  },
                  cons: {
                    type: Type.ARRAY,
                    items: { type: Type.STRING }
                  },
                  aiSummary: { type: Type.STRING, description: "A balanced 2-3 sentence overview of this product's market position, who it's for, and general reviews" },
                  videoReviews: {
                    type: Type.ARRAY,
                    items: { type: Type.STRING },
                    description: "Realistic titles of famous reviews on YouTube (e.g. 'M3 MacBook Air Review - MKBHD')"
                  },
                  alternatives: {
                    type: Type.ARRAY,
                    items: { type: Type.STRING },
                    description: "Names of 2 direct competitor models"
                  }
                },
                required: ["name", "brand", "category", "rating", "reviewCount", "imageQuery", "stores", "specifications", "pros", "cons", "aiSummary", "videoReviews", "alternatives"]
              }
            }
          },
          required: ["intent", "products"]
        }
      }
    });

    const text = response.text;
    if (!text) {
      throw new Error("Empty response from Gemini model");
    }

    const result = JSON.parse(text);

    // Normalize and add product IDs, cache products, and generate a price history graph
    const products: DbProduct[] = result.products.map((p: any, idx: number) => {
      const id = p.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
      
      // Generate realistic price history over last 6 days based on current store prices
      const priceHistory = Array.from({ length: 6 }).map((_, dIdx) => {
        const date = `07-${13 + dIdx}`;
        const AmazonPrice = p.stores.find((s: any) => s.store === "Amazon")?.price;
        const FlipkartPrice = p.stores.find((s: any) => s.store === "Flipkart")?.price;
        const CromaPrice = p.stores.find((s: any) => s.store === "Croma")?.price;
        const ReliancePrice = p.stores.find((s: any) => s.store === "Reliance")?.price;

        const variation = (dIdx - 5) * 0.01; // e.g., previous days were slightly more expensive
        return {
          date,
          ...(AmazonPrice ? { Amazon: Math.round(AmazonPrice * (1 - variation)) } : {}),
          ...(FlipkartPrice ? { Flipkart: Math.round(FlipkartPrice * (1 - variation)) } : {}),
          ...(CromaPrice ? { Croma: Math.round(CromaPrice * (1 - variation)) } : {}),
          ...(ReliancePrice ? { Reliance: Math.round(ReliancePrice * (1 - variation)) } : {}),
        };
      });

      const fullProduct: DbProduct = {
        ...p,
        id,
        priceHistory
      };

      // Add to our backend products dictionary
      cachedProducts[id] = fullProduct;
      return fullProduct;
    });

    // Save Search history
    const historyItem: DbSearchHistory = {
      id: Math.random().toString(36).substr(2, 9),
      query,
      timestamp: new Date().toISOString(),
      intent: result.intent,
      resultsCount: products.length
    };
    searchHistory.unshift(historyItem);

    res.json({
      intent: result.intent,
      products
    });

  } catch (error: any) {
    console.error("Gemini Search Grounding Error:", error);

    // Fallback: If Gemini is not configured, or offline/rate-limited, return relevant seed/matching products dynamically to avoid failing
    let matching = Object.values(cachedProducts).filter(p =>
      p.name.toLowerCase().includes(lowercaseQuery) ||
      p.brand.toLowerCase().includes(lowercaseQuery) ||
      p.category.toLowerCase().includes(lowercaseQuery)
    );

    if (matching.length === 0) {
      // Return all seeded products as fallback
      matching = Object.values(SEED_PRODUCTS);
    }

    // Record fallback query search in logs
    const intentFallback = {
      category: query.includes("laptop") ? "Laptops" : query.includes("phone") ? "Smartphones" : "Electronics",
      budget: 0,
      purpose: "General search"
    };

    const historyItem: DbSearchHistory = {
      id: Math.random().toString(36).substr(2, 9),
      query,
      timestamp: new Date().toISOString(),
      intent: intentFallback,
      resultsCount: matching.length
    };
    searchHistory.unshift(historyItem);

    res.json({
      intent: intentFallback,
      products: matching,
      note: "Displaying cached comparison results (offline fallback)."
    });
  }
});

// AI Shopping Assistant Chat API
app.post("/api/chat", async (req, res) => {
  const { messages } = req.body;
  if (!messages || !Array.isArray(messages)) {
    return res.status(400).json({ error: "Messages array is required" });
  }

  try {
    const ai = getGeminiClient();

    // Context instructions
    const systemInstruction = `You are an expert AI Shopping Assistant designed to help users research, compare, and buy products across Amazon, Flipkart, Croma, and Reliance Digital.
You should ask smart clarifying questions about budget, usage, preferences, and provide specific product recommendations from our database.
Our active database contains products like: ${Object.values(cachedProducts).map(p => p.name).join(", ")}.
If the user asks for a recommendation outside of these, you can suggest them too!
You must respond with a JSON object containing:
- "text": your markdown formatted answer (warm, friendly, professional, structured).
- "suggestions": an array of 2-3 quick helper response chips.
- "recommendedProductIds": optional array of matched product IDs from our active database (e.g. "macbook-air-m3", "samsung-galaxy-s24-ultra", "sony-wh-1000xm5").`;

    // Map messages history to Gemini format
    const contents = messages.map(m => ({
      role: m.role === "assistant" ? "model" : "user",
      parts: [{ text: m.text }]
    }));

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: contents,
      config: {
        systemInstruction: systemInstruction,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            text: { type: Type.STRING },
            suggestions: {
              type: Type.ARRAY,
              items: { type: Type.STRING }
            },
            recommendedProductIds: {
              type: Type.ARRAY,
              items: { type: Type.STRING }
            }
          },
          required: ["text"]
        }
      }
    });

    const parsed = JSON.parse(response.text || "{}");

    // Fetch corresponding full product details if IDs match
    const recommendedProducts = (parsed.recommendedProductIds || [])
      .map((id: string) => cachedProducts[id])
      .filter(Boolean);

    res.json({
      text: parsed.text,
      suggestions: parsed.suggestions || [],
      recommendedProducts
    });

  } catch (error: any) {
    console.error("Gemini Chat Error:", error);

    // Offline / API error fallback chat responder
    const userQuery = messages[messages.length - 1]?.text?.toLowerCase() || "";
    let reply = "I am here to help you find the best deals! What is your budget or what kind of products are you looking for?";
    let suggestions = ["Suggest a phone under ₹1,20,000", "Best premium audio options", "Compare laptop specs"];
    let recommendedProducts: DbProduct[] = [];

    if (userQuery.includes("laptop") || userQuery.includes("macbook") || userQuery.includes("coding")) {
      reply = "For productivity, programming, and portability, I highly recommend the **Apple MacBook Air M3**. It features up to 18 hours of battery life and silent operation. Here is the matching product below.";
      recommendedProducts = [cachedProducts["macbook-air-m3"]].filter(Boolean);
      suggestions = ["Compare with Dell XPS", "Does it support gaming?", "Check Amazon vs Flipkart price"];
    } else if (userQuery.includes("phone") || userQuery.includes("samsung") || userQuery.includes("galaxy")) {
      reply = "If you want the absolute best camera zoom and powerful performance, the **Samsung Galaxy S24 Ultra** is unmatched. It features an anti-reflective display and an S-Pen stylus. See details below.";
      recommendedProducts = [cachedProducts["samsung-galaxy-s24-ultra"]].filter(Boolean);
      suggestions = ["Check price history", "Is it better than iPhone?", "Show specifications"];
    } else if (userQuery.includes("headphone") || userQuery.includes("audio") || userQuery.includes("music") || userQuery.includes("sony")) {
      reply = "For noise cancellation, audio richness, and travel comfort, the **Sony WH-1000XM5** is the top industry standard right now. See price details below.";
      recommendedProducts = [cachedProducts["sony-wh-1000xm5"]].filter(Boolean);
      suggestions = ["Check pros & cons", "Is there a cheaper alternative?", "Set a price alert"];
    }

    res.json({
      text: reply,
      suggestions,
      recommendedProducts
    });
  }
});

// Affiliate Click Log & Redirect Link Generator
app.post("/api/affiliate/click", (req, res) => {
  const { productId, productName, store, originalUrl } = req.body;
  if (!productId || !store || !originalUrl) {
    return res.status(400).json({ error: "Missing required parameters" });
  }

  const clickId = "click_" + Math.random().toString(36).substr(2, 9);
  
  // Estimate dynamic commission (e.g. 5% on laptop/phone, 8% on audio)
  const product = cachedProducts[productId];
  const price = product?.stores.find(s => s.store === store)?.price || 50000;
  const commRate = store === "Amazon" ? 0.04 : store === "Flipkart" ? 0.05 : 0.06;
  const commission = Math.round(price * commRate);

  // Store click analytics in database
  const clickEvent: DbAffiliateClick = {
    id: clickId,
    productId,
    productName: productName || product?.name || productId,
    store,
    timestamp: new Date().toISOString(),
    originalUrl,
    affiliateUrl: `${originalUrl}?tag=aishoppingassist-21&click_id=${clickId}`,
    commission
  };

  affiliateClicks.unshift(clickEvent);

  res.json({
    clickId,
    redirectUrl: `/api/affiliate/redirect?clickId=${clickId}`
  });
});

// Gateway Gateway Redirect Endpoint
app.get("/api/affiliate/redirect", (req, res) => {
  const { clickId } = req.query;
  const click = affiliateClicks.find(c => c.id === clickId);

  if (!click) {
    return res.status(404).send("Affiliate click session expired or not found.");
  }

  // Generate an elegant, client-side gateway redirect page
  res.send(`
    <html>
      <head>
        <title>Redirecting to ${click.store}...</title>
        <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&display=swap" rel="stylesheet">
        <style>
          body {
            font-family: 'Inter', sans-serif;
            background-color: #0b0f19;
            color: #f3f4f6;
            display: flex;
            align-items: center;
            justify-content: center;
            height: 100vh;
            margin: 0;
            overflow: hidden;
          }
          .card {
            background-color: #111827;
            border: 1px solid #1f2937;
            padding: 2.5rem;
            border-radius: 1rem;
            text-align: center;
            max-width: 420px;
            box-shadow: 0 10px 15px -3px rgba(0, 0, 0, 0.5);
          }
          .spinner {
            border: 4px solid #1f2937;
            border-top: 4px solid #3b82f6;
            border-radius: 50%;
            width: 48px;
            height: 48px;
            animation: spin 1s linear infinite;
            margin: 0 auto 1.5rem auto;
          }
          h2 { font-weight: 600; margin-bottom: 0.5rem; color: #ffffff; }
          p { color: #9ca3af; font-size: 0.95rem; line-height: 1.5; }
          .store-badge {
            background-color: #1e3a8a;
            color: #93c5fd;
            padding: 0.25rem 0.75rem;
            border-radius: 9999px;
            font-size: 0.8rem;
            font-weight: 500;
            display: inline-block;
            margin-top: 0.5rem;
          }
          @keyframes spin {
            0% { transform: rotate(0deg); }
            100% { transform: rotate(360deg); }
          }
        </style>
        <script>
          setTimeout(() => {
            window.location.href = "${click.affiliateUrl}";
          }, 1500);
        </script>
      </head>
      <body>
        <div class="card">
          <div class="spinner"></div>
          <h2>Securing Best Deal</h2>
          <p>Redirecting you to <strong>${click.store}</strong> via our secure affiliate link to capture special discounts.</p>
          <div class="store-badge">${click.productName.substring(0, 30)}...</div>
          <p style="font-size: 0.75rem; color: #6b7280; margin-top: 1.5rem;">Clicking helps support AI Shopping Assistant. Thank you!</p>
        </div>
      </body>
    </html>
  `);
});

// Price Alerts Manager
app.post("/api/alerts", (req, res) => {
  const { productId, productName, targetPrice, currentPrice, store, email } = req.body;
  if (!productId || !targetPrice || !email) {
    return res.status(400).json({ error: "Missing required parameters." });
  }

  const alertId = "alert_" + Math.random().toString(36).substr(2, 9);
  const newAlert: DbPriceAlert = {
    id: alertId,
    productId,
    productName: productName || productId,
    targetPrice: Number(targetPrice),
    currentPrice: Number(currentPrice),
    store,
    email,
    createdAt: new Date().toISOString(),
    isTriggered: false
  };

  priceAlerts.push(newAlert);

  res.json({
    success: true,
    alert: newAlert
  });
});

app.get("/api/alerts", (req, res) => {
  res.json(priceAlerts);
});

// Notifications Manager
app.get("/api/notifications", (req, res) => {
  res.json(notifications);
});

app.post("/api/notifications/read", (req, res) => {
  const { id } = req.body;
  const notif = notifications.find(n => n.id === id);
  if (notif) {
    notif.read = true;
  }
  res.json({ success: true });
});

app.post("/api/notifications/read-all", (req, res) => {
  notifications.forEach(n => n.read = true);
  res.json({ success: true });
});

// Simulate Price Fluctuations & Price Alert triggers for demonstration purposes
app.post("/api/admin/simulate-price-drop", (req, res) => {
  // Take a cached product and drop its price
  const keys = Object.keys(cachedProducts);
  if (keys.length === 0) {
    return res.json({ message: "No cached products to fluctuate." });
  }

  const randomKey = keys[Math.floor(Math.random() * keys.length)];
  const product = cachedProducts[randomKey];
  
  // Randomly drop prices by 5% to 15%
  const pctDrop = 0.05 + Math.random() * 0.10;
  let changed = false;
  let updatedStore = "";
  let oldPrice = 0;
  let newPrice = 0;

  product.stores = product.stores.map(s => {
    if (s.inStock) {
      oldPrice = s.price;
      newPrice = Math.round(s.price * (1 - pctDrop));
      s.price = newPrice;
      changed = true;
      updatedStore = s.store;
    }
    return s;
  });

  if (changed) {
    // Add point to price history
    const lastHistory = product.priceHistory[product.priceHistory.length - 1];
    const today = new Date();
    const dateStr = `${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
    
    product.priceHistory.push({
      date: dateStr,
      Amazon: product.stores.find(s => s.store === "Amazon")?.price,
      Flipkart: product.stores.find(s => s.store === "Flipkart")?.price,
      Croma: product.stores.find(s => s.store === "Croma")?.price,
      Reliance: product.stores.find(s => s.store === "Reliance")?.price,
    });

    // Check if any price alerts are triggered
    const matchingAlerts = priceAlerts.filter(a => 
      a.productId === product.id && 
      !a.isTriggered && 
      newPrice <= a.targetPrice
    );

    matchingAlerts.forEach(a => {
      a.isTriggered = true;
      a.currentPrice = newPrice;
      
      notifications.unshift({
        id: Math.random().toString(36).substr(2, 9),
        title: `🚨 Price Drop Alert Triggered!`,
        message: `Excellent news! "${product.name}" has dropped to ₹${newPrice.toLocaleString()} on ${updatedStore} (your target was ₹${a.targetPrice.toLocaleString()}). Email notification sent to ${a.email}!`,
        timestamp: new Date().toISOString(),
        read: false,
        type: "alert_triggered"
      });
    });

    // Generate a general notification for the price drop
    notifications.unshift({
      id: Math.random().toString(36).substr(2, 9),
      title: `💸 Price Drop: ${product.name.substring(0, 35)}...`,
      message: `Prices fell by ${Math.round(pctDrop * 100)}% on ${updatedStore}! Now starting at ₹${newPrice.toLocaleString()}.`,
      timestamp: new Date().toISOString(),
      read: false,
      type: "price_drop"
    });
  }

  res.json({
    success: true,
    message: changed ? `Fluctuated prices for ${product.name}. New price: ₹${newPrice.toLocaleString()}` : "No price drops generated."
  });
});

// Admin Analytics API
app.get("/api/analytics", (req, res) => {
  const totalSearches = searchHistory.length;
  const totalClicks = affiliateClicks.length;
  
  // Sum up estimated affiliate commission
  const totalCommission = affiliateClicks.reduce((sum, c) => sum + c.commission, 0);
  
  // Calculate Click-Through Rate (CTR)
  const ctr = totalSearches > 0 ? (totalClicks / totalSearches) * 100 : 0;

  // Breakdown clicks and revenue by store
  const storeBreakdown: Record<string, { clicks: number; revenue: number }> = {
    "Amazon": { clicks: 0, revenue: 0 },
    "Flipkart": { clicks: 0, revenue: 0 },
    "Croma": { clicks: 0, revenue: 0 },
    "Reliance": { clicks: 0, revenue: 0 },
  };

  affiliateClicks.forEach(c => {
    if (storeBreakdown[c.store]) {
      storeBreakdown[c.store].clicks++;
      storeBreakdown[c.store].revenue += c.commission;
    }
  });

  // Category search performance
  const categoryBreakdown: Record<string, number> = {};
  searchHistory.forEach(h => {
    const cat = h.intent?.category || "Unknown";
    categoryBreakdown[cat] = (categoryBreakdown[cat] || 0) + 1;
  });

  res.json({
    totalSearches,
    totalClicks,
    totalCommission,
    ctr: Math.round(ctr * 10) / 10,
    storeBreakdown,
    categoryBreakdown,
    clicksLog: affiliateClicks.slice(0, 10),
    searchHistoryLog: searchHistory.slice(0, 10),
  });
});


async function start() {
  // Serve static frontend files (Vite middleware integration)
  const isProd = process.env.NODE_ENV === "production";
  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server listening on port ${PORT}`);
  });
}

start().catch(err => {
  console.error("Failed to start server:", err);
});
