// Curated list of reliable financial news sources.
// Each source is an RSS feed mapped to a category. Sources that fail the
// reader-mode extraction test (scripts/test-sources.mjs) are disabled.
//
// `enabled: false` means the source did not return clean, multi-paragraph
// main content (e.g. paywalled or render-blocked) and is excluded from the app.

export const CATEGORIES = [
  { id: "top", label: "Top Stories" },
  { id: "markets", label: "Markets" },
  { id: "economy", label: "Economy" },
  { id: "technology", label: "Technology" },
  { id: "earnings", label: "Earnings" },
  { id: "crypto", label: "Crypto" },
];

export const SOURCES = [
  // --- CNBC (category-specific feeds) ---
  {
    id: "cnbc-top",
    name: "CNBC",
    url: "https://www.cnbc.com/id/100003114/device/rss/rss.html",
    category: "top",
    enabled: true,
    inTop: true,
  },
  {
    id: "cnbc-markets",
    name: "CNBC",
    url: "https://www.cnbc.com/id/20409666/device/rss/rss.html",
    category: "markets",
    enabled: true,
    inTop: true,
  },
  {
    id: "cnbc-economy",
    name: "CNBC",
    url: "https://www.cnbc.com/id/20910258/device/rss/rss.html",
    category: "economy",
    enabled: true,
    inTop: true,
  },
  {
    id: "cnbc-technology",
    name: "CNBC",
    url: "https://www.cnbc.com/id/19854910/device/rss/rss.html",
    category: "technology",
    enabled: true,
    inTop: true,
  },
  {
    id: "cnbc-earnings",
    name: "CNBC",
    url: "https://www.cnbc.com/id/15839135/device/rss/rss.html",
    category: "earnings",
    enabled: true,
  },
  {
    id: "cnbc-finance",
    name: "CNBC",
    url: "https://www.cnbc.com/id/10000664/device/rss/rss.html",
    category: "markets",
    enabled: true,
    inTop: true,
  },

  // --- Yahoo Finance --- DISABLED: article pages block server fetch (no content)
  {
    id: "yahoo-finance",
    name: "Yahoo Finance",
    url: "https://finance.yahoo.com/news/rssindex",
    category: "top",
    enabled: false,
  },

  // --- MarketWatch --- DISABLED: articles return HTTP 401 (paywall/bot block)
  {
    id: "marketwatch-top",
    name: "MarketWatch",
    url: "http://feeds.marketwatch.com/marketwatch/topstories/",
    category: "markets",
    enabled: false,
  },
  {
    id: "marketwatch-pulse",
    name: "MarketWatch",
    url: "http://feeds.marketwatch.com/marketwatch/marketpulse/",
    category: "markets",
    enabled: false,
  },

  // --- The Motley Fool --- DISABLED: excluded by request
  {
    id: "fool",
    name: "The Motley Fool",
    url: "https://www.fool.com/feeds/index.aspx",
    category: "markets",
    enabled: false,
    inTop: true,
  },

  // --- Investing.com --- DISABLED: articles return HTTP 403 (bot block)
  {
    id: "investing-news",
    name: "Investing.com",
    url: "https://www.investing.com/rss/news.rss",
    category: "top",
    enabled: false,
  },
  {
    id: "investing-stock",
    name: "Investing.com",
    url: "https://www.investing.com/rss/news_25.rss",
    category: "markets",
    enabled: false,
  },
  {
    id: "investing-crypto",
    name: "Investing.com",
    url: "https://www.investing.com/rss/news_301.rss",
    category: "crypto",
    enabled: false,
  },

  // --- CoinDesk (crypto) ---
  {
    id: "coindesk",
    name: "CoinDesk",
    url: "https://www.coindesk.com/arc/outboundfeeds/rss/",
    category: "crypto",
    enabled: true,
    inTop: true,
  },

  // --- The Guardian (open content, extracts cleanly) ---
  {
    id: "guardian-business",
    name: "The Guardian",
    url: "https://www.theguardian.com/uk/business/rss",
    category: "economy",
    enabled: true,
    inTop: true,
  },
  {
    id: "guardian-tech",
    name: "The Guardian",
    url: "https://www.theguardian.com/uk/technology/rss",
    category: "technology",
    enabled: true,
    inTop: true,
  },

  // --- BBC ---
  {
    id: "bbc-business",
    name: "BBC",
    url: "https://feeds.bbci.co.uk/news/business/rss.xml",
    category: "economy",
    enabled: true,
    inTop: true,
  },
  {
    id: "bbc-tech",
    name: "BBC",
    url: "https://feeds.bbci.co.uk/news/technology/rss.xml",
    category: "technology",
    enabled: true,
    inTop: true,
  },

  // --- NPR ---
  {
    id: "npr-economy",
    name: "NPR",
    url: "https://feeds.npr.org/1017/rss.xml",
    category: "economy",
    enabled: true,
    inTop: true,
  },

  // --- Fortune ---
  {
    id: "fortune",
    name: "Fortune",
    url: "https://fortune.com/feed/",
    category: "markets",
    enabled: true,
    inTop: true,
  },

  // --- Benzinga (ticker-rich markets coverage) ---
  {
    id: "benzinga",
    name: "Benzinga",
    url: "https://www.benzinga.com/feed",
    category: "markets",
    enabled: true,
    inTop: true,
  },

  // --- Nasdaq ---
  {
    id: "nasdaq-markets",
    name: "Nasdaq",
    url: "https://www.nasdaq.com/feed/rssoutbound?category=Markets",
    category: "markets",
    enabled: true,
    inTop: true,
  },

  // --- Business Insider (markets) --- DISABLED: excluded by request
  {
    id: "bi-markets",
    name: "Business Insider",
    url: "https://markets.businessinsider.com/rss/news",
    category: "markets",
    enabled: false,
    inTop: true,
  },

  // --- Press releases (rich source of ticker-tagged news) ---
  {
    id: "globenewswire-public",
    name: "GlobeNewswire",
    url: "https://www.globenewswire.com/RssFeed/orgclass/1/feedTitle/GlobeNewswire%20-%20News%20about%20Public%20Companies",
    category: "earnings",
    enabled: true,
  },
  {
    id: "prnewswire",
    name: "PR Newswire",
    url: "https://www.prnewswire.com/rss/news-releases-list.rss",
    category: "earnings",
    enabled: true,
  },
];

// Popular companies for name -> ticker detection in headlines/summaries.
export const COMPANY_TICKERS = [
  ["Apple", "AAPL"],
  ["Microsoft", "MSFT"],
  ["Amazon", "AMZN"],
  ["Alphabet", "GOOGL"],
  ["Google", "GOOGL"],
  ["Meta", "META"],
  ["Facebook", "META"],
  ["Nvidia", "NVDA"],
  ["Tesla", "TSLA"],
  ["Netflix", "NFLX"],
  ["Intel", "INTC"],
  ["AMD", "AMD"],
  ["Advanced Micro Devices", "AMD"],
  ["Qualcomm", "QCOM"],
  ["Broadcom", "AVGO"],
  ["Oracle", "ORCL"],
  ["Salesforce", "CRM"],
  ["Adobe", "ADBE"],
  ["IBM", "IBM"],
  ["Cisco", "CSCO"],
  ["PayPal", "PYPL"],
  ["Block", "SQ"],
  ["Coinbase", "COIN"],
  ["Robinhood", "HOOD"],
  ["JPMorgan", "JPM"],
  ["JP Morgan", "JPM"],
  ["Goldman Sachs", "GS"],
  ["Morgan Stanley", "MS"],
  ["Bank of America", "BAC"],
  ["Wells Fargo", "WFC"],
  ["Citigroup", "C"],
  ["Visa", "V"],
  ["Mastercard", "MA"],
  ["Berkshire Hathaway", "BRK.B"],
  ["Walmart", "WMT"],
  ["Costco", "COST"],
  ["Target", "TGT"],
  ["Home Depot", "HD"],
  ["Nike", "NKE"],
  ["McDonald's", "MCD"],
  ["Starbucks", "SBUX"],
  ["Coca-Cola", "KO"],
  ["PepsiCo", "PEP"],
  ["Procter & Gamble", "PG"],
  ["Johnson & Johnson", "JNJ"],
  ["Pfizer", "PFE"],
  ["Moderna", "MRNA"],
  ["Eli Lilly", "LLY"],
  ["UnitedHealth", "UNH"],
  ["ExxonMobil", "XOM"],
  ["Exxon", "XOM"],
  ["Chevron", "CVX"],
  ["Boeing", "BA"],
  ["Ford", "F"],
  ["General Motors", "GM"],
  ["Disney", "DIS"],
  ["Comcast", "CMCSA"],
  ["AT&T", "T"],
  ["Verizon", "VZ"],
  ["Uber", "UBER"],
  ["Lyft", "LYFT"],
  ["Airbnb", "ABNB"],
  ["DoorDash", "DASH"],
  ["Palantir", "PLTR"],
  ["Snowflake", "SNOW"],
  ["Micron", "MU"],
  ["Super Micro", "SMCI"],
  ["Supermicro", "SMCI"],
  ["ASML", "ASML"],
  ["Taiwan Semiconductor", "TSM"],
  ["TSMC", "TSM"],
  ["Alibaba", "BABA"],
  ["Spotify", "SPOT"],
  ["Shopify", "SHOP"],
  ["Snap", "SNAP"],
  ["Pinterest", "PINS"],
  ["Roku", "ROKU"],
  ["GameStop", "GME"],
  ["AMC Entertainment", "AMC"],
];
