import { useState, type FormEvent } from "react";
import { Link, useLocation } from "react-router-dom";
import { requestPasswordReset, updatePassword } from "@/services/auth";
import { Button } from "@/components/ui/Button";

export default function PasswordReset() {
  const location = useLocation();
  const setNewPassword = location.pathname === "/reset-password";
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError(null);
    setMessage(null);
    try {
      if (setNewPassword) {
        await updatePassword(password);
        setMessage("Your password has been updated. You can sign in now.");
      } else {
        await requestPasswordReset(email);
        setMessage("If an account exists for that email, a password reset link is on its way.");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Password reset failed. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-md px-4 py-12">
      <section className="card p-6 sm:p-8">
        <h1 className="text-2xl font-bold text-slate-900">{setNewPassword ? "Choose a new password" : "Reset your password"}</h1>
        <p className="mt-2 text-sm text-slate-500">{setNewPassword ? "Enter a new password for your FoundIt account." : "We’ll email you a secure link to reset your password."}</p>
        {error && <p role="alert" className="mt-5 rounded-lg border border-lost-200 bg-lost-50 p-3 text-sm text-lost-700">{error}</p>}
        {message && <p role="status" className="mt-5 rounded-lg border border-found-200 bg-found-50 p-3 text-sm text-found-700">{message}</p>}
        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          {setNewPassword ? (
            <label className="label">New password<input className="input mt-1.5" type="password" autoComplete="new-password" value={password} onChange={(event) => setPassword(event.target.value)} required minLength={8} /></label>
          ) : (
            <label className="label">Email<input className="input mt-1.5" type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} required maxLength={254} /></label>
          )}
          <Button type="submit" className="w-full" loading={loading}>{setNewPassword ? "Update password" : "Send reset link"}</Button>
        </form>
        <p className="mt-6 text-center text-sm"><Link className="font-medium text-brand-700 hover:underline" to="/login">Back to sign in</Link></p>
      </section>
    </div>
  );
}
