import {
  ArrowLeftRight,
  BadgeCheck,
  Boxes,
  ClipboardList,
  CreditCard,
  Heart,
  LayoutDashboard,
  MessageSquareText,
  Package,
  PlusCircle,
  ReceiptText,
  ShieldCheck,
  ShoppingBag,
  Star,
  Tags,
  TicketPercent,
  UserRound,
  Users,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import type { Role } from "@/lib/types";

export interface DashboardNavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  /** Only highlight when the path matches exactly (overview links). */
  exact?: boolean;
}

export interface DashboardNavSection {
  label: string;
  items: DashboardNavItem[];
}

export const ROLE_WORKSPACE: Record<Role, { title: string; blurb: string }> = {
  buyer: { title: "Buyer workspace", blurb: "Your purchases, downloads and saved products." },
  seller: { title: "Seller workspace", blurb: "Manage your storefront, products and earnings." },
  admin: { title: "Admin console", blurb: "Moderate the marketplace and monitor activity." },
};

export const DASHBOARD_NAV: Record<Role, DashboardNavSection[]> = {
  buyer: [
    {
      label: "Library",
      items: [
        { href: "/dashboard/buyer", label: "Overview", icon: LayoutDashboard, exact: true },
        { href: "/dashboard/buyer/purchases", label: "Purchases", icon: ShoppingBag },
        { href: "/dashboard/buyer/reviews", label: "Reviews", icon: Star },
      ],
    },
    {
      label: "Saved",
      items: [
        { href: "/dashboard/buyer/wishlist", label: "Wishlist", icon: Heart },
        { href: "/dashboard/buyer/compare", label: "Compare", icon: ArrowLeftRight },
      ],
    },
    {
      label: "Account",
      items: [{ href: "/dashboard/buyer/profile", label: "Profile", icon: UserRound }],
    },
  ],
  seller: [
    {
      label: "Store",
      items: [
        { href: "/dashboard/seller", label: "Overview", icon: LayoutDashboard, exact: true },
        { href: "/dashboard/seller/products", label: "My products", icon: Package, exact: true },
        { href: "/dashboard/seller/products/add", label: "Add product", icon: PlusCircle },
      ],
    },
    {
      label: "Performance",
      items: [
        { href: "/dashboard/seller/sales", label: "Sales", icon: ReceiptText },
        { href: "/dashboard/seller/earnings", label: "Earnings", icon: Wallet },
        { href: "/dashboard/seller/reviews", label: "Reviews", icon: MessageSquareText },
      ],
    },
    {
      label: "Account",
      items: [
        { href: "/dashboard/seller/profile", label: "Store profile", icon: UserRound },
        { href: "/dashboard/seller/verification", label: "Verification", icon: BadgeCheck },
      ],
    },
  ],
  admin: [
    {
      label: "Overview",
      items: [{ href: "/dashboard/admin", label: "Overview", icon: LayoutDashboard, exact: true }],
    },
    {
      label: "People",
      items: [
        { href: "/dashboard/admin/users", label: "Users", icon: Users },
        { href: "/dashboard/admin/sellers", label: "Seller applications", icon: ClipboardList },
        { href: "/dashboard/admin/verifications", label: "Verifications", icon: BadgeCheck },
      ],
    },
    {
      label: "Catalog",
      items: [{ href: "/dashboard/admin/products", label: "Products", icon: Boxes }],
    },
    {
      label: "Commerce",
      items: [
        { href: "/dashboard/admin/orders", label: "Orders", icon: ReceiptText },
        { href: "/dashboard/admin/payments", label: "Payments", icon: CreditCard },
        { href: "/dashboard/admin/coupons", label: "Coupons", icon: TicketPercent },
      ],
    },
    {
      label: "Trust & settings",
      items: [
        { href: "/dashboard/admin/reviews", label: "Reviews", icon: ShieldCheck },
        { href: "/dashboard/admin/categories", label: "Categories", icon: Tags },
      ],
    },
    {
      label: "Account",
      items: [{ href: "/dashboard/admin/profile", label: "Profile", icon: UserRound }],
    },
  ],
};

/** All items for a role flattened (used for breadcrumb/title lookup). */
export const flattenNav = (role: Role): DashboardNavItem[] => DASHBOARD_NAV[role].flatMap((section) => section.items);

export const isNavActive = (pathname: string, item: DashboardNavItem) => {
  if (item.exact) return pathname === item.href;
  return pathname === item.href || pathname.startsWith(`${item.href}/`);
};

export const findActiveNavLabel = (role: Role, pathname: string): string => {
  const items = flattenNav(role);
  // Longest matching href wins (so /products/add beats /products).
  const sorted = [...items].sort((a, b) => b.href.length - a.href.length);
  const match = sorted.find((item) => isNavActive(pathname, item));
  if (match) return match.label;
  if (pathname.includes("/products/") && pathname.endsWith("/edit")) return "Edit product";
  if (pathname.includes("/purchases/")) return "Order details";
  if (pathname.includes("/users/")) return "User details";
  return ROLE_WORKSPACE[role].title;
};
