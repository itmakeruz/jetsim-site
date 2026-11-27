import { tokenMemory, getSessionIdentity } from "../security/browser";
import { create } from "zustand";
import { authAPI } from "../services/api.service";
import { setToken as saveToken, removeToken } from "../config/api";

// --- Types ---
interface User {
  id: number;
  email: string;
  name?: string;
  created_at?: string;
  [key: string]: any; // Backend dan qanday user kelishiga qarab o'zgartirishingiz mumkin
}

interface AuthStore {
  token: string | null;
  user: User | null;
  isLoading: boolean;
  setIsLoading: (isLoading: boolean) => void;
  isInitialized: boolean;
  logout: () => void;
  getProfile: () => Promise<{
    success: boolean;
    user?: User;
    message?: string;
  }>;
  setToken: (token: string) => void;
  setUser: (user: User) => void;
  isAuthenticated: boolean;
  initializeAuth: () => void;
}

// --- Store ---
export const useAuthStore = create<AuthStore>((set) => ({
  token: tokenMemory.getItem("token") || null,
  user: null,
  isLoading: true,
  setIsLoading: (isLoading: boolean) => set({ isLoading }),
  isInitialized: false,
  isAuthenticated: !!tokenMemory.getItem("token"),
  logout: () => {
    set({ token: null, user: null, isAuthenticated: false });
    removeToken();
  },

  getProfile: async () => {
    const identity = getSessionIdentity();
    set({ isLoading: true });
    try {
      const response = await authAPI.getProfile();
      if (identity !== getSessionIdentity()) return { success: false, message: "Account changed" } as any;
      const user = response.data.data as User;
      set({
        user: user,
        isLoading: false,
        isAuthenticated: true,
      });

      // Login qilgandan keyin localStorage'dan API'ga sinxronlash
      try {
        const { useTariffStore } = await import("./tariffStore");
        const tariffStore = useTariffStore.getState();
        await tariffStore.syncToAPI();
      } catch (error) {
        console.error("Error syncing cart after login:", error);
      }

      return {
        success: response.data.success,
        user,
        message: response.data.message,
      };
    } catch (error: any) {
      if (identity !== getSessionIdentity()) return { success: false, message: "Account changed" } as any;
      set({
        isLoading: false,
      });

      // Faqat 401 error bo'lganda token tozalash
      if (error.response?.status === 401) {
        set({
          token: null,
          user: null,
          isAuthenticated: false,
        });
        removeToken();
      } else {
        // Boshqa error'lar uchun faqat user ma'lumotlarini tozalash, token saqlanadi
        set({
          user: null,
        });
      }

      return {
        success: false,
        message: error.response?.data?.message || "Failed to get profile",
      };
    }
  },

  setToken: (token: string) => {
    saveToken(token);
    set({ token, isAuthenticated: true });
  },

  setUser: (user: User) => {
    set({ user, isAuthenticated: true });
  },

  initializeAuth: () => {
    const token = tokenMemory.getItem("token");
    set({
      token,
      isAuthenticated: !!token,
      isInitialized: true,
    });
  },
}));

window.addEventListener('session-token', ((event: CustomEvent<string | null>) => {
  useAuthStore.setState(event.detail ? { token: event.detail } : { token: null, user: null, isLoading: false, isAuthenticated: false });
}) as EventListener);
