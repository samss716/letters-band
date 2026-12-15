import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";

import type { User, Session } from "@supabase/supabase-js";
import { supabase } from "../lib/supabase";

// --------------------------------------------------
// 1. Define user roles
// --------------------------------------------------

export type UserRole = "admin" | "editor" | "pending";

export interface Profile {
  id: string;
  email: string | null;
  display_name: string | null;
  role: UserRole;
}

// --------------------------------------------------
// 2. Define what AuthContext will provide
// --------------------------------------------------

interface AuthContextType {
  user: User | null;
  profile: Profile | null;

  authLoading: boolean;
  profileLoading: boolean;
  profileError: string | null;

  isAdmin: boolean;
  canManageContent: boolean;

  signOut: () => Promise<void>;
}

// --------------------------------------------------
// 3. Create the context
// --------------------------------------------------

const AuthContext = createContext<AuthContextType | undefined>(undefined);

// --------------------------------------------------
// 4. AuthProvider
// --------------------------------------------------

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [authLoading, setAuthLoading] = useState(true);

  const [profile, setProfile] = useState<Profile | null>(null);
  const [profileLoading, setProfileLoading] = useState(false);
  const [profileError, setProfileError] = useState<string | null>(null);

  const user = session?.user ?? null;

  // Listen for login, logout, and session changes.
  useEffect(() => {
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, newSession) => {
      setSession(newSession);
      setAuthLoading(false);
    });

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  // Fetch the matching profile whenever the Auth user changes.
  useEffect(() => {
    let cancelled = false;

    async function fetchProfile() {
      if (!user) {
        setProfile(null);
        setProfileError(null);
        setProfileLoading(false);
        return;
      }

      setProfileLoading(true);
      setProfileError(null);
      setProfile(null);

      const { data, error } = await supabase
        .from("profiles")
        .select("id, email, display_name, role")
        .eq("id", user.id)
        .maybeSingle();

      if (cancelled) return;

      if (error) {
        console.error("Error fetching profile:", error);
        setProfileError(error.message);
        setProfile(null);
      } else {
        setProfile(data as Profile | null);
      }

      setProfileLoading(false);
    }

    fetchProfile();

    return () => {
      cancelled = true;
    };
  }, [user]);

  // Sign out of Supabase Auth.
  async function signOut() {
    const { error } = await supabase.auth.signOut();

    if (error) {
      throw error;
    }
  }

  // Determine permissions based on the profile role.
  const isAdmin = profile?.role === "admin";

  const canManageContent =
    profile?.role === "admin" || profile?.role === "editor";

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,

        authLoading,
        profileLoading,
        profileError,

        isAdmin,
        canManageContent,

        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

// --------------------------------------------------
// 5. Custom hook for accessing authentication
// --------------------------------------------------

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuth must be used inside an AuthProvider");
  }

  return context;
}
