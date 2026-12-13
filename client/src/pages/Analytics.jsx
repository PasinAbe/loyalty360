import { useState } from 'react'
import { api, toSeries } from '../api.js'
import { useData, Status } from '../useData.jsx'
import { PageHeader, Stat, WeekChart } from '../ui.jsx'

const load = () => Promise.all([api.getDashboard(), api.getSubscription()])
const sum = (rows) => rows.reduce((total, [, v]) => total + v, 0)

export default function Analytics() {
  const [data, , error] = useData(load)
  const [message, setMessage] = useState('')
  if (!data) return <Status error={error} />
  const [dashboard, subscription] = data
  const analytics = toSeries(dashboard.sales, { day: 'numeric' })
  const earned = sum(analytics.earned)
  const redeemed = sum(analytics.redeemed)

  // Success page eken features unlock karanna epa. Status eka backend (webhook) eken witharai.
  const subscribe = async () => {
    try {
      const url = await api.getCheckoutUrl()
      if (url) window.location.assign(url)
      else setMessage('Checkout is not connected yet')
    } catch (err) { setMessage(err.message) }
  }
  return (
    <>
      <PageHeader title="Analytics" subtitle="Points activity for the last 14 days." />
      <section className="plan">
        <div><h2>{subscription.active ? 'You are subscribed' : 'You are on the Free plan'}</h2>
          <p role="status">{message || 'Manage your Loyalty360 subscription here.'}</p></div>
        {!subscription.active && <button className="btn light" onClick={subscribe}>Subscribe</button>}
      </section>
      <div className="stats">
        <Stat icon="star" label="Points earned" value={earned.toLocaleString()} />
        <Stat icon="check" label="Points redeemed" value={redeemed.toLocaleString()} />
        <Stat icon="chart" label="Redemption rate" value={`${earned ? Math.round((redeemed / earned) * 100) : 0}%`} />
      </div>
      <section className="card"><h2>Earned vs redeemed</h2><WeekChart {...analytics} /></section>
    </>
  )
}
