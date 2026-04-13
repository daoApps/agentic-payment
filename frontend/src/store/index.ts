import { create } from 'zustand';
import { PaymentReceipt, PaymentPolicy, Session } from '../types';

interface AppState {
  walletAddress: string | null;
  isConnected: boolean;
  receipts: PaymentReceipt[];
  policies: Map<string, PaymentPolicy>;
  sessions: Session[];
  selectedReceipt: PaymentReceipt | null;
  
  setWalletAddress: (address: string | null) => void;
  setIsConnected: (connected: boolean) => void;
  addReceipt: (receipt: PaymentReceipt) => void;
  updateReceipt: (receiptId: string, updates: Partial<PaymentReceipt>) => void;
  setReceipts: (receipts: PaymentReceipt[]) => void;
  setPolicy: (agentId: string, policy: PaymentPolicy) => void;
  setSessions: (sessions: Session[]) => void;
  selectReceipt: (receipt: PaymentReceipt | null) => void;
}

export const useAppStore = create<AppState>((set) => ({
  walletAddress: null,
  isConnected: false,
  receipts: [],
  policies: new Map(),
  sessions: [],
  selectedReceipt: null,
  
  setWalletAddress: (address) => set({ walletAddress: address }),
  setIsConnected: (connected) => set({ isConnected: connected }),
  
  addReceipt: (receipt) => set((state) => ({
    receipts: [receipt, ...state.receipts]
  })),
  
  updateReceipt: (receiptId, updates) => set((state) => ({
    receipts: state.receipts.map(r => 
      r.receiptId === receiptId ? { ...r, ...updates } : r
    )
  })),
  
  setReceipts: (receipts) => set({ receipts }),
  
  setPolicy: (agentId, policy) => set((state) => {
    const newPolicies = new Map(state.policies);
    newPolicies.set(agentId, policy);
    return { policies: newPolicies };
  }),
  
  setSessions: (sessions) => set({ sessions }),
  
  selectReceipt: (receipt) => set({ selectedReceipt: receipt }),
}));
