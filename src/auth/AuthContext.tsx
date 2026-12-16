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
// 2. Define AuthContext
// --------------------------------------------------

interface AuthContextType {
  user: User | null;
  profile: Profile | null;

  authLoading: boolean;
  profileLoading: boolean;
  profileError: string | null;

  isAdmin: boolean;
  canManageContent: boolean;

  refreshProfile: () => Promise<void>;
  updateDisplayName: (displayName: string) => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

// --------------------------------------------------
// 3. AuthProvider
// --------------------------------------------------

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [authLoading, setAuthLoading] = useState(true);

  const [profile, setProfile] = useState<Profile | null>(null);
  const [profileLoading, setProfileLoading] = useState(false);
  const [profileError, setProfileError] = useState<string | null>(null);

  const user = session?.user ?? null;

  // Listen for authentication changes.
  useEffect(() => {
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, newSession) => {
      setSession(newSession);
      setAuthLoading(false);
    });

    return () => subscription.unsubscribe();
  }, []);

  // Fetch the current user's profile.
  async function refreshProfile() {
    if (!user) {
      setProfile(null);
      setProfileError(null);
      return;
    }

    setProfileLoading(true);
    setProfileError(null);

    const { data, error } = await supabase
      .from("profiles")
      .select("id, email, display_name, role")
      .eq("id", user.id)
      .maybeSingle();

    if (error) {
      console.error("Error fetching profile:", error);
      setProfileError(error.message);
      setProfile(null);
    } else {
      setProfile(data as Profile | null);
    }

    setProfileLoading(false);
  }

  // Fetch profile whenever the authenticated user changes.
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

    void fetchProfile();

    return () => {
      cancelled = true;
    };
  }, [user]);

  // Update the current user's display name.
  async function updateDisplayName(displayName: string) {
    if (!user) {
      throw new Error("You must be signed in to update your profile.");
    }

    const cleanedName = displayName.trim();

    if (!cleanedName) {
      throw new Error("Please enter a display name.");
    }

    const { data, error } = await supabase
      .from("profiles")
      .update({ display_name: cleanedName })
      .eq("id", user.id)
      .select("id, email, display_name, role")
      .single();

    if (error) {
      throw error;
    }

    setProfile(data as Profile);
  }

  // Sign out.
  async function signOut() {
    const { error } = await supabase.auth.signOut();

    if (error) {
      throw error;
    }
  }

  // Permissions.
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

        refreshProfile,
        updateDisplayName,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

// --------------------------------------------------
// 4. Custom hook
// --------------------------------------------------

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuth must be used inside an AuthProvider");
  }

  return context;
}
