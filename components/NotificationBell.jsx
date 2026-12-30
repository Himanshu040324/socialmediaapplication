'use client'

import { useState, useEffect, useRef } from 'react'
import Link from 'next/link'
import NotificationRow from '@/components/notifications/NotificationRow'
import { useNotifications } from '@/components/notifications/NotificationsProvider'
import { NOTIFICATIONS_PATH } from '@/lib/notificationView'

// What the list says when it has no notifications to show, by the status of
// useNotificationCenter.
const EMPTY_TEXTS = {
  loading: 'Loading…',
  error: 'Could not load your notifications. Check your connection and try again.',
  ready: 'No notifications yet',
}

// ─── Bell button + dropdown ───────────────────────────────────────────────────
export default function NotificationBell() {
  const { newest, unreadCount, status, load, markAllRead } = useNotifications()
  const [open, setOpen] = useState(false)
  const dropdownRef     = useRef(null)

  // ── Close dropdown on outside click ─────────────────────────────────────
  useEffect(() => {
    function handleClickOutside(e) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  function handleToggle() {
    if (!open) load()
    setOpen(!open)
  }

  return (
    // On small screens the list uses the whole width of the top bar.
    <div className="md:relative" ref={dropdownRef}>

      {/* Bell button */}
      <button
        onClick={handleToggle}
        className={`relative w-8 h-8 flex items-center justify-center rounded-xl transition-colors
          ${open ? 'bg-mv-surface-2 text-mv-text' : 'text-mv-dim hover:text-mv-text hover:bg-mv-surface-2'}`}
        aria-label={unreadCount > 0 ? `Notifications, ${unreadCount} unread` : 'Notifications'}
        aria-expanded={open}
      >
        <svg width="17" height="17" viewBox="0 0 20 20" fill="none">
          <path
            d="M10 2a6 6 0 00-6 6v3.5L2.5 13.5A1 1 0 003.4 15h13.2a1 1 0 00.9-1.5L16 11.5V8a6 6 0 00-6-6z"
            stroke="currentColor"
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
          <path d="M8 15a2 2 0 004 0" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
        </svg>

        {/* Unread badge */}
        {unreadCount > 0 && (
          <span className="absolute -top-0.5 -right-0.5 min-w-4 h-4 px-1 bg-mv-primary text-white text-[10px] font-bold rounded-full flex items-center justify-center leading-none">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {/* Dropdown */}
      {open && (
        <div className="absolute inset-x-2 top-full mt-2 md:left-auto md:right-0 md:w-80 bg-mv-surface border border-mv-border rounded-2xl shadow-xl overflow-hidden z-50">

          {/* Header */}
          <div className="flex items-center justify-between px-4 py-3 border-b border-mv-border">
            <span className="text-sm font-bold text-mv-text">Notifications</span>
            <div className="flex items-center gap-2">
              {unreadCount > 0 && (
                <button
                  onClick={markAllRead}
                  className="text-xs text-mv-accent hover:text-mv-text transition-colors"
                >
                  Mark all read
                </button>
              )}
              <Link
                href={NOTIFICATIONS_PATH}
                onClick={() => setOpen(false)}
                className="text-xs text-mv-dim hover:text-mv-muted transition-colors"
              >
                See all
              </Link>
            </div>
          </div>

          {/* List */}
          <div className="max-h-[min(24rem,calc(100dvh-8rem))] overflow-y-auto divide-y divide-mv-border">
            {newest.length === 0 ? (
              <div className="px-4 py-10 text-center">
                <p className="text-xs text-mv-dim">{EMPTY_TEXTS[status]}</p>
              </div>
            ) : (
              newest.map((notification) => (
                <NotificationRow
                  key={notification.id}
                  notification={notification}
                  onOpen={() => setOpen(false)}
                  compact
                />
              ))
            )}
          </div>

        </div>
      )}
    </div>
  )
}
