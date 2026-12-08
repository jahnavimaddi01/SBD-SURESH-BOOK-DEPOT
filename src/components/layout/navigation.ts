import {
  LayoutDashboard,
  BookOpen,
  ShoppingCart,
  ClipboardList,
  CreditCard,
  Truck,
  Users,
  BarChart3,
  Brain,
  Settings,
  Warehouse,
  Tags,
  UserRound,
  ArrowDownToLine,
  BookPlus,
  type LucideIcon,
} from "lucide-react";

import type { SessionUser } from "@/lib/session";

export type NavigationItem = {
  label: string;
  href: string;
  description: string;
  icon: LucideIcon;
};

export const OWNER_NAV: NavigationItem[] = [
  { label: "Overview", href: "/", description: "Business overview and performance", icon: LayoutDashboard },
  { label: "Inventory", href: "/inventory", description: "SBD retail books and stock", icon: BookOpen },
  { label: "Billing / POS", href: "/pos", description: "Retail billing counter", icon: ShoppingCart },
  { label: "Orders", href: "/orders", description: "SBD customer orders", icon: ClipboardList },
  { label: "Payments", href: "/payments", description: "SBD payment records", icon: CreditCard },
  { label: "Dispatch", href: "/dispatch", description: "SBD packing and delivery", icon: Truck },
  { label: "Customers", href: "/customers", description: "SBD retail customers", icon: Users },

  { label: "SBL Dashboard", href: "/sbl", description: "Wholesale business dashboard", icon: LayoutDashboard },
  { label: "SBL Add Book", href: "/sbl/books/add", description: "Add a book to SBL catalogue", icon: BookPlus },
  { label: "SBL Customers", href: "/sbl/customers", description: "Wholesale customer management", icon: UserRound },
  { label: "SBL Pricing", href: "/sbl/pricing", description: "Wholesale quantity-based pricing", icon: Tags },
  { label: "SBL Orders", href: "/sbl/orders", description: "Wholesale orders and udhaar", icon: ClipboardList },

  { label: "Godown", href: "/godown", description: "SBL godown and stock management", icon: Warehouse },
  { label: "Receive SBL Transfers", href: "/godown/transfers/receive", description: "Receive transferred books into SBD", icon: ArrowDownToLine },
  { label: "Receive New Stock", href: "/inventory/receive", description: "Receive purchased SBD or SBL stock", icon: Truck },

  { label: "Correction Centre", href: "/corrections", description: "Audit history and business corrections", icon: ClipboardList },
  { label: "Analytics", href: "/analytics", description: "Business reports and performance", icon: BarChart3 },
  { label: "AI Insights", href: "/ai-insights", description: "Business intelligence and insights", icon: Brain },
  { label: "Settings", href: "/settings", description: "Business and system settings", icon: Settings },
];

export const PARTNER_NAV: NavigationItem[] = [
  { label: "SBL Dashboard", href: "/sbl", description: "Wholesale business overview", icon: LayoutDashboard },
  { label: "SBL Add Book", href: "/sbl/books/add", description: "Add books to SBL catalogue", icon: BookPlus },
  { label: "Godown", href: "/godown", description: "SBL godown and stock management", icon: Warehouse },
  { label: "Receive Stock", href: "/inventory/receive", description: "Receive new stock into SBL", icon: Truck },
  { label: "SBL Customers", href: "/sbl/customers", description: "Wholesale customer management", icon: Users },
  { label: "SBL Pricing", href: "/sbl/pricing", description: "Wholesale quantity-based pricing", icon: Tags },
  { label: "SBL Orders", href: "/sbl/orders", description: "Wholesale orders and udhaar", icon: ClipboardList },
  { label: "Correction Centre", href: "/corrections", description: "SBL audit history and activity", icon: ClipboardList },
];

export const STAFF_NAV: NavigationItem[] = [
  { label: "Overview", href: "/", description: "Dashboard overview", icon: LayoutDashboard },
  { label: "Inventory", href: "/inventory", description: "SBD retail inventory", icon: BookOpen },
  { label: "Billing / POS", href: "/pos", description: "Retail billing counter", icon: ShoppingCart },
  { label: "Orders", href: "/orders", description: "Retail customer orders", icon: ClipboardList },
  { label: "Payments", href: "/payments", description: "Payment verification", icon: CreditCard },
  { label: "Dispatch", href: "/dispatch", description: "Retail order dispatch", icon: Truck },
  { label: "Correction Centre", href: "/corrections", description: "SBD audit history and activity", icon: ClipboardList },
];

export const SBL_STAFF_NAV: NavigationItem[] = [
  { label: "Correction Centre", href: "/corrections", description: "SBL activity and correction history", icon: ClipboardList },
];

export function getNavigationItems(user: SessionUser): NavigationItem[] {
  if (user.role === "OWNER") {
    return OWNER_NAV;
  }

  if (user.role === "PARTNER") {
    return PARTNER_NAV;
  }

  if (user.role === "SBL_STAFF") {
    return SBL_STAFF_NAV;
  }

  return STAFF_NAV.filter((item) => {
    if (item.href === "/pos") return user.canUseSbdPos;
    if (item.href === "/payments") return user.canVerifySbdPayments;
    if (item.href === "/orders") return user.canManageSbdOrders;
    if (item.href === "/dispatch") return user.canDispatchSbdOrders;
    if (item.href === "/inventory") return user.canManageSbdInventory;
    return item.href === "/" || item.href === "/corrections";
  });
}
