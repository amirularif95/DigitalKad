import { useRef, useState } from 'react'
import { CheckCircle2, LoaderCircle, Send } from 'lucide-react'
import { useWedding } from '../config/WeddingContext.js'
import { requestApi } from '../services/api.js'

export function useSubmission(path) {
  const { apiPrefix } = useWedding()
  const submitting = useRef(false)
  const [state, setState] = useState({})

  async function submit(payload, success) {
    if (submitting.current) return false
    submitting.current = true
    setState({ busy: true })
    try {
      await requestApi(apiPrefix + path, { method: 'POST', body: payload })
      setState({ success })
      return true
    } catch (error) {
      setState({ error: error.message })
      return false
    } finally {
      submitting.current = false
    }
  }

  return { ...state, submit, invalid: (error) => setState({ error }) }
}

export function SubmitButton({ busy, disabled, children }) {
  return <button type="submit" className="button button-primary" disabled={busy || disabled}>
    {busy ? <LoaderCircle className="spinner" size={17} /> : <Send size={17} />}
    {busy ? 'Sedang dihantar…' : children}
  </button>
}

export function FormMessage({ error, success }) {
  return <>
    <p className="form-feedback form-error" role="alert">{error}</p>
    <p className="form-feedback form-success" role="status">{success && <><CheckCircle2 size={19} /> <span>{success}</span></>}</p>
  </>
}
