import { useState } from 'react'
import { api } from '../api.js'
import { useData, Status } from '../useData.jsx'
import { PageHeader, Icon } from '../ui.jsx'

const empty = { name: '', pointsCost: '' }

export default function Rewards() {
  const [rewards, setRewards, error] = useData(api.getRewards)
  const [form, setForm] = useState(empty)
  const [failed, setFailed] = useState('')
  if (!rewards) return <Status error={error} />

  const submit = async (e) => {
    e.preventDefault()
    if (!form.name.trim()) return setFailed('Name is required')
    try {
      setRewards(await api.saveReward({ ...form, name: form.name.trim(), pointsCost: Number(form.pointsCost) }))
      setForm(empty); setFailed('')
    } catch (err) { setFailed(err.message) }
  }
  const remove = async (id) => {
    if (!window.confirm('Delete this reward?')) return
    try {
      setRewards(await api.deleteReward(id))
      if (form._id === id) setForm(empty)
    } catch (err) { setFailed(err.message) }
  }
  return (
    <>
      <PageHeader title="Rewards" subtitle="Create offers customers can redeem with points." />
      <form className="card form-row" onSubmit={submit}>
        <label>Reward name<input required placeholder="e.g. Free Coffee" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></label>
        <label>Points cost<input type="number" min="1" step="1" required placeholder="100" value={form.pointsCost} onChange={(e) => setForm({ ...form, pointsCost: e.target.value })} /></label>
        <button className="btn">{form._id ? 'Update reward' : 'Add reward'}</button>
        {form._id && <button type="button" className="btn soft" onClick={() => setForm(empty)}>Cancel</button>}
        <span className="error">{failed}</span>
      </form>
      <div className="rewards">
        {rewards.map((r) => (
          <article className="card reward" key={r._id}>
            <span className="stat-icon"><Icon name="gift" size={24} /></span>
            <h3>{r.name}</h3>
            <b className="pill">{r.pointsCost} pts</b>
            <div className="actions">
              <button className="btn soft" onClick={() => setForm(r)}>Edit</button>
              <button className="btn danger" onClick={() => remove(r._id)}>Delete</button>
            </div>
          </article>
        ))}
        {!rewards.length && <p className="muted">No rewards yet</p>}
      </div>
    </>
  )
}
