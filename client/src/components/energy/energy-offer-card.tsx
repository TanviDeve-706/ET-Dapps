import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Sun, Wind, Droplets, Zap } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/context/AuthContext";
import { useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import type { EnergyOffer } from "@shared/schema";

interface EnergyOfferCardProps {
  offer: EnergyOffer;
}

const energyTypeIcons = {
  solar: Sun,
  wind: Wind,
  hydro: Droplets,
  other: Zap,
};

const energyTypeColors = {
  solar: "energy-gradient",
  wind: "blockchain-gradient", 
  hydro: "bg-blue-500",
  other: "bg-gray-500",
};

export default function EnergyOfferCard({ offer }: EnergyOfferCardProps) {
  const { toast } = useToast();
  const { user } = useAuth();
  
  const Icon = energyTypeIcons[offer.energyType as keyof typeof energyTypeIcons] || Zap;
  const colorClass = energyTypeColors[offer.energyType as keyof typeof energyTypeColors] || "bg-gray-500";

  const purchaseMutation = useMutation({
    mutationFn: async () => {
      const totalPrice = (parseFloat(offer.energyAmount) * parseFloat(offer.pricePerKwh)).toFixed(4);
      
      const transactionRes = await apiRequest('POST', '/api/transactions', {
        offerId: offer.id,
        buyerId: user!.id,
        sellerId: offer.sellerId,
        energyAmount: offer.energyAmount,
        totalPrice,
        status: 'pending',
      });

      await apiRequest('POST', '/api/notifications', {
        userId: offer.sellerId,
        type: 'purchase_request',
        title: 'New Purchase Request',
        message: `A buyer wants to purchase ${offer.energyAmount} kWh of your ${offer.energyType} energy for ${totalPrice} ETH.`,
        transactionId: transactionRes.transaction.id,
      });

      await apiRequest('POST', '/api/notifications', {
        userId: user!.id,
        type: 'purchase_request',
        title: 'Purchase Request Sent',
        message: `Your request to purchase ${offer.energyAmount} kWh has been sent to the seller. Awaiting confirmation.`,
        transactionId: transactionRes.transaction.id,
      });

      return transactionRes;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/transactions'] });
      queryClient.invalidateQueries({ queryKey: ['/api/notifications', user?.id] });
      toast({
        title: "Purchase Request Sent",
        description: "Your purchase request has been sent to the seller. Awaiting confirmation.",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Purchase Failed",
        description: error.message || "Failed to initiate energy purchase. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleBuyEnergy = () => {
    if (!user) {
      toast({
        title: "Authentication Required",
        description: "Please log in to purchase energy.",
        variant: "destructive",
      });
      return;
    }

    if (user.id === offer.sellerId) {
      toast({
        title: "Cannot Purchase",
        description: "You cannot purchase your own energy offer.",
        variant: "destructive",
      });
      return;
    }

    purchaseMutation.mutate();
  };

  return (
    <div className="border border-border rounded-lg p-4 hover:bg-muted/50 transition-colors cursor-pointer" data-testid={`offer-card-${offer.id}`}>
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-4">
          <div className={`w-12 h-12 ${colorClass} rounded-lg flex items-center justify-center`}>
            <Icon className="text-white" size={20} />
          </div>
          <div>
            <h3 className="font-medium text-foreground" data-testid={`text-offer-title-${offer.id}`}>
              {offer.energyType.charAt(0).toUpperCase() + offer.energyType.slice(1)} Energy
            </h3>
            <p className="text-sm text-muted-foreground" data-testid={`text-offer-seller-${offer.id}`}>
              {offer.sellerId.slice(0, 6)}...{offer.sellerId.slice(-4)}
            </p>
          </div>
        </div>
        <div className="text-right">
          <p className="font-semibold text-foreground" data-testid={`text-offer-amount-${offer.id}`}>
            {offer.energyAmount} kWh
          </p>
          <p className="text-sm text-muted-foreground" data-testid={`text-offer-price-${offer.id}`}>
            {offer.pricePerKwh} ETH/kWh
          </p>
        </div>
      </div>
      <div className="mt-4 flex items-center justify-between">
        <div className="flex items-center space-x-2">
          <Badge 
            variant={offer.isActive ? "default" : "secondary"}
            data-testid={`badge-offer-status-${offer.id}`}
          >
            {offer.isActive ? "Available" : "Sold"}
          </Badge>
          {offer.location && (
            <span className="text-xs text-muted-foreground" data-testid={`text-offer-location-${offer.id}`}>
              {offer.location}
            </span>
          )}
        </div>
        <Button 
          onClick={handleBuyEnergy}
          disabled={!offer.isActive || purchaseMutation.isPending}
          className="bg-primary text-primary-foreground hover:bg-primary/90"
          data-testid={`button-buy-energy-${offer.id}`}
        >
          {purchaseMutation.isPending ? 'Processing...' : 'Buy Energy'}
        </Button>
      </div>
    </div>
  );
}
