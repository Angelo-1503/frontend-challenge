import { Eye, EyeOff } from 'lucide-react';
import { useState } from 'react';
import type { ComponentProps } from 'react';

type PasswordInputProps = Omit<ComponentProps<'input'>, 'type'> & {
  /** Completa o nome do botão: "Mostrar senha", "Ocultar confirmação"… */
  toggleLabel: string;
  toggleClassName?: string;
};

/** Campo de senha com o botão de mostrar/ocultar usado em login, cadastro e perfil. */
export function PasswordInput({ toggleLabel, className = '', toggleClassName = 'size-10', ...props }: PasswordInputProps) {
  const [visible, setVisible] = useState(false);

  return (
    <div className='relative'>
      <input {...props} type={visible ? 'text' : 'password'} className={className + ' pr-12'} />
      <button
        type='button'
        aria-label={(visible ? 'Ocultar ' : 'Mostrar ') + toggleLabel}
        aria-pressed={visible}
        onClick={() => setVisible(!visible)}
        className={'absolute inset-y-0 right-1 my-auto grid place-items-center rounded-md text-secondary hover:text-foreground ' + toggleClassName}
      >
        {visible ? <Eye size={20} aria-hidden /> : <EyeOff size={20} aria-hidden />}
      </button>
    </div>
  );
}
