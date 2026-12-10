import { BrowserRouter, Routes, Route, Navigate, useLocation } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import Navbar from "@/components/layout/Navbar";
import Home from "@/pages/Home";
import CreateReport from "@/pages/CreateReport";
import ReportDetail from "@/pages/ReportDetail";
import Matches from "@/pages/Matches";
import Auth from "@/pages/Auth";
import PasswordReset from "@/pages/PasswordReset";
import EditReport from "@/pages/EditReport";
import Dashboard from "@/pages/Dashboard";
import ClaimInbox from "@/pages/ClaimInbox";
import RequireAuth from "@/components/auth/RequireAuth";
import { AuthProvider } from "@/contexts/AuthContext";

const pageVariants = {
  initial: { opacity: 0, y: 10 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -10 },
};

function AnimatedRoutes() {
  const location = useLocation();

  return (
    <AnimatePresence mode="wait">
      <motion.div
        key={location.key}
        initial="initial"
        animate="animate"
        exit="exit"
        variants={pageVariants}
        transition={{ duration: 0.3 }}
        className="min-h-screen bg-white"
      >
        <Navbar />
        <main className="pt-4">
          <Routes location={location}>
            <Route path="/" element={<Home />} />
            <Route path="/login" element={<Auth />} />
            <Route path="/register" element={<Auth />} />
            <Route path="/forgot-password" element={<PasswordReset />} />
            <Route path="/reset-password" element={<PasswordReset />} />
            <Route element={<RequireAuth />}>
              <Route path="/dashboard" element={<Dashboard />} />
              <Route path="/requests" element={<ClaimInbox />} />
              <Route path="/create" element={<CreateReport />} />
              <Route path="/reports/:id/edit" element={<EditReport />} />
            </Route>
            <Route path="/reports/:id" element={<ReportDetail />} />
            <Route element={<RequireAuth />}>
              <Route path="/matches" element={<Matches />} />
            </Route>
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>
      </motion.div>
    </AnimatePresence>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <AnimatedRoutes />
      </BrowserRouter>
    </AuthProvider>
  );
}
