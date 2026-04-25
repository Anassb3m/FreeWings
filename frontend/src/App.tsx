
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";

import { AuthProvider } from "./context/AuthContext";
import Layout from "./components/layout/Layout";
import Home from "./pages/Home";
import Destinations from "./pages/Destinations";
import DestinationDetails from "./pages/DestinationDetails";
import Hotels from "./pages/Hotels";
import HotelDetails from "./pages/HotelDetails";
import Tours from "./pages/Tours";
import TourDetails from "./pages/TourDetails";
import Restaurants from "./pages/Restaurants";
import RestaurantDetails from "./pages/RestaurantDetails";
import Blogger from "./pages/Blogger";
import BlogDetails from "./pages/BlogDetails";
import Dashboard from "./pages/Dashboard";
import Login from "./pages/Login";
import Register from "./pages/Register";
import About from "./pages/About";
import Contact from "./pages/Contact";
import NotFound from "./pages/NotFound";

// Create a QueryClient for data fetching
const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <AuthProvider>
        <BrowserRouter>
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
            <Route path="/blogger" element={<Layout><Blogger /></Layout>} />
            <Route path="/blogs/:id" element={<Layout><BlogDetails /></Layout>} />
            <Route path="/about" element={<Layout><About /></Layout>} />
            <Route path="/contact" element={<Layout><Contact /></Layout>} />
            
            {/* Auth Routes */}
            <Route path="/auth/login" element={<Login />} />
            <Route path="/auth/register" element={<Register />} />
            
            {/* Traveler Dashboard Routes */}
            <Route path="/user/dashboard" element={<Layout><Dashboard /></Layout>} />
            <Route path="/user/favorites" element={<Layout><Dashboard /></Layout>} />
            <Route path="/user/reviews" element={<Layout><Dashboard /></Layout>} />
            <Route path="/user/edit-profile" element={<Layout><Dashboard /></Layout>} />
            
            {/* Professional Dashboard Routes */}
            <Route path="/professional/dashboard" element={<Layout><Dashboard /></Layout>} />
            <Route path="/professional/listings" element={<Layout><Dashboard /></Layout>} />
            <Route path="/professional/create-listing" element={<Layout><Dashboard /></Layout>} />
            <Route path="/professional/edit-listing/:id" element={<Layout><Dashboard /></Layout>} />
            <Route path="/professional/bookings" element={<Layout><Dashboard /></Layout>} />
            <Route path="/professional/booking/:id" element={<Layout><Dashboard /></Layout>} />
            <Route path="/professional/verification" element={<Layout><Dashboard /></Layout>} />
            <Route path="/professional/edit-profile" element={<Layout><Dashboard /></Layout>} />
            
            {/* Admin Dashboard Routes */}
            <Route path="/admin/dashboard" element={<Layout><Dashboard /></Layout>} />
            <Route path="/admin/users" element={<Layout><Dashboard /></Layout>} />
            <Route path="/admin/destinations" element={<Layout><Dashboard /></Layout>} />
            <Route path="/admin/hotels" element={<Layout><Dashboard /></Layout>} />
            <Route path="/admin/restaurants" element={<Layout><Dashboard /></Layout>} />
            <Route path="/admin/tours" element={<Layout><Dashboard /></Layout>} />
            <Route path="/admin/review-listing/:id" element={<Layout><Dashboard /></Layout>} />
            <Route path="/admin/all-reviews" element={<Layout><Dashboard /></Layout>} />
            <Route path="/admin/edit-profile" element={<Layout><Dashboard /></Layout>} />
            
            {/* 404 Route */}
            <Route path="*" element={<Layout><NotFound /></Layout>} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
