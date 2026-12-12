import { useEffect, useRef, useState } from "react";
import { useApi, useAuth } from "../../auth/AuthContext.jsx";
import { Card, Field, Button, Banner, Table, Badge, Loading, rs, useAsync } from "../../components/ui.jsx";

const newRequestId = () => (crypto.randomUUID ? crypto.randomUUID() : String(Date.now()) + Math.random());

export default function POS() {
  const api = useApi();
  const { user } = useAuth();
  const [q, setQ] = useState("");
  const [customers, setCustomers] = useState([]);
  const [searching, setSearching] = useState(false);
  const [selected, setSelected] = useState(null);
  const [showNew, setShowNew] = useState(false);
  const { data: me } = useAsync(() => api.me(), [user?.email]);

  // Debounced search. Empty query lists recent/all customers of this business.
  useEffect(() => {
    let live = true;
    setSearching(true);
    const t = setTimeout(() => {
      api.searchCustomers(q).then((r) => live && setCustomers(r)).finally(() => live && setSearching(false));
    }, 250);
    return () => { live = false; clearTimeout(t); };
  }, [q, api]);

  const rules = me?.business?.rules;
  const ruleOff = rules?.active === false; // owner switched the loyalty rule off

  function onCustomerCreated(c) {
    setShowNew(false); setSelected(c); setCustomers((l) => [c, ...l]);
  }
  function onBalance(customerId, balance) {
    setSelected((s) => (s && s.id === customerId ? { ...s, points: balance } : s));
    setCustomers((l) => l.map((c) => (c.id === customerId ? { ...c, points: balance } : c)));
  }

  return (
    <>
      <h2>Cashier POS {me?.business && <Badge>{me.business.name}</Badge>}</h2>
      {ruleOff && <Banner kind="error">The loyalty rule is switched off. Purchases will not earn points until the owner turns it on.</Banner>}
      {rules && !ruleOff && <Banner kind="info">Rule: {rules.pointsPerUnit} point(s) per {rs(rules.purchaseUnit)}</Banner>}
      <div className="grid g2">
        <Card title="1. Find customer">
          <Field label="Search by name or phone" value={q} onChange={(e) => setQ(e.target.value)} placeholder="e.g. Nimal or +9477..." />
          <div style={{ margin: ".8rem 0" }}>
            {searching ? <Loading text="Searching..." /> : (
              <Table
                rows={customers}
                selectedId={selected?.id}
                onRowClick={(c) => { setSelected(c); setShowNew(false); }}
                empty="No customers found. Add a new one."
                columns={[
                  { key: "name", label: "Name" },
                  { key: "phone", label: "Phone" },
                  { key: "points", label: "Points" },
                ]}
              />
            )}
          </div>
          <Button variant="ghost" onClick={() => { setShowNew((v) => !v); setSelected(null); }}>
            {showNew ? "Cancel" : "+ New customer"}
          </Button>
          {showNew && <NewCustomer api={api} onCreated={onCustomerCreated} />}
        </Card>

        <div>
          <Card title="2. Record purchase">
            {selected
              ? <Purchase key={selected.id} api={api} customer={selected} rules={ruleOff ? null : rules} onBalance={onBalance} />
              : <div className="empty">Select or add a customer first.</div>}
          </Card>
          <Card title="3. Redeem reward">
            {selected
              ? <Redeem key={selected.id} api={api} customer={selected} onBalance={onBalance} />
              : <div className="empty">Select a customer to redeem rewards.</div>}
          </Card>
        </div>
      </div>
    </>
  );
}

function NewCustomer({ api, onCreated }) {
  const [f, setF] = useState({ name: "", phone: "", email: "", whatsappConsent: false });
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.type === "checkbox" ? e.target.checked : e.target.value });

  async function submit(e) {
    e.preventDefault();
    if (!/^\+?\d{9,15}$/.test(f.phone.replace(/\s/g, ""))) return setErr("Enter a valid phone number, e.g. +94771234567");
    setBusy(true); setErr("");
    try {
      const body = { name: f.name.trim(), phone: f.phone.replace(/\s/g, ""), email: f.email.trim() || undefined, consent: { whatsapp: f.whatsappConsent } };
      onCreated(await api.createCustomer(body));
    } catch (ex) { setErr(ex.message); } finally { setBusy(false); }
  }

  return (
    <form onSubmit={submit} style={{ marginTop: "1rem" }}>
      <Field label="Name" value={f.name} onChange={set("name")} required />
      <Field label="Phone (with country code)" value={f.phone} onChange={set("phone")} required />
      <Field label="Email (optional)" type="email" value={f.email} onChange={set("email")} />
      <label style={{ display: "flex", gap: ".5rem", alignItems: "center", color: "inherit" }}>
        <input type="checkbox" style={{ width: "auto" }} checked={f.whatsappConsent} onChange={set("whatsappConsent")} />
        Customer agrees to receive WhatsApp messages (opt-in)
      </label>
      <Banner kind="error">{err}</Banner>
      <div style={{ marginTop: ".6rem" }}><Button disabled={busy}>{busy ? "Saving..." : "Save customer"}</Button></div>
    </form>
  );
}

function Purchase({ api, customer, rules, onBalance }) {
  const [amount, setAmount] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [result, setResult] = useState(null);
  // One requestId per attempt. Reused on retry so a double-click or network retry
  // cannot award points twice. A new one is made only after a successful purchase.
  const requestId = useRef(newRequestId());

  const n = Number(amount);
  const valid = amount !== "" && Number.isFinite(n) && n > 0;
  const preview = valid && rules ? Math.floor(n / rules.purchaseUnit) * rules.pointsPerUnit : null;

  async function submit(e) {
    e.preventDefault();
    if (!valid) return setErr("Enter a purchase amount greater than zero.");
    setBusy(true); setErr(""); setResult(null);
    try {
      const r = await api.recordPurchase({ customerId: customer.id, purchaseAmount: n, requestId: requestId.current });
      setResult(r); onBalance(customer.id, r.balance);
      requestId.current = newRequestId(); setAmount("");
    } catch (ex) { setErr(ex.message); } finally { setBusy(false); }
  }

  return (
    <>
      <div className="row" style={{ justifyContent: "space-between" }}>
        <div><strong>{customer.name}</strong><div style={{ color: "var(--muted)" }}>{customer.phone}</div></div>
        <div style={{ textAlign: "right" }}>
          <div className="big">{customer.points}</div><div style={{ color: "var(--muted)" }}>points</div>
        </div>
      </div>
      <Badge kind={customer.consent?.whatsapp ? "ok" : "off"}>{customer.consent?.whatsapp ? "WhatsApp opt-in" : "No messaging consent"}</Badge>
      <form onSubmit={submit}>
        <Field label="Purchase amount (Rs.)" type="number" min="0" step="0.01" inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} autoFocus />
        {preview !== null && <Banner kind="info">This earns <strong>{preview}</strong> point(s) (preview, the server calculates the final value)</Banner>}
        <Banner kind="error">{err}</Banner>
        <div style={{ marginTop: ".6rem" }}><Button block disabled={busy || !valid}>{busy ? "Recording..." : "Record purchase"}</Button></div>
      </form>
      {result && (
        <Banner kind="ok">
          {result.duplicate ? "This purchase was already recorded. No extra points added. " : ""}
          Earned <strong>{result.pointsEarned}</strong> points. New balance: <strong>{result.balance}</strong>.
        </Banner>
      )}
    </>
  );
}

function Redeem({ api, customer, onBalance }) {
  const [rewards, setRewards] = useState(null);
  const [loadErr, setLoadErr] = useState("");
  const [busyId, setBusyId] = useState(null);
  const [msg, setMsg] = useState(null); // { kind, text }
  // requestId per reward, kept until that redemption succeeds (safe retry).
  const ids = useRef({});

  useEffect(() => {
    let live = true;
    api.listRewards().then((r) => live && setRewards(r)).catch((e) => live && setLoadErr(e.message));
    return () => { live = false; };
  }, [api]);

  async function redeem(r) {
    setBusyId(r.id); setMsg(null);
    ids.current[r.id] ||= newRequestId();
    try {
      const res = await api.redeem({ customerId: customer.id, rewardId: r.id, requestId: ids.current[r.id] });
      delete ids.current[r.id];
      onBalance(customer.id, res.balance);
      setMsg({ kind: "ok", text: `Redeemed "${res.rewardName}" (-${res.pointsUsed} points). Remaining balance: ${res.balance}.` });
    } catch (ex) {
      // A definite rejection (400/404) means nothing was deducted, so a fresh attempt gets a new id.
      if (ex.status && ex.status < 500) delete ids.current[r.id];
      setMsg({ kind: "error", text: ex.message });
    } finally { setBusyId(null); }
  }

  if (loadErr) return <Banner kind="error">{loadErr}</Banner>;
  if (!rewards) return <Loading text="Loading rewards..." />;
  return (
    <>
      <Table
        rows={rewards}
        empty="No active rewards yet."
        columns={[
          { key: "name", label: "Reward" },
          { key: "requiredPoints", label: "Points" },
          { key: "act", label: "", render: (r) => (
            <Button disabled={busyId !== null || customer.points < r.requiredPoints} onClick={() => redeem(r)}>
              {busyId === r.id ? "..." : customer.points < r.requiredPoints ? `Need ${r.requiredPoints - customer.points} more` : "Redeem"}
            </Button>
          ) },
        ]}
      />
      {msg && <Banner kind={msg.kind}>{msg.text}</Banner>}
    </>
  );
}
