import React, { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import "./style.css";
import Dashboard, { Brand } from "./Dashboard.jsx";

async function request(path, { body, token, method = body ? "POST" : "GET" } = {}) {
  const response = await fetch(path, {
    method,
    cache: "no-store",
    credentials: "same-origin",
    headers: {
      ...(body ? { "Content-Type": "application/json" } : {}),
      ...(token ? { Authorization: "Bearer " + token } : {}),
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
  if (!response.ok) {
    const error = await response.json().catch(() => null);
    const detail = typeof error?.detail === "string" ? error.detail :
      Array.isArray(error?.detail) ? error.detail[0]?.msg : null;
    throw Object.assign(new Error(detail || "Request failed"), { status: response.status });
  }
  return response.status === 204 ? null : response.json();
}

function App() {
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [codeSent, setCodeSent] = useState(false);
  const [signedIn, setSignedIn] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    request("/api/admin/overview")
      .then(() => { if (active) setSignedIn(true); })
      .catch(failure => {
        if (!active) return;
        setSignedIn(false);
        if (![401, 403].includes(failure.status)) setError("Couldn’t check your session. Make sure the backend is running, then refresh.");
      });
    return () => { active = false; };
  }, []);

  async function submit(event) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    let issuedToken;
    try {
      if (!codeSent) {
        await request("/auth/login/token/", { body: { email: email.trim() } });
        setCodeSent(true);
      } else {
        const signedIn = await request("/auth/login/token-verify/", {
          body: { email: email.trim(), token: code.trim() },
        });
        issuedToken = signedIn?.access_token;
        if (!issuedToken) throw new Error("No access token");
        await request("/api/admin/session", { token: issuedToken, method: "POST" });
        await request("/api/admin/overview");
        setSignedIn(true);
        setCode("");
      }
    } catch (failure) {
      if (issuedToken) {
        await request("/auth/logout/", { token: issuedToken, method: "POST" }).catch(() => {});
        setCode("");
        setCodeSent(false);
        setError(failure.status === 403 ? "This account doesn’t have admin access." : "Couldn’t load the dashboard. Sign in again to retry.");
      } else {
        setError(codeSent ? "Couldn’t verify that code. Try again or request a new code." : "Couldn’t send a code. Check your email address and try again.");
      }
    } finally {
      setBusy(false);
    }
  }

  function reset() {
    setSignedIn(false);
    setCode("");
    setCodeSent(false);
  }

  async function signOut() {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      await request("/api/admin/session", { method: "DELETE" });
      reset();
    } catch (failure) {
      if (failure.status === 401) reset();
      else setError("Couldn’t sign out. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  if (signedIn === null) {
    return <main className="signin"><section role="status">Checking your session…</section></main>;
  }

  if (signedIn) {
    return <Dashboard request={request} onSignOut={signOut}
      onUnauthorized={() => { reset(); setError("Admin access expired or changed. Sign in again."); }}
      signOutBusy={busy} signOutError={error} />;
  }

  return (
    <div className="auth-wrap">
      <header className="login-header"><Brand/><span className="tag">Admin</span></header>
      <main className="signin">
        <section aria-labelledby="title">
          <p className="eyebrow">Staff access</p>
          <h1 id="title">Admin sign-in</h1>
          <p className="muted">{codeSent ? "Enter the code from your email." : "Use your Acolyte admin account to continue."}</p>
          {error && <p className="error" role="alert">{error}</p>}
          <form className="login-form" onSubmit={submit}>
            <label htmlFor="email">Email address</label>
            <input id="email" type="email" value={email} onChange={e => setEmail(e.target.value)} readOnly={codeSent} autoComplete="email" required />
            {codeSent && <><label htmlFor="code">Verification code</label><input id="code" value={code} onChange={e => setCode(e.target.value)} inputMode="numeric" autoComplete="one-time-code" required autoFocus /></>}
            <button type="submit" disabled={busy}>{busy ? "Please wait…" : codeSent ? "Sign in" : "Send sign-in code"}</button>
            {codeSent && <button type="button" className="secondary" disabled={busy} onClick={() => { setCodeSent(false); setCode(""); setError(""); }}>Start over</button>}
          </form>
        </section>
      </main>
    </div>
  );
}

createRoot(document.getElementById("root")).render(<App />);
