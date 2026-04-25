
// Mock users for login functionality
const users = [
  {
    id: 1,
    email: "traveler@freewings.com",
    password: "traveler123",
    name: "Mohammed Alami",
    role: "traveler",
    avatar: "https://i.pravatar.cc/150?img=3",
    joinedDate: "May 2023"
  },
  {
    id: 2,
    email: "professional@freewings.com",
    password: "professional123",
    name: "Ahmed Benali",
    role: "professional",
    avatar: "https://i.pravatar.cc/150?img=8",
    joinedDate: "January 2023"
  },
  {
    id: 3,
    email: "admin@freewings.com",
    password: "admin123",
    name: "Fatima Lahrichi",
    role: "admin",
    avatar: "https://i.pravatar.cc/150?img=5",
    joinedDate: "October 2022"
  }
];

// Mock authentication functions
export const loginUser = (email, password) => {
  return new Promise((resolve, reject) => {
    setTimeout(() => {
      const user = users.find(
        (u) => u.email === email && u.password === password
      );
      
      if (user) {
        // Clone the user object without the password
        const { password, ...userWithoutPassword } = user;
        resolve(userWithoutPassword);
      } else {
        reject(new Error("Invalid email or password"));
      }
    }, 800); // Simulate API delay
  });
};

export const logoutUser = () => {
  return new Promise((resolve) => {
    setTimeout(() => {
      resolve(true);
    }, 300);
  });
};

// Auth context utilities
export const getStoredUser = () => {
  const userString = localStorage.getItem("freewings_user");
  try {
    return userString ? JSON.parse(userString) : null;
  } catch (error) {
    console.error("Error parsing stored user:", error);
    return null;
  }
};

export const storeUser = (user) => {
  localStorage.setItem("freewings_user", JSON.stringify(user));
};

export const clearStoredUser = () => {
  localStorage.removeItem("freewings_user");
};

export const getUserDashboardPath = (role) => {
  switch (role) {
    case "admin":
      return "/admin/dashboard";
    case "professional":
      return "/professional/dashboard";
    default:
      return "/user/dashboard";
  }
};
