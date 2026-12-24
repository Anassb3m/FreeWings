import { lazy, Suspense } from "react";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster as Sonner } from "@/components/ui/sonner";

import { AuthProvider } from "./context/AuthContext";
import { LocaleCurrencyProvider } from "./context/LocaleCurrencyContext";
import { GuideProvider } from "./context/GuideContext";
import { GuideToggle } from "./components/guide/GuideToggle";
import Layout from "./components/layout/Layout";
import ErrorBoundary from "./components/ErrorBoundary";
import ProtectedRoute from "./components/ProtectedRoute";
import PageLoader from "./components/common/PageLoader";

// Lazy load components for better performance
const Home = lazy(() => import("./pages/Home").then(m => ({ default: m.default })));
const Destinations = lazy(() => import("./pages/Destinations").then(m => ({ default: m.default })));
const DestinationDetails = lazy(() => import("./pages/DestinationDetails").then(m => ({ default: m.default })));
const Hotels = lazy(() => import("./pages/Hotels").then(m => ({ default: m.default })));
const HotelDetails = lazy(() => import("./pages/HotelDetails").then(m => ({ default: m.default })));
const Tours = lazy(() => import("./pages/Tours").then(m => ({ default: m.default })));
const TourDetails = lazy(() => import("./pages/TourDetails").then(m => ({ default: m.default })));
const Activities = lazy(() => import("./pages/Activities").then(m => ({ default: m.default })));
const ActivityDetails = lazy(() => import("./pages/ActivityDetails").then(m => ({ default: m.default })));
const Restaurants = lazy(() => import("./pages/Restaurants").then(m => ({ default: m.default })));
const RestaurantDetails = lazy(() => import("./pages/RestaurantDetails").then(m => ({ default: m.default })));
const Blogger = lazy(() => import("./pages/Blogger").then(m => ({ default: m.default })));
const BlogDetails = lazy(() => import("./pages/BlogDetails").then(m => ({ default: m.default })));
const Dashboard = lazy(() => import("./pages/Dashboard").then(m => ({ default: m.default })));
const Login = lazy(() => import("./pages/Login").then(m => ({ default: m.default })));
const Register = lazy(() => import("./pages/Register").then(m => ({ default: m.default })));
const About = lazy(() => import("./pages/About").then(m => ({ default: m.default })));
const Contact = lazy(() => import("./pages/Contact").then(m => ({ default: m.default })));
const Search = lazy(() => import("./pages/Search").then(m => ({ default: m.default })));
const PrivacyPolicy = lazy(() => import("./pages/PrivacyPolicy").then(m => ({ default: m.default })));
const BookingConditions = lazy(() => import("./pages/BookingConditions").then(m => ({ default: m.default })));
const CmiPaymentReturn = lazy(() => import("./pages/CmiPaymentReturn").then(m => ({ default: m.default })));
const NotFound = lazy(() => import("./pages/NotFound").then(m => ({ default: m.default })));

// Create a QueryClient for data fetching
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 5 * 60 * 1000, // 5 minutes
      retry: 1,
    },
  },
});

const travelerDashboard = (
  <ProtectedRoute allowedRoles={['traveler', 'admin']}>
    <Layout><Dashboard /></Layout>
  </ProtectedRoute>
);

const professionalDashboard = (
  <ProtectedRoute allowedRoles={['professional', 'admin']}>
    <Layout><Dashboard /></Layout>
  </ProtectedRoute>
);

const adminDashboard = (
  <ProtectedRoute allowedRoles={['admin']}>
    <Layout><Dashboard /></Layout>
  </ProtectedRoute>
);

const App = () => (
  <ErrorBoundary>
    <QueryClientProvider client={queryClient}>
      <Sonner />
      <LocaleCurrencyProvider>
        <AuthProvider>
          <GuideProvider>
            <GuideToggle />
            <BrowserRouter>
              <Suspense fallback={<PageLoader />}>
                <Routes>
                {/* Public Routes */}
                <Route path="/" element={<Layout><Home /></Layout>} />
                <Route path="/destinations" element={<Layout><Destinations /></Layout>} />
                <Route path="/destinations/:id" element={<Layout><DestinationDetails /></Layout>} />
                <Route path="/hotels" element={<Layout><Hotels /></Layout>} />
                <Route path="/hotels/:id" element={<Layout><HotelDetails /></Layout>} />
                <Route path="/restaurants" element={<Layout><Restaurants /></Layout>} />
                <Route path="/restaurants/:id" element={<Layout><RestaurantDetails /></Layout>} />
                <Route path="/tours" element={<Layout><Tours /></Layout>} />
                <Route path="/tours/:id" element={<Layout><TourDetails /></Layout>} />
                <Route path="/activities" element={<Layout><Activities /></Layout>} />
                <Route path="/activities/:id" element={<Layout><ActivityDetails /></Layout>} />
                <Route path="/journal" element={<Layout><Blogger /></Layout>} />
                <Route path="/blogs" element={<Layout><Blogger /></Layout>} />
                <Route path="/blogger" element={<Layout><Blogger /></Layout>} />
                <Route path="/blogs/:id" element={<Layout><BlogDetails /></Layout>} />
                <Route path="/about" element={<Layout><About /></Layout>} />
                <Route path="/contact" element={<Layout><Contact /></Layout>} />
                <Route path="/search" element={<Layout><Search /></Layout>} />
                <Route path="/privacy-policy" element={<Layout><PrivacyPolicy /></Layout>} />
                <Route path="/booking-conditions" element={<Layout><BookingConditions /></Layout>} />
                <Route path="/payment/cmi/success" element={<Layout><CmiPaymentReturn /></Layout>} />
                <Route path="/payment/cmi/failure" element={<Layout><CmiPaymentReturn /></Layout>} />
                
                {/* Auth Routes */}
                <Route path="/login" element={<Login />} />
                <Route path="/signup" element={<Register />} />
                <Route path="/register" element={<Register />} />
                <Route path="/auth/login" element={<Login />} />
                <Route path="/auth/register" element={<Register />} />
                
                {/* Traveler Dashboard Routes */}
                <Route path="/dashboard" element={travelerDashboard} />
                <Route path="/dashboard/traveler/*" element={travelerDashboard} />
                <Route path="/user/*" element={travelerDashboard} />
                
                {/* Professional Dashboard Routes */}
                <Route path="/dashboard/pro/*" element={professionalDashboard} />
                <Route path="/dashboard/professional/*" element={professionalDashboard} />
                <Route path="/professional/*" element={professionalDashboard} />
                
                {/* Admin Dashboard Routes */}
                <Route path="/dashboard/admin/*" element={adminDashboard} />
                <Route path="/admin/*" element={adminDashboard} />
                
                {/* 404 Route */}
                <Route path="*" element={<Layout><NotFound /></Layout>} />
                </Routes>
              </Suspense>
            </BrowserRouter>
          </GuideProvider>
        </AuthProvider>
      </LocaleCurrencyProvider>
    </QueryClientProvider>
  </ErrorBoundary>
);

export default App;
