import { useState } from "react";
import { useTheme } from "@/lib/theme-provider";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export default function Settings() {
  const { theme, setTheme } = useTheme();
  const [storeName, setStoreName] = useState("My Store");
  const [storeEmail, setStoreEmail] = useState("finance@example.io");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [billingAddress, setBillingAddress] = useState("Hong Kong SAR");
  const [currency, setCurrency] = useState("HKD");
  const [backupRegion, setBackupRegion] = useState("Hong Kong SAR China");
  const [unitSystem, setUnitSystem] = useState("Metric system");
  const [weightUnit, setWeightUnit] = useState("Kilogram (kg)");
  const [timeZone, setTimeZone] = useState("(GMT+08:00) Hong Kong");
  const [orderPrefix, setOrderPrefix] = useState("#");
  const [orderSuffix, setOrderSuffix] = useState("");

  return (
    <div className="container mx-auto py-6">
      <div className="flex items-center mb-6">
        <h1 className="text-2xl font-bold">General</h1>
      </div>
      
      {/* Store Details Section */}
      <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow mb-6">
        <h2 className="text-lg font-medium mb-4">Store details</h2>
        
        <div className="border rounded-lg p-4 mb-4">
          <div className="flex items-start gap-3 mb-4">
            <div className="w-6 h-6 mt-1 flex-shrink-0">
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-6 h-6">
                <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"></path>
                <polyline points="9 22 9 12 15 12 15 22"></polyline>
              </svg>
            </div>
            <div>
              <p className="font-medium">{storeName}</p>
              <p className="text-gray-500 dark:text-gray-400">
                {storeEmail} • {phoneNumber ? phoneNumber : "No phone number"}
              </p>
            </div>
          </div>
          
          <div className="flex items-start gap-3">
            <div className="w-6 h-6 mt-1 flex-shrink-0">
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-6 h-6">
                <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"></path>
              </svg>
            </div>
            <div>
              <p className="font-medium">Billing address</p>
              <p className="text-gray-500 dark:text-gray-400">{billingAddress}</p>
            </div>
          </div>
        </div>
      </div>
      
      {/* Store Defaults Section */}
      <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow mb-6">
        <h2 className="text-lg font-medium mb-4">Store defaults</h2>
        
        <div className="mb-6">
          <div className="flex justify-between items-center mb-2">
            <div>
              <Label htmlFor="currency">Currency display</Label>
              <p className="text-sm text-gray-500 dark:text-gray-400">
                To manage the currencies customers see, go to Markets
              </p>
            </div>
            <div className="w-60">
              <Select value={currency} onValueChange={setCurrency}>
                <SelectTrigger>
                  <SelectValue>{currency}</SelectValue>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="HKD">Hong Kong Dollar (HKD HK$)</SelectItem>
                  <SelectItem value="USD">US Dollar (USD $)</SelectItem>
                  <SelectItem value="EUR">Euro (EUR €)</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>
        
        <div className="mb-6">
          <Label htmlFor="backupRegion">Backup Region</Label>
          <p className="text-sm text-gray-500 dark:text-gray-400 mb-2">
            Determines settings for customers outside of your markets.
          </p>
          <Select value={backupRegion} onValueChange={setBackupRegion}>
            <SelectTrigger>
              <SelectValue>{backupRegion}</SelectValue>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="Hong Kong SAR China">Hong Kong SAR China</SelectItem>
              <SelectItem value="United States">United States</SelectItem>
              <SelectItem value="European Union">European Union</SelectItem>
            </SelectContent>
          </Select>
        </div>
        
        <div className="grid grid-cols-2 gap-4 mb-6">
          <div>
            <Label htmlFor="unitSystem">Unit system</Label>
            <Select value={unitSystem} onValueChange={setUnitSystem}>
              <SelectTrigger>
                <SelectValue>{unitSystem}</SelectValue>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="Metric system">Metric system</SelectItem>
                <SelectItem value="Imperial system">Imperial system</SelectItem>
              </SelectContent>
            </Select>
          </div>
          
          <div>
            <Label htmlFor="weightUnit">Default weight unit</Label>
            <Select value={weightUnit} onValueChange={setWeightUnit}>
              <SelectTrigger>
                <SelectValue>{weightUnit}</SelectValue>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="Kilogram (kg)">Kilogram (kg)</SelectItem>
                <SelectItem value="Gram (g)">Gram (g)</SelectItem>
                <SelectItem value="Pound (lb)">Pound (lb)</SelectItem>
                <SelectItem value="Ounce (oz)">Ounce (oz)</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
        
        <div className="mb-6">
          <Label htmlFor="timeZone">Time zone</Label>
          <p className="text-sm text-gray-500 dark:text-gray-400 mb-2">
            Sets the time for when orders and analytics are recorded
          </p>
          <Select value={timeZone} onValueChange={setTimeZone}>
            <SelectTrigger>
              <SelectValue>{timeZone}</SelectValue>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="(GMT+08:00) Hong Kong">(GMT+08:00) Hong Kong</SelectItem>
              <SelectItem value="(GMT+00:00) UTC">(GMT+00:00) UTC</SelectItem>
              <SelectItem value="(GMT-05:00) Eastern Time">(GMT-05:00) Eastern Time</SelectItem>
            </SelectContent>
          </Select>
        </div>
        
        <div className="mb-2">
          <p className="text-sm text-gray-500 dark:text-gray-400">
            To change your user level time zone and language visit your account settings
          </p>
        </div>
      </div>
      
      {/* Order ID Section */}
      <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow mb-6">
        <h2 className="text-lg font-medium mb-4">Order ID</h2>
        <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">
          Shown on the order page, customer pages, and customer order notifications to identify order
        </p>
        
        <div className="grid grid-cols-2 gap-4 mb-4">
          <div>
            <Label htmlFor="orderPrefix">Prefix</Label>
            <Input 
              id="orderPrefix" 
              value={orderPrefix} 
              onChange={(e) => setOrderPrefix(e.target.value)}
            />
          </div>
          
          <div>
            <Label htmlFor="orderSuffix">Suffix</Label>
            <Input 
              id="orderSuffix" 
              value={orderSuffix} 
              onChange={(e) => setOrderSuffix(e.target.value)}
            />
          </div>
        </div>
        
        <p className="text-sm text-gray-500 dark:text-gray-400">
          Your order ID will appear as {orderPrefix}1001, {orderPrefix}1002, {orderPrefix}1003 {orderSuffix}...
        </p>
      </div>
      
      {/* Theme Section */}
      <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow">
        <h2 className="text-lg font-medium mb-4">Theme</h2>
        <div className="flex space-x-2">
          <Button 
            variant={theme === "light" ? "default" : "outline"} 
            onClick={() => setTheme("light")}
          >
            Light
          </Button>
          <Button 
            variant={theme === "dark" ? "default" : "outline"} 
            onClick={() => setTheme("dark")}
          >
            Dark
          </Button>
        </div>
      </div>
    </div>
  );
}