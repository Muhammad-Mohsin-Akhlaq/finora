"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { apiFetch, setToken } from "@/lib/api";

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<"LOGIN" | "REGISTER">("LOGIN");
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [cnic, setCnic] = useState("");
  const [isFiler, setIsFiler] = useState(true);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleQuickDemo = async () => {
    setError("");
    setLoading(true);
    try {
      const res = await apiFetch<{ token: string }>("/api/v1/auth/quick-demo", {
        method: "POST",
      });
      setToken(res.token);
      router.push("/portfolio");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Demo login failed (ensure API & DB are running)");
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      if (mode === "LOGIN") {
        const res = await apiFetch<{ token: string }>("/api/v1/auth/login", {
          method: "POST",
          body: JSON.stringify({ identifier, password }),
        });
        setToken(res.token);
      } else {
        const res = await apiFetch<{ token: string }>("/api/v1/auth/register", {
          method: "POST",
          body: JSON.stringify({
            fullName,
            email,
            password,
            cnic: cnic || undefined,
            isFiler,
          }),
        });
        setToken(res.token);
      }
      router.push("/portfolio");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Authentication failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-md py-8">
      <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-6">
        <h1 className="text-2xl font-bold text-white">
          {mode === "LOGIN" ? "Sign in to Finora" : "Create Investor Account"}
        </h1>
        <p className="mt-1 text-xs text-slate-400">
          {mode === "LOGIN"
            ? "Access your multi-asset portfolios across PSX & global markets."
            : "Starts cleanly at 0.00 PKR with strict private tenant isolation."}
        </p>

        <button
          onClick={handleQuickDemo}
          disabled={loading}
          className="mt-5 w-full rounded-xl border border-amber-500/40 bg-amber-500/10 py-2.5 text-sm font-semibold text-amber-300 transition hover:bg-amber-500/20"
        >
          1-Click Explore Demo Sandbox
        </button>

        <div className="my-5 flex items-center gap-3 text-xs text-slate-500">
          <div className="h-px flex-1 bg-slate-800" />
          OR
          <div className="h-px flex-1 bg-slate-800" />
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          {mode === "REGISTER" && (
            <>
              <input
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Full Name"
                className="w-full rounded-xl border border-slate-800 bg-slate-950 px-3 py-2.5 text-sm text-white"
              />
              <input
                required
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Email Address"
                className="w-full rounded-xl border border-slate-800 bg-slate-950 px-3 py-2.5 text-sm text-white"
              />
              <input
                value={cnic}
                onChange={(e) => setCnic(e.target.value)}
                placeholder="CNIC (Optional, for PK tax)"
                className="w-full rounded-xl border border-slate-800 bg-slate-950 px-3 py-2.5 text-sm text-white"
              />
            </>
          )}

          {mode === "LOGIN" && (
            <input
              required
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              placeholder="Email or CNIC"
              className="w-full rounded-xl border border-slate-800 bg-slate-950 px-3 py-2.5 text-sm text-white"
            />
          )}

          <input
            required
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Password"
            className="w-full rounded-xl border border-slate-800 bg-slate-950 px-3 py-2.5 text-sm text-white"
          />

          {mode === "REGISTER" && (
            <label className="flex items-center gap-2 text-xs text-slate-300">
              <input
                type="checkbox"
                checked={isFiler}
                onChange={(e) => setIsFiler(e.target.checked)}
                className="accent-emerald-500"
              />
              Active FBR Tax Filer (15% WHT vs 30% Non-Filer)
            </label>
          )}

          {error && (
            <div className="rounded-lg bg-rose-500/10 p-2.5 text-xs text-rose-400">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-emerald-500 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-emerald-400"
          >
            {mode === "LOGIN" ? "Sign In" : "Create Account"}
          </button>
        </form>

        <button
          onClick={() => setMode(mode === "LOGIN" ? "REGISTER" : "LOGIN")}
          className="mt-4 w-full text-center text-xs text-slate-400 hover:text-white"
        >
          {mode === "LOGIN"
            ? "Need an account? Register here"
            : "Already registered? Sign in"}
        </button>
      </div>
    </div>
  );
}
