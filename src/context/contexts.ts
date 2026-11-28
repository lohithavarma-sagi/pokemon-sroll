import { createContext } from "react";
import type { Creature, DataMode, GameActions, GameState } from "../types";

export type AuthStatus = "loading" | "signedIn" | "signedOut";

export interface AuthUser {
  id: string;
  email: string | null;
}

export interface AuthContextValue {
  mode: DataMode;
  status: AuthStatus;
  user: AuthUser | null;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (email: string, password: string, username: string) => Promise<{ needsConfirmation: boolean }>;
  signOut: () => Promise<void>;
}

export interface GameContextValue extends GameActions {
  /** Always populated — the provider shows a loading screen until the first load succeeds. */
  game: GameState;
  mode: DataMode;
  isDemo: boolean;
  isAuthenticated: boolean;
  /** True while a background refresh is running. */
  isRefreshing: boolean;
  /** Last refresh error, if any. Mutations throw to their caller instead. */
  error: string | null;
  clearError: () => void;
  /** Demo mode only: restore the sample save. */
  resetDemoProgress: () => Promise<void>;
  /** Spends one Reel Pass for one Reel; resolves false when there are none left. */
  spendReelPass: (requestId: string) => Promise<boolean>;
  /** Most recently awarded creature, so any page can react to a new discovery. */
  lastDiscovery: Creature | null;
}

export const AuthContext = createContext<AuthContextValue | null>(null);
export const GameContext = createContext<GameContextValue | null>(null);
