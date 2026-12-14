import {
  ChartColumn,
  LayoutDashboard,
  PackagePlus,
  PackageSearch,
  ReceiptIndianRupee,
  type LucideIcon,
} from "lucide-react";

export type NavItem = {
  href: string;
  label: string;
  icon: LucideIcon;
  adminOnly?: boolean;
};

export type NavGroup = {
  label: string;
  items: NavItem[];
};

export const navGroups: NavGroup[] = [
  {
    label: "Operations",
    items: [
      { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
      { href: "/parcels/new", label: "New Parcel Entry", icon: PackagePlus },
      { href: "/parcels", label: "All Parcel Records", icon: PackageSearch },
    ],
  },
  {
    label: "Finance",
    items: [
      { href: "/expenses", label: "Expenses", icon: ReceiptIndianRupee },
      {
        href: "/reports",
        label: "Reports & Accounting",
        icon: ChartColumn,
        adminOnly: true,
      },
    ],
  },
];

export const roleLabels = {
  admin: "Administrator",
  operator: "Operator",
} as const;
