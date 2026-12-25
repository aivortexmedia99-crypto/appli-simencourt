import { serveurBloque, supabase } from '../../lib/supabase'

export async function sendMagicLink(email: string, returnTo: string): Promise<void> {
  const { error } = await supabase.auth.signInWithOtp({ email, options: { emailRedirectTo: returnTo } })
  if (error) throw new Error(error.message)
}

export async function signInWithGoogle(returnTo: string): Promise<void> {
  if (await serveurBloque()) throw new Error('bloqué')
  const { error } = await supabase.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: returnTo } })
  if (error) throw new Error(error.message)
}

export async function signOut(): Promise<void> {
  await supabase.auth.signOut()
}
