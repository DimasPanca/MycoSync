import { create } from 'zustand'

export type ToastVariant = 'default' | 'success' | 'destructive' | 'warning'

export type ToastItem = {
  id: string
  title?: string
  description?: string
  variant?: ToastVariant
  duration?: number
}

type ToastStore = {
  toasts: ToastItem[]
  addToast: (toast: Omit<ToastItem, 'id'>) => string
  removeToast: (id: string) => void
}

export const useToastStore = create<ToastStore>((set) => ({
  toasts: [],
  addToast: (toast) => {
    const id = Math.random().toString(36).slice(2, 10)
    set((state) => ({ toasts: [...state.toasts, { id, ...toast }] }))
    return id
  },
  removeToast: (id) =>
    set((state) => ({ toasts: state.toasts.filter((t) => t.id !== id) })),
}))

/**
 * Convenience hook — `const { toast } = useToast()`.
 * Usage: toast({ title: 'Saved', variant: 'success' })
 */
export function useToast() {
  const addToast = useToastStore((s) => s.addToast)
  const removeToast = useToastStore((s) => s.removeToast)
  return { toast: addToast, dismiss: removeToast }
}
