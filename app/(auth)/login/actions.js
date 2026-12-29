'use server'

import { createClient } from '@/utils/supabase/server'
import { getHomePath } from '@/lib/homePath'
import { redirect } from 'next/navigation'

export async function loginAction(formData) {
  const email = formData.get('email')
  const password = formData.get('password')

  const supabase = await createClient()

  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  })

  if (error) {
    return { error: error.message }
  }

  redirect(await getHomePath(supabase, data.user.id))
}