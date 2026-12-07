export interface OverviewKpi {
  id: "total-books" | "todays-sales" | "pending-orders" | "low-stock";
  label: string;
  value: string;
  helperText: string;
  badgeText: string;
  tone: "blue" | "emerald" | "amber" | "rose";
}

export interface SampleSale {
  id: string;
  customer: string;
  bookSummary: string;
  itemsCount: number;
  channel: "In-Store POS" | "Online Order";
  paymentMode: "UPI" | "Cash" | "Card";
  amount: string;
  status: "Completed" | "Pending";
  timeLabel: string;
}

export interface SampleBestSeller {
  rank: number;
  title: string;
  author: string;
  category: string;
  unitsSold: number;
  revenue: string;
  stockLeft: number;
}

export interface MonthlySalesPoint {
  month: string;
  inStore: number;
  online: number;
  total: number;
}

export interface ModulePreviewConfig {
  slug: string;
  title: string;
  subtitle: string;
  stageNote: string;
  highlights: { label: string; value: string; note: string }[];
  plannedFeatures: string[];
}

export const OVERVIEW_KPIS: OverviewKpi[] = [
  {
    id: "total-books",
    label: "Total Books",
    value: "4,820",
    helperText: "Sample catalog across 14 genres",
    badgeText: "Sample Data",
    tone: "blue",
  },
  {
    id: "todays-sales",
    label: "Today's Sales",
    value: "₹24,650",
    helperText: "Sample POS & online preview total",
    badgeText: "+12% sample",
    tone: "emerald",
  },
  {
    id: "pending-orders",
    label: "Pending Orders",
    value: "18",
    helperText: "Sample orders awaiting packing",
    badgeText: "6 urgent sample",
    tone: "amber",
  },
  {
    id: "low-stock",
    label: "Low Stock Books",
    value: "27",
    helperText: "Sample titles below reorder level",
    badgeText: "Reorder alert",
    tone: "rose",
  },
];

export const SAMPLE_RECENT_SALES: SampleSale[] = [
  {
    id: "SAMPLE-1041",
    customer: "Walk-in Reader (Sample)",
    bookSummary: "NCERT Class 12 Physics Set + 2 Guides",
    itemsCount: 3,
    channel: "In-Store POS",
    paymentMode: "UPI",
    amount: "₹1,480",
    status: "Completed",
    timeLabel: "10:15 AM",
  },
  {
    id: "SAMPLE-1040",
    customer: "Aarav Verma (Sample)",
    bookSummary: "Atomic Habits & The Psychology of Money",
    itemsCount: 2,
    channel: "Online Order",
    paymentMode: "Card",
    amount: "₹890",
    status: "Completed",
    timeLabel: "11:05 AM",
  },
  {
    id: "SAMPLE-1039",
    customer: "St. Xavier School Desk (Sample)",
    bookSummary: "Oxford School Atlas (Pack of 10)",
    itemsCount: 10,
    channel: "In-Store POS",
    paymentMode: "UPI",
    amount: "₹3,250",
    status: "Completed",
    timeLabel: "12:20 PM",
  },
  {
    id: "SAMPLE-1038",
    customer: "Meera Joshi (Sample)",
    bookSummary: "Indian Polity (7th Edition)",
    itemsCount: 1,
    channel: "Online Order",
    paymentMode: "UPI",
    amount: "₹740",
    status: "Pending",
    timeLabel: "01:45 PM",
  },
  {
    id: "SAMPLE-1037",
    customer: "Walk-in Reader (Sample)",
    bookSummary: "Wings of Fire + Exam Workbook",
    itemsCount: 2,
    channel: "In-Store POS",
    paymentMode: "Cash",
    amount: "₹610",
    status: "Completed",
    timeLabel: "03:10 PM",
  },
];

export const SAMPLE_BEST_SELLING_BOOKS: SampleBestSeller[] = [
  {
    rank: 1,
    title: "NCERT Science & Math Combo (Class 10)",
    author: "NCERT Publications",
    category: "Academic",
    unitsSold: 142,
    revenue: "₹49,700",
    stockLeft: 34,
  },
  {
    rank: 2,
    title: "Atomic Habits",
    author: "James Clear",
    category: "Self-Help",
    unitsSold: 96,
    revenue: "₹43,200",
    stockLeft: 18,
  },
  {
    rank: 3,
    title: "Indian Polity (Latest Edition)",
    author: "M. Laxmikanth",
    category: "Competitive Exams",
    unitsSold: 84,
    revenue: "₹62,160",
    stockLeft: 7,
  },
  {
    rank: 4,
    title: "The Psychology of Money",
    author: "Morgan Housel",
    category: "Finance",
    unitsSold: 73,
    revenue: "₹25,550",
    stockLeft: 22,
  },
  {
    rank: 5,
    title: "Oxford Student Atlas for India",
    author: "Oxford University Press",
    category: "Reference",
    unitsSold: 65,
    revenue: "₹21,125",
    stockLeft: 4,
  },
];

export const SAMPLE_MONTHLY_SALES: MonthlySalesPoint[] = [
  { month: "Jul", inStore: 145000, online: 42000, total: 187000 },
  { month: "Aug", inStore: 162000, online: 51000, total: 213000 },
  { month: "Sep", inStore: 178000, online: 58000, total: 236000 },
  { month: "Oct", inStore: 154000, online: 64000, total: 218000 },
  { month: "Nov", inStore: 192000, online: 76000, total: 268000 },
  { month: "Dec", inStore: 215000, online: 89000, total: 304000 },
];

export const MODULE_PREVIEW_CONFIGS: Record<string, ModulePreviewConfig> = {
  inventory: {
    slug: "/inventory",
    title: "Book Inventory",
    subtitle: "Manage titles, ISBNs, publishers, shelf locations, and reorder levels.",
    stageNote: "Preview layout with sample numbers — will connect to MySQL Book table later.",
    highlights: [
      { label: "Total Sample Titles", value: "4,820", note: "Across 14 genres" },
      { label: "Low Stock Alerts", value: "27", note: "Below minimum threshold" },
      { label: "Out of Stock", value: "6", note: "Pending publisher restock" },
    ],
    plannedFeatures: [
      "Search and filter books by ISBN, title, author, publisher, or exam category",
      "Track cost price, MRP, selling price, and rack/shelf location",
      "Automatic low-stock highlights and publisher purchase-order drafts",
    ],
  },
  pos: {
    slug: "/pos",
    title: "Billing / POS",
    subtitle: "Fast counter checkout with ISBN barcode scanning and GST invoice printing.",
    stageNote: "Preview layout only — no live billing or database writes are active yet.",
    highlights: [
      { label: "Sample Counter Bills", value: "38", note: "Mock daily count" },
      { label: "Avg Checkout Time", value: "42 sec", note: "Target POS speed" },
      { label: "Active Counter", value: "Desk #1", note: "Suresh Book Depot Main" },
    ],
    plannedFeatures: [
      "Instant USB barcode / ISBN scan to add books to the cart",
      "Support Cash, UPI, Card, and split payments with customer phone lookup",
      "Automatic stock deduction and printable thermal/A4 store receipt",
    ],
  },
  orders: {
    slug: "/orders",
    title: "Customer Orders",
    subtitle: "Track online storefront orders, school bulk requests, and counter pickups.",
    stageNote: "Preview layout with sample counts — database order sync comes in later stages.",
    highlights: [
      { label: "Pending Packing", value: "18", note: "Sample queue" },
      { label: "Ready for Pickup", value: "9", note: "Store counter hold" },
      { label: "Bulk School Orders", value: "3", note: "Sample institutional requests" },
    ],
    plannedFeatures: [
      "Unified queue for online customer orders and store-pickup reservations",
      "Step-by-step order status workflow: Pending → Packed → Dispatched → Delivered",
      "Item-level stock verification before confirming dispatch",
    ],
  },
  payments: {
    slug: "/payments",
    title: "Payments",
    subtitle: "Reconcile UPI, Card, Cash, and online gateway settlements cleanly.",
    stageNote: "Preview layout with sample totals — no real payment gateway connected yet.",
    highlights: [
      { label: "Sample UPI Share", value: "58%", note: "Most popular mode" },
      { label: "Sample Card & Online", value: "26%", note: "Card + web checkout" },
      { label: "Sample Cash Drawer", value: "16%", note: "In-store counter cash" },
    ],
    plannedFeatures: [
      "Daily shift-wise payment breakdown across Cash, UPI, and Cards",
      "Track pending customer dues and institutional credit settlements",
      "Export clean monthly GST and payment reconciliation summaries",
    ],
  },
  dispatch: {
    slug: "/dispatch",
    title: "Dispatch Management",
    subtitle: "Coordinate local deliveries, courier tracking numbers, and packing slips.",
    stageNote: "Preview layout with sample metrics — courier tracking integration planned later.",
    highlights: [
      { label: "To Be Shipped", value: "12", note: "Sample parcels" },
      { label: "In Transit", value: "21", note: "Local & courier sample" },
      { label: "Delivered (7d)", value: "84", note: "Sample completion count" },
    ],
    plannedFeatures: [
      "Generate packing slips and shipping labels directly from confirmed orders",
      "Assign local delivery riders or record courier AWB tracking IDs",
      "Alert staff when a shipment is delayed beyond expected delivery window",
    ],
  },
  customers: {
    slug: "/customers",
    title: "Customers",
    subtitle: "Maintain reader profiles, school/college accounts, and purchase history.",
    stageNote: "Preview layout with sample counts — customer directory will load from MySQL later.",
    highlights: [
      { label: "Registered Readers", value: "1,240", note: "Sample directory size" },
      { label: "School Accounts", value: "19", note: "Institutional buyers" },
      { label: "Repeat Buyers", value: "64%", note: "Sample retention metric" },
    ],
    plannedFeatures: [
      "Look up customer order history, preferred genres, and pending pre-orders",
      "Manage special book requests and notify readers when stock arrives",
      "Separate retail readers from wholesale school & library accounts",
    ],
  },
  analytics: {
    slug: "/analytics",
    title: "Sales Analytics",
    subtitle: "Compare category performance, profit margins, and seasonal exam demand.",
    stageNote: "Preview layout — charts will compute from real MySQL transactions later.",
    highlights: [
      { label: "Top Sample Category", value: "Academic", note: "42% of sample revenue" },
      { label: "Avg Sample Margin", value: "22.4%", note: "Across genres" },
      { label: "Peak Day (Sample)", value: "Saturday", note: "Highest footfall" },
    ],
    plannedFeatures: [
      "Compare In-Store POS vs. Online Storefront revenue trends",
      "Identify fast-moving vs. slow-moving titles to reduce dead stock",
      "Track publisher-wise profitability and seasonal academic spikes",
    ],
  },
  "ai-insights": {
    slug: "/ai-insights",
    title: "AI Insights",
    subtitle: "Smart demand forecasting, reorder recommendations, and bundle suggestions.",
    stageNote: "Preview layout — AI intelligence layer will analyze live sales history later.",
    highlights: [
      { label: "Reorder Suggestions", value: "14", note: "Sample titles flagged" },
      { label: "Slow-Moving Titles", value: "31", note: "90+ days unsold (sample)" },
      { label: "Bundle Opportunities", value: "5", note: "Exam & combo pairs" },
    ],
    plannedFeatures: [
      "Predict upcoming stock-outs before school/competitive exam seasons",
      "Recommend optimal reorder quantities based on recent sales velocity",
      "Suggest smart book combos and clearance discounts for aging inventory",
    ],
  },
  settings: {
    slug: "/settings",
    title: "Settings",
    subtitle: "Configure store profile, GST details, staff roles, and receipt preferences.",
    stageNote: "Preview layout — persistent store settings will connect to MySQL later.",
    highlights: [
      { label: "Store Identity", value: "Est. 1977", note: "Suresh Book Depot" },
      { label: "Planned User Roles", value: "3 Roles", note: "Owner, Employee, Customer" },
      { label: "Target Database", value: "MySQL", note: "Port 3308 (Next stage)" },
    ],
    plannedFeatures: [
      "Update Suresh Book Depot store address, GSTIN, and invoice header/footer",
      "Manage Owner and Employee role permissions for POS and inventory edits",
      "Configure low-stock alert thresholds and backup preferences",
    ],
  },
};
