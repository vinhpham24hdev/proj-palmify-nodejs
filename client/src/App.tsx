import { Switch, Route, Redirect, useLocation, useParams } from "wouter";
import { useEffect } from "react";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider, useAuth } from "@/components/AuthProvider";

import Layout from "@/components/layout/layout";
import Dashboard from "@/pages/dashboard";
import Customers from "@/pages/customers";
import AddCustomer from "@/pages/customers/add";
import CustomerDetail from "@/pages/customers/detail";
import ProductListing from "@/pages/products/listing";
import ProductEdit from "@/pages/products/index";
import Collections from "@/pages/products/collections";
import CollectionForm from "@/pages/products/collection-form";
import Categories from "@/pages/products/categories";
import Brands from "@/pages/brands";
import Inventory from "@/pages/products/inventory";


import PaymentMethodsNew from "@/pages/payment/new";
import Orders from "@/pages/orders";
import OrderDetail from "@/pages/orders/detail";
import FulfillOrder from "@/pages/orders/fulfill";
import DiscountsPage from "@/pages/discounts";

import AmountOffProductsPage from "@/pages/discounts/amount-off-products";
import BuyXGetYPage from "@/pages/discounts/buy-x-get-y";
import AmountOffOrderPage from "@/pages/discounts/amount-off-order";
import FreeShippingPage from "@/pages/discounts/free-shipping";
import EditAmountOffProductsPage from "@/pages/discounts/edit-amount-off-products";
import EditBuyXGetYPage from "@/pages/discounts/edit-buy-x-get-y";
import EditAmountOffOrderPage from "@/pages/discounts/edit-amount-off-order";
import EditFreeShippingPage from "@/pages/discounts/edit-free-shipping";
import BannerSlidesPage from "@/pages/banner-slides";
import AddBannerSlide from "@/pages/banner-slides/add";
import EditBannerSlide from "@/pages/banner-slides/edit";
import PromoBannersPage from "@/pages/promo-banners";
import AddPromoBanner from "@/pages/promo-banners/add";
import EditPromoBanner from "@/pages/promo-banners/edit";
import WalletUI from "@/pages/admin/wallet/index";
import AddWalletTemplate from "@/pages/admin/wallet/add";
import EditWalletTemplate from "@/pages/admin/wallet/edit";
import BlogIndex from "@/pages/admin/blog/index";
import AddBlogPost from "@/pages/admin/blog/add";
import EditBlogPost from "@/pages/admin/blog/edit";
import ProductBlogsIndex from "@/pages/admin/products/blogs/index";
import AddProductBlog from "@/pages/admin/products/blogs/add";
import EditProductBlog from "@/pages/admin/products/blogs/edit";
import MembershipLevelsPage from "@/pages/membership-levels";
import RewardPointsSettings from "@/pages/reward-points";
import ReferralSettingsPage from "@/pages/admin/referral-settings";
import ReferralListPage from "@/pages/admin/referral-list";
import Settings from "@/pages/settings";
import GeneralSettings from "@/pages/settings/general";
import NotificationsSettings from "@/pages/settings/notifications";
import PushNotifications from "@/pages/settings/push-notifications";
import AddPushNotification from "@/pages/settings/add-push-notification";
import SettingsUsers from "@/pages/settings/users";
import AddUser from "@/pages/settings/users/add";
import Users from "@/pages/users";
import EditUser from "@/pages/users/edit";
import AddUserAdmin from "@/pages/users/add";
import ApiDocs from "@/pages/settings/api-docs";
import MenuSettings from "@/pages/settings/menu";
import MenusPage from "@/pages/content/menus";
import MenuForm from "@/pages/content/menu-form";
import NotFound from "@/pages/not-found";
import AdminLogin from "@/pages/AdminLogin";
import MarketsPage from "@/pages/admin/markets";
import MarketDetailPage from "@/pages/admin/market-detail";
import ShippingMarketsPage from "@/pages/admin/shipping-markets";

// Shop pages
import Shop from "@/pages/shop";
import ShopLogin from "@/pages/shop/login";
import ShopRegister from "@/pages/shop/register";
import ShopCart from "@/pages/shop/cart";
import ShopWishlist from "@/pages/shop/wishlist";
import ShopCheckout from "@/pages/shop/checkout";
import ShopAccount from "@/pages/shop/account";
import ShopOrderConfirmation from "@/pages/shop/order-confirmation";

function AdminWrapper({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, isLoading, user } = useAuth();

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-gray-900"></div>
      </div>
    );
  }

  if (!isAuthenticated || !user) {
    return <Redirect to="/admin/login" />;
  }

  // Check if user has admin role from metadata
  const userRole = user.role || user.user_metadata?.role;
  const isAdminUser = userRole === 'admin' || userRole === 'system_admin';
  
  console.log('AdminWrapper - User role:', userRole, 'isAdmin:', isAdminUser, 'user:', user);
  
  if (!isAdminUser) {
    return <Redirect to="/shop" />;
  }

  return (
    <Layout>
      {children}
    </Layout>
  );
}

function PaymentRedirect() {
  const [, setLocation] = useLocation();
  
  useEffect(() => {
    setLocation('/admin/payment');
  }, [setLocation]);
  
  return <div>Redirecting to Payment Methods...</div>;
}

function AdminRoutes() {
  const { isAuthenticated, isLoading, user } = useAuth();

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-gray-900"></div>
      </div>
    );
  }

  if (!isAuthenticated || !user) {
    return <Redirect to="/admin/login" />;
  }

  // Check if user has admin role from metadata
  const userRole = user.role || user.user_metadata?.role;
  const isAdminUser = userRole === 'admin' || userRole === 'system_admin';
  
  console.log('AdminRoutes - User role:', userRole, 'isAdmin:', isAdminUser, 'user:', user);
  
  if (!isAdminUser) {
    return <Redirect to="/shop" />;
  }

  return (
    <Layout>
      <Switch>


        {/* Banner slides - specific routes first at the very top */}
        <Route path="/admin/banner-slides/add" component={AddBannerSlide} />
        <Route path="/admin/banner-slides/:id/edit" component={EditBannerSlide} />
        <Route path="/admin/banner-slides" component={BannerSlidesPage} />
        
        {/* Promo banners - specific routes first */}
        <Route path="/admin/promo-banners/add" component={AddPromoBanner} />
        <Route path="/admin/promo-banners/:id/edit" component={EditPromoBanner} />
        <Route path="/admin/promo-banners" component={PromoBannersPage} />
        <Route path="/admin/wallet/add" component={AddWalletTemplate} />
        <Route path="/admin/wallet/:id/edit" component={EditWalletTemplate} />
        <Route path="/admin/wallet" component={WalletUI} />
        
        {/* Blog management */}
        <Route path="/admin/blog/add" component={AddBlogPost} />
        <Route path="/admin/blog/:id/edit" component={EditBlogPost} />
        <Route path="/admin/blog" component={BlogIndex} />
        
        {/* Referral management */}
        <Route path="/admin/referral" component={ReferralListPage} />
        
        {/* Customer management - specific routes first */}
        <Route path="/admin/customers/add" component={AddCustomer} />
        <Route path="/admin/customers/:id" component={CustomerDetail} />
        <Route path="/admin/customers" component={Customers} />
        
        {/* User management - specific routes first */}
        <Route path="/admin/users/add" component={AddUserAdmin} />
        <Route path="/admin/users/:id/edit" component={EditUser} />
        <Route path="/admin/users" component={Users} />
        
        {/* Product management - specific routes first */}
        <Route path="/admin/products/blogs/add" component={AddProductBlog} />
        <Route path="/admin/products/blogs/:id/edit" component={EditProductBlog} />
        <Route path="/admin/products/blogs" component={ProductBlogsIndex} />
        <Route path="/admin/products/create" component={ProductEdit} />
        <Route path="/admin/products/:id/edit" component={ProductEdit} />
        <Route path="/admin/products/collections/create" component={CollectionForm} />
        <Route path="/admin/products/collections/edit/:id" component={CollectionForm} />
        <Route path="/admin/products/collections" component={Collections} />
        <Route path="/admin/products/categories" component={Categories} />
        <Route path="/admin/products/inventory" component={Inventory} />
        <Route path="/admin/products" component={ProductListing} />
        
        {/* Discounts - edit routes first, then create routes, then general routes */}
        {/* Discount routes - specific routes must come first */}
        <Route path="/admin/discounts/amount-off-products/:id" component={EditAmountOffProductsPage} />
        <Route path="/admin/discounts/buy-x-get-y/:id" component={EditBuyXGetYPage} />
        <Route path="/admin/discounts/amount-off-order/:id" component={EditAmountOffOrderPage} />
        <Route path="/admin/discounts/free-shipping/:id" component={EditFreeShippingPage} />
        <Route path="/admin/discounts/amount-off-products" component={AmountOffProductsPage} />
        <Route path="/admin/discounts/buy-x-get-y" component={BuyXGetYPage} />
        <Route path="/admin/discounts/amount-off-order" component={AmountOffOrderPage} />
        <Route path="/admin/discounts/free-shipping" component={FreeShippingPage} />

        <Route path="/admin/discounts" component={DiscountsPage} />
        
        {/* Content management - specific routes first */}
        <Route path="/admin/content/menus/create" component={MenuForm} />
        <Route path="/admin/content/menus/edit/:id" component={() => {
          const params = new URLSearchParams(window.location.search);
          const pathParts = window.location.pathname.split('/');
          const id = pathParts[pathParts.length - 1];
          return <MenuForm menuId={id} />;
        }} />
        <Route path="/admin/content/menus" component={MenusPage} />
        
        {/* Settings - specific routes first */}

        <Route path="/admin/settings/push-notifications/add" component={AddPushNotification} />
        <Route path="/admin/settings/push-notifications" component={PushNotifications} />
        <Route path="/admin/settings/notifications" component={NotificationsSettings} />
        <Route path="/admin/settings/api-docs" component={ApiDocs} />
        <Route path="/admin/settings/menu" component={MenuSettings} />
        <Route path="/admin/settings/payments" component={PaymentRedirect} />
        <Route path="/admin/settings/general" component={GeneralSettings} />
        <Route path="/admin/settings" component={Settings} />
        
        {/* Test route for debugging */}
        <Route path="/admin/settings/test" component={() => <div>TEST ROUTE WORKS</div>} />
        
        {/* Other admin routes */}

        <Route path="/admin/brands" component={Brands} />
        <Route path="/admin/payment" component={PaymentMethodsNew} />
        <Route path="/admin/orders/:orderId/fulfill" component={FulfillOrder} />
        <Route path="/admin/orders/:orderId" component={OrderDetail} />
        <Route path="/admin/orders" component={Orders} />
        <Route path="/admin/membership-levels" component={MembershipLevelsPage} />
        <Route path="/admin/reward-points" component={RewardPointsSettings} />
        <Route path="/admin/referral-settings" component={ReferralSettingsPage} />
        <Route path="/admin/markets/:id" component={MarketDetailPage} />
        <Route path="/admin/markets" component={MarketsPage} />
        <Route path="/admin/shipping-markets" component={ShippingMarketsPage} />
        <Route path="/admin/system-health" component={Dashboard} />
        <Route path="/admin/reports/sales" component={Dashboard} />
        <Route path="/admin/reports/inventory" component={Dashboard} />
        
        {/* Admin root - must come after all specific routes */}
        <Route path="/admin" component={Dashboard} />
        
        {/* 404 fallback */}
        <Route component={NotFound} />
      </Switch>
    </Layout>
  );
}

function RootRedirect() {
  const { isAuthenticated, user, isLoading } = useAuth();
  const [location] = useLocation();
  
  console.log("RootRedirect - Current path:", location, "Auth:", isAuthenticated, "User:", user, "Loading:", isLoading);
  
  // Only redirect if we're actually on the root path
  if (location !== '/') {
    return null;
  }
  
  // Wait for authentication to finish loading
  if (isLoading) {
    return <div className="flex items-center justify-center min-h-screen">
      <div className="text-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900 mx-auto mb-4"></div>
        <p>Loading...</p>
      </div>
    </div>;
  }
  
  if (isAuthenticated && user) {
    const userRole = user.role || user.user_metadata?.role;
    const isAdminUser = userRole === 'admin' || userRole === 'system_admin';
    
    console.log("RootRedirect - User role:", userRole, "isAdmin:", isAdminUser);
    
    if (isAdminUser) {
      return <Redirect to="/admin" />;
    }
  }
  
  return <Redirect to="/shop" />;
}

function Router() {
  return (
    <Switch>
      {/* Shop routes (customer area) - specific routes first */}
      <Route path="/shop/login" component={ShopLogin} />
      <Route path="/shop/register" component={ShopRegister} />
      <Route path="/shop/cart" component={ShopCart} />
      <Route path="/shop/wishlist" component={ShopWishlist} />
      <Route path="/shop/checkout" component={ShopCheckout} />
      <Route path="/shop/order-confirmation/:orderId" component={ShopOrderConfirmation} />
      <Route path="/shop/account" component={ShopAccount} />
      <Route path="/shop" component={Shop} />
      
      {/* Admin login route */}
      <Route path="/admin/login" component={AdminLogin} />
      
      {/* Admin routes - all specific admin paths */}
      <Route path="/admin/customers/add" component={AdminRoutes} />
      <Route path="/admin/customers/:id" component={AdminRoutes} />
      <Route path="/admin/customers" component={AdminRoutes} />
      <Route path="/admin/products/create" component={AdminRoutes} />
      <Route path="/admin/products/:id/edit" component={AdminRoutes} />
      <Route path="/admin/products/collections/create" component={AdminRoutes} />
      <Route path="/admin/products/collections/edit/:id" component={AdminRoutes} />
      <Route path="/admin/products/collections" component={AdminRoutes} />
      <Route path="/admin/products/categories" component={AdminRoutes} />
      <Route path="/admin/products/inventory" component={AdminRoutes} />
      <Route path="/admin/products" component={AdminRoutes} />
      <Route path="/admin/brands" component={AdminRoutes} />
      <Route path="/admin/payment/new" component={AdminRoutes} />
      <Route path="/admin/payment" component={AdminRoutes} />
      <Route path="/admin/shipping-markets" component={AdminRoutes} />
      <Route path="/admin/orders/:orderId/fulfill" component={AdminRoutes} />
      <Route path="/admin/orders/:orderId" component={AdminRoutes} />
      <Route path="/admin/orders" component={AdminRoutes} />
      <Route path="/admin/discounts/add" component={AdminRoutes} />
      <Route path="/admin/discounts/amount-off-products/:id" component={AdminRoutes} />
      <Route path="/admin/discounts/amount-off-order/:id" component={AdminRoutes} />
      <Route path="/admin/discounts/free-shipping/:id" component={AdminRoutes} />
      <Route path="/admin/discounts/buy-x-get-y/:id" component={AdminRoutes} />
      <Route path="/admin/discounts/:id" component={AdminRoutes} />
      <Route path="/admin/discounts" component={AdminRoutes} />
      <Route path="/admin/banner-slides/add" component={AdminRoutes} />
      <Route path="/admin/banner-slides/:id/edit" component={AdminRoutes} />
      <Route path="/admin/banner-slides" component={AdminRoutes} />
      <Route path="/admin/promo-banners/add" component={AdminRoutes} />
      <Route path="/admin/promo-banners/:id/edit" component={AdminRoutes} />
      <Route path="/admin/promo-banners" component={AdminRoutes} />
      <Route path="/admin/wallet/add" component={AdminRoutes} />
      <Route path="/admin/wallet/:id/edit" component={AdminRoutes} />
      <Route path="/admin/wallet" component={AdminRoutes} />
      <Route path="/admin/blog/add" component={AdminRoutes} />
      <Route path="/admin/blog/:id/edit" component={AdminRoutes} />
      <Route path="/admin/blog" component={AdminRoutes} />
      <Route path="/admin/products/blogs/add" component={AdminRoutes} />
      <Route path="/admin/products/blogs/:id/edit" component={AdminRoutes} />
      <Route path="/admin/products/blogs" component={AdminRoutes} />

      <Route path="/admin/content/menus/create" component={AdminRoutes} />
      <Route path="/admin/content/menus/edit/:id" component={AdminRoutes} />
      <Route path="/admin/content/menus" component={AdminRoutes} />
      <Route path="/admin/membership-levels" component={AdminRoutes} />
      <Route path="/admin/reward-points" component={AdminRoutes} />
      <Route path="/admin/users/add" component={AdminRoutes} />
      <Route path="/admin/users/:id/edit" component={AdminRoutes} />
      <Route path="/admin/users" component={AdminRoutes} />
      <Route path="/admin/referral" component={AdminRoutes} />
      <Route path="/admin/referral-settings" component={AdminRoutes} />

      <Route path="/admin/markets/:id" component={AdminRoutes} />
      <Route path="/admin/markets" component={AdminRoutes} />
      <Route path="/admin/shipping-markets" component={AdminRoutes} />

      <Route path="/admin/settings/push-notifications/add" component={AdminRoutes} />
      <Route path="/admin/settings/push-notifications" component={AdminRoutes} />
      <Route path="/admin/settings/notifications" component={AdminRoutes} />
      <Route path="/admin/settings/api-docs" component={AdminRoutes} />
      <Route path="/admin/settings/menu" component={AdminRoutes} />
      <Route path="/admin/settings/payments" component={AdminRoutes} />
      <Route path="/admin/settings/general" component={AdminRoutes} />
      <Route path="/admin/settings/test" component={AdminRoutes} />
      <Route path="/admin/settings" component={AdminRoutes} />
      <Route path="/admin/system-health" component={AdminRoutes} />
      <Route path="/admin/reports/sales" component={AdminRoutes} />
      <Route path="/admin/reports/inventory" component={AdminRoutes} />
      <Route path="/admin" component={AdminRoutes} />
      
      {/* Root path - smart redirect based on authentication */}
      <Route path="/" component={RootRedirect} />
      
      {/* 404 fallback */}
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <TooltipProvider>
          <Router />
          <Toaster />
        </TooltipProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
}

export default App;