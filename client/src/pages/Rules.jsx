import { useState } from 'react'
import { api } from '../api.js'
import { useData, Status } from '../useData.jsx'
import { PageHeader } from '../ui.jsx'

export default function Rules() {
  const [rules, setRules, error] = useData(api.getRules)
  const [message, setMessage] = useState('')
  const [bill, setBill] = useState(2500)
  if (!rules) return <Status error={error} />

  const field = (key, label, min) => (
    <label>{label}
      <input type="number" min={min} step="1" required value={rules[key]}
        onChange={(e) => { setMessage(''); setRules({ ...rules, [key]: e.target.value }) }} />
    </label>
  )
  const submit = async (e) => {
    e.preventDefault()
    try {
      await api.saveRules({
        spendAmount: Number(rules.spendAmount), points: Number(rules.points), minPurchase: Number(rules.minPurchase),
      })
      setMessage('Saved successfully')
    } catch (err) { setMessage(err.message) }
  }
  // Preview witharai. Aththa points ganana backend eken.
  const preview = Number(bill) >= Number(rules.minPurchase) && Number(rules.spendAmount) > 0
    ? Math.floor(Number(bill) / Number(rules.spendAmount)) * Number(rules.points) : 0

  return (
    <>
      <PageHeader title="Loyalty Rules" subtitle="Decide how customers earn points." />
      <div className="grid-2">
        <form className="card" onSubmit={submit}>
          <h2>Earning rule</h2>
          {field('spendAmount', 'Spend amount (Rs.)', 1)}
          {field('points', 'Points given', 1)}
          {field('minPurchase', 'Minimum purchase (Rs.)', 0)}
          <button className="btn">Save rule</button> <span className="note" role="status">{message}</span>
        </form>
        <section className="card highlight">
          <h2>Live preview</h2>
          <label>Sample bill (Rs.)<input type="number" min="0" value={bill} onChange={(e) => setBill(e.target.value)} /></label>
          <div className="big">{preview}<span> points</span></div>
          <p>Every Rs. {rules.spendAmount} earns {rules.points} point(s).</p>
        </section>
      </div>
    </>
  )
}
