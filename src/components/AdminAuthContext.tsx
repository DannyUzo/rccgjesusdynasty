"use client";

import {
  createContext,
  ReactNode,
  useContext,
  useEffect,
  useState,
} from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";
import { Id } from "../../convex/_generated/dataModel";
import { STAFF_TOKEN_KEY } from "@/lib/utils";

export type StaffProfile = {
  _id: Id<"staffUsers">;
  name: string;
  email: string;
  role: "super_admin" | "pastor" | "welfare" | "media" | "usher";
};

type AdminAuthContextValue = {
  token: string | null;
  staff: StaffProfile | null;
  loading: boolean;
  setSession: (token: string) => void;
  logout: () => Promise<void>;
};

const AdminAuthContext = createContext<AdminAuthContextValue | null>(null);

export function AdminAuthProvider({ children }: { children: ReactNode }) {
  const [token, setToken] = useState<string | null>(null);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    const saved = localStorage.getItem(STAFF_TOKEN_KEY);
    if (saved) setToken(saved);
    setHydrated(true);
  }, []);

  const me = useQuery(
    api.auth.me,
    hydrated && token ? { token } : "skip"
  );
  const logoutMutation = useMutation(api.auth.logout);

  function setSession(newToken: string) {
    localStorage.setItem(STAFF_TOKEN_KEY, newToken);
    setToken(newToken);
  }

  async function logout() {
    if (token) {
      try {
        await logoutMutation({ token });
      } catch {
        // ignore
      }
    }
    localStorage.removeItem(STAFF_TOKEN_KEY);
    setToken(null);
  }

  const loading = !hydrated || (Boolean(token) && me === undefined);

  return (
    <AdminAuthContext.Provider
      value={{
        token,
        staff: me ?? null,
        loading,
        setSession,
        logout,
      }}
    >
      {children}
    </AdminAuthContext.Provider>
  );
}

export function useAdminAuth() {
  const ctx = useContext(AdminAuthContext);
  if (!ctx) {
    throw new Error("useAdminAuth must be used inside AdminAuthProvider");
  }
  return ctx;
}

