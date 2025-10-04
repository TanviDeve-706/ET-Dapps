import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Wallet } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useWallet } from "@/hooks/use-wallet";
import { useAuth } from "@/context/AuthContext";

export default function WalletConnector() {
  const [isConnecting, setIsConnecting] = useState(false);
  const { connectWallet, isConnected, account, error } = useWallet();
  const { toast } = useToast();
  const { user, connectMetaMaskWallet } = useAuth();

  useEffect(() => {
    // When wallet connects successfully, update user's wallet address
    if (isConnected && account && user) {
      connectMetaMaskWallet(account);
    }
  }, [isConnected, account, user]);

  const handleConnect = async () => {
    setIsConnecting(true);
    try {
      await connectWallet();
      toast({
        title: "Wallet Connected",
        description: "Your MetaMask wallet has been connected successfully.",
      });
    } catch (error: any) {
      const errorMessage = error instanceof Error ? error.message : "Failed to connect wallet. Please try again.";
      
      toast({
        title: "Connection Failed",
        description: errorMessage,
        variant: "destructive",
      });
    } finally {
      setIsConnecting(false);
    }
  };

  if (isConnected && user) {
    return (
      <div className="p-3 bg-primary/10 border border-primary/20 rounded-lg">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-foreground">MetaMask Connected</p>
            <p className="text-xs text-muted-foreground mt-1">
              {account?.slice(0, 6)}...{account?.slice(-4)}
            </p>
          </div>
          <Wallet className="text-primary" size={20} />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <Button 
        onClick={handleConnect}
        disabled={isConnecting || !user}
        className="bg-primary text-primary-foreground hover:bg-primary/90 w-full"
        data-testid="button-connect-wallet"
      >
        <Wallet size={16} className="mr-2" />
        {isConnecting ? "Connecting..." : "Connect MetaMask"}
      </Button>
      
      {!user && (
        <p className="text-xs text-amber-600 text-center font-medium">
          Please log in first to connect your wallet
        </p>
      )}
      
      {error && error.includes('not available in this window') && (
        <div className="p-3 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-lg">
          <p className="text-sm text-amber-800 dark:text-amber-200 font-medium">
            ⚠️ Open in New Tab Required
          </p>
          <p className="text-xs text-amber-700 dark:text-amber-300 mt-1">
            MetaMask doesn't work in the Replit preview. Please open this app in a new browser tab with MetaMask installed.
          </p>
        </div>
      )}
      
      <div className="text-xs text-muted-foreground text-center">
        <p>Make sure you have MetaMask installed and unlocked.</p>
        <p className="mt-1">
          Don't have MetaMask? 
          <a 
            href="https://metamask.io/download/" 
            target="_blank" 
            rel="noopener noreferrer" 
            className="text-primary hover:underline ml-1"
          >
            Download here
          </a>
        </p>
        {typeof window !== 'undefined' && !window.ethereum && (
          <p className="mt-2 text-amber-600 dark:text-amber-400 text-sm font-medium">
            💡 If you're viewing this in Replit preview, open the app in a new browser tab
          </p>
        )}
      </div>
    </div>
  );
}
