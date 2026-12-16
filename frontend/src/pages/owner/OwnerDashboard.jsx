import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Card, Loading, Banner, EmptyState, rs, useAsync } from "../../components/ui.jsx";
import { useApi } from "../../auth/AuthContext.jsx";
import { toSeries, sum } from "./series.js";
import "./owner.css";

// Counts up from 0 (skipped when the user prefers reduced motion).
function Count({ to }) {
  const [n, setN] = useState(0);
  useEffect(() => {
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return setN(to);
    let frame; const start = performance.now();
    const tick = (now) => {
      const p = Math.min(1, (now - start) / 900);
      setN(Math.round(to * (1 - (1 - p) ** 3)));
      if (p < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [to]);
  return n.toLocaleString();
}

// 360 degree chart: the last 7 days around a circle. Purple = earned, pink = redeemed.
function Orbit({ earned, redeemed }) {
  const [active, setActive] = useState(null);
  const max = Math.max(1, ...[...earned, ...redeemed].map(([, v]) => v));
  const rate = sum(earned) ? Math.round((sum(redeemed) / sum(earned)) * 100) : 0;
  const pt = (a, r) => [Math.cos(a) * r, Math.sin(a) * r];
  const ray = (a, v, cls) => {
    if (!v) return null;
    const [x1, y1] = pt(a, 82), [x2, y2] = pt(a, 82 + (v / max) * 66);
    return <line className={cls} x1={x1} y1={y1} x2={x2} y2={y2} />;
  };
  return (
    <svg className="o-orbit" viewBox="-185 -185 370 370" role="group" aria-label="Points earned and redeemed each day">
      <circle className="o-ring" r="72" /><circle className="o-ring d" r="152" />
      {earned.map(([day, v], i) => {
        const a = (i / earned.length) * Math.PI * 2 - Math.PI / 2;
        const [lx, ly] = pt(a, 170);
        return (
          <g key={day} tabIndex="0" className={active === null || active === i ? "o-day" : "o-day dim"}
            aria-label={`${day}: ${v} earned, ${redeemed[i][1]} redeemed`}
            onMouseEnter={() => setActive(i)} onMouseLeave={() => setActive(null)} onFocus={() => setActive(i)} onBlur={() => setActive(null)}>
            {ray(a - 0.11, v, "o-ray-e")}{ray(a + 0.11, redeemed[i][1], "o-ray-r")}
            <text x={lx} y={ly}>{day}</text>
          </g>
        );
      })}
      <text className="big" y="-6">{active === null ? `${rate}%` : earned[active][1]}</text>
      <text y="22">{active === null ? "redeemed this week" : "earned"}</text>
      {active !== null && <text y="40">{redeemed[active][1]} redeemed</text>}
    </svg>
  );
}

const initials = (n) => n.split(" ").map((w) => w[0]).slice(0, 2).join("").toUpperCase();

// Polar sends the owner back here with ?subscribed=1. That is NOT proof of payment:
// the plan only turns paid when E's webhook runs, so ask the backend a few times.
function SubscribedNotice() {
  const api = useApi();
  const [params] = useSearchParams();
  const [state, setState] = useState("idle"); // idle | waiting | paid | late
  const returned = params.get("subscribed") === "1";
  useEffect(() => {
    if (!returned) return;
    let live = true, tries = 0;
    setState("waiting");
    const check = async () => {
      tries += 1;
      try {
        const sub = await api.getSubscription();
        if (!live) return;
        if (sub.active) return setState("paid");
      } catch { /* keep waiting */ }
      if (tries >= 8) return live && setState("late");
      setTimeout(check, 3000);
    };
    check();
    return () => { live = false; };
  }, [returned, api]);
  if (state === "paid") return <Banner kind="ok">Thank you! Your subscription is active.</Banner>;
  if (state === "waiting") return <Banner kind="info">Thanks! Confirming your payment...</Banner>;
  if (state === "late") return <Banner kind="info">Payment not confirmed yet. Open Analytics in a minute to check your plan.</Banner>;
  return null;
}

export default function OwnerDashboard() {
  const api = useApi();
  const { data, loading, error } = useAsync(
    () => Promise.all([api.getDashboard(), api.searchCustomers(""), api.listRewards()]), [api]);
  if (loading) return <Loading text="Loading your dashboard..." />;
  if (error) return <Banner kind="error">{error}</Banner>;

  const [dash, customers, rewards] = data;
  const week = toSeries(dash.sales.slice(-7), { weekday: "short" });
  const byCost = [...rewards].sort((a, b) => a.requiredPoints - b.requiredPoints);
  const close = [...customers].sort((a, b) => b.points - a.points).slice(0, 4).map((c) => {
    const next = byCost.find((r) => r.requiredPoints > c.points);
    return { ...c, next, percent: next ? Math.round((c.points / next.requiredPoints) * 100) : 100 };
  });
  const tiles = [
    ["Customers", dash.summary.totalCustomers], ["Rewards", rewards.length],
    ["Points earned", dash.summary.pointsIssued], ["Points redeemed", dash.summary.pointsRedeemed],
  ];

  return (
    <>
      <SubscribedNotice />
      <section className="o-hero">
        <div>
          <h2>Owner dashboard</h2>
          <p>How your loyalty program is doing this week.</p>
          <div className="o-actions">
            <Link to="/owner/rewards">Manage rewards</Link><Link className="glass" to="/owner/rules">Loyalty rules</Link>
          </div>
          <div className="o-tiles">
            {tiles.map(([label, v]) => <div className="o-tile" key={label}><strong><Count to={v} /></strong><span>{label}</span></div>)}
          </div>
        </div>
        <div className="o-orbit-wrap">
          <Orbit {...week} />
          <div className="o-legend"><span><i className="o-dot e" />Earned</span><span><i className="o-dot r" />Redeemed</span></div>
        </div>
      </section>

      <div className="o-grid">
        <Card title="Top customers by spend">
          {dash.topCustomers.length === 0 ? <EmptyState>No purchases yet.</EmptyState> : (
            <div className="o-podium">
              {dash.topCustomers.slice(0, 3).map((c, i) => (
                <div className={`o-place o-p${i + 1}`} key={c.customerId}>
                  <span className="o-av">{initials(c.name)}</span><span>{c.name}</span><b>{rs(c.spent)}</b>
                  <div className="o-step">{i + 1}</div>
                </div>
              ))}
            </div>
          )}
          <Link to="/owner/customers">View all customers</Link>
        </Card>
        <Card title="Close to a reward">
          {close.length === 0 ? <EmptyState>No customers yet.</EmptyState> : close.map((c) => (
            <div className="o-goal" key={c.id}>
              <div><span>{c.name}</span>
                <small>{c.next ? `${c.next.requiredPoints - c.points} pts to ${c.next.name}` : rewards.length ? "Can redeem any reward" : "No rewards yet"}</small></div>
              <div className="o-track" role="progressbar" aria-label={`${c.name} progress`} aria-valuenow={c.percent} aria-valuemin="0" aria-valuemax="100">
                <i style={{ width: `${rewards.length ? c.percent : 0}%` }} />
              </div>
            </div>
          ))}
        </Card>
      </div>
    </>
  );
}
