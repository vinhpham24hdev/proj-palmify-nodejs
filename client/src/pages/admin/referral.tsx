import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useState } from "react";
import { format } from "date-fns";
import { Search, Users, Gift, TrendingUp } from "lucide-react";

interface ReferralWithDetails {
  id: number;
  status: string;
  rewardClaimed: boolean;
  rewardType: string | null;
  rewardValue: number | null;
  createdAt: string;
  completedAt: string | null;
  referrerName: string;
  referrerEmail: string;
  referredName: string;
  referredEmail: string;
  referralCode: string;
}

export default function ReferralListPage() {
  const [searchTerm, setSearchTerm] = useState("");

  const { data: referrals = [], isLoading, error } = useQuery<ReferralWithDetails[]>({
    queryKey: ["/api/referrals/with-details"],
  });

  if (error) {
    console.error("Error loading referrals:", error);
    return (
      <div className="container mx-auto p-6">
        <div className="text-center py-8">
          <h1 className="text-2xl font-bold mb-4">Error Loading Referrals</h1>
          <p className="text-muted-foreground">There was an error loading the referral data.</p>
          <p className="text-sm text-red-500 mt-2">{error.message}</p>
        </div>
      </div>
    );
  }

  // Filter referrals based on search term
  const filteredReferrals = referrals.filter(referral =>
    referral.referrerName.toLowerCase().includes(searchTerm.toLowerCase()) ||
    referral.referredName.toLowerCase().includes(searchTerm.toLowerCase()) ||
    referral.referrerEmail.toLowerCase().includes(searchTerm.toLowerCase()) ||
    referral.referredEmail.toLowerCase().includes(searchTerm.toLowerCase()) ||
    referral.referralCode.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // Calculate stats
  const totalReferrals = referrals.length;
  const completedReferrals = referrals.filter(r => r.status === 'completed').length;
  const pendingReferrals = referrals.filter(r => r.status === 'pending').length;
  const rewardsClaimed = referrals.filter(r => r.rewardClaimed).length;

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'completed':
        return <Badge className="bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200">Completed</Badge>;
      case 'pending':
        return <Badge variant="secondary">Pending</Badge>;
      case 'expired':
        return <Badge variant="destructive">Expired</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  const getRewardBadge = (rewardType: string | null, rewardValue: number | null, rewardClaimed: boolean) => {
    if (!rewardType || !rewardValue) return <Badge variant="outline">No Reward</Badge>;
    
    const rewardText = rewardType === 'discount' ? `${rewardValue}% Discount` : 
                     rewardType === 'coupon' ? `$${rewardValue} Coupon` :
                     `${rewardValue} Points`;
    
    return (
      <Badge className={rewardClaimed ? "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200" : "bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-200"}>
        {rewardText} {rewardClaimed ? "✓" : ""}
      </Badge>
    );
  };

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Referral List</h1>
          <p className="text-muted-foreground">Track all customer referrals and rewards</p>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => (
            <Card key={i}>
              <CardContent className="p-6">
                <div className="animate-pulse">
                  <div className="h-4 bg-gray-200 rounded w-3/4 mb-2"></div>
                  <div className="h-8 bg-gray-200 rounded w-1/2"></div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        <Card>
          <CardContent className="p-6">
            <div className="animate-pulse space-y-4">
              {[...Array(5)].map((_, i) => (
                <div key={i} className="h-16 bg-gray-200 rounded"></div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Referral List</h1>
        <p className="text-muted-foreground">Track all customer referrals and rewards</p>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center">
              <Users className="h-4 w-4 text-muted-foreground" />
              <div className="ml-2">
                <p className="text-sm font-medium text-muted-foreground">Total Referrals</p>
                <div className="text-2xl font-bold">{totalReferrals}</div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center">
              <TrendingUp className="h-4 w-4 text-muted-foreground" />
              <div className="ml-2">
                <p className="text-sm font-medium text-muted-foreground">Completed</p>
                <div className="text-2xl font-bold text-green-600">{completedReferrals}</div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center">
              <Users className="h-4 w-4 text-muted-foreground" />
              <div className="ml-2">
                <p className="text-sm font-medium text-muted-foreground">Pending</p>
                <div className="text-2xl font-bold text-yellow-600">{pendingReferrals}</div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center">
              <Gift className="h-4 w-4 text-muted-foreground" />
              <div className="ml-2">
                <p className="text-sm font-medium text-muted-foreground">Rewards Claimed</p>
                <div className="text-2xl font-bold text-blue-600">{rewardsClaimed}</div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Search and Filters */}
      <Card>
        <CardHeader>
          <CardTitle>Referral History</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center space-x-2 mb-4">
            <div className="relative flex-1">
              <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search by customer name, email, or referral code..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-8"
              />
            </div>
          </div>

          {/* Referrals Table */}
          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Date & Time</TableHead>
                  <TableHead>Referrer</TableHead>
                  <TableHead>Referred Customer</TableHead>
                  <TableHead>Referral Code</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Reward</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredReferrals.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center py-8">
                      <div className="text-muted-foreground">
                        {searchTerm ? "No referrals found matching your search." : "No referrals found."}
                      </div>
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredReferrals.map((referral) => (
                    <TableRow key={referral.id}>
                      <TableCell>
                        <div>
                          <div className="font-medium">
                            {format(new Date(referral.createdAt), "MMM dd, yyyy")}
                          </div>
                          <div className="text-sm text-muted-foreground">
                            {format(new Date(referral.createdAt), "hh:mm a")}
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div>
                          <div className="font-medium">{referral.referrerName}</div>
                          <div className="text-sm text-muted-foreground">{referral.referrerEmail}</div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div>
                          <div className="font-medium">{referral.referredName}</div>
                          <div className="text-sm text-muted-foreground">{referral.referredEmail}</div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className="font-mono">
                          {referral.referralCode}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        {getStatusBadge(referral.status)}
                      </TableCell>
                      <TableCell>
                        {getRewardBadge(referral.rewardType, referral.rewardValue, referral.rewardClaimed)}
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}