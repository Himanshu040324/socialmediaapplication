'use server'

import { createClient } from '@/utils/supabase/server'
import { getAdminAccess } from '@/lib/adminAuth'
import { requireUser } from '@/lib/auth'
import { getDatabaseError } from '@/lib/databaseErrors'
import { checkModerator } from '@/lib/moderators'
import { parseBanReason } from '@/lib/validation'
import { revalidatePath } from 'next/cache'

// The code of an error from the database when its rules refuse a change.
const REFUSED_CODE = '42501'

// ─── Change a post of the community ───────────────────────────────────────────
// The access rules skip posts that the user may not change, without an error, so a
// change that touched no rows is a failure.
async function changePost(postId, communityId, changes) {
  await requireUser()
  const supabase = await createClient()
  const { name, error: moderatorError } = await checkModerator(supabase, communityId)
  if (moderatorError) return { error: moderatorError }

  const { data, error } = await supabase
    .from('posts')
    .update(changes)
    .eq('id', postId)
    .eq('community_id', communityId)
    .select('id')

  if (error) return { error: getDatabaseError(error, 'change the post') }
  if (data.length === 0) return { error: 'Nothing was changed. The post may no longer exist.' }

  revalidatePath(`/c/${name}`)
  revalidatePath(`/post/${postId}`)
  return { success: true }
}

// ─── Remove / restore a post ──────────────────────────────────────────────────
export async function removePost(postId, communityId, remove = true) {
  return changePost(postId, communityId, { is_removed: remove })
}

// ─── Pin / unpin a post ───────────────────────────────────────────────────────
export async function pinPost(postId, communityId, pin = true) {
  return changePost(postId, communityId, { is_pinned: pin })
}

// ─── Remove / restore a comment ───────────────────────────────────────────────
// Admins may do this in every community.
export async function removeComment(commentId, communityId, remove = true) {
  await requireUser()
  const supabase = await createClient()
  const { isAdmin } = await getAdminAccess()
  if (!isAdmin) {
    const { error: moderatorError } = await checkModerator(supabase, communityId)
    if (moderatorError) return { error: moderatorError }
  }

  const { data, error } = await supabase
    .from('comments')
    .update({ is_removed: remove })
    .eq('id', commentId)
    .select('id')

  if (error) return { error: getDatabaseError(error, 'change the comment') }
  if (data.length === 0) return { error: 'Nothing was changed. The comment may no longer exist.' }
  return { success: true }
}

// ─── Ban a user from a community ─────────────────────────────────────────────
// Banning someone again changes the reason. The database also ends their membership,
// and their role when they were a moderator. It fills in who gave the ban.
export async function banUser(targetUserId, communityId, reason = '') {
  const user = await requireUser()
  const supabase = await createClient()
  const { name, error: moderatorError } = await checkModerator(supabase, communityId)
  if (moderatorError) return { error: moderatorError }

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
        reason:       banReason,
      },
      { onConflict: 'community_id,user_id' }
    )

  if (error?.code === REFUSED_CODE) {
    return { error: "You can't ban this person. Moderators can't ban the creator, each other or an admin." }
  }
  if (error) return { error: getDatabaseError(error, 'ban the person') }

  revalidatePath(`/c/${name}`)
  return { success: true }
}

// ─── Unban a user ─────────────────────────────────────────────────────────────
export async function unbanUser(targetUserId, communityId) {
  await requireUser()
  const supabase = await createClient()
  const { name, error: moderatorError } = await checkModerator(supabase, communityId)
  if (moderatorError) return { error: moderatorError }

  const { data, error } = await supabase
    .from('community_bans')
    .delete()
    .eq('community_id', communityId)
    .eq('user_id', targetUserId)
    .select('id')

  if (error) return { error: getDatabaseError(error, 'lift the ban') }
  if (data.length === 0) return { error: 'Nothing was changed. The ban may already be lifted.' }

  revalidatePath(`/c/${name}`)
  return { success: true }
}
