
import { createContext, useState, useEffect, useContext } from "react";
import { toast } from "sonner";
import { 
  loginUser, 
  logoutUser, 
  getStoredUser, 
  storeUser, 
  clearStoredUser,
  getUserDashboardPath
} from "../utils/authUtils";

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // Check for stored user on mount
  useEffect(() => {
    const storedUser = getStoredUser();
    if (storedUser) {
      setUser(storedUser);
    }
    setLoading(false);
  }, []);

  const login = async (email, password) => {
    try {
      setLoading(true);
      const userData = await loginUser(email, password);
      setUser(userData);
      storeUser(userData);
      
      // Display role-specific welcome message
      const roleMessage = {
        traveler: "Welcome back, traveler! Explore and plan your next adventure.",
        professional: "Welcome back! Manage your listings and bookings in your professional dashboard.",
        admin: "Welcome, admin! Access your control panel to manage the platform."
      };
      
      toast.success(`Welcome back, ${userData.name}! ${roleMessage[userData.role] || ""}`);
      return userData;
    } catch (error) {
      toast.error(error.message || "Login failed");
      throw error;
    } finally {
      setLoading(false);
    }
  };

  const logout = async () => {
    try {
      setLoading(true);
      await logoutUser();
      setUser(null);
      clearStoredUser();
      toast.success("Logged out successfully");
    } catch (error) {
      toast.error("Error logging out");
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  // Get the appropriate dashboard path based on user role
  const getDashboardPath = () => {
    if (!user) return "/auth/login";
    return getUserDashboardPath(user.role);
  };

  const value = {
    user,
    isAuthenticated: !!user,
    userRole: user?.role || "guest",
    loading,
    login,
    logout,
    getDashboardPath
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === null) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
};

export default AuthContext;
