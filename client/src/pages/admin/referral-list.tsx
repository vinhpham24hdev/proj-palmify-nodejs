import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Search, Calendar, Users, Gift } from "lucide-react";
import { format } from "date-fns";

interface ReferralDetails {
  id: number;
  referrerId: string;
  referredId: string;
  referralCodeId: number;
  status: string;
  rewardClaimed: boolean;
  rewardType: string;
  rewardValue: number;
  rewardDiscountId: number;
  createdAt: string;
  completedAt: string;
  referrerFirstName: string;
  referrerLastName: string;
  referrerEmail: string;
  referredFirstName: string;
  referredLastName: string;
  referredEmail: string;
  referralCode: string;
  discountCode: string;
  discountName: string;
}

export default function ReferralListPage() {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  const { data: referrals = [], isLoading } = useQuery<ReferralDetails[]>({
    queryKey: ['/api/referrals/details'],
  });

  // Filter referrals based on search and status
  const filteredReferrals = referrals.filter(referral => {
    const matchesSearch = search === "" || 
      referral.referrerFirstName?.toLowerCase().includes(search.toLowerCase()) ||
      referral.referrerLastName?.toLowerCase().includes(search.toLowerCase()) ||
      referral.referredFirstName?.toLowerCase().includes(search.toLowerCase()) ||
      referral.referredLastName?.toLowerCase().includes(search.toLowerCase()) ||
      referral.referrerEmail?.toLowerCase().includes(search.toLowerCase()) ||
      referral.referredEmail?.toLowerCase().includes(search.toLowerCase()) ||
      referral.referralCode?.toLowerCase().includes(search.toLowerCase());
    
    const matchesStatus = statusFilter === "all" || referral.status === statusFilter;
    
    return matchesSearch && matchesStatus;
  });

  const getStatusBadge = (status: string, rewardClaimed: boolean) => {
    if (status === "completed" && rewardClaimed) {
      return <Badge variant="default" className="bg-green-100 text-green-800">Completed</Badge>;
    } else if (status === "completed" && !rewardClaimed) {
      return <Badge variant="secondary" className="bg-blue-100 text-blue-800">Pending Reward</Badge>;
    } else if (status === "pending") {
      return <Badge variant="outline" className="bg-yellow-100 text-yellow-800">Pending</Badge>;
    } else {
      return <Badge variant="destructive">Expired</Badge>;
    }
  };

  const getRewardDisplay = (rewardType: string, rewardValue: number, discountCode: string, discountName: string) => {
    if (!rewardType) return "-";
    
    if (discountCode || discountName) {
      return (
        <div className="flex flex-col">
          <span className="font-medium">{discountCode || discountName}</span>
          <span className="text-sm text-gray-500">
            {rewardType === "discount" ? `${rewardValue}% off` : `${rewardValue} points`}
          </span>
        </div>
      );
    }
    
    return rewardType === "discount" ? `${rewardValue}% off` : `${rewardValue} points`;
  };

  if (isLoading) {
    return (
      <div className="container mx-auto px-6 py-6 space-y-6">
        <div className="flex justify-between items-center">
          <h1 className="text-2xl font-bold">Referral List</h1>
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
    <div className="container mx-auto px-6 py-6 space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold">Referral List</h1>
          <p className="text-gray-600">Track all referral activities and rewards</p>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center space-x-2">
              <Users className="h-5 w-5 text-blue-500" />
              <div>
                <p className="text-sm text-gray-600">Total Referrals</p>
                <p className="text-2xl font-bold">{referrals.length}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center space-x-2">
              <Calendar className="h-5 w-5 text-green-500" />
              <div>
                <p className="text-sm text-gray-600">Completed</p>
                <p className="text-2xl font-bold">
                  {referrals.filter(r => r.status === "completed").length}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center space-x-2">
              <Gift className="h-5 w-5 text-purple-500" />
              <div>
                <p className="text-sm text-gray-600">Rewards Claimed</p>
                <p className="text-2xl font-bold">
                  {referrals.filter(r => r.rewardClaimed).length}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <Card>
        <CardHeader>
          <CardTitle>Referral History</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex space-x-4 mb-6">
            <div className="flex-1">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                <Input
                  placeholder="Search by customer name, email, or referral code..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-[180px]">
                <SelectValue placeholder="Filter by status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="pending">Pending</SelectItem>
                <SelectItem value="completed">Completed</SelectItem>
                <SelectItem value="expired">Expired</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Referrals Table */}
          <div className="border rounded-lg">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Date & Time</TableHead>
                  <TableHead>Referrer</TableHead>
                  <TableHead>Referred Customer</TableHead>
                  <TableHead>Referral Code</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Gained Coupon/Reward</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredReferrals.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center py-8 text-gray-500">
                      {search || statusFilter !== "all" ? "No referrals match your filters" : "No referrals found"}
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredReferrals.map((referral) => (
                    <TableRow key={referral.id}>
                      <TableCell>
                        <div className="flex flex-col">
                          <span className="font-medium">
                            {format(new Date(referral.createdAt), "MMM dd, yyyy")}
                          </span>
                          <span className="text-sm text-gray-500">
                            {format(new Date(referral.createdAt), "hh:mm a")}
                          </span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-col">
                          <span className="font-medium">
                            {referral.referrerFirstName} {referral.referrerLastName}
                          </span>
                          <span className="text-sm text-gray-500">
                            {referral.referrerEmail}
                          </span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-col">
                          <span className="font-medium">
                            {referral.referredFirstName} {referral.referredLastName}
                          </span>
                          <span className="text-sm text-gray-500">
                            {referral.referredEmail}
                          </span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className="font-mono">
                          {referral.referralCode}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        {getStatusBadge(referral.status, referral.rewardClaimed)}
                      </TableCell>
                      <TableCell>
                        {getRewardDisplay(
                          referral.rewardType,
                          referral.rewardValue,
                          referral.discountCode,
                          referral.discountName
                        )}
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