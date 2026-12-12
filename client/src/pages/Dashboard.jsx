import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api, toSeries } from '../api.js'
import { useData, Status } from '../useData.jsx'
import { Icon, Avatar } from '../ui.jsx'

const load = () => Promise.all([api.getCustomers(), api.getRewards(), api.getDashboard()])
const sum = (rows) => rows.reduce((total, [, v]) => total + v, 0)

// Number eka 0 idan udata yana animation eka
function Count({ to }) {
  const [n, setN] = useState(0)
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return setN(to)
    let frame
    const start = performance.now()
    const tick = (now) => {
      const p = Math.min(1, Math.max(0, (now - start) / 900))
      setN(Math.round(to * (1 - (1 - p) ** 3)))
      if (p < 1) frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [to])
  return n.toLocaleString()
}

// 360 chart: sathiye dawas 7 rawumak wate
function Orbit({ earned, redeemed }) {
  const [active, setActive] = useState(null)
  const max = Math.max(1, ...[...earned, ...redeemed].map(([, v]) => v))
  const totalEarned = sum(earned)
  const rate = totalEarned ? Math.round((sum(redeemed) / totalEarned) * 100) : 0
  const point = (angle, r) => [Math.cos(angle) * r, Math.sin(angle) * r]
  const ray = (angle, value, className) => {
    if (!value) return null
    const [x1, y1] = point(angle, 82)
    const [x2, y2] = point(angle, 82 + (value / max) * 66)
    return <line className={className} x1={x1} y1={y1} x2={x2} y2={y2} />
  }
  return (
    <svg className="orbit" viewBox="-185 -185 370 370" role="group" aria-label="Points earned and redeemed for each day">
      <circle className="ring" r="72" />
      <circle className="ring dashed" r="152" />
      {earned.map(([day, value], i) => {
        const angle = (i / earned.length) * Math.PI * 2 - Math.PI / 2
        const used = redeemed[i][1]
        const [lx, ly] = point(angle, 170)
        return (
          <g key={day} tabIndex="0" className={active === null || active === i ? 'day' : 'day dim'}
            aria-label={`${day}: ${value} earned, ${used} redeemed`}
            onMouseEnter={() => setActive(i)} onMouseLeave={() => setActive(null)}
            onFocus={() => setActive(i)} onBlur={() => setActive(null)}>
            {ray(angle - 0.11, value, 'ray-earned')}
            {ray(angle + 0.11, used, 'ray-redeemed')}
            <text x={lx} y={ly}>{day}</text>
          </g>
        )
      })}
      <text className="center-big" y="-6">{active === null ? `${rate}%` : earned[active][1]}</text>
      <text className="center-small" y="22">{active === null ? 'redeemed this week' : 'earned'}</text>
      {active !== null && <text className="center-small" y="40">{redeemed[active][1]} redeemed</text>}
    </svg>
  )
}

export default function Dashboard() {
  const [data, , error] = useData(load)
  if (!data) return <Status error={error} />
  const [customers, rewards, dashboard] = data
  const { summary, topCustomers } = dashboard
  const week = toSeries(dashboard.sales.slice(-7), { weekday: 'short' })

  const ranked = [...customers].sort((a, b) => b.points - a.points)
  const byCost = [...rewards].sort((a, b) => a.pointsCost - b.pointsCost)
  // Hama customer kenekma illaga reward ekata kochchara langada
  const progress = ranked.slice(0, 4).map((c) => {
    const next = byCost.find((r) => r.pointsCost > c.points)
    return { ...c, next, percent: next ? Math.round((c.points / next.pointsCost) * 100) : 100 }
  })
  const stats = [
    ['users', 'Customers', summary.totalCustomers], ['gift', 'Rewards', rewards.length],
    ['star', 'Total points earned', summary.pointsIssued], ['check', 'Total points redeemed', summary.pointsRedeemed],
  ]

  return (
    <div className="dash">
      <section className="hero">
        <div className="hero-text">
          <h1>Owner Dashboard</h1>
          <p>Here is how your loyalty program is doing this week.</p>
          <div className="hero-actions">
            <Link className="btn" to="/rewards">Manage rewards</Link>
            <Link className="btn glass" to="/rules">Loyalty rules</Link>
          </div>
          <div className="hero-stats">
            {stats.map(([icon, label, value]) => (
              <div className="tile" key={label}>
                <Icon name={icon} />
                <strong><Count to={value} /></strong>
                <span>{label}</span>
              </div>
            ))}
          </div>
        </div>
        <div className="hero-orbit">
          <Orbit {...week} />
          <div className="legend"><span><i className="dot earned" />Earned</span><span><i className="dot redeemed" />Redeemed</span></div>
        </div>
      </section>

      <div className="dash-grid">
        <section className="card">
          <h2>Top customers by spend</h2>
          <div className="podium">
            {topCustomers.slice(0, 3).map((c, i) => (
              <div className={`place p${i + 1}`} key={c.customerId}>
                <Avatar name={c.name} />
                <span>{c.name}</span>
                <b>Rs. {c.spent.toLocaleString()}</b>
                <div className="step">{i + 1}</div>
              </div>
            ))}
          </div>
          <Link to="/customers">View all customers →</Link>
        </section>

        <section className="card">
          <h2>Close to a reward</h2>
          {progress.map((c) => (
            <div className="goal" key={c.id}>
              <div><span>{c.name}</span>
                <small>{c.next ? `${c.next.pointsCost - c.points} pts to ${c.next.name}` : rewards.length ? 'Can redeem any reward' : 'No rewards yet'}</small></div>
              <div className="track" role="progressbar" aria-label={`${c.name} progress`} aria-valuenow={c.percent} aria-valuemin="0" aria-valuemax="100">
                <i style={{ width: `${rewards.length ? c.percent : 0}%` }} />
              </div>
            </div>
          ))}
        </section>
      </div>
    </div>
  )
}
