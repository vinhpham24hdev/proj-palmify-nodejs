import { Switch, Route, Redirect } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import Layout from "@/components/layout/layout";
import Dashboard from "@/pages/dashboard";
import Customers from "@/pages/customers";
import AddCustomer from "@/pages/customers/add";
import CustomerDetail from "@/pages/customers/detail";
import EditCustomer from "@/pages/customers/edit";
import ProductListing from "@/pages/products/listing";
import AddProduct from "@/pages/products";
import Categories from "./pages/products/categories";
import Collections from "./pages/products/collections";
import CollectionForm from "./pages/products/collection-form";
import Inventory from "./pages/products/inventory";
import ShippingMethods from "@/pages/shipping";
import PaymentMethods from "@/pages/payment";
import Orders from "@/pages/orders";
import OrderDetail from "@/pages/orders/detail";
import Settings from "@/pages/settings";
import SettingsUsers from "@/pages/settings/users";
import ApiDocs from "@/pages/settings/api-docs";
import Shop from "@/pages/shop";
import ShopLogin from "@/pages/shop/login";
import ShopRegister from "@/pages/shop/register";
import ShopCart from "@/pages/shop/cart";
import ShopCheckout from "@/pages/shop/checkout";
import ShopAccount from "@/pages/shop/account";
import ProductDetail from "@/pages/shop/product";
import NotFound from "@/pages/not-found";

function Router() {
  return (
    <Switch>
      {/* Shop routes (no admin layout) */}
      <Route path="/shop" component={Shop} />
      <Route path="/shop/login" component={ShopLogin} />
      <Route path="/shop/register" component={ShopRegister} />
      <Route path="/shop/cart" component={ShopCart} />
      <Route path="/shop/checkout" component={ShopCheckout} />
      <Route path="/shop/account" component={ShopAccount} />
      <Route path="/shop/product/:id" component={ProductDetail} />
      
      {/* Admin routes (with layout) */}
      <Route>
        {() => (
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
              <Route path="/products/inventory" component={Inventory} />
              <Route path="/shipping" component={ShippingMethods} />
              <Route path="/payment" component={PaymentMethods} />
              <Route path="/orders" component={Orders} />
              <Route path="/orders/:id" component={OrderDetail} />
              <Route path="/settings" component={Settings} />
              <Route path="/settings/users" component={SettingsUsers} />
              <Route path="/settings/api-docs" component={ApiDocs} />
              <Route component={NotFound} />
            </Switch>
          </Layout>
        )}
      </Route>
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Router />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
