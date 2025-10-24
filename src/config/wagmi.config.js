// wagmi.config.js
import { createConfig, http } from "wagmi";
import { mainnet, sepolia } from "wagmi/chains";
import {
  injected,
  metaMask,
  // walletConnect,
  coinbaseWallet,
} from "wagmi/connectors";
import { getDefaultConfig } from "connectkit";
import { QueryClient } from "@tanstack/react-query";

// use env var in production
const WALLETCONNECT_PROJECT_ID = "YOUR_WALLETCONNECT_PROJECT_ID";

/**
 * QueryClient: global caching defaults for TanStack Query (used by wagmi hooks).
 * Tweak staleTime/cacheTime to make RPC calls less frequent (tradeoff: freshness).
 */
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      // How long data is considered "fresh" (no network call while fresh)
      staleTime: 10_000, // 10s = fresh for 10 seconds
      // How long unused cache entries remain in memory before garbage collection
      cacheTime: 1000 * 60 * 5, // 5 minutes
      // UX choices
      refetchOnWindowFocus: false,
      refetchOnReconnect: true,
      refetchOnMount: false,
      // Retry failed requests (1 retry)
      retry: 1,
    },
  },
});

/**
 * Create wagmi + ConnectKit config (keeps the custom connectors metadata).
 * We're still using getDefaultConfig to keep ConnectKit integration simple,
 * but we pass custom connectors and transports as needed.
 */
export const wagmiConfig = createConfig(
  getDefaultConfig({
    appName: "CrowdTank DApp",
    appDescription: "Decentralized crowdfunding platform",
    appUrl: "https://your-domain.com",
    appIcon: "https://your-domain.com/icon.png",
    chains: [sepolia, mainnet],
    walletConnectProjectId: WALLETCONNECT_PROJECT_ID,
    connectors: [
      injected(),
      metaMask(),
      // walletConnect({
      //   projectId: WALLETCONNECT_PROJECT_ID,
      //   metadata: {
      //     name: "CrowdTank DApp",
      //     description: "Decentralized crowdfunding platform",
      //     url: "https://your-domain.com",
      //     icons: ["https://your-domain.com/icon.png"],
      //   },
      // }),
      coinbaseWallet({
        appName: "CrowdTank DApp",
        appLogoUrl: "https://your-domain.com/icon.png",
      }),
    ],
    transports: {
      [sepolia.id]: http(),
      [mainnet.id]: http(),
    },
  })
);
