/** What each server read last brought back, to show while it is read again or offline. Never written to the device. */
const last = new Map<string, unknown>()
let epoch = 0

export const recall = <T>(id: string) => last.get(id) as T | undefined

/** Forgets everything, including the answers of reads still under way. */
export function forgetServerData(): void {
  epoch += 1
  last.clear()
}

/** Call when a read starts; pass its result to what this returns. */
export function remembering(id: string): (result: unknown) => void {
  const started = epoch
  return (result) => {
    if (started === epoch) last.set(id, result)
  }
}
