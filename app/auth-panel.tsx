"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, LogOut, ShieldCheck } from "lucide-react";
import { SignIn, useClerk, useUser } from "@clerk/nextjs";

export function AuthPanel() {
  if (!process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY) return <p>Account access is unavailable on this deployment. You can still run a local analysis.</p>;
  return <Account/>;
}

function Account() {
  const [timeout, setTimeoutReached] = useState(false);
  useEffect(() => {
    const timer = window.setTimeout(() => setTimeoutReached(true), 12000);
    return () => clearTimeout(timer);
  }, []);
  const { isLoaded, isSignedIn, user } = useUser();
  const { signOut } = useClerk();

  if (!isLoaded) {
    if (timeout) return <div role="alert">Clerk could not connect. Check your network or browser filters. Copy your draft before reloading.<button className="link block" onClick={() => location.reload()}>Reload and retry</button></div>;
    return <div className="auth-panel"><div className="auth-icon"><ShieldCheck size={21}/></div><h3>Loading account…</h3></div>;
  }

  if (isSignedIn) {
    return <div className="auth-panel">
      <div className="auth-icon success"><CheckCircle2 size={21}/></div>
      <h3>You are signed in</h3>
      <p className="fine-print">{user.primaryEmailAddress?.emailAddress ?? user.fullName ?? "Clerk account"}</p>
      <button className="secondary w-full" onClick={() => signOut()}><LogOut size={17}/>Sign out</button>
    </div>;
  }

  return <div className="auth-panel clerk-auth"><SignIn routing="hash" withSignUp fallbackRedirectUrl="/" appearance={{ elements: { rootBox: "w-full", card: "clerk-card" } }}/></div>;
}
