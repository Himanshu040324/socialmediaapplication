'use server'

import { createClient } from '@/utils/supabase/server'
import { getAdminAccess } from '@/lib/adminAuth'
import { requireUser } from '@/lib/auth'
import { parseBanReason } from '@/lib/validation'
import { revalidatePath } from 'next/cache'

// ─── Guard: verify the calling user is this community's creator ───────────────
async function assertMod(supabase, communityId) {
  const user = await requireUser()

  const { data: community } = await supabase
    .from('communities')
    .select('created_by, name')
    .eq('id', communityId)
    .single()

  if (!community || community.created_by !== user.id) {
    throw new Error('Not authorized — must be community moderator')
  }

  return { user, community }
}

// ─── Remove / restore a post ──────────────────────────────────────────────────
export async function removePost(postId, communityId, remove = true) {
  const supabase = await createClient()
  const { community } = await assertMod(supabase, communityId)

  const { error } = await supabase
    .from('posts')
    .update({ is_removed: remove })
    .eq('id', postId)

  if (error) return { error: error.message }

  revalidatePath(`/c/${community.name}`)
  revalidatePath(`/post/${postId}`)
  return { success: true }
}

// ─── Pin / unpin a post ───────────────────────────────────────────────────────
export async function pinPost(postId, communityId, pin = true) {
  const supabase = await createClient()
  const { community } = await assertMod(supabase, communityId)

  const { error } = await supabase
    .from('posts')
    .update({ is_pinned: pin })
    .eq('id', postId)

  if (error) return { error: error.message }

  revalidatePath(`/c/${community.name}`)
  return { success: true }
}

// ─── Remove / restore a comment ───────────────────────────────────────────────
// Admins may do this in every community.
export async function removeComment(commentId, communityId, remove = true) {
  const supabase = await createClient()
  const { isAdmin } = await getAdminAccess()
  if (!isAdmin) await assertMod(supabase, communityId)

  const { data, error } = await supabase
    .from('comments')
    .update({ is_removed: remove })
    .eq('id', commentId)
    .select('id')

  if (error) return { error: error.message }
  if (data.length === 0) return { error: 'Nothing was changed. The comment may no longer exist.' }
  return { success: true }
}

// ─── Ban a user from a community ─────────────────────────────────────────────
// Banning someone again changes the reason. The database also ends their membership.
export async function banUser(targetUserId, communityId, reason = '') {
  const supabase = await createClient()
  const { user, community } = await assertMod(supabase, communityId)

  // Can't ban yourself
  if (targetUserId === user.id) return { error: 'Cannot ban yourself' }

  const { reason: banReason, error: reasonError } = parseBanReason(reason)
  if (reasonError) return { error: reasonError }

  const { error } = await supabase
    .from('community_bans')
    .upsert(
      {
        community_id: communityId,
        user_id:      targetUserId,
        banned_by:    user.id,
        reason:       banReason,
      },
      { onConflict: 'community_id,user_id' }
    )

  if (error) return { error: error.message }

  revalidatePath(`/c/${community.name}`)
  return { success: true }
}

// ─── Unban a user ─────────────────────────────────────────────────────────────
export async function unbanUser(targetUserId, communityId) {
  const supabase = await createClient()
  const { community } = await assertMod(supabase, communityId)

  const { data, error } = await supabase
    .from('community_bans')
    .delete()
    .eq('community_id', communityId)
    .eq('user_id', targetUserId)
    .select('id')

  if (error) return { error: error.message }
  if (data.length === 0) return { error: 'Nothing was changed. The ban may already be lifted.' }

  revalidatePath(`/c/${community.name}`)
  return { success: true }
}