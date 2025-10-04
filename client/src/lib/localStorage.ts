import { ethers } from 'ethers';

// Types based on schema
export interface User {
  id: string;
  username: string;
  password: string;
  walletAddress: string;
  userType: 'prosumer' | 'consumer';
  ethBalance: string;
  createdAt: string;
}

export interface EnergyOffer {
  id: string;
  sellerId: string;
  energyAmount: string;
  pricePerKwh: string;
  energyType: 'solar' | 'wind' | 'hydro' | 'other';
  location: string | null;
  isActive: boolean;
  contractAddress: string | null;
  transactionHash: string | null;
  createdAt: string;
}

export interface EnergyTransaction {
  id: string;
  offerId: string;
  buyerId: string;
  sellerId: string;
  energyAmount: string;
  totalPrice: string;
  transactionHash: string | null;
  blockNumber: number | null;
  status: 'pending' | 'confirmed' | 'failed';
  createdAt: string;
}

export interface EnergyGeneration {
  id: string;
  userId: string;
  currentOutput: string;
  dailyGeneration: string;
  availableToSell: string;
  energyType: 'solar' | 'wind' | 'hydro' | 'other';
  lastUpdated: string;
}

export interface Notification {
  id: string;
  userId: string;
  type: 'purchase_request' | 'purchase_confirmed' | 'purchase_rejected';
  title: string;
  message: string;
  transactionId: string | null;
  isRead: boolean;
  createdAt: string;
}

// Storage keys
const STORAGE_KEYS = {
  USERS: 'energy-trading-users',
  OFFERS: 'energy-trading-offers',
  TRANSACTIONS: 'energy-trading-transactions',
  GENERATION: 'energy-trading-generation',
  NOTIFICATIONS: 'energy-trading-notifications',
  CURRENT_USER: 'energy-trading-current-user',
};

// Helper functions
function generateId(): string {
  return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
}

function generateWalletAddress(username: string): string {
  // Generate a deterministic but unique wallet address based on username
  const hash = ethers.keccak256(ethers.toUtf8Bytes(username + Date.now()));
  return ethers.getAddress('0x' + hash.slice(2, 42));
}

// Generic storage functions
function getFromStorage<T>(key: string): T[] {
  const data = localStorage.getItem(key);
  return data ? JSON.parse(data) : [];
}

function saveToStorage<T>(key: string, data: T[]): void {
  localStorage.setItem(key, JSON.stringify(data));
}

// User functions
export function createUser(username: string, password: string, userType: 'prosumer' | 'consumer'): User {
  const users = getFromStorage<User>(STORAGE_KEYS.USERS);
  
  // Check if username already exists
  if (users.find(u => u.username === username)) {
    throw new Error('Username already exists');
  }
  
  const walletAddress = generateWalletAddress(username);
  
  const newUser: User = {
    id: generateId(),
    username,
    password, // In a real app, this should be hashed
    walletAddress,
    userType,
    ethBalance: '0',
    createdAt: new Date().toISOString(),
  };
  
  users.push(newUser);
  saveToStorage(STORAGE_KEYS.USERS, users);
  
  return newUser;
}

export function getUserByUsername(username: string): User | undefined {
  const users = getFromStorage<User>(STORAGE_KEYS.USERS);
  return users.find(u => u.username === username);
}

export function getUserById(id: string): User | undefined {
  const users = getFromStorage<User>(STORAGE_KEYS.USERS);
  return users.find(u => u.id === id);
}

export function updateUser(id: string, updates: Partial<User>): User {
  const users = getFromStorage<User>(STORAGE_KEYS.USERS);
  const index = users.findIndex(u => u.id === id);
  
  if (index === -1) {
    throw new Error('User not found');
  }
  
  users[index] = { ...users[index], ...updates };
  saveToStorage(STORAGE_KEYS.USERS, users);
  
  return users[index];
}

export function connectMetaMaskWallet(userId: string, walletAddress: string): User {
  return updateUser(userId, { walletAddress });
}

// Current user session
export function setCurrentUser(user: User): void {
  const { password, ...userWithoutPassword } = user;
  localStorage.setItem(STORAGE_KEYS.CURRENT_USER, JSON.stringify(userWithoutPassword));
}

export function getCurrentUser(): Omit<User, 'password'> | null {
  const data = localStorage.getItem(STORAGE_KEYS.CURRENT_USER);
  return data ? JSON.parse(data) : null;
}

export function clearCurrentUser(): void {
  localStorage.removeItem(STORAGE_KEYS.CURRENT_USER);
}

// Energy offer functions
export function createEnergyOffer(offer: Omit<EnergyOffer, 'id' | 'createdAt' | 'isActive'>): EnergyOffer {
  const offers = getFromStorage<EnergyOffer>(STORAGE_KEYS.OFFERS);
  
  const newOffer: EnergyOffer = {
    ...offer,
    id: generateId(),
    isActive: true,
    createdAt: new Date().toISOString(),
  };
  
  offers.push(newOffer);
  saveToStorage(STORAGE_KEYS.OFFERS, offers);
  
  return newOffer;
}

export function getActiveOffers(): EnergyOffer[] {
  const offers = getFromStorage<EnergyOffer>(STORAGE_KEYS.OFFERS);
  return offers.filter(o => o.isActive).sort((a, b) => 
    new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
}

export function getOffersBySeller(sellerId: string): EnergyOffer[] {
  const offers = getFromStorage<EnergyOffer>(STORAGE_KEYS.OFFERS);
  return offers.filter(o => o.sellerId === sellerId).sort((a, b) => 
    new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
}

export function updateOfferStatus(id: string, isActive: boolean): EnergyOffer {
  const offers = getFromStorage<EnergyOffer>(STORAGE_KEYS.OFFERS);
  const index = offers.findIndex(o => o.id === id);
  
  if (index === -1) {
    throw new Error('Offer not found');
  }
  
  offers[index].isActive = isActive;
  saveToStorage(STORAGE_KEYS.OFFERS, offers);
  
  return offers[index];
}

// Transaction functions
export function createTransaction(transaction: Omit<EnergyTransaction, 'id' | 'createdAt' | 'status'>): EnergyTransaction {
  const transactions = getFromStorage<EnergyTransaction>(STORAGE_KEYS.TRANSACTIONS);
  
  const newTransaction: EnergyTransaction = {
    ...transaction,
    id: generateId(),
    status: 'pending',
    createdAt: new Date().toISOString(),
  };
  
  transactions.push(newTransaction);
  saveToStorage(STORAGE_KEYS.TRANSACTIONS, transactions);
  
  return newTransaction;
}

export function getTransactionsByUser(userId: string): EnergyTransaction[] {
  const transactions = getFromStorage<EnergyTransaction>(STORAGE_KEYS.TRANSACTIONS);
  return transactions.filter(t => t.buyerId === userId || t.sellerId === userId).sort((a, b) => 
    new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
}

export function updateTransactionStatus(
  id: string, 
  status: 'pending' | 'confirmed' | 'failed',
  transactionHash?: string,
  blockNumber?: number
): EnergyTransaction {
  const transactions = getFromStorage<EnergyTransaction>(STORAGE_KEYS.TRANSACTIONS);
  const index = transactions.findIndex(t => t.id === id);
  
  if (index === -1) {
    throw new Error('Transaction not found');
  }
  
  transactions[index] = {
    ...transactions[index],
    status,
    transactionHash: transactionHash || null,
    blockNumber: blockNumber || null,
  };
  saveToStorage(STORAGE_KEYS.TRANSACTIONS, transactions);
  
  return transactions[index];
}

// Energy generation functions
export function updateEnergyGeneration(generation: Omit<EnergyGeneration, 'id' | 'lastUpdated'>): EnergyGeneration {
  const generations = getFromStorage<EnergyGeneration>(STORAGE_KEYS.GENERATION);
  const existingIndex = generations.findIndex(g => g.userId === generation.userId);
  
  const newGeneration: EnergyGeneration = {
    ...generation,
    id: existingIndex >= 0 ? generations[existingIndex].id : generateId(),
    lastUpdated: new Date().toISOString(),
  };
  
  if (existingIndex >= 0) {
    generations[existingIndex] = newGeneration;
  } else {
    generations.push(newGeneration);
  }
  
  saveToStorage(STORAGE_KEYS.GENERATION, generations);
  return newGeneration;
}

export function getEnergyGeneration(userId: string): EnergyGeneration | undefined {
  const generations = getFromStorage<EnergyGeneration>(STORAGE_KEYS.GENERATION);
  return generations.find(g => g.userId === userId);
}

// Notification functions
export function createNotification(notification: Omit<Notification, 'id' | 'createdAt' | 'isRead'>): Notification {
  const notifications = getFromStorage<Notification>(STORAGE_KEYS.NOTIFICATIONS);
  
  const newNotification: Notification = {
    ...notification,
    id: generateId(),
    isRead: false,
    createdAt: new Date().toISOString(),
  };
  
  notifications.push(newNotification);
  saveToStorage(STORAGE_KEYS.NOTIFICATIONS, notifications);
  
  return newNotification;
}

export function getNotificationsByUser(userId: string): Notification[] {
  const notifications = getFromStorage<Notification>(STORAGE_KEYS.NOTIFICATIONS);
  return notifications.filter(n => n.userId === userId).sort((a, b) => 
    new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
}

export function markNotificationAsRead(id: string): Notification {
  const notifications = getFromStorage<Notification>(STORAGE_KEYS.NOTIFICATIONS);
  const index = notifications.findIndex(n => n.id === id);
  
  if (index === -1) {
    throw new Error('Notification not found');
  }
  
  notifications[index].isRead = true;
  saveToStorage(STORAGE_KEYS.NOTIFICATIONS, notifications);
  
  return notifications[index];
}

export function markAllNotificationsAsRead(userId: string): void {
  const notifications = getFromStorage<Notification>(STORAGE_KEYS.NOTIFICATIONS);
  const updated = notifications.map(n => 
    n.userId === userId ? { ...n, isRead: true } : n
  );
  saveToStorage(STORAGE_KEYS.NOTIFICATIONS, updated);
}
