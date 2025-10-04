import * as React from 'react';

const { createContext, useContext, useState, useEffect } = React;
type ReactNode = React.ReactNode;
import { useToast } from '@/hooks/use-toast';
import * as storage from '@/lib/localStorage';

interface User {
  id: string;
  username: string;
  userType: 'prosumer' | 'consumer';
  walletAddress: string;
  ethBalance: string;
}

interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (username: string, password: string) => Promise<void>;
  register: (username: string, password: string, userType: 'prosumer' | 'consumer') => Promise<void>;
  logout: () => void;
  updateUserType: (userType: 'prosumer' | 'consumer') => void;
  connectMetaMaskWallet: (walletAddress: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const { toast } = useToast();

  const isAuthenticated = !!user;

  useEffect(() => {
    // Check for existing session on mount
    const currentUser = storage.getCurrentUser();
    if (currentUser) {
      setUser(currentUser as User);
    }
    setIsLoading(false);
  }, []);

  const login = async (username: string, password: string) => {
    setIsLoading(true);
    try {
      const foundUser = storage.getUserByUsername(username);
      
      if (!foundUser || foundUser.password !== password) {
        throw new Error('Invalid username or password');
      }
      
      const { password: _, ...userWithoutPassword } = foundUser;
      const userData = userWithoutPassword as User;
      
      setUser(userData);
      storage.setCurrentUser(foundUser);
      
      toast({
        title: "Login Successful",
        description: `Welcome back, ${userData.username}!`,
      });
    } catch (error: any) {
      toast({
        title: "Login Failed",
        description: error.message || "Invalid credentials",
        variant: "destructive",
      });
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  const register = async (username: string, password: string, userType: 'prosumer' | 'consumer') => {
    setIsLoading(true);
    try {
      const newUser = storage.createUser(username, password, userType);
      
      const { password: _, ...userWithoutPassword } = newUser;
      const userData = userWithoutPassword as User;
      
      setUser(userData);
      storage.setCurrentUser(newUser);
      
      toast({
        title: "Registration Successful",
        description: `Welcome to EnergyTrade, ${userData.username}! Your wallet address has been generated.`,
      });
    } catch (error: any) {
      toast({
        title: "Registration Failed",
        description: error.message || "Failed to create account",
        variant: "destructive",
      });
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  const connectMetaMaskWallet = async (walletAddress: string) => {
    if (!user) {
      throw new Error('No user logged in');
    }

    try {
      const updatedUser = storage.connectMetaMaskWallet(user.id, walletAddress);
      const { password: _, ...userWithoutPassword } = updatedUser;
      const userData = userWithoutPassword as User;
      
      setUser(userData);
      storage.setCurrentUser(updatedUser);
      
      toast({
        title: "MetaMask Connected",
        description: "Your MetaMask wallet has been linked to your account.",
      });
    } catch (error: any) {
      toast({
        title: "Connection Failed",
        description: error.message || "Failed to connect MetaMask wallet",
        variant: "destructive",
      });
      throw error;
    }
  };

  const logout = () => {
    setUser(null);
    storage.clearCurrentUser();
    toast({
      title: "Logged Out",
      description: "You have been successfully logged out.",
    });
  };

  const updateUserType = (userType: 'prosumer' | 'consumer') => {
    if (!user) return;
    
    const updatedUser = storage.updateUser(user.id, { userType });
    const { password: _, ...userWithoutPassword } = updatedUser;
    const userData = userWithoutPassword as User;
    
    setUser(userData);
    storage.setCurrentUser(updatedUser);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated,
        isLoading,
        login,
        register,
        logout,
        updateUserType,
        connectMetaMaskWallet,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
