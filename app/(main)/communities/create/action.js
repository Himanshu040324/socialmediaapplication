'use server'

import { createClient } from '@/utils/supabase/server'
import { getDatabaseError } from '@/lib/databaseErrors'
import { addMember } from '@/lib/memberships'
import { getNameError } from '@/lib/validation'
import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { requireUser } from '@/lib/auth'

export async function createCommunityAction(formData) {
  const supabase = await createClient()

  // Get current user
  const user = await requireUser()

  const name        = formData.get('name')?.trim()
  const description = formData.get('description')?.trim()

  // Basic validation
  if (!name) {
    return { error: 'Community name is required.' }
  }

  const nameError = getNameError(name)
  if (nameError) {
    return { error: nameError }
  }

  // Insert the community
  const { data: community, error } = await supabase
    .from('communities')
    .insert({
      name,
      description: description || null,
      created_by: user.id,
    })
    .select()
    .single()

  if (error) {
    // Unique constraint = name already taken
    if (error.code === '23505') {
      return { error: `c/${name} already exists. Try a different name.` }
    }
    return { error: getDatabaseError(error, 'create the community') }
  }

  // Auto-join the creator to their own community
  const { error: joinError } = await addMember(supabase, {
    communityId: community.id,
    userId: user.id,
  })

  // The community exists already, so go there anyway. Its page tells creators who
  // aren't members, and lets them join.
  if (joinError) {
    console.error('Could not add the creator as a member:', joinError.message)
  }

  // So that the Back button doesn't show a list without the new community.
  revalidatePath('/communities')

  // Redirect to the new community page
  redirect(`/c/${name}`)
}