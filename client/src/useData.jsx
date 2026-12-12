import { useEffect, useState } from 'react'

export function useData(loader) {
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  useEffect(() => { loader().then(setData).catch((e) => setError(e.message)) }, [])
  return [data, setData, error]
}

export const Status = ({ error }) =>
  error ? <p className="error">{error}</p> : <p>Loading...</p>
