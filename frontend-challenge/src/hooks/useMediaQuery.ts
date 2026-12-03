import { useSyncExternalStore } from 'react';

/**
 * Renderiza só a variante do breakpoint atual quando duplicar o conteúdo no DOM (oculto por CSS)
 * repetiria valores importantes para leitores de tela, como o total do pedido.
 */
export function useMediaQuery(query: string) {
  return useSyncExternalStore(
    notify => {
      const list = window.matchMedia(query);
      list.addEventListener('change', notify);
      return () => list.removeEventListener('change', notify);
    },
    () => window.matchMedia(query).matches,
    () => false,
  );
}
