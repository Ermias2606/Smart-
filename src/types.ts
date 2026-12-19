export interface DenominationDef {
  id: string;
  l: string;
  val: number;
}

export interface DenomCounts {
  bundles: number; // 1,000 pcs (routes to Bundle/Reserve CS-4)
  bricks: number;  // 100 pcs (routes to Loose/Petty CS-4)
  loose: number;   // pcs (routes to Loose/Petty CS-4)
}

export interface VaultCell {
  p: number; // Previous (Opening)
  w: number; // Withdrawal (To Teller / Out)
  l: number; // Loading (From Teller / In)
  b: number; // Balance (Reserve + Ret)
}

export interface VaultData {
  bun: Record<string, VaultCell>;
  pet: Record<string, VaultCell>;
  totals: VaultCell;
  bun_totals?: VaultCell;
  pet_totals?: VaultCell;
}

export interface VaultMeta {
  verified: boolean;
  syncedToGrand: boolean;
  verifiedAt: string;
  verifiedBy: string;
  dirty: boolean;
}

export interface TellerRecord {
  type: 'TELLER' | 'ATM';
  id: string;
  name: string;
  vault: 'conv' | 'ihsan';
  advance: number;
  deposits: number;
  withdrawals: number;
  turnin: number;
  advanceDenoms: Record<string, DenomCounts>;
  turninDenoms: Record<string, DenomCounts>;
  verified: boolean;
  syncedToVault: boolean;
  needsResync: boolean;
  syncedAt: string;
  syncedVault: string;
  syncedPayload: any;
  notes: string;
  tellerSignature?: string;
  scsoSignature?: string;
  signedAt?: string;
  advanceTellerSignature?: string;
  advanceScsoSignature?: string;
  advanceDeliveredAt?: string;
}

export interface BranchConfig {
  branchName: string;
  branchCode: string;
  district: string;
  insuranceLimit: number;
  cashierName: string;
  scsoName: string; // Senior Customer Service Officer - Cash (SCSO-CASH)
  managerName: string;
  managerPin: string;
  logoUrl: string; // Base64 data URL or SVG
}

export interface FXRate {
  name: string;
  rate: number;
}

export interface DayData {
  locked: boolean;
  authorizedBy: string;
  gl: { debit: number; credit: number };
  conv: VaultData;
  ihsan: VaultData;
  vaultMeta: {
    conv: VaultMeta;
    ihsan: VaultMeta;
  };
  grandSynced: {
    conv: VaultData;
    ihsan: VaultData;
  };
  tellers: TellerRecord[];
  fx: Record<string, number>;
  unfit: Record<string, { fit: number; counter: number; unfit: number }>;
}

export interface AuditEntry {
  timestamp: string;
  user: string;
  scope: string;
  action: string;
  oldVal: string;
  newVal: string;
}

export const DENOMINATIONS: DenominationDef[] = [
  { id: '200', l: '200', val: 200 },
  { id: '100', l: '100', val: 100 },
  { id: '50', l: '50', val: 50 },
  { id: '10', l: '10', val: 10 },
  { id: '5', l: '5', val: 5 },
  { id: '1', l: '1', val: 1 },
  { id: 'coin1', l: 'Coins 1.00', val: 1 },
  { id: '0.5', l: '0.50', val: 0.5 },
  { id: '0.25', l: '0.25', val: 0.25 },
  { id: '0.1', l: '0.10', val: 0.1 },
  { id: '0.05', l: '0.05', val: 0.05 },
  { id: '0.01', l: '0.01', val: 0.01 },
];
