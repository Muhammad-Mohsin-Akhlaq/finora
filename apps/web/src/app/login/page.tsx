"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertCircle, CheckCircle2 } from "lucide-react";
import { apiFetch, clearToken, getToken, setToken } from "@/lib/api";

interface FieldErrors {
  fullName?: string;
  email?: string;
  identifier?: string;
  password?: string;
  cnic?: string;
}

export default function LoginPage() {
  const router = useRouter();
  const [alreadySignedIn, setAlreadySignedIn] = useState(false);
  const [mode, setMode] = useState<"LOGIN" | "REGISTER">("LOGIN");
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [cnic, setCnic] = useState("");
  const [isFiler, setIsFiler] = useState(true);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setAlreadySignedIn(Boolean(getToken()));
  }, []);

  const validate = (): boolean => {
    const errs: FieldErrors = {};
    if (mode === "LOGIN") {
      if (!identifier.trim()) errs.identifier = "Enter your email address or CNIC";
      if (password.length < 6) errs.password = "Password must be at least 6 characters";
    } else {
      if (fullName.trim().length < 2) errs.fullName = "Full name must be at least 2 characters";
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
        errs.email = "Enter a valid email address";
      }
      if (password.length < 6) errs.password = "Password must be at least 6 characters";
      if (cnic.trim() && !/^\d{5}-?\d{7}-?\d$/.test(cnic.trim())) {
        errs.cnic = "CNIC must be 13 digits (e.g. 42101-1234567-1)";
      }
    }
    setFieldErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleQuickDemo = async () => {
    setError("");
    setFieldErrors({});
    setLoading(true);
    try {
      const res = await apiFetch<{ token: string }>("/api/v1/auth/quick-demo", {
        method: "POST",
      });
      setToken(res.token);
      router.push("/portfolio");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Demo login failed");
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!validate()) return;

    setLoading(true);
    try {
      if (mode === "LOGIN") {
        const res = await apiFetch<{ token: string }>("/api/v1/auth/login", {
          method: "POST",
          body: JSON.stringify({ identifier: identifier.trim(), password }),
        });
        setToken(res.token);
      } else {
        const res = await apiFetch<{ token: string }>("/api/v1/auth/register", {
          method: "POST",
          body: JSON.stringify({
            fullName: fullName.trim(),
            email: email.trim(),
            password,
            cnic: cnic.trim() || undefined,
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

  if (alreadySignedIn) {
    return (
      <div className="mx-auto max-w-md py-12">
        <div className="rounded-2xl border border-emerald-500/30 bg-slate-900/80 p-6 text-center">
          <CheckCircle2 className="mx-auto h-8 w-8 text-emerald-400" />
          <h1 className="mt-3 text-xl font-bold text-white">You are already signed in</h1>
          <p className="mt-1 text-xs text-slate-400">
            Jump straight to your portfolio or sign out to switch accounts.
          </p>
          <div className="mt-5 flex gap-3">
            <Link
              href="/portfolio"
              className="flex-1 rounded-xl bg-emerald-500 py-2.5 text-sm font-bold text-slate-950 hover:bg-emerald-400"
            >
              Go to Portfolio
            </Link>
            <button
              onClick={() => {
                clearToken();
                setAlreadySignedIn(false);
              }}
              className="flex-1 rounded-xl border border-slate-700 py-2.5 text-sm font-semibold text-slate-200 hover:bg-slate-800"
            >
              Sign Out
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-md py-8">
      <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-6">
        <div className="flex rounded-xl bg-slate-950 p-1">
          <button
            type="button"
            onClick={() => {
              setMode("LOGIN");
              setError("");
              setFieldErrors({});
            }}
            className={`flex-1 rounded-lg py-2 text-xs font-semibold transition ${
              mode === "LOGIN" ? "bg-slate-800 text-white" : "text-slate-400"
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => {
              setMode("REGISTER");
              setError("");
              setFieldErrors({});
            }}
            className={`flex-1 rounded-lg py-2 text-xs font-semibold transition ${
              mode === "REGISTER" ? "bg-slate-800 text-white" : "text-slate-400"
            }`}
          >
            Create Account
          </button>
        </div>

        <h1 className="mt-5 text-2xl font-bold text-white">
          {mode === "LOGIN" ? "Welcome back" : "Create Investor Account"}
        </h1>
        <p className="mt-1 text-xs text-slate-400">
          {mode === "LOGIN"
            ? "Access your multi-asset portfolios across PSX & global markets."
            : "Starts cleanly at 0.00 PKR with strict private tenant isolation."}
        </p>

        <button
          type="button"
          onClick={handleQuickDemo}
          disabled={loading}
          className="mt-5 w-full rounded-xl border border-amber-500/40 bg-amber-500/10 py-2.5 text-sm font-semibold text-amber-300 transition hover:bg-amber-500/20 disabled:opacity-50"
        >
          1-Click Explore Demo Sandbox
        </button>

        <div className="my-5 flex items-center gap-3 text-xs text-slate-500">
          <div className="h-px flex-1 bg-slate-800" />
          OR
          <div className="h-px flex-1 bg-slate-800" />
        </div>

        <form onSubmit={handleSubmit} noValidate className="space-y-3">
          {mode === "REGISTER" && (
            <>
              <div>
                <input
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Full Name"
                  className="w-full rounded-xl border border-slate-800 bg-slate-950 px-3 py-2.5 text-sm text-white outline-none focus:border-emerald-500"
                />
                {fieldErrors.fullName && (
                  <p className="mt-1 text-xs text-rose-400">{fieldErrors.fullName}</p>
                )}
              </div>
              <div>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Email Address"
                  className="w-full rounded-xl border border-slate-800 bg-slate-950 px-3 py-2.5 text-sm text-white outline-none focus:border-emerald-500"
                />
                {fieldErrors.email && (
                  <p className="mt-1 text-xs text-rose-400">{fieldErrors.email}</p>
                )}
              </div>
              <div>
                <input
                  value={cnic}
                  onChange={(e) => setCnic(e.target.value)}
                  placeholder="CNIC (Optional, e.g. 42101-1234567-1)"
                  className="w-full rounded-xl border border-slate-800 bg-slate-950 px-3 py-2.5 text-sm text-white outline-none focus:border-emerald-500"
                />
                {fieldErrors.cnic && (
                  <p className="mt-1 text-xs text-rose-400">{fieldErrors.cnic}</p>
                )}
              </div>
            </>
          )}

          {mode === "LOGIN" && (
            <div>
              <input
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="Email or CNIC"
                className="w-full rounded-xl border border-slate-800 bg-slate-950 px-3 py-2.5 text-sm text-white outline-none focus:border-emerald-500"
              />
              {fieldErrors.identifier && (
                <p className="mt-1 text-xs text-rose-400">{fieldErrors.identifier}</p>
              )}
            </div>
          )}

          <div>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Password (min 6 characters)"
              className="w-full rounded-xl border border-slate-800 bg-slate-950 px-3 py-2.5 text-sm text-white outline-none focus:border-emerald-500"
            />
            {fieldErrors.password && (
              <p className="mt-1 text-xs text-rose-400">{fieldErrors.password}</p>
            )}
          </div>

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
            <div className="flex items-start gap-2 rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-300">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
              <span>{error}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-emerald-500 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-emerald-400 disabled:opacity-50"
          >
            {loading
              ? "Please wait..."
              : mode === "LOGIN"
                ? "Sign In"
                : "Create Account"}
          </button>
        </form>
      </div>
    </div>
  );
}
