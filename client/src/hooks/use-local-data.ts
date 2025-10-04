import { useState, useEffect, useCallback } from 'react';
import * as storage from '@/lib/localStorage';
import { useAuth } from '@/context/AuthContext';

// Custom hook for energy offers
export function useEnergyOffers() {
  const [offers, setOffers] = useState<storage.EnergyOffer[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const refresh = useCallback(() => {
    setIsLoading(true);
    const data = storage.getActiveOffers();
    setOffers(data);
    setIsLoading(false);
  }, []);

  useEffect(() => {
    refresh();
    
    // Refresh data every 2 seconds to simulate real-time updates
    const interval = setInterval(refresh, 2000);
    return () => clearInterval(interval);
  }, [refresh]);

  return { offers, isLoading, refresh };
}

// Custom hook for user's energy offers
export function useUserOffers() {
  const { user } = useAuth();
  const [offers, setOffers] = useState<storage.EnergyOffer[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const refresh = useCallback(() => {
    if (!user) {
      setOffers([]);
      setIsLoading(false);
      return;
    }
    
    setIsLoading(true);
    const data = storage.getOffersBySeller(user.id);
    setOffers(data);
    setIsLoading(false);
  }, [user]);

  useEffect(() => {
    refresh();
    
    const interval = setInterval(refresh, 2000);
    return () => clearInterval(interval);
  }, [refresh]);

  return { offers, isLoading, refresh };
}

// Custom hook for transactions
export function useTransactions() {
  const { user } = useAuth();
  const [transactions, setTransactions] = useState<storage.EnergyTransaction[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const refresh = useCallback(() => {
    if (!user) {
      setTransactions([]);
      setIsLoading(false);
      return;
    }
    
    setIsLoading(true);
    const data = storage.getTransactionsByUser(user.id);
    setTransactions(data);
    setIsLoading(false);
  }, [user]);

  useEffect(() => {
    refresh();
    
    const interval = setInterval(refresh, 2000);
    return () => clearInterval(interval);
  }, [refresh]);

  return { transactions, isLoading, refresh };
}

// Custom hook for energy generation
export function useEnergyGeneration() {
  const { user } = useAuth();
  const [generation, setGeneration] = useState<storage.EnergyGeneration | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const refresh = useCallback(() => {
    if (!user) {
      setGeneration(null);
      setIsLoading(false);
      return;
    }
    
    setIsLoading(true);
    const data = storage.getEnergyGeneration(user.id);
    setGeneration(data || null);
    setIsLoading(false);
  }, [user]);

  useEffect(() => {
    refresh();
    
    const interval = setInterval(refresh, 2000);
    return () => clearInterval(interval);
  }, [refresh]);

  const update = useCallback((generation: Omit<storage.EnergyGeneration, 'id' | 'lastUpdated'>) => {
    const updated = storage.updateEnergyGeneration(generation);
    setGeneration(updated);
    return updated;
  }, []);

  return { generation, isLoading, refresh, update };
}

// Custom hook for notifications
export function useNotifications() {
  const { user } = useAuth();
  const [notifications, setNotifications] = useState<storage.Notification[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [unreadCount, setUnreadCount] = useState(0);

  const refresh = useCallback(() => {
    if (!user) {
      setNotifications([]);
      setUnreadCount(0);
      setIsLoading(false);
      return;
    }
    
    setIsLoading(true);
    const data = storage.getNotificationsByUser(user.id);
    setNotifications(data);
    setUnreadCount(data.filter(n => !n.isRead).length);
    setIsLoading(false);
  }, [user]);

  useEffect(() => {
    refresh();
    
    const interval = setInterval(refresh, 2000);
    return () => clearInterval(interval);
  }, [refresh]);

  const markAsRead = useCallback((id: string) => {
    storage.markNotificationAsRead(id);
    refresh();
  }, [refresh]);

  const markAllAsRead = useCallback(() => {
    if (user) {
      storage.markAllNotificationsAsRead(user.id);
      refresh();
    }
  }, [user, refresh]);

  return { notifications, unreadCount, isLoading, refresh, markAsRead, markAllAsRead };
}

// Custom hook for dashboard stats
export function useDashboardStats() {
  const { user } = useAuth();
  const { transactions } = useTransactions();
  const { generation } = useEnergyGeneration();
  const { offers } = useUserOffers();

  const [stats, setStats] = useState({
    energyGenerated: '0',
    energySold: '0',
    totalEarnings: '0',
    activeOffers: 0,
  });

  useEffect(() => {
    if (!user) {
      setStats({
        energyGenerated: '0',
        energySold: '0',
        totalEarnings: '0',
        activeOffers: 0,
      });
      return;
    }

    // Calculate energy sold and earnings from confirmed transactions where user is the seller
    const confirmedSales = transactions.filter(
      t => t.sellerId === user.id && t.status === 'confirmed'
    );

    const energySold = confirmedSales.reduce(
      (sum, t) => sum + parseFloat(t.energyAmount || '0'),
      0
    );

    const totalEarnings = confirmedSales.reduce(
      (sum, t) => sum + parseFloat(t.totalPrice || '0'),
      0
    );

    const activeOffers = offers.filter(o => o.isActive).length;

    setStats({
      energyGenerated: generation?.dailyGeneration || '0',
      energySold: energySold.toFixed(2),
      totalEarnings: totalEarnings.toFixed(2),
      activeOffers,
    });
  }, [user, transactions, generation, offers]);

  return stats;
}
