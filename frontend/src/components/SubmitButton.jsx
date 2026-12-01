import { useFormStatus } from 'react-dom'

/** Submit button that reads the pending state of its parent <form action> via useFormStatus. */
export default function SubmitButton({ children, pendingLabel, disabled = false }) {
  const { pending } = useFormStatus()
  return (
    <button type="submit" className="button-primary" disabled={pending || disabled}>
      {pending ? pendingLabel : children}
    </button>
  )
}
