'use server'

import { createClient }   from '@/utils/supabase/server'
import { requireUser }    from '@/lib/auth'
import { getDatabaseError } from '@/lib/databaseErrors'
import { checkModerator } from '@/lib/moderators'
import { revalidatePath } from 'next/cache'

const NOT_FOUND = 'Nothing was changed. The flair may no longer exist.'

// ─── Create flair ─────────────────────────────────────────────────────────────
export async function createFlair(communityId, name, color) {
  await requireUser()
  const supabase = await createClient()
  const community = await checkModerator(supabase, communityId)
  if (community.error) return { error: community.error }

  const { data, error } = await supabase
    .from('flairs')
    .insert({ community_id: communityId, name: name.trim(), color })
    .select('id, name, color, created_at')
    .single()

  if (error) return { error: getDatabaseError(error, 'add the flair') }

  revalidatePath(`/c/${community.name}`)
  return { flair: data }
}

// ─── Update flair ─────────────────────────────────────────────────────────────
export async function updateFlair(flairId, communityId, name, color) {
  await requireUser()
  const supabase = await createClient()
  const community = await checkModerator(supabase, communityId)
  if (community.error) return { error: community.error }

  const { data, error } = await supabase
    .from('flairs')
    .update({ name: name.trim(), color })
    .eq('id', flairId)
    .eq('community_id', communityId)
    .select('id, name, color')
    .maybeSingle()

  if (error) return { error: getDatabaseError(error, 'change the flair') }
  if (!data) return { error: NOT_FOUND }

  revalidatePath(`/c/${community.name}`)
  return { flair: data }
}

// ─── Delete flair ─────────────────────────────────────────────────────────────
// Posts that used this flair will have flair_id set to NULL (on delete set null)
export async function deleteFlair(flairId, communityId) {
  await requireUser()
  const supabase = await createClient()
  const community = await checkModerator(supabase, communityId)
  if (community.error) return { error: community.error }

  const { data, error } = await supabase
    .from('flairs')
    .delete()
    .eq('id', flairId)
    .eq('community_id', communityId)
    .select('id')

  if (error) return { error: getDatabaseError(error, 'delete the flair') }
  if (data.length === 0) return { error: NOT_FOUND }

  revalidatePath(`/c/${community.name}`)
  return { success: true }
}
