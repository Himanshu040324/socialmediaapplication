'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Dialog } from '@base-ui/react/dialog'
import Spinner from '@/components/Spinner'
import ProfileImageField from '@/components/profile/ProfileImageField'
import { AVATARS, BANNERS } from '@/lib/images/rules'
import { useImageChoice } from '@/lib/images/useImageChoice'
import { saveProfile } from '@/lib/saveProfile'
import { useIsGone } from '@/lib/useIsGone'
import { createClient } from '@/utils/supabase/client'

export default function EditProfileModal({ profile, onClose, onSaved }) {
  const [bio,    setBio]    = useState(profile.bio ?? '')
  const [saving, setSaving] = useState(false)
  const [error,  setError]  = useState(null)
  const avatar              = useImageChoice(AVATARS)
  const banner              = useImageChoice(BANNERS)
  const hasLeft             = useIsGone()
  const supabase            = createClient()
  const router              = useRouter()

  async function handleSave() {
    setSaving(true)
    setError(null)

    const { profile: savedProfile, error } = await saveProfile(supabase, {
      userId: profile.id,
      bio,
      newImages: { [AVATARS.bucket]: avatar.image, [BANNERS.bucket]: banner.image },
      hasLeft,
    })

    if (error) {
      setError(error)
      setSaving(false)
      return
    }
    if (!savedProfile) return

    onSaved({ ...profile, ...savedProfile })
    router.refresh()
    onClose()
  }

  return (
    <Dialog.Root open onOpenChange={onClose}>
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm" />
        <Dialog.Popup className="fixed left-1/2 top-1/2 z-50 -translate-x-1/2 -translate-y-1/2 bg-mv-surface border border-mv-border rounded-2xl w-[calc(100%-2rem)] max-w-md max-h-[calc(100dvh-2rem)] flex flex-col overflow-hidden shadow-2xl outline-none">

          {/* Header */}
          <div className="flex items-center justify-between px-5 py-4 border-b border-mv-border">
            <Dialog.Title className="text-sm font-bold text-mv-text">Edit Profile</Dialog.Title>
            <Dialog.Close
              aria-label="Close"
              className="w-7 h-7 flex items-center justify-center rounded-lg text-mv-dim hover:text-mv-text hover:bg-mv-surface-2 transition-colors"
            >
              <svg width="13" height="13" viewBox="0 0 14 14" fill="none">
                <path d="M2 2l10 10M12 2L2 12" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
              </svg>
            </Dialog.Close>
          </div>

          {/* Body */}
          <div className="px-5 py-4 min-h-0 overflow-y-auto overscroll-contain">
            {/* A change made while the profile is being saved would be lost */}
            <fieldset disabled={saving} className="min-w-0 space-y-5">
              <ProfileImageField
                label="Banner Image"
                currentUrl={profile.banner_url}
                choice={banner}
                previewClass="w-full h-24 rounded-xl"
              />

              <ProfileImageField
                label="Avatar"
                currentUrl={profile.avatar_url}
                choice={avatar}
                previewClass="w-16 h-16 rounded-full"
              />

              {/* Bio */}
              <div className="space-y-2">
                <label className="text-xs font-semibold text-mv-muted">Bio</label>
                <textarea
                  value={bio}
                  onChange={e => setBio(e.target.value)}
                  placeholder="Tell people a little about yourself…"
                  maxLength={160}
                  rows={3}
                  className="w-full bg-mv-surface-2 border border-mv-border rounded-xl px-3 py-2.5 text-sm text-mv-text placeholder:text-mv-dim resize-none focus:outline-none focus:border-mv-primary transition-colors"
                />
                <p className="text-xs text-mv-dim text-right">{bio.length}/160</p>
              </div>
            </fieldset>
          </div>

          {/* Outside the part that scrolls, so that it is always in view */}
          {error && (
            <p
              role="alert"
              className="mx-5 mt-2 mb-4 text-xs text-red-400 bg-red-400/10 border border-red-400/20 rounded-xl px-3 py-2"
            >
              {error}
            </p>
          )}

          {/* Footer */}
          <div className="px-5 py-4 border-t border-mv-border flex items-center justify-end gap-2">
            <Dialog.Close
              className="text-xs font-semibold text-mv-dim hover:text-mv-muted border border-mv-border hover:border-mv-primary px-4 py-2 rounded-xl transition-colors"
            >
              Cancel
            </Dialog.Close>
            <button
              onClick={handleSave}
              disabled={saving}
              className="text-xs font-semibold text-white bg-mv-primary hover:bg-mv-primary/90 px-4 py-2 rounded-xl transition-colors disabled:opacity-50 flex items-center gap-2"
            >
              {saving && <Spinner size={12} />}
              {saving ? 'Saving…' : 'Save changes'}
            </button>
          </div>

        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  )
}