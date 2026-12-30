'use client'

import { useState } from 'react'

// A button on a community's page that opens a panel, for example with moderator tools.
export default function ManagerPanel({ icon, label, title, children }) {
  const [open, setOpen] = useState(false)

  return (
    <div style={{ marginTop: '16px' }}>
      {/* Toggle button */}
      <button
        type="button"
        onClick={() => setOpen(p => !p)}
        aria-expanded={open}
        style={{
          display: 'flex', alignItems: 'center', gap: '6px',
          padding: '6px 12px', borderRadius: '9px',
          border: '1px solid var(--mv-border)', background: 'transparent',
          color: 'var(--mv-dim)', cursor: 'pointer', fontFamily: 'Syne, sans-serif',
          fontSize: '12px', fontWeight: 600, transition: 'all 0.15s ease',
        }}
        onMouseEnter={e => {
          e.currentTarget.style.borderColor = 'var(--mv-primary)'
          e.currentTarget.style.color = 'var(--mv-primary)'
        }}
        onMouseLeave={e => {
          e.currentTarget.style.borderColor = 'var(--mv-border)'
          e.currentTarget.style.color = 'var(--mv-dim)'
        }}
      >
        {icon}
        {label}
        <svg
          width="10" height="10" viewBox="0 0 10 10" fill="none"
          style={{ transform: open ? 'rotate(180deg)' : 'rotate(0)', transition: 'transform 0.2s' }}
        >
          <path d="M2 3l3 4 3-4" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round"/>
        </svg>
      </button>

      {/* Panel */}
      {open && (
        <div style={{
          marginTop: '10px',
          padding: '14px',
          background: 'var(--mv-surface)',
          border: '1px solid var(--mv-border)',
          borderRadius: '14px',
          display: 'flex',
          flexDirection: 'column',
          gap: '8px',
        }}>
          <p style={{
            fontSize: '11px', fontWeight: 700, letterSpacing: '0.08em',
            textTransform: 'uppercase', color: 'var(--mv-dim)',
            fontFamily: 'Syne, sans-serif', marginBottom: '2px',
          }}>
            {title}
          </p>
          {children}
        </div>
      )}
    </div>
  )
}
