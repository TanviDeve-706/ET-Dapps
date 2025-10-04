import { Card, CardContent } from "@/components/ui/card";
import { Sun, Handshake, Coins, List, ArrowUp } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { Skeleton } from "@/components/ui/skeleton";
import { useDashboardStats, useTransactions } from "@/hooks/use-local-data";

interface EnergyStatsProps {
  userType: 'prosumer' | 'consumer';
}

export default function EnergyStats({ userType }: EnergyStatsProps) {
  const { user } = useAuth();
  const stats = useDashboardStats();
  const { transactions, isLoading } = useTransactions();

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        {[...Array(4)].map((_, i) => (
          <Skeleton key={i} className="h-32 w-full rounded-xl" />
        ))}
      </div>
    );
  }

  // Calculate consumer stats
  const purchasedTransactions = transactions.filter(t => t.buyerId === user?.id && t.status === 'confirmed');
  const energyPurchased = purchasedTransactions.reduce((sum, t) => sum + parseFloat(t.energyAmount || '0'), 0);
  const totalSpent = purchasedTransactions.reduce((sum, t) => sum + parseFloat(t.totalPrice || '0'), 0);
  const savings = totalSpent * 0.25; // Mock savings calculation (25% vs grid prices)

  const prosumerStats = [
    {
      title: "Energy Generated",
      value: `${parseFloat(stats.energyGenerated).toFixed(1)} kWh`,
      icon: Sun,
      color: "energy-gradient",
      trend: "Today's total",
      testId: "stat-energy-generated"
    },
    {
      title: "Energy Sold",
      value: `${parseFloat(stats.energySold).toFixed(1)} kWh`,
      icon: Handshake,
      color: "blockchain-gradient",
      trend: "Confirmed sales",
      testId: "stat-energy-sold"
    },
    {
      title: "Total Earnings",
      value: `${parseFloat(stats.totalEarnings).toFixed(3)} ETH`,
      icon: Coins,
      color: "bg-accent",
      trend: "From sales",
      testId: "stat-total-earnings"
    },
    {
      title: "Active Offers",
      value: stats.activeOffers.toString(),
      icon: List,
      color: "bg-secondary",
      trend: "Listed offers",
      testId: "stat-active-offers"
    }
  ];

  const consumerStats = [
    {
      title: "Energy Purchased",
      value: `${energyPurchased.toFixed(1)} kWh`,
      icon: Handshake,
      color: "blockchain-gradient",
      trend: "Total purchased",
      testId: "stat-energy-purchased"
    },
    {
      title: "Total Spent",
      value: `${totalSpent.toFixed(3)} ETH`,
      icon: Coins,
      color: "bg-accent",
      trend: "On energy",
      testId: "stat-total-spent"
    },
    {
      title: "Savings",
      value: `${savings.toFixed(3)} ETH`,
      icon: Sun,
      color: "energy-gradient",
      trend: "vs grid prices",
      testId: "stat-savings"
    },
    {
      title: "Transactions",
      value: purchasedTransactions.length.toString(),
      icon: List,
      color: "bg-secondary",
      trend: "Completed",
      testId: "stat-transactions"
    }
  ];

  const displayStats = userType === 'prosumer' ? prosumerStats : consumerStats;

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
      {displayStats.map((stat) => {
        const Icon = stat.icon;
        return (
          <Card key={stat.testId} className="shadow-sm">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-muted-foreground text-sm">{stat.title}</p>
                  <p className="text-2xl font-bold text-foreground mt-1" data-testid={stat.testId}>
                    {stat.value}
                  </p>
                </div>
                <div className={`w-12 h-12 ${stat.color} rounded-lg flex items-center justify-center`}>
                  <Icon className="text-white" size={20} />
                </div>
              </div>
              <div className="mt-4">
                <div className="flex items-center text-muted-foreground text-sm">
                  <span data-testid={`${stat.testId}-trend`}>{stat.trend}</span>
                </div>
              </div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
