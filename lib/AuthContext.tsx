"use client";

import React, { createContext, useContext, useState, useEffect } from "react";
import { useRouter, usePathname } from "next/navigation";
import { mockDb, User } from "./supabase";

interface AuthContextProps {
  user: User | null;
  loading: boolean;
  login: (phone: string, otp: string) => Promise<{ success: boolean; requiresRegister?: boolean; error?: string }>;
  register: (name: string, role: "farmer" | "officer" | "admin", district: string, crops: string[]) => Promise<boolean>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextProps | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [tempPhone, setTempPhone] = useState<string | null>(null);
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    // Initialize DB seed
    mockDb.initialize();

    const saved = localStorage.getItem("agri_current_user");
    if (saved) {
      try {
        setUser(JSON.parse(saved));
      } catch (e) {
        localStorage.removeItem("agri_current_user");
      }
    }
    setLoading(false);
  }, []);

  // Simple route guard check
  useEffect(() => {
    if (loading) return;

    const isPublic = pathname === "/" || pathname === "/login" || pathname.startsWith("/api/");
    if (!user && !isPublic) {
      router.push("/login");
    } else if (user) {
      // Direct roles to their corresponding directories if they try to access paths they shouldn't
      if (pathname.startsWith("/farmer") && user.role !== "farmer") {
        router.push(user.role === "officer" ? "/officer" : "/admin");
      } else if (pathname.startsWith("/officer") && user.role !== "officer") {
        router.push(user.role === "farmer" ? "/farmer" : "/admin");
      } else if (pathname.startsWith("/admin") && user.role !== "admin") {
        router.push(user.role === "farmer" ? "/farmer" : "/officer");
      }
    }
  }, [user, loading, pathname, router]);

  const login = async (phone: string, otp: string): Promise<{ success: boolean; requiresRegister?: boolean; error?: string }> => {
    if (otp !== "1234") {
      return { success: false, error: "ভুল ওটিপি কোড! আবার চেষ্টা করুন।" };
    }

    const existingUser = await mockDb.getUserByPhone(phone);
    if (!existingUser) {
      // Need registration
      setTempPhone(phone);
      return { success: true, requiresRegister: true };
    }

    setUser(existingUser);
    localStorage.setItem("agri_current_user", JSON.stringify(existingUser));

    // Redirect to correct dashboard
    if (existingUser.role === "farmer") router.push("/farmer");
    else if (existingUser.role === "officer") router.push("/officer");
    else if (existingUser.role === "admin") router.push("/admin");

    return { success: true };
  };

  const register = async (
    name: string,
    role: "farmer" | "officer" | "admin",
    district: string,
    crops: string[]
  ): Promise<boolean> => {
    if (!tempPhone) return false;

    const newUser = await mockDb.createUser({
      phone: tempPhone,
      name,
      role,
      district,
      crop_types: crops,
      avatar_url: `https://images.unsplash.com/photo-${role === "officer" ? "1573496359142-b8d87734a5a2" : "1542838132-92c53300491e"}?w=150`,
    });

    setUser(newUser);
    localStorage.setItem("agri_current_user", JSON.stringify(newUser));
    setTempPhone(null);

    if (role === "farmer") router.push("/farmer");
    else if (role === "officer") router.push("/officer");
    else if (role === "admin") router.push("/admin");

    return true;
  };

  const logout = () => {
    setUser(null);
    localStorage.removeItem("agri_current_user");
    router.push("/login");
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
};
