import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useLocation, Link } from "wouter";
import { Header } from "@/components/layout/header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { useToast } from "@/hooks/use-toast";
import { Pencil, Plus } from "lucide-react";

export default function AddCustomer() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [isAddingAddress, setIsAddingAddress] = useState(false);
  
  // Form state
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [gender, setGender] = useState(""); // Added gender field
  const [referrerEmail, setReferrerEmail] = useState(""); // Changed to referrer email
  const [notes, setNotes] = useState("");
  const [language, setLanguage] = useState("English");
  const [marketingEmails, setMarketingEmails] = useState(false);
  const [marketingSms, setMarketingSms] = useState(false);
  const [tags, setTags] = useState("");
  const [countryCode, setCountryCode] = useState("+1");
  const [taxSetting, setTaxSetting] = useState("collect");
  
  // Form validation
  const [errors, setErrors] = useState<{[key: string]: string}>({});
  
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

  // Customer creation mutation
  const createCustomerMutation = useMutation({
    mutationFn: async () => {
      // Format data for API
      const customerData = {
        name: `${firstName} ${lastName}`,
        email,
        phone: phone ? `${countryCode}${phone}` : null,
        gender: gender || null,
        referrerEmail: referrerEmail || null,
        // We'll add address fields when we implement the address form
      };
      return apiRequest('POST', '/api/customers', customerData);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/customers'] });
      toast({
        title: "Success",
        description: "Customer created successfully",
      });
      setLocation('/customers');
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: "Failed to create customer. Please try again.",
        variant: "destructive",
      });
      console.error("Failed to create customer:", error);
    },
  });

  // Form submission handler
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (validateForm()) {
      createCustomerMutation.mutate();
    }
  };

  return (
    <>
      <Header title="New customer" isGoBack />
      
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
                      defaultValue={language} 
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
                      defaultValue={gender} 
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
                          defaultValue={countryCode}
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
                      <Link href="/customers">
                        <Button variant="outline" type="button">
                          Cancel
                        </Button>
                      </Link>
                      <Button type="submit" disabled={createCustomerMutation.isPending}>
                        {createCustomerMutation.isPending ? "Saving..." : "Save customer"}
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
                      defaultValue={taxSetting}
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