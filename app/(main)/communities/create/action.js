'use server'

import { createClient } from '@/utils/supabase/server'
import { getRateLimitError } from '@/lib/rateLimits'
import { getNameError } from '@/lib/validation'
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
    return { error: getRateLimitError(error) ?? error.message }
  }

  // Auto-join the creator to their own community
  await supabase
    .from('memberships')
    .insert({
      user_id: user.id,
      community_id: community.id,
    })

  // Redirect to the new community page
  redirect(`/c/${name}`)
}