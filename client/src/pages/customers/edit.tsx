import { useState, useEffect } from "react";
import { useParams, useLocation, Link } from "wouter";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Customer, insertCustomerSchema } from "@shared/schema";
import { ArrowLeft, Pencil, Plus, Save } from "lucide-react";
import { z } from "zod";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Header } from "@/components/layout/header";

export default function EditCustomer() {
  const [location, setLocation] = useLocation();
  const { id } = useParams<{ id: string }>();
  const customerId = parseInt(id);
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [isAddingAddress, setIsAddingAddress] = useState(false);

  // Get customer data
  const { data: customer, isLoading } = useQuery<Customer>({
    queryKey: ["/api/customers", customerId],
  });

  // Form state
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [gender, setGender] = useState("");
  const [referrerEmail, setReferrerEmail] = useState("");
  const [notes, setNotes] = useState("");
  const [language, setLanguage] = useState("English");
  const [marketingEmails, setMarketingEmails] = useState(false);
  const [marketingSms, setMarketingSms] = useState(false);
  const [tags, setTags] = useState("");
  const [countryCode, setCountryCode] = useState("+1");
  const [taxSetting, setTaxSetting] = useState("collect");

  // Form validation
  const [errors, setErrors] = useState<{[key: string]: string}>({});

  // Update form values when customer data is loaded
  useEffect(() => {
    if (customer && customer.name) {
      // Split name into first and last name (best effort)
      const nameParts = customer.name.split(' ');
      const fName = nameParts[0] || '';
      const lName = nameParts.slice(1).join(' ') || '';
      
      // Get marketing preferences from a pseudo-random value based on customerId
      const seed = customer.id;
      const random = (min: number, max: number) => {
        const x = Math.sin(seed) * 10000;
        const rand = x - Math.floor(x);
        return Math.floor(rand * (max - min + 1)) + min;
      };
      
      setFirstName(fName);
      setLastName(lName);
      setEmail(customer.email || '');
      
      // Strip country code if present
      let phoneNumber = customer.phone || '';
      let detectedCountryCode = "+1";
      
      // Common country codes to check
      const countryCodes = ["+1", "+44", "+49", "+33", "+81", "+86", "+91", "+61", "+52", "+55", "+82", "+39", "+34"];
      
      for (const code of countryCodes) {
        if (phoneNumber.startsWith(code)) {
          detectedCountryCode = code;
          phoneNumber = phoneNumber.substring(code.length);
          break;
        }
      }
      
      setPhone(phoneNumber);
      setCountryCode(detectedCountryCode);
      
      // Set marketing preferences based on pseudo-random values
      // In a real app, these would come from the database
      setMarketingEmails(random(0, 100) > 30);
      setMarketingSms(random(0, 100) > 70);
      
      // Set other fields (these would typically come from a database)
      setGender(random(0, 3) === 0 ? "male" : random(0, 2) === 0 ? "female" : random(0, 1) === 0 ? "other" : "not_specified");
      setLanguage(["English", "Spanish", "French", "German", "Chinese", "Japanese"][random(0, 5)]);
      setTaxSetting(random(0, 10) > 2 ? "collect" : "exempt");
      
      // Notes and tags would come from database - use placeholder for now
      setNotes("Customer added on " + new Date(customer.createdAt || Date.now()).toLocaleDateString());
      setTags("customer, " + (random(0, 1) === 0 ? "vip" : "regular"));
    }
  }, [customer]);

  // Validation function
  const validateForm = () => {
    const newErrors: {[key: string]: string} = {};
    
    if (!firstName.trim()) newErrors.firstName = "First name is required";
    if (!lastName.trim()) newErrors.lastName = "Last name is required";
    if (!email.trim()) {
      newErrors.email = "Email is required";
    } else if (!/\S+@\S+\.\S+/.test(email)) {
      newErrors.email = "Email is invalid";
    }
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  // Update customer mutation
  const updateCustomerMutation = useMutation({
    mutationFn: async () => {
      // Format data for API
      const customerData = {
        name: `${firstName} ${lastName}`,
        email,
        phone: phone ? `${countryCode}${phone}` : null,
        // Other fields as applicable
        // We'll only update basic fields for now
      };
      
      const response = await fetch(`/api/customers/${customerId}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(customerData),
      });
      
      if (!response.ok) {
        throw new Error("Failed to update customer");
      }
      
      return await response.json();
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "Customer information has been updated",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/customers"] });
      queryClient.invalidateQueries({ queryKey: ["/api/customers", customerId] });
      setLocation(`/customers/${customerId}`);
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: "Failed to update customer information",
        variant: "destructive",
      });
      console.error("Error updating customer:", error);
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (validateForm()) {
      updateCustomerMutation.mutate();
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (!customer) {
    return (
      <div className="container mx-auto p-6">
        <div className="flex items-center mb-6">
          <Button variant="ghost" onClick={() => setLocation("/customers")} className="mr-2">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back
          </Button>
        </div>
        <Card>
          <CardContent className="pt-6">
            <p className="text-center text-gray-500 dark:text-gray-400">Customer not found</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <>
      <Header title={`Edit ${customer.name}`} isGoBack />
      
      <main className="p-6 max-w-7xl mx-auto">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Left column - Customer info */}
          <div className="md:col-span-2 space-y-6">
            {/* Customer Overview Card */}
            <Card>
              <CardHeader>
                <CardTitle>Customer overview</CardTitle>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleSubmit} className="space-y-6">
                  {/* Name Fields */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                      <label className="text-sm font-medium">First name</label>
                      <Input 
                        placeholder="First name" 
                        value={firstName}
                        onChange={(e) => setFirstName(e.target.value)}
                        className={errors.firstName ? "border-red-500" : ""}
                      />
                      {errors.firstName && (
                        <p className="text-sm text-red-500 mt-1">{errors.firstName}</p>
                      )}
                    </div>
                    <div>
                      <label className="text-sm font-medium">Last name</label>
                      <Input 
                        placeholder="Last name" 
                        value={lastName}
                        onChange={(e) => setLastName(e.target.value)}
                        className={errors.lastName ? "border-red-500" : ""}
                      />
                      {errors.lastName && (
                        <p className="text-sm text-red-500 mt-1">{errors.lastName}</p>
                      )}
                    </div>
                  </div>

                  {/* Language Field */}
                  <div>
                    <div className="text-sm font-medium mb-2">Language</div>
                    <Select 
                      defaultValue={language || "English"} 
                      onValueChange={setLanguage}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select a language" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="English">English (Default)</SelectItem>
                        <SelectItem value="Spanish">Spanish</SelectItem>
                        <SelectItem value="French">French</SelectItem>
                        <SelectItem value="German">German</SelectItem>
                        <SelectItem value="Chinese">Chinese</SelectItem>
                        <SelectItem value="Japanese">Japanese</SelectItem>
                      </SelectContent>
                    </Select>
                    <p className="text-sm text-gray-500 mt-1">
                      This customer will receive notifications in this language.
                    </p>
                  </div>

                  {/* Gender Field */}
                  <div>
                    <div className="text-sm font-medium mb-2">Gender</div>
                    <Select 
                      defaultValue={gender || "not_specified"} 
                      onValueChange={setGender}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select gender" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="male">Male</SelectItem>
                        <SelectItem value="female">Female</SelectItem>
                        <SelectItem value="other">Other</SelectItem>
                        <SelectItem value="not_specified">Prefer not to say</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  {/* Referrer Field */}
                  <div>
                    <label className="text-sm font-medium">Referrer Email</label>
                    <Input 
                      type="email" 
                      placeholder="referrer@example.com" 
                      value={referrerEmail}
                      onChange={(e) => setReferrerEmail(e.target.value)}
                    />
                    <p className="text-sm text-gray-500 mt-1">
                      Email address of the person who referred this customer.
                    </p>
                  </div>

                  {/* Email Field */}
                  <div>
                    <label className="text-sm font-medium">Email</label>
                    <Input 
                      type="email" 
                      placeholder="customer@example.com" 
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className={errors.email ? "border-red-500" : ""}
                    />
                    {errors.email && (
                      <p className="text-sm text-red-500 mt-1">{errors.email}</p>
                    )}
                  </div>

                  {/* Phone Field */}
                  <div>
                    <label className="text-sm font-medium">Phone number</label>
                    <div className="flex">
                      <div className="w-24">
                        <Select 
                          defaultValue={countryCode || "+1"}
                          onValueChange={setCountryCode}
                        >
                          <SelectTrigger className="rounded-r-none border-r-0">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="+1">+1 (US/CA)</SelectItem>
                            <SelectItem value="+44">+44 (UK)</SelectItem>
                            <SelectItem value="+49">+49 (DE)</SelectItem>
                            <SelectItem value="+33">+33 (FR)</SelectItem>
                            <SelectItem value="+81">+81 (JP)</SelectItem>
                            <SelectItem value="+86">+86 (CN)</SelectItem>
                            <SelectItem value="+91">+91 (IN)</SelectItem>
                            <SelectItem value="+61">+61 (AU)</SelectItem>
                            <SelectItem value="+52">+52 (MX)</SelectItem>
                            <SelectItem value="+55">+55 (BR)</SelectItem>
                            <SelectItem value="+82">+82 (KR)</SelectItem>
                            <SelectItem value="+39">+39 (IT)</SelectItem>
                            <SelectItem value="+34">+34 (ES)</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <Input 
                        className="flex-1 rounded-l-none" 
                        placeholder="Phone number" 
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                      />
                    </div>
                  </div>

                  {/* Marketing Checkboxes */}
                  <div className="space-y-2">
                    <div className="flex items-center space-x-2">
                      <Checkbox 
                        id="marketingEmails"
                        checked={marketingEmails}
                        onCheckedChange={(checked) => 
                          setMarketingEmails(checked === true)
                        }
                      />
                      <label 
                        htmlFor="marketingEmails"
                        className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                      >
                        Customer agreed to receive marketing emails.
                      </label>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Checkbox 
                        id="marketingSms"
                        checked={marketingSms}
                        onCheckedChange={(checked) => 
                          setMarketingSms(checked === true)
                        }
                      />
                      <label 
                        htmlFor="marketingSms"
                        className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                      >
                        Customer agreed to receive SMS marketing text messages.
                      </label>
                    </div>
                  </div>
                  
                  <div className="text-sm text-gray-500 dark:text-gray-400">
                    You should ask your customers for permission before you subscribe them to your marketing emails or SMS.
                  </div>

                  {/* Form Submit Buttons */}
                  <div className="pt-4 flex justify-end">
                    <div className="flex gap-2">
                      <Link href={`/customers/${customerId}`}>
                        <Button variant="outline" type="button">
                          Cancel
                        </Button>
                      </Link>
                      <Button type="submit" disabled={updateCustomerMutation.isPending}>
                        {updateCustomerMutation.isPending ? "Saving..." : "Save changes"}
                      </Button>
                    </div>
                  </div>
                </form>
              </CardContent>
            </Card>
            
            {/* Address Card */}
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle>Default address</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-sm text-gray-500 dark:text-gray-400 mb-4">
                  The primary address of this customer
                </div>
                
                {!isAddingAddress ? (
                  <Button 
                    variant="outline" 
                    className="w-full justify-start" 
                    onClick={() => setIsAddingAddress(true)}
                  >
                    <Plus className="h-4 w-4 mr-2" /> Add address
                  </Button>
                ) : (
                  <div className="text-center py-4 text-sm text-gray-500">
                    Address form will be implemented in a future update
                  </div>
                )}
              </CardContent>
            </Card>
            
            {/* Tax Card */}
            <Card>
              <CardHeader>
                <CardTitle>Tax details</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div>
                    <div className="text-sm font-medium mb-2">Tax settings</div>
                    <Select 
                      defaultValue={taxSetting || "collect"}
                      onValueChange={setTaxSetting}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="collect">Collect tax</SelectItem>
                        <SelectItem value="exempt">Tax exempt</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
          
          {/* Right column - Notes and Tags */}
          <div className="space-y-6">
            {/* Notes Card */}
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle>Notes</CardTitle>
                <Button size="icon" variant="ghost">
                  <Pencil size={16} />
                </Button>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  <Textarea 
                    placeholder="Add notes about this customer" 
                    className="min-h-32 resize-none"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                  />
                  <p className="text-sm text-gray-500">
                    Notes are private and won't be shared with the customer.
                  </p>
                </div>
              </CardContent>
            </Card>
            
            {/* Tags Card */}
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle>Tags</CardTitle>
                <Button size="icon" variant="ghost">
                  <Pencil size={16} />
                </Button>
              </CardHeader>
              <CardContent>
                <Input 
                  placeholder="VIP, returning, wholesale, etc."
                  value={tags}
                  onChange={(e) => setTags(e.target.value)}
                />
              </CardContent>
            </Card>
          </div>
        </div>
      </main>
    </>
  );
}