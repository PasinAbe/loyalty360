import { useState } from 'react'
import { api } from '../api.js'
import { useData, Status } from '../useData.jsx'
import { PageHeader } from '../ui.jsx'

// Backend eke cents, screen eke rupees
const load = () => api.getRules().then((r) => ({ rupees: r ? r.spendPerPoint / 100 : 100, active: r ? r.active : true }))

export default function Rules() {
  const [rule, setRule, error] = useData(load)
  const [message, setMessage] = useState('')
  const [bill, setBill] = useState(2500)
  if (!rule) return <Status error={error} />

  const change = (patch) => { setMessage(''); setRule({ ...rule, ...patch }) }
  const spendPerPoint = Math.round(Number(rule.rupees) * 100)
  const submit = async (e) => {
    e.preventDefault()
    try {
      await api.saveRules({ spendPerPoint, active: rule.active })
      setMessage('Saved successfully')
    } catch (err) { setMessage(err.message) }
  }
  // Preview witharai. Aththa points ganana backend eken.
  const preview = rule.active && spendPerPoint > 0 ? Math.floor((Number(bill) * 100) / spendPerPoint) : 0

  return (
    <>
      <PageHeader title="Loyalty Rules" subtitle="Decide how customers earn points." />
      <div className="grid-2">
        <form className="card" onSubmit={submit}>
          <h2>Earning rule</h2>
          <label>Spend for 1 point (Rs.)
            <input type="number" min="1" step="1" required value={rule.rupees} onChange={(e) => change({ rupees: e.target.value })} />
          </label>
          <label className="check">
            <input type="checkbox" checked={rule.active} onChange={(e) => change({ active: e.target.checked })} />
            Rule is active
          </label>
          <button className="btn">Save rule</button> <span className="note" role="status">{message}</span>
        </form>
        <section className="card highlight">
          <h2>Live preview</h2>
          <label>Sample bill (Rs.)<input type="number" min="0" value={bill} onChange={(e) => setBill(e.target.value)} /></label>
          <div className="big">{preview}<span> points</span></div>
          <p>{rule.active ? `Every Rs. ${rule.rupees} earns 1 point.` : 'The rule is switched off.'}</p>
        </section>
      </div>
    </>
  )
}
