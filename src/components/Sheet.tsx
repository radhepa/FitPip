import { useLayoutEffect, useRef, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { useSheetDrag } from '../hooks/useSheetDrag'
import { playSheetExit } from './sheetExit'

interface Props {
  open: boolean
  title: string
  onClose: () => void
  children: ReactNode
  /** Pinned under the scrolling content (for a sheet's main action). */
  footer?: ReactNode
}

/** Bottom sheet modal that springs up from the bottom edge, slides away on close and can be pulled down. */
export function Sheet({ open, ...props }: Props) {
  return open ? <SheetDialog {...props} /> : null
}

// Unmount as a unit so the layout cleanup closes the dialog before React removes it.
function SheetDialog({ title, onClose, children, footer }: Omit<Props, 'open'>) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const rootRef = useRef<HTMLDivElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)
  const grab = useSheetDrag(panelRef, onClose)

  // Native modality keeps the page inert and restores focus to the opener on close.
  useLayoutEffect(() => {
    const dialog = dialogRef.current
    const root = rootRef.current
    if (!dialog || !root) return
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    dialog.showModal()
    dialog.querySelector<HTMLElement>('[data-sheet-focus]')?.focus({ preventScroll: true })
    return () => {
      playSheetExit(root)
      dialog.close()
      document.body.style.overflow = previous
    }
  }, [])

  // Rendered on <body> so it always sits above the page (and the tab bar), whatever the page's stacking.
  return createPortal(
    <dialog
      ref={dialogRef}
      aria-label={title}
      className="m-0 h-full max-h-none w-full max-w-none bg-transparent p-0 text-inherit backdrop:bg-transparent"
      onCancel={(event) => { event.preventDefault(); onClose() }}
    >
      <div ref={rootRef} className="sheet-backdrop fixed inset-0 z-50 flex items-end justify-center bg-black/60" onClick={onClose}>
        <div
          ref={panelRef}
          onClick={(e) => e.stopPropagation()}
          className="sheet-panel flex max-h-[90dvh] w-full max-w-xl flex-col rounded-t-[1.75rem] border border-line bg-surface"
        >
          <div {...grab} className="shrink-0 cursor-grab touch-none select-none active:cursor-grabbing">
            <div className="mx-auto mt-2.5 h-1.5 w-10 rounded-full bg-line-strong/60" aria-hidden="true" />
            <div className="flex items-center justify-between gap-3 px-4 pt-2 pb-1">
              <h2 className="min-w-0 wrap-anywhere font-display text-xl leading-tight font-extrabold">{title}</h2>
              <button type="button" aria-label="Close" onClick={onClose} className="icon-button">
                ×
              </button>
            </div>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pt-2 pb-4">{children}</div>
          {footer && <div className="shrink-0 border-t border-line px-4 pt-3 pb-[calc(env(safe-area-inset-bottom)+1rem)]">{footer}</div>}
          {!footer && <div className="shrink-0 pb-[env(safe-area-inset-bottom)]" />}
        </div>
      </div>
    </dialog>,
    document.body,
  )
}
