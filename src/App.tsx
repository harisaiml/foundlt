import { BrowserRouter, Routes, Route, Navigate, useLocation } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import Navbar from "@/components/layout/Navbar";
import Home from "@/pages/Home";
import CreateReport from "@/pages/CreateReport";
import ReportDetail from "@/pages/ReportDetail";
import Matches from "@/pages/Matches";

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
            <Route path="/create" element={<CreateReport />} />
            <Route path="/reports/:id" element={<ReportDetail />} />
            <Route path="/matches" element={<Matches />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>
      </motion.div>
    </AnimatePresence>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AnimatedRoutes />
    </BrowserRouter>
  );
}
