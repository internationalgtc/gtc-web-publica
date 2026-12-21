import type { ReactNode } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'

// react-query solo lo usan el Blog y el artículo de Leax: el proveedor vive aquí
// y se carga junto a esas dos páginas, no en el primer paquete de la portada.
// El cliente es único para que la caché se comparta entre /blog y /blog/:id.
const queryClient = new QueryClient()

export function ProveedorConsultas({ children }: { children: ReactNode }) {
  return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
}
