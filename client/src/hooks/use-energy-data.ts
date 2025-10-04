import { useQuery } from '@tanstack/react-query';
import type { EnergyGeneration, EnergyTransaction, EnergyOffer } from '@shared/schema';

export interface EnergyData {
  // Prosumer data
  generated?: number;
  sold?: number;
  earnings?: number;
  activeOffers?: number;
  currentOutput?: number;
  dailyGeneration?: number;
  availableToSell?: number;
  
  // Consumer data
  purchased?: number;
  spent?: number;
  savings?: number;
  transactionCount?: number;
  
  // Market data
  marketPrice?: number;
  networkHealth?: 'good' | 'congested' | 'poor';
  gasPrice?: number;
}

export function useEnergyData(userId?: string, userType?: 'prosumer' | 'consumer') {
  const { data: generationData } = useQuery<{ generation: EnergyGeneration | null }>({
    queryKey: ['/api/energy/generation', userId],
    enabled: !!userId && userType === 'prosumer',
  });

  const { data: transactionsData } = useQuery<{ transactions: EnergyTransaction[] }>({
    queryKey: ['/api/transactions', { userId }],
    enabled: !!userId,
  });

  const { data: offersData } = useQuery<{ offers: EnergyOffer[] }>({
    queryKey: ['/api/energy/offers'],
    enabled: !!userId && userType === 'prosumer',
  });

  if (!userId) {
    return { energyData: {}, isLoading: false };
  }

  const isLoading = false;

  const transactions = transactionsData?.transactions || [];
  const generation = generationData?.generation;
  const offers = offersData?.offers || [];

  const userOffers = offers.filter(offer => offer.sellerId === userId);

  const buyerTransactions = transactions.filter(t => t.buyerId === userId && t.status === 'confirmed');
  const sellerTransactions = transactions.filter(t => t.sellerId === userId && t.status === 'confirmed');

  const purchased = buyerTransactions.reduce((sum, t) => sum + parseFloat(t.energyAmount), 0);
  const spent = buyerTransactions.reduce((sum, t) => sum + parseFloat(t.totalPrice), 0);

  const sold = sellerTransactions.reduce((sum, t) => sum + parseFloat(t.energyAmount), 0);
  const earnings = sellerTransactions.reduce((sum, t) => sum + parseFloat(t.totalPrice), 0);

  const energyData: EnergyData = {
    generated: generation ? parseFloat(generation.dailyGeneration) : 0,
    sold: sold || 0,
    earnings: earnings || 0,
    activeOffers: userOffers.filter(o => o.isActive).length || 0,
    currentOutput: generation ? parseFloat(generation.currentOutput) : 0,
    dailyGeneration: generation ? parseFloat(generation.dailyGeneration) : 0,
    availableToSell: generation ? parseFloat(generation.availableToSell) : 0,
    purchased: purchased || 0,
    spent: spent || 0,
    savings: spent > 0 ? spent * 0.15 : 0,
    transactionCount: buyerTransactions.length || 0,
    marketPrice: 0.05,
    networkHealth: 'good',
    gasPrice: 25,
  };

  return { energyData, isLoading };
}
