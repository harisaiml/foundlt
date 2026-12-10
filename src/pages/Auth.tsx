import { useState, type FormEvent } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { AlertTriangle, KeyRound, Mail, UserRound } from "lucide-react";
import { signIn, signUp } from "@/services/auth";
import { Button } from "@/components/ui/Button";

export default function Auth() {
  const location = useLocation();
  const navigate = useNavigate();
  const register = location.pathname === "/register";
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setMessage(null);
    if (register && !name.trim()) {
      setError("Enter your name to create an account.");
      return;
    }
    setLoading(true);
    try {
      if (register) {
        const result = await signUp(name, email, password);
        if (result.session) {
          navigate("/", { replace: true });
        } else {
          setMessage("Check your email to confirm your account, then sign in.");
        }
      } else {
        await signIn(email, password);
        const returnTo = (location.state as { from?: { pathname?: string; search?: string } } | null)?.from;
        const destination = returnTo ? `${returnTo.pathname ?? "/"}${returnTo.search ?? ""}` : "/";
        navigate(destination, { replace: true });
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Authentication failed. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-md px-4 py-12">
      <motion.section initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="card p-6 sm:p-8">
        <div className="mb-6 flex h-12 w-12 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
          {register ? <UserRound className="h-6 w-6" /> : <KeyRound className="h-6 w-6" />}
        </div>
        <h1 className="text-2xl font-bold text-slate-900">{register ? "Create your account" : "Welcome back"}</h1>
        <p className="mt-2 text-sm text-slate-500">
          {register ? "Create an account to publish and manage your reports." : "Sign in to publish and manage your reports."}
        </p>

        {error && <Feedback tone="error">{error}</Feedback>}
        {message && <Feedback tone="success">{message}</Feedback>}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          {register && (
            <label className="label">
              Your name
              <input className="input mt-1.5" autoComplete="name" value={name} onChange={(event) => setName(event.target.value)} required maxLength={100} />
            </label>
          )}
          <label className="label">
            Email
            <span className="relative mt-1.5 block">
              <Mail className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input className="input pl-9" type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} required maxLength={254} />
            </span>
          </label>
          <label className="label">
            Password
            <span className="relative mt-1.5 block">
              <KeyRound className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input className="input pl-9" type="password" autoComplete={register ? "new-password" : "current-password"} value={password} onChange={(event) => setPassword(event.target.value)} required minLength={8} />
            </span>
          </label>
          {!register && <div className="text-right"><Link className="text-sm font-medium text-brand-700 hover:underline" to="/forgot-password">Forgot password?</Link></div>}
          <Button type="submit" className="w-full" loading={loading}>{register ? "Create account" : "Sign in"}</Button>
        </form>

        <p className="mt-6 text-center text-sm text-slate-500">
          {register ? "Already have an account? " : "New to FoundIt? "}
          <Link className="font-semibold text-brand-700 hover:underline" to={register ? "/login" : "/register"}>{register ? "Sign in" : "Create an account"}</Link>
        </p>
      </motion.section>
    </div>
  );
}

function Feedback({ children, tone }: { children: string; tone: "error" | "success" }) {
  return (
    <div role={tone === "error" ? "alert" : "status"} className={`mt-5 flex items-start gap-2 rounded-lg border p-3 text-sm ${tone === "error" ? "border-lost-200 bg-lost-50 text-lost-700" : "border-found-200 bg-found-50 text-found-700"}`}>
      {tone === "error" && <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />}
      <span>{children}</span>
    </div>
  );
}
