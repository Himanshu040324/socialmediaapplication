'use client'

import { useState, useTransition } from 'react'
import { Popover } from '@base-ui/react/popover'
import { removePost, pinPost, removeComment, banUser } from '@/actions/moderationActions'
import BanReasonForm from '@/components/bans/BanReasonForm'

// ─── Tiny inline components ───────────────────────────────────────────────────

function MenuIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
      <circle cx="7" cy="2.5" r="1" fill="currentColor"/>
      <circle cx="7" cy="7"   r="1" fill="currentColor"/>
      <circle cx="7" cy="11.5" r="1" fill="currentColor"/>
    </svg>
  )
}

function ShieldIcon() {
  return (
    <svg width="11" height="11" viewBox="0 0 14 14" fill="none">
      <path d="M7 1.5L2 4v3.5C2 10.54 4.24 13 7 13s5-2.46 5-5.5V4L7 1.5z"
        stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round"/>
    </svg>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// Props:
//   type            "post" | "comment"
//   targetId        post.id or comment.id
//   targetAuthorId  the author's user id
//   targetAuthorName the author's username (for display)
//   communityId
//   communityName   (used in post-level actions)
//   isPinned        boolean (posts only)
//   isRemoved       boolean
//   canBan          boolean, false for an admin who isn't the community's creator
//   onRemoved(id, removed)   called optimistically
//   onPinToggled(id, pinned) called optimistically (posts only)
// ─────────────────────────────────────────────────────────────────────────────
export default function ModMenu({
  type,
  targetId,
  targetAuthorId,
  targetAuthorName,
  communityId,
  communityName,
  isPinned     = false,
  isRemoved    = false,
  canBan       = true,
  onRemoved,
  onPinToggled,
}) {
  const [open,      setOpen]      = useState(false)
  const [view,      setView]      = useState('menu')   // 'menu' | 'confirmRemove' | 'ban'
  const [isPending, startTransition] = useTransition()

  function handleOpenChange(nextOpen) {
    setOpen(nextOpen)
    setView('menu')
  }

  function closeMenu() {
    handleOpenChange(false)
  }

  // ── Remove / restore ────────────────────────────────────────────────────────
  function handleRemoveConfirm() {
    startTransition(async () => {
      const newRemoved = !isRemoved
      const result = type === 'post'
        ? await removePost(targetId, communityId, newRemoved)
        : await removeComment(targetId, communityId, newRemoved)

      if (!result.error) {
        onRemoved?.(targetId, newRemoved)
        closeMenu()
      }
    })
  }

  // ── Pin / unpin ─────────────────────────────────────────────────────────────
  function handlePinToggle() {
    startTransition(async () => {
      const newPinned = !isPinned
      const result = await pinPost(targetId, communityId, newPinned)
      if (!result.error) {
        onPinToggled?.(targetId, newPinned)
        closeMenu()
      }
    })
  }

  // ── Ban ─────────────────────────────────────────────────────────────────────
  async function handleBan(reason) {
    const result = await banUser(targetAuthorId, communityId, reason)
    if (!result.error) closeMenu()
    return result
  }

  // ─── Render ────────────────────────────────────────────────────────────────
  return (
    <Popover.Root open={open} onOpenChange={handleOpenChange}>

      {/* Trigger */}
      <Popover.Trigger
        className={`flex items-center justify-center w-6 h-6 rounded-md transition-colors
          ${open ? 'bg-mv-surface-2 text-mv-text' : 'text-mv-dim hover:bg-mv-surface-2 hover:text-mv-muted'}`}
        aria-label="Moderator actions"
        title="Mod actions"
      >
        <ShieldIcon />
      </Popover.Trigger>

      {/* Dropdown. It is not inside the post or comment, which would cut it off, and it
          stays on the screen. */}
      <Popover.Portal>
        <Popover.Positioner align="end" sideOffset={4} collisionPadding={8} className="z-50">
          <Popover.Popup
            aria-label="Moderator actions"
            className="w-52 bg-mv-surface border border-mv-border rounded-xl shadow-xl overflow-hidden font-sans text-mv-muted outline-none"
            style={{ boxShadow: '0 8px 32px rgba(0,0,0,0.4)' }}
          >
            {/* Header */}
            <div className="px-3 py-2 border-b border-mv-border flex items-center gap-1.5">
              <ShieldIcon />
              <span className="text-xs font-bold text-mv-muted tracking-wide uppercase">Mod Tools</span>
            </div>

            {/* ── Menu view ─────────────────────────────────────────────── */}
            {view === 'menu' && (
              <div className="py-1">

                {/* Pin / Unpin — posts only */}
                {type === 'post' && (
                  <button
                    onClick={handlePinToggle}
                    disabled={isPending}
                    className="w-full flex items-center gap-2.5 px-3 py-2.5 text-xs font-medium text-mv-muted hover:bg-mv-surface-2 hover:text-mv-text transition-colors disabled:opacity-40 text-left"
                  >
                    <svg width="12" height="12" viewBox="0 0 14 14" fill="none">
                      <path d="M9 1L13 5l-4 4-2-1-3 3H2v-2l3-3-1-2 4-4z"
                        stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round"
                        fill={isPinned ? 'currentColor' : 'none'}/>
                    </svg>
                    {isPinned ? 'Unpin Post' : 'Pin to Top'}
                  </button>
                )}

                {/* Remove / Restore */}
                <button
                  onClick={() => setView('confirmRemove')}
                  className="w-full flex items-center gap-2.5 px-3 py-2.5 text-xs font-medium hover:bg-mv-surface-2 transition-colors text-left text-red-400 hover:text-red-300"
                >
                  <svg width="12" height="12" viewBox="0 0 14 14" fill="none">
                    <circle cx="7" cy="7" r="5.5" stroke="currentColor" strokeWidth="1.2"/>
                    <path d="M4.5 7h5" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round"/>
                  </svg>
                  {isRemoved ? 'Restore' : `Remove ${type === 'post' ? 'Post' : 'Comment'}`}
                </button>

                {/* Ban user */}
                {canBan && (
                  <button
                    onClick={() => setView('ban')}
                    className="w-full flex items-center gap-2.5 px-3 py-2.5 text-xs font-medium text-orange-400 hover:text-orange-300 hover:bg-mv-surface-2 transition-colors text-left"
                  >
                    <svg width="12" height="12" viewBox="0 0 14 14" fill="none" className="shrink-0">
                      <circle cx="7" cy="7" r="5.5" stroke="currentColor" strokeWidth="1.2"/>
                      <path d="M3 3l8 8" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round"/>
                    </svg>
                    <span className="min-w-0 wrap-anywhere">Ban u/{targetAuthorName ?? 'user'}</span>
                  </button>
                )}
              </div>
            )}

            {/* ── Confirm remove view ────────────────────────────────────── */}
            {view === 'confirmRemove' && (
              <div className="p-3 flex flex-col gap-3">
                <p className="text-xs text-mv-muted leading-relaxed">
                  {isRemoved
                    ? `Restore this ${type}? It will become visible again.`
                    : `Remove this ${type}? It will be hidden from other users.`}
                </p>
                <div className="flex gap-2">
                  <button
                    onClick={handleRemoveConfirm}
                    disabled={isPending}
                    className="flex-1 h-7 text-xs font-semibold rounded-lg bg-red-500/20 text-red-400 border border-red-500/30 hover:bg-red-500/30 transition-colors disabled:opacity-40"
                  >
                    {isPending ? '…' : isRemoved ? 'Restore' : 'Remove'}
                  </button>
                  <button
                    onClick={() => setView('menu')}
                    className="flex-1 h-7 text-xs font-medium rounded-lg text-mv-dim hover:text-mv-muted border border-mv-border hover:bg-mv-surface-2 transition-colors"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}

            {/* ── Ban view ───────────────────────────────────────────────── */}
            {view === 'ban' && (
              <BanReasonForm
                submitLabel="Ban User"
                onSubmit={handleBan}
                onCancel={() => setView('menu')}
              >
                Ban <span className="font-semibold text-mv-text">u/{targetAuthorName ?? 'user'}</span> from this community?
              </BanReasonForm>
            )}
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  )
}