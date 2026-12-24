import { createContext, useState, useEffect, useContext, ReactNode } from "react";
import { toast } from "sonner";
import apiService from "../services/api";
import { User, AuthContextType, RegisterPayload } from "../types";

const AuthContext = createContext<AuthContextType | null>(null);

interface AuthProviderProps {
  children: ReactNode;
}

export const AuthProvider = ({ children }: AuthProviderProps) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  // Check for stored user on mount
  useEffect(() => {
    const fetchUser = async () => {
      const token = localStorage.getItem('freewings_token');
      if (token) {
        try {
          const userData = await apiService.getCurrentUser();
          setUser(userData);
        } catch (error) {
          console.error("Failed to fetch user:", error);
          localStorage.removeItem('freewings_token');
        }
      }
      setLoading(false);
    };
    
    fetchUser();
  }, []);

  const login = async (email: string, password: string): Promise<User> => {
    try {
      setLoading(true);
      const { user: userData, token } = await apiService.login(email, password);
      
      if (token) {
        localStorage.setItem('freewings_token', token);
      }

      setUser(userData);
      
      const roleMessage: Record<string, string> = {
        traveler: "Welcome back, traveler! Explore and plan your next adventure.",
        professional: "Welcome back! Manage your listings and bookings in your professional dashboard.",
        admin: "Welcome, admin! Access your control panel to manage the platform."
      };
      
      toast.success(`Welcome back, ${userData.name}! ${roleMessage[userData.role] || ""}`);
      return userData;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : "Login failed";
      toast.error(errorMessage);
      throw error;
    } finally {
      setLoading(false);
    }
  };

  const register = async (userData: RegisterPayload): Promise<User> => {
    try {
      setLoading(true);
      const { user: newUser, token } = await apiService.register(userData);
      
      if (token) {
        localStorage.setItem('freewings_token', token);
      }

      setUser(newUser);
      toast.success(`Account created successfully! Welcome, ${newUser.name}.`);
      return newUser;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : "Registration failed";
      toast.error(errorMessage);
      throw error;
    } finally {
      setLoading(false);
    }
  };

  const logout = async (): Promise<void> => {
    try {
      setLoading(true);
      await apiService.logout();
    } catch (error) {
      console.error(error);
    } finally {
      setUser(null);
      localStorage.removeItem("freewings_token");
      toast.success("Logged out successfully");
      setLoading(false);
    }
  };

  // Get the appropriate dashboard path based on user role
  const getDashboardPath = (): string => {
    if (!user) return "/auth/login";
    switch (user.role) {
      case "admin":
        return "/admin";
      case "professional":
        return "/professional";
      default:
        return "/user";
    }
  };

  const value: AuthContextType = {
    user,
    isAuthenticated: !!user,
    userRole: user?.role || "guest",
    loading,
    login,
    register,
    logout,
    getDashboardPath
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (context === null) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
};

export default AuthContext;
