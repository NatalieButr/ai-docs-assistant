/**
 * Status message. Errors use role="alert" so screen readers announce them at once,
 * other messages use role="status" and are announced politely.
 */
export default function Alert({ variant = 'info', children }) {
  return (
    <div className={`alert alert-${variant}`} role={variant === 'error' ? 'alert' : 'status'}>
      {children}
    </div>
  )
}
