import type { NavSection } from "@/types";

export const navigationConfig: NavSection[] = [
  {
    title: "Dashboard",
    items: [
      {
        title: "Overview",
        href: "/admin",
        icon: "dashboard-line"
      }
    ]
  },
  {
    title: "Management",
    items: [
      {
        title: "Customers",
        href: "/admin/customers",
        icon: "user-line"
      },
      {
        title: "Users",
        href: "/admin/settings/users",
        icon: "team-line"
      },
      {
        title: "Products",
        href: "/admin/products",
        icon: "shopping-bag-line",
        children: [
          {
            title: "All Products",
            href: "/admin/products",
            icon: "shopping-bag-line"
          },
          {
            title: "Collections",
            href: "/admin/products/collections",
            icon: "stack-line"
          },
          {
            title: "Categories",
            href: "/admin/products/categories",
            icon: "folder-line"
          },
          {
            title: "Brands",
            href: "/admin/brands",
            icon: "award-line"
          },
          {
            title: "Inventory",
            href: "/admin/products/inventory",
            icon: "database-line"
          }
        ]
      },
      {
        title: "Shipping",
        href: "/admin/shipping",
        icon: "truck-line",
        children: [
          {
            title: "Shipping Zones",
            href: "/admin/shipping-zones",
            icon: "global-line"
          },
          {
            title: "All Methods",
            href: "/admin/shipping",
            icon: "truck-line"
          }
        ]
      },
      {
        title: "Payment Methods",
        href: "/admin/payment",
        icon: "bank-card-line"
      },
      {
        title: "Orders",
        href: "/admin/orders",
        icon: "file-list-3-line"
      },
      {
        title: "Discounts",
        href: "/admin/discounts",
        icon: "coupon-line"
      },
      {
        title: "Banner Slides",
        href: "/admin/banner-slides",
        icon: "image-line"
      },
      {
        title: "Membership Levels",
        href: "/admin/membership-levels",
        icon: "vip-crown-line"
      },
      {
        title: "Reward Points",
        href: "/admin/reward-points",
        icon: "gift-line"
      },
      {
        title: "Markets",
        href: "/admin/markets",
        icon: "global-line"
      },
      {
        title: "Shipping by markets",
        href: "/admin/shipping-markets",
        icon: "truck-line"
      }
    ]
  },
  {
    title: "Reports",
    items: [
      {
        title: "Sales",
        href: "/admin/reports/sales",
        icon: "bar-chart-box-line"
      },
      {
        title: "Inventory",
        href: "/admin/reports/inventory",
        icon: "stack-line"
      }
    ]
  },
  {
    title: "Developer",
    items: [
      {
        title: "API Documentation",
        href: "/admin/settings/api-docs",
        icon: "code-line"
      }
    ]
  }
];
