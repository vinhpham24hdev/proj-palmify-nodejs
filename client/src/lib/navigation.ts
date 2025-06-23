import type { NavSection } from "@/types";

export const navigationConfig: NavSection[] = [
  {
    title: "Dashboard",
    items: [
      {
        title: "Overview",
        href: "/",
        icon: "dashboard-line"
      }
    ]
  },
  {
    title: "Management",
    items: [
      {
        title: "Customers",
        href: "/customers",
        icon: "user-line"
      },
      {
        title: "Users",
        href: "/users",
        icon: "team-line"
      },
      {
        title: "Products",
        href: "/products",
        icon: "shopping-bag-line",
        children: [
          {
            title: "All Products",
            href: "/products",
            icon: "shopping-bag-line"
          },
          {
            title: "Collections",
            href: "/products/collections",
            icon: "stack-line"
          },
          {
            title: "Categories",
            href: "/products/categories",
            icon: "folder-line"
          },
          {
            title: "Brands",
            href: "/brands",
            icon: "award-line"
          },
          {
            title: "Inventory",
            href: "/products/inventory",
            icon: "database-line"
          }
        ]
      },
      {
        title: "Shipping",
        href: "/shipping-regions",
        icon: "truck-line",
        children: [
          {
            title: "Shipping Regions",
            href: "/shipping-regions",
            icon: "global-line"
          },
          {
            title: "All Methods",
            href: "/shipping",
            icon: "truck-line"
          }
        ]
      },
      {
        title: "Payment Methods",
        href: "/payment",
        icon: "bank-card-line"
      },
      {
        title: "Orders",
        href: "/orders",
        icon: "file-list-3-line"
      },
      {
        title: "Discounts",
        href: "/discounts",
        icon: "coupon-line"
      },
      {
        title: "Banner Slides",
        href: "/banner-slides",
        icon: "image-line"
      },
      {
        title: "Membership Levels",
        href: "/membership-levels",
        icon: "vip-crown-line"
      },
      {
        title: "Reward Points",
        href: "/reward-points",
        icon: "gift-line"
      }
    ]
  },
  {
    title: "Reports",
    items: [
      {
        title: "Sales",
        href: "/reports/sales",
        icon: "bar-chart-box-line"
      },
      {
        title: "Inventory",
        href: "/reports/inventory",
        icon: "stack-line"
      }
    ]
  },
  {
    title: "Developer",
    items: [
      {
        title: "API Documentation",
        href: "/settings/api-docs",
        icon: "code-line"
      }
    ]
  }
];
