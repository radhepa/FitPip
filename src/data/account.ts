import Dexie from 'dexie'
import { supabase } from '../lib/supabase'
import { notifyRestEnd } from '../lib/restAlert'
import { signOut } from './auth'
import { dbNameFor, getDb, GUEST_USER_ID } from './local/context'
import { stopSync } from './sync/manager'

/**
 * Deletes the signed-in account for good: the server removes the sign-in and every row (see
 * migration 20261028000100_delete_account.sql), then this device's copy is erased and the person
 * is signed out. Needs a connection: if the server can't be reached, nothing is deleted.
 */
export async function deleteAccount(userId: string): Promise<void> {
  const { error } = await supabase.rpc('delete_my_account')
  if (error?.code === 'PGRST202') throw new Error("Deleting accounts isn't set up on the server yet (migration 20261028000100_delete_account.sql).")
  if (error) throw error
  // Nothing left to sync to, and queued changes must not be sent for an account that is gone.
  stopSync()
  await signOut()
  // Dexie closes this page's open connection when asked to delete, so this doesn't wait on it.
  await Dexie.delete(dbNameFor(userId))
}

/** Erases everything a guest saved on this device, which is the only place it is kept, and leaves guest mode. */
export async function eraseGuestData(): Promise<void> {
  // Running timers and small notes outside the database are kept per workout.
  const ids = [GUEST_USER_ID, ...(await getDb().sessions.toCollection().primaryKeys())]
  void notifyRestEnd(null)
  await signOut()
  await Dexie.delete(dbNameFor(GUEST_USER_ID))
  for (const key of Object.keys(localStorage)) if (ids.some((id) => key.includes(id))) localStorage.removeItem(key)
}
