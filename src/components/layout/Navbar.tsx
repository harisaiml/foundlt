import { Link, useLocation, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { useState } from "react";
import { Search, LayoutDashboard, PlusCircle, Mail, UserRound, Inbox } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { signOut } from "@/services/auth";

const navItems = [
  { href: "/", label: "Home", icon: LayoutDashboard },
  { href: "/create", label: "Report item", icon: PlusCircle },
  { href: "/matches", label: "Possible matches", icon: Mail },
];

export default function Navbar() {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, loading } = useAuth();
  const [authError, setAuthError] = useState<string | null>(null);
  const visibleNavItems = user
    ? [...navItems, { href: "/dashboard", label: "My reports", icon: UserRound }, { href: "/requests", label: "Requests", icon: Inbox }]
    : navItems;

  async function handleSignOut() {
    setAuthError(null);
    try {
      await signOut();
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : "Could not sign out. Please try again.");
    }
  }

  return (
    <motion.nav
      initial={{ opacity: 0, y: -10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur supports-[backdrop-blur]:bg-white/80"
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex h-16 items-center justify-between">
          <Link to="/" className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-600 text-white font-bold text-lg">
              F
            </div>
            <span className="font-bold text-xl tracking-tight">FoundIt</span>
          </Link>

          <div className="hidden md:flex items-center gap-1">
            {visibleNavItems.map((item) => {
              const Icon = item.icon;
              const isActive = location.pathname === item.href;
              return (
                <Link
                  key={item.href}
                  to={item.href}
                  className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                    isActive
                      ? "bg-brand-50 text-brand-600"
                      : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {item.label}
                </Link>
              );
            })}
          </div>

          <div className="flex items-center gap-3">
            <button onClick={() => navigate("/?focus=search")} className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm font-medium text-slate-600 hover:bg-slate-100">
              <Search className="h-4 w-4" /> Search
            </button>
            {!loading && (user ? (
              <div className="flex items-center gap-3">
                <span className="hidden lg:block max-w-40 truncate text-xs text-slate-500">{user.email}</span>
                <button type="button" onClick={() => void handleSignOut()} className="rounded-lg px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100">Sign out</button>
                <Link to="/create" className="flex items-center gap-2 rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-brand-700">
                  <PlusCircle className="h-4 w-4" /> Report item
                </Link>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <Link to="/login" className="rounded-lg px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100">Sign in</Link>
                <Link to="/register" className="flex items-center gap-2 rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-brand-700">
                  <PlusCircle className="h-4 w-4" /> Create account
                </Link>
              </div>
            ))}
          </div>
        </div>
        {authError && <p role="alert" className="pb-2 text-right text-xs text-lost-700">{authError}</p>}
      </div>
    </motion.nav>
  );
}
