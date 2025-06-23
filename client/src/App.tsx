import { Switch, Route, Redirect } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider, useAuth } from "@/components/AuthProvider";
import { CustomerRouteProtection } from "@/components/CustomerRouteProtection";
import Layout from "@/components/layout/layout";
import Dashboard from "@/pages/dashboard";
import Customers from "@/pages/customers";
import AddCustomer from "@/pages/customers/add";
import CustomerDetail from "@/pages/customers/detail";
import EditCustomer from "@/pages/customers/edit";
import ProductListing from "@/pages/products/listing";
import AddProduct from "@/pages/products";
import Categories from "./pages/products/categories";
import Brands from "./pages/brands";
import Collections from "./pages/products/collections";
import CollectionForm from "./pages/products/collection-form";
import Inventory from "./pages/products/inventory";
import ShippingMethods from "@/pages/shipping";
import ShippingRegions from "@/pages/shipping-regions";
import RegionShippingMethods from "@/pages/shipping/[regionId]";
import PaymentMethods from "@/pages/payment";
import Orders from "@/pages/orders";
import OrderDetail from "@/pages/orders/detail";
import Settings from "@/pages/settings";
import SettingsUsers from "@/pages/settings/users";
import AddUser from "@/pages/settings/users/add";
import EditUser from "@/pages/settings/users/edit";
import ApiDocs from "@/pages/settings/api-docs";
import MenuSettings from "@/pages/settings/menu";
import MenuDetail from "@/pages/settings/menu/[id]";
import DiscountsPage from "@/pages/discounts";
import AddDiscount from "@/pages/discounts/add";
import EditDiscount from "@/pages/discounts/edit";
import ViewDiscount from "@/pages/discounts/view";
import BannerSlidesPage from "@/pages/banner-slides";
import AddBannerSlide from "@/pages/banner-slides/add";
import EditBannerSlide from "@/pages/banner-slides/edit";
import MembershipLevelsPage from "@/pages/membership-levels";
import RewardPointsSettings from "@/pages/reward-points";
import AdminLogin from "@/pages/admin/login";
import AdminSettings from "@/pages/admin/settings";
import SystemHealth from "@/pages/admin/system-health";
import Login from "@/pages/login";
import Shop from "@/pages/shop";
import ShopLogin from "@/pages/shop/login";
import ShopRegister from "@/pages/shop/register";
import ShopCart from "@/pages/shop/cart";
import ShopWishlist from "@/pages/shop/wishlist";
import ShopCheckout from "@/pages/shop/checkout";
import ShopAccount from "@/pages/shop/account";
import ShopOrderDetail from "@/pages/shop/order";
import ProductDetail from "@/pages/shop/product";
import NotFound from "@/pages/not-found";

function ProtectedAdminRoutes() {
  const { isAuthenticated, isLoading } = useAuth();

  console.log('ProtectedAdminRoutes render:', { isAuthenticated, isLoading });

  if (isLoading) {
    return (
      <div className="h-screen flex items-center justify-center">
        <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Login />;
  }

  return (
    <Layout>
      <Switch>
        <Route path="/" component={Dashboard} />
        <Route path="/customers" component={Customers} />
        <Route path="/customers/add" component={AddCustomer} />
        <Route path="/customers/:id" component={CustomerDetail} />
        <Route path="/customers/:id/edit" component={EditCustomer} />
        <Route path="/users">
          {() => <Redirect to="/settings/users" />}
        </Route>
        <Route path="/products" component={ProductListing} />
        <Route path="/products/add" component={AddProduct} />
        <Route path="/products/:id/edit" component={AddProduct} />
        <Route path="/products/collections" component={Collections} />
        <Route path="/products/collections/add" component={CollectionForm} />
        <Route path="/products/collections/edit/:id" component={CollectionForm} />
        <Route path="/products/categories" component={Categories} />
        <Route path="/brands" component={Brands} />
        <Route path="/products/inventory" component={Inventory} />
        <Route path="/shipping-regions" component={ShippingRegions} />
        <Route path="/shipping/:regionId" component={RegionShippingMethods} />
        <Route path="/shipping" component={ShippingMethods} />
        <Route path="/payment" component={PaymentMethods} />
        <Route path="/orders" component={Orders} />
        <Route path="/orders/:id" component={OrderDetail} />
        <Route path="/discounts" component={DiscountsPage} />
        <Route path="/discounts/add" component={AddDiscount} />
        <Route path="/discounts/:id" component={ViewDiscount} />
        <Route path="/discounts/:id/edit" component={EditDiscount} />
        <Route path="/banner-slides" component={BannerSlidesPage} />
        <Route path="/banner-slides/add" component={AddBannerSlide} />
        <Route path="/banner-slides/edit/:id" component={EditBannerSlide} />
        <Route path="/membership-levels" component={MembershipLevelsPage} />
        <Route path="/reward-points" component={RewardPointsSettings} />
        <Route path="/settings" component={Settings} />
        <Route path="/settings/users" component={SettingsUsers} />
        <Route path="/settings/users/add" component={AddUser} />
        <Route path="/settings/users/:id/edit" component={EditUser} />
        <Route path="/settings/api-docs" component={ApiDocs} />
        <Route path="/settings/menu" component={MenuSettings} />
        <Route path="/settings/menu/:id" component={MenuDetail} />
        <Route path="/system-health" component={SystemHealth} />
        <Route component={NotFound} />
      </Switch>
    </Layout>
  );
}

function Router() {
  return (
    <CustomerRouteProtection>
      <Switch>
        {/* Shop routes (no admin layout) */}
        <Route path="/shop" component={Shop} />
        <Route path="/shop/login" component={ShopLogin} />
        <Route path="/shop/register" component={ShopRegister} />
        <Route path="/shop/cart" component={ShopCart} />
        <Route path="/shop/wishlist" component={ShopWishlist} />
        <Route path="/shop/checkout" component={ShopCheckout} />
        <Route path="/shop/account" component={ShopAccount} />
        <Route path="/shop/order/:id" component={ShopOrderDetail} />
        <Route path="/shop/product/:id" component={ProductDetail} />
        
        {/* Admin login route */}
        <Route path="/admin/login" component={AdminLogin} />
        
        {/* Protected admin routes */}
        <Route component={ProtectedAdminRoutes} />
      </Switch>
    </CustomerRouteProtection>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <TooltipProvider>
          <Toaster />
          <Router />
        </TooltipProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
}

export default App;
