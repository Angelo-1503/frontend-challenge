import type { ReactNode } from 'react';

/** Rótulo, asterisco de obrigatório e mensagem de erro (com id `${id}-error`), como nos formulários do Figma. */
export function FormField({ id, label, required = false, error, children }: {
  id: string;
  label: string;
  required?: boolean;
  error?: string;
  children: ReactNode;
}) {
  return (
    <div className='grid content-start gap-2.5'>
      <div className='flex h-7.25 items-end'>
        <label htmlFor={id} className='text-[.9375rem] leading-4 text-foreground'>{label}</label>
        {/* Fora do <label> para não entrar no nome acessível; o campo usa o atributo required. */}
        {required && <span aria-hidden className='ml-0.5 -translate-y-1 text-[1.375rem] leading-none text-text-coral'>*</span>}
      </div>
      {children}
      {error && <p id={id + '-error'} role='alert' className='text-xs text-text-coral'>{error}</p>}
    </div>
  );
}
