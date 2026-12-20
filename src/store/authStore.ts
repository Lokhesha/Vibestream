import type { User } from "@supabase/supabase-js";
import { create } from "zustand";
import { getSupabaseClient } from "@/lib/supabase/client";
import { useLibraryStore } from "@/store/libraryStore";
import { usePlayerStore } from "@/store/playerStore";

interface AuthState {
  user: User | null;
  isAuthInitialized: boolean;
  isLoading: boolean;
  isAuthModalOpen: boolean;
  initializeAuth: () => () => void;
  signUp: (email: string, password: string) => Promise<{ confirmationRequired: boolean }>;
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  openAuthModal: () => void;
  closeAuthModal: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  isAuthInitialized: false,
  isLoading: false,
  isAuthModalOpen: false,
  initializeAuth: () => {
    const client = getSupabaseClient();
    if (!client) {
      set({ isAuthInitialized: true, isLoading: false, user: null });
      return () => undefined;
    }

    let active = true;
    const { data: { subscription } } = client.auth.onAuthStateChange((_event, session) => {
      if (active) set({ user: session?.user ?? null });
    });
    void client.auth.getSession().then(({ data: { session } }) => {
      if (active) set({ user: session?.user ?? null, isAuthInitialized: true });
    }).catch((error: unknown) => {
      console.error("[VibeStream] Supabase getSession failed", error);
      if (active) set({ user: null, isAuthInitialized: true });
    });
    return () => {
      active = false;
      subscription.unsubscribe();
    };
  },
  signUp: async (email, password) => {
    const client = getSupabaseClient();
    if (!client) throw new Error("Cloud sync is not configured. Add the Supabase environment variables first.");
    set({ isLoading: true });
    try {
      const { data, error } = await client.auth.signUp({ email: email.trim(), password });
      if (error) {
        console.error("[VibeStream] Supabase signUp failed", error);
        throw error;
      }
      set({ user: data.session?.user ?? null });
      return { confirmationRequired: !data.session };
    } finally {
      set({ isLoading: false });
    }
  },
  signIn: async (email, password) => {
    const client = getSupabaseClient();
    if (!client) throw new Error("Cloud sync is not configured. Add the Supabase environment variables first.");
    set({ isLoading: true });
    try {
      const { data, error } = await client.auth.signInWithPassword({ email: email.trim(), password });
      if (error) {
        console.error("[VibeStream] Supabase signIn failed", error);
        throw error;
      }
      set({ user: data.user });
    } finally {
      set({ isLoading: false });
    }
  },
  signOut: async () => {
    usePlayerStore.getState().resetPlayback();
    useLibraryStore.getState().resetLibrary();
    const client = getSupabaseClient();
    if (!client) {
      set({ user: null });
      return;
    }
    set({ isLoading: true });
    try {
      const { error } = await client.auth.signOut();
      if (error) {
        console.error("[VibeStream] Supabase signOut failed", error);
        throw error;
      }
      set({ user: null });
    } finally {
      set({ isLoading: false });
    }
  },
  openAuthModal: () => set({ isAuthModalOpen: true }),
  closeAuthModal: () => set({ isAuthModalOpen: false }),
}));
