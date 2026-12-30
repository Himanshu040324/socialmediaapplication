'use server'

import { createClient }   from '@/utils/supabase/server'
import { getAdminAccess } from '@/lib/adminAuth'
import { getDatabaseError } from '@/lib/databaseErrors'
import { parseBanReason } from '@/lib/validation'
import { revalidatePath } from 'next/cache'

// ─── Guard: caller must be a platform admin ───────────────────────────────────
async function assertAdmin() {
  const { user, isAdmin } = await getAdminAccess()
  if (!user) throw new Error('Not authenticated')
  if (!isAdmin) throw new Error('Not authorized — admin only')
  return user
}

// ─── Turn a finished write into the action's result ───────────────────────────
// Row-level security skips rows the caller may not change without raising an
// error, so a write that touched no rows must be reported as a failure.
function toResult({ data, error }) {
  if (error) return { error: getDatabaseError(error, 'save the change of an admin') }
  if (data.length === 0) return { error: 'Nothing was changed. It may no longer exist, or the database did not allow it.' }

  revalidatePath('/admin/dashboard')
  return { success: true }
}

// ─── Delete (remove) a post ───────────────────────────────────────────────────
export async function adminRemovePost(postId) {
  const supabase = await createClient()
  await assertAdmin()

  const result = await supabase
    .from('posts')
    .update({ is_removed: true })
    .eq('id', postId)
    .select('id')

  return toResult(result)
}

// ─── Restore a post ───────────────────────────────────────────────────────────
export async function adminRestorePost(postId) {
  const supabase = await createClient()
  await assertAdmin()

  const result = await supabase
    .from('posts')
    .update({ is_removed: false })
    .eq('id', postId)
    .select('id')

  return toResult(result)
}

// ─── Globally ban a user ──────────────────────────────────────────────────────
// The banned person sees the reason on the ban page.
export async function adminBanUser(targetUserId, reason = '') {
  const supabase = await createClient()
  const admin    = await assertAdmin()

  if (targetUserId === admin.id) return { error: 'Cannot ban yourself' }

  const { reason: banReason, error: reasonError } = parseBanReason(reason)
  if (reasonError) return { error: reasonError }

  const result = await supabase
    .from('profiles')
    .update({ is_banned: true, ban_reason: banReason })
    .eq('id', targetUserId)
    .select('id')

  return toResult(result)
}

// ─── Unban a user ─────────────────────────────────────────────────────────────
export async function adminUnbanUser(targetUserId) {
  const supabase = await createClient()
  await assertAdmin()

  const result = await supabase
    .from('profiles')
    .update({ is_banned: false, ban_reason: null })
    .eq('id', targetUserId)
    .select('id')

  return toResult(result)
}

// ─── Delete a community ───────────────────────────────────────────────────────
export async function adminDeleteCommunity(communityId) {
  const supabase = await createClient()
  await assertAdmin()

  const result = await supabase
    .from('communities')
    .delete()
    .eq('id', communityId)
    .select('id')

  return toResult(result)
}