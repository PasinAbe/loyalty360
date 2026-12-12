import { useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { useAuth, homeFor } from "../auth/AuthContext.jsx";
import { Card, Field, Button, Banner } from "../components/ui.jsx";
import { USE_MOCK } from "../api/client.js";

export default function Login() {
  const { user, login } = useAuth();
  const nav = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  if (user) return <Navigate to={homeFor(user.role)} replace />;

  async function submit(e) {
    e.preventDefault();
    setBusy(true); setErr("");
    try { const u = await login(email.trim(), password); nav(homeFor(u.role), { replace: true }); }
    catch (ex) { setErr(ex.message); }
    finally { setBusy(false); }
  }

  return (
    <div className="center">
      <div className="login">
        <Card title="Loyalty360 sign in">
          <form onSubmit={submit}>
            <Field label="Email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoFocus />
            <Field label="Password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
            <Banner kind="error">{err}</Banner>
            <div style={{ marginTop: ".8rem" }}><Button block disabled={busy}>{busy ? "Signing in..." : "Sign in"}</Button></div>
          </form>
          {USE_MOCK && <Banner kind="info">Mock mode. Try cashier@abc.lk / password, owner@abc.lk, admin@loyalty360.lk, customer@demo.lk</Banner>}
        </Card>
      </div>
    </div>
  );
}
