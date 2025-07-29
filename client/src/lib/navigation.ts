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
        href: "/admin/users",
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
          },
          {
            title: "Product Blogs",
            href: "/admin/products/blogs",
            icon: "article-line"
          }
        ]
      },
      {
        title: "Shipping by Markets",
        href: "/admin/shipping-markets",
        icon: "truck-line"
      },
      {
        title: "Wallet UI",
        href: "/admin/wallet",
        icon: "wallet-3-line"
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
        title: "Blog",
        href: "/admin/blog",
        icon: "article-line"
      },

      {
        title: "Discounts",
        href: "/admin/discounts",
        icon: "coupon-line"
      },
      {
        title: "Content",
        href: "/admin/content",
        icon: "file-text-line",
        children: [
          {
            title: "Files",
            href: "/admin/content/files",
            icon: "folder-line"
          },
          {
            title: "Menus",
            href: "/admin/content/menus",
            icon: "menu-line"
          },
          {
            title: "Blog posts",
            href: "/admin/content/blog-posts",
            icon: "article-line"
          }
        ]
      },
      {
        title: "Banner Slides",
        href: "/admin/banner-slides",
        icon: "image-line"
      },
      {
        title: "Promo Banners",
        href: "/admin/promo-banners",
        icon: "megaphone-line"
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
        title: "Referral System",
        href: "/admin/referral-settings",
        icon: "share-line",
        children: [
          {
            title: "Referral List",
            href: "/admin/referral",
            icon: "list-check"
          },
          {
            title: "Settings",
            href: "/admin/referral-settings",
            icon: "settings-3-line"
          }
        ]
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
