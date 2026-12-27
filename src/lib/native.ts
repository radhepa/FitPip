import { Capacitor } from '@capacitor/core'

/**
 * The App Store app is this same web build inside Capacitor's native shell. These helpers do there
 * what the browser can't (or can't reliably) in the iPhone app; on the web they are never called.
 * The plugins load on first use, so the web app doesn't download them.
 */
export const isNativeApp = Capacitor.isNativePlatform()

/** Status bar text that reads on the theme's background (the web app uses a meta tag for this). */
export async function setStatusBarTheme(theme: 'light' | 'dark'): Promise<void> {
  const { StatusBar, Style } = await import('@capacitor/status-bar')
  await StatusBar.setStyle({ style: theme === 'dark' ? Style.Dark : Style.Light })
}

/** iPhones ignore navigator.vibrate: a tap from the Taptic Engine instead. A pattern = "done!". */
export async function nativeBuzz(pattern: number | number[]): Promise<void> {
  const { Haptics, ImpactStyle, NotificationType } = await import('@capacitor/haptics')
  if (Array.isArray(pattern)) await Haptics.notification({ type: NotificationType.Success })
  else await Haptics.impact({ style: pattern > 10 ? ImpactStyle.Medium : ImpactStyle.Light })
}

/**
 * The share sheet with a real file (Save to Files, AirDrop, mail...). The web view can't download
 * a file, so it is written to the app's cache first. Resolves false if the sheet was dismissed.
 */
export async function shareFileNatively(file: { name: string; text: string }): Promise<boolean> {
  const [{ Filesystem, Directory, Encoding }, { Share }] = await Promise.all([import('@capacitor/filesystem'), import('@capacitor/share')])
  const { uri } = await Filesystem.writeFile({ path: file.name, data: file.text, directory: Directory.Cache, encoding: Encoding.UTF8 })
  return openShareSheet(() => Share.share({ title: file.name, files: [uri] }))
}

/** The share sheet with a link. Resolves false if it was dismissed. */
export async function shareLinkNatively(link: { title: string; text: string; url: string }): Promise<boolean> {
  const { Share } = await import('@capacitor/share')
  return openShareSheet(() => Share.share(link))
}

async function openShareSheet(open: () => Promise<unknown>): Promise<boolean> {
  try {
    await open()
    return true
  } catch (e) {
    // Closing the sheet rejects with "Share canceled"; anything else is a real failure.
    if (e instanceof Error && /cancel/i.test(e.message)) return false
    throw e
  }
}
