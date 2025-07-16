import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Gift, Coins, Calculator } from "lucide-react";

interface RewardPointsCheckoutProps {
  cartTotal: number;
  onPointsApplied: (discount: number, pointsUsed: number) => void;
  onPointsRemoved: () => void;
  disabled?: boolean;
  appliedPointsDiscount?: number;
  appliedPointsUsed?: number;
}

interface RewardSettings {
  isActive: boolean;
  earnRateAmount: number;
  earnRatePoints: number;
  redeemRatePoints: number;
  redeemRateAmount: number;
  minimumRedemption: number;
  maximumRedemption?: number;
  description?: string;
}

export default function RewardPointsCheckout({
  cartTotal,
  onPointsApplied,
  onPointsRemoved,
  disabled = false,
  appliedPointsDiscount = 0,
  appliedPointsUsed = 0
}: RewardPointsCheckoutProps) {
  const { toast } = useToast();
  const [pointsToRedeem, setPointsToRedeem] = useState("");
  const [isCalculating, setIsCalculating] = useState(false);

  // Fetch customer's reward points balance
  const { data: pointsBalance, isLoading: balanceLoading } = useQuery({
    queryKey: ['/api/reward-points/balance'],
  });

  // Fetch reward points settings
  const { data: rewardSettings, isLoading: settingsLoading } = useQuery<RewardSettings>({
    queryKey: ['/api/reward-points/settings'],
  });

  // Calculate earning potential for current cart
  const { data: earningCalculation } = useQuery({
    queryKey: ['/api/reward-points/calculate-earning', cartTotal],
    queryFn: () => apiRequest('/api/reward-points/calculate-earning', {
      method: 'POST',
      body: JSON.stringify({ orderAmount: cartTotal })
    }),
    enabled: cartTotal > 0,
  });

  // Calculate redemption mutation
  const calculateRedemption = useMutation({
    mutationFn: (points: number) => 
      apiRequest('/api/reward-points/calculate-redemption', {
        method: 'POST',
        body: JSON.stringify({ pointsToRedeem: points })
      }),
    onSuccess: (data) => {
      setIsCalculating(false);
      if (data.isValid) {
        onPointsApplied(data.discountAmount, data.pointsToRedeem);
        toast({
          title: "Points Applied!",
          description: `${data.pointsToRedeem} points applied for HK$${data.discountAmount.toFixed(2)} discount`,
        });
      }
    },
    onError: (error: any) => {
      setIsCalculating(false);
      toast({
        title: "Invalid Points",
        description: error.message || "Unable to apply points",
        variant: "destructive",
      });
    }
  });

  const handleApplyPoints = () => {
    const points = parseInt(pointsToRedeem);
    if (!points || points <= 0) {
      toast({
        title: "Invalid Input",
        description: "Please enter a valid number of points",
        variant: "destructive",
      });
      return;
    }

    setIsCalculating(true);
    calculateRedemption.mutate(points);
  };

  const handleRemovePoints = () => {
    setPointsToRedeem("");
    onPointsRemoved();
    toast({
      title: "Points Removed",
      description: "Reward points discount has been removed",
    });
  };

  const handleQuickRedeem = (percentage: number) => {
    if (!pointsBalance?.balance || !rewardSettings) return;
    
    const maxPointsForCart = Math.floor((cartTotal * percentage) / rewardSettings.redeemRateAmount * rewardSettings.redeemRatePoints);
    const availablePoints = pointsBalance.balance;
    const pointsToUse = Math.min(maxPointsForCart, availablePoints);
    
    if (rewardSettings.maximumRedemption) {
      const finalPoints = Math.min(pointsToUse, rewardSettings.maximumRedemption);
      setPointsToRedeem(finalPoints.toString());
    } else {
      setPointsToRedeem(pointsToUse.toString());
    }
  };

  if (settingsLoading || balanceLoading) {
    return (
      <Card>
        <CardContent className="p-4">
          <div className="flex items-center space-x-2">
            <Gift className="h-5 w-5 text-gray-400" />
            <span className="text-sm text-gray-500">Loading reward points...</span>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (!rewardSettings?.isActive) {
    return null;
  }

  const availablePoints = pointsBalance?.balance || 0;
  const minRedemption = rewardSettings.minimumRedemption || 100;
  const canUsePoints = availablePoints >= minRedemption;

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <Coins className="h-5 w-5 text-amber-600" />
            <CardTitle className="text-base">Reward Points</CardTitle>
          </div>
          <Badge variant="outline" className="bg-amber-50 text-amber-700 border-amber-200">
            {availablePoints.toLocaleString()} points
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        
        {/* Earning Preview */}
        {earningCalculation && earningCalculation.pointsToEarn > 0 && (
          <div className="p-3 bg-green-50 border border-green-200 rounded-lg">
            <div className="flex items-center space-x-2 text-green-700">
              <Calculator className="h-4 w-4" />
              <span className="text-sm font-medium">
                You'll earn {earningCalculation.pointsToEarn} points from this order
              </span>
            </div>
          </div>
        )}

        {/* Points Redemption Section */}
        {canUsePoints ? (
          <div className="space-y-3">
            {appliedPointsDiscount > 0 ? (
              // Show applied points
              <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-amber-800">
                      {appliedPointsUsed} points applied
                    </p>
                    <p className="text-xs text-amber-600">
                      Discount: -HK${appliedPointsDiscount.toFixed(2)}
                    </p>
                  </div>
                  <Button 
                    variant="outline" 
                    size="sm" 
                    onClick={handleRemovePoints}
                    disabled={disabled}
                  >
                    Remove
                  </Button>
                </div>
              </div>
            ) : (
              // Show redemption form
              <div className="space-y-3">
                <div className="space-y-2">
                  <Label htmlFor="pointsInput">Points to redeem (min. {minRedemption})</Label>
                  <div className="flex space-x-2">
                    <Input
                      id="pointsInput"
                      type="number"
                      value={pointsToRedeem}
                      onChange={(e) => setPointsToRedeem(e.target.value)}
                      placeholder={`Min. ${minRedemption}`}
                      min={minRedemption}
                      max={availablePoints}
                      disabled={disabled || isCalculating}
                    />
                    <Button 
                      onClick={handleApplyPoints}
                      disabled={disabled || isCalculating || !pointsToRedeem}
                      size="sm"
                    >
                      {isCalculating ? "..." : "Apply"}
                    </Button>
                  </div>
                </div>

                {/* Quick redemption buttons */}
                <div className="flex space-x-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleQuickRedeem(0.25)}
                    disabled={disabled}
                    className="text-xs"
                  >
                    25% off
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleQuickRedeem(0.5)}
                    disabled={disabled}
                    className="text-xs"
                  >
                    50% off
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setPointsToRedeem(availablePoints.toString())}
                    disabled={disabled}
                    className="text-xs"
                  >
                    Use all
                  </Button>
                </div>
              </div>
            )}
          </div>
        ) : (
          // Insufficient points message
          <div className="p-3 bg-gray-50 border border-gray-200 rounded-lg">
            <p className="text-sm text-gray-600">
              You need at least {minRedemption} points to redeem. 
              {availablePoints > 0 && (
                <span> You have {availablePoints} points.</span>
              )}
            </p>
          </div>
        )}

        {/* Conversion rate info */}
        <div className="text-xs text-gray-500 space-y-1">
          <p>• {rewardSettings.redeemRatePoints} points = HK${rewardSettings.redeemRateAmount} discount</p>
          <p>• Earn {rewardSettings.earnRatePoints} point per HK${rewardSettings.earnRateAmount} spent</p>
          {rewardSettings.maximumRedemption && (
            <p>• Maximum {rewardSettings.maximumRedemption} points per order</p>
          )}
        </div>
      </CardContent>
    </Card>
  );
}