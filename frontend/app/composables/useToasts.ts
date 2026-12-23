import type { ToastMessage } from '~/types/domain'
import { generateId } from '~/utils/format'

export function useToasts() {
  const toasts = useState<ToastMessage[]>('l4d.toasts', () => [])

  function dismiss(id: string) {
    toasts.value = toasts.value.filter(t => t.id !== id)
  }

  function push(input: Omit<ToastMessage, 'id'>, durationMs = 3600) {
    const id = generateId()
    const toast: ToastMessage = { id, ...input }
    toasts.value = [...toasts.value.slice(-3), toast]
    if (import.meta.client && durationMs > 0) {
      window.setTimeout(() => dismiss(id), durationMs)
    }
    return id
  }

  return {
    toasts,
    dismiss,
    success: (title: string, description?: string) => push({ type: 'success', title, description }),
    error: (title: string, description?: string) => push({ type: 'error', title, description }, 5200),
    info: (title: string, description?: string) => push({ type: 'info', title, description }),
    warning: (title: string, description?: string) => push({ type: 'warning', title, description }),
  }
}
