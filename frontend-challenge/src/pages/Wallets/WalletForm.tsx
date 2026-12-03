import { useMutation, useQueryClient } from '@tanstack/react-query';
import { failedResponse } from '../../adapters/http';
import { ChevronDown } from 'lucide-react';
import { useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { removeSecondaryWallet, saveWallet } from '../../adapters/walletApi';
import { FormField } from '../../components/FormField';
import { fieldClass } from '../../components/FormField/fieldStyles';
import { networks, walletProviders } from '../../models/CheckoutModel';
import type { Network, WalletProvider } from '../../models/CheckoutModel';
import type { CollectorSession } from '../../models/ShoppingModel';
import { isNetwork, isWalletProvider, validateWallet, walletLabels, walletTitles } from '../../models/WalletModel';
import type { Wallet, WalletErrors, WalletSlot, WalletUpdate } from '../../models/WalletModel';
import { walletsOptions } from '../../state/queries';
import { replaceSession } from '../../state/session';

const selectClass = fieldClass + ' appearance-none pr-10 [&>option]:bg-card';
// Mobile: largura total, como o "Salvar" do perfil.
const primaryButton = 'h-10 min-w-32.75 max-sm:w-full rounded-[3px] bg-primary px-3 text-sm font-bold text-ink hover:bg-primary-light disabled:opacity-50';
const textButton = 'min-h-10 text-base font-medium text-text-accent hover:underline disabled:opacity-50';

interface WalletSectionProps {
  slot: WalletSlot;
  wallet?: Wallet;
  session: CollectorSession;
}

function WalletFields({ slot, wallet, session, onCancel }: WalletSectionProps & { onCancel?: () => void }) {
  const client = useQueryClient();
  const form = useRef<HTMLFormElement>(null);
  const [values, setValues] = useState<WalletUpdate>({
    label: wallet?.label ?? walletLabels[slot],
    address: wallet?.address ?? '',
    network: wallet?.network ?? 'Ethereum',
    provider: wallet?.provider ?? 'MetaMask',
    alias: wallet?.alias ?? '',
  });
  const [errors, setErrors] = useState<WalletErrors>({});
  const [message, setMessage] = useState('');
  const prefix = 'wallet-' + slot;

  function showErrors(next: WalletErrors) {
    setErrors(next);
    const first = Object.keys(next)[0];
    const target = first && form.current?.elements.namedItem(first);
    if (target instanceof HTMLElement) target.focus();
  }

  const save = useMutation({
    mutationFn: (input: WalletUpdate) => saveWallet(slot, input),
    scope: { id: 'wallets:' + session.id },
    onSuccess: wallets => {
      const current = client.getQueryData<CollectorSession | null>(['session']);
      if (current?.id !== session.id || current.expiresAt !== session.expiresAt) return;
      client.setQueryData(walletsOptions(session.id).queryKey, wallets);
      const saved = wallets.find(item => item.id === slot);
      if (saved) setValues({ label: saved.label, address: saved.address, network: saved.network, provider: saved.provider, alias: saved.alias });
    },
    onError: error => {
      const response = failedResponse<WalletErrors>(error);
      if (response?.status === 401) replaceSession(client, null);
      else if (response?.data?.fields) showErrors(response.data.fields);
      else setMessage(response?.data?.message ?? 'Não foi possível salvar a carteira. Tente novamente.');
    },
  });

  function edit<K extends keyof WalletUpdate>(field: K, value: WalletUpdate[K]) {
    save.reset();
    setMessage('');
    setValues(previous => ({ ...previous, [field]: value }));
    if (errors[field]) setErrors(previous => ({ ...previous, [field]: undefined }));
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (save.isPending) return;
    setMessage('');
    const next = validateWallet(values);
    if (Object.keys(next).length) showErrors(next);
    else {
      setErrors({});
      save.mutate(values);
    }
  }

  const invalid = (field: keyof WalletErrors) => (errors[field] ? true : undefined);
  const described = (field: keyof WalletErrors) => (errors[field] ? prefix + '-' + field + '-error' : undefined);

  return (
    <form ref={form} className='grid gap-8' onSubmit={submit} noValidate>
      <div className='grid gap-x-7 gap-y-6 sm:grid-cols-2'>
        <FormField id={prefix + '-label'} label='Apelido da carteira' required error={errors.label}>
          <input id={prefix + '-label'} name='label' value={values.label} maxLength={40} required readOnly={save.isPending}
            className={fieldClass} aria-invalid={invalid('label')} aria-describedby={described('label')}
            onChange={event => edit('label', event.target.value)} />
        </FormField>
        <FormField id={prefix + '-provider'} label='Tipo de carteira' required error={errors.provider}>
          <div className='relative'>
            <select id={prefix + '-provider'} name='provider' value={values.provider} disabled={save.isPending} required
              className={selectClass} aria-invalid={invalid('provider')} aria-describedby={described('provider')}
              onChange={event => { if (isWalletProvider(event.target.value)) edit('provider', event.target.value as WalletProvider); }}>
              {walletProviders.map(option => <option key={option}>{option}</option>)}
            </select>
            <ChevronDown size={20} aria-hidden className='pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-foreground' />
          </div>
        </FormField>
        <FormField id={prefix + '-network'} label='Rede' required error={errors.network}>
          <div className='relative'>
            <select id={prefix + '-network'} name='network' value={values.network} disabled={save.isPending} required
              className={selectClass} aria-invalid={invalid('network')} aria-describedby={described('network')}
              onChange={event => { if (isNetwork(event.target.value)) edit('network', event.target.value as Network); }}>
              {networks.map(option => <option key={option}>{option}</option>)}
            </select>
            <ChevronDown size={20} aria-hidden className='pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-foreground' />
          </div>
        </FormField>
        <FormField id={prefix + '-address'} label='Endereço da carteira' required error={errors.address}>
          <input id={prefix + '-address'} name='address' value={values.address} placeholder='Endereço 0x da carteira' maxLength={255}
            autoComplete='off' spellCheck={false} required readOnly={save.isPending} className={fieldClass}
            aria-invalid={invalid('address')} aria-describedby={described('address')}
            onChange={event => edit('address', event.target.value)} />
        </FormField>
        <FormField id={prefix + '-alias'} label='ENS ou carteira secundária (opcional)' error={errors.alias}>
          <input id={prefix + '-alias'} name='alias' value={values.alias} placeholder='nome.eth ou 0x…' maxLength={255}
            autoComplete='off' spellCheck={false} readOnly={save.isPending} className={fieldClass}
            aria-invalid={invalid('alias')} aria-describedby={described('alias')}
            onChange={event => edit('alias', event.target.value)} />
        </FormField>
      </div>
      <div className='flex flex-wrap items-center gap-5'>
        <button type='submit' className={primaryButton} disabled={save.isPending}>{save.isPending ? 'Salvando…' : 'Salvar carteira'}</button>
        {onCancel && <button type='button' className={textButton} onClick={onCancel} disabled={save.isPending}>Cancelar</button>}
        <div role='status' className='text-sm text-text-accent'>{save.isSuccess && 'Carteira salva.'}</div>
      </div>
      {message && <p role='alert' className='text-sm text-text-coral'>{message}</p>}
    </form>
  );
}

/** Seção "Carteira principal" ou "Carteira secundária", com estado vazio e "Adicionar", como no Figma. */
export function WalletForm({ slot, wallet, session }: WalletSectionProps) {
  const client = useQueryClient();
  const [adding, setAdding] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const titleId = 'wallet-' + slot + '-title';
  const secondary = slot === 'reserve';
  const open = Boolean(wallet) || adding;

  const remove = useMutation({
    mutationFn: removeSecondaryWallet,
    scope: { id: 'wallets:' + session.id },
    onSuccess: wallets => {
      client.setQueryData(walletsOptions(session.id).queryKey, wallets);
      setConfirming(false);
      setAdding(false);
    },
    onError: error => {
      if (failedResponse<WalletErrors>(error)?.status === 401) replaceSession(client, null);
    },
  });

  return (
    <section aria-labelledby={titleId} className='grid gap-8'>
      <div className='grid gap-2'>
        <div className='flex flex-wrap items-center justify-between gap-x-6 gap-y-2'>
          <h2 id={titleId} className='text-[1.0625rem] leading-4 font-bold text-foreground'>{walletTitles[slot]}</h2>
          <div className='flex flex-wrap items-center gap-6'>
            {secondary && (
              <button
                type='button'
                aria-pressed={!wallet}
                disabled={!wallet || remove.isPending}
                onClick={() => setConfirming(true)}
                className='flex min-h-10 items-center gap-2 text-sm text-foreground disabled:cursor-default'
              >
                <span aria-hidden className='grid size-4 place-items-center rounded-full border-[1.5px] border-primary'>
                  {!wallet && <span className='size-2 rounded-full bg-primary' />}
                </span>
                Igual à carteira principal
              </button>
            )}
            {!open && <button type='button' className={textButton} onClick={() => setAdding(true)}>Adicionar</button>}
          </div>
        </div>
        {!secondary && (
          <p className='text-sm text-text-secondary'>Estas carteiras ficam disponíveis no pagamento e para receber NFTs comprados.</p>
        )}
        {!open && (
          <p className='text-sm text-text-secondary'>
            {secondary ? 'Você ainda não adicionou uma carteira secundária.' : 'Você ainda não adicionou uma carteira principal.'}
          </p>
        )}
      </div>

      {confirming && wallet && (
        <div role='alertdialog' aria-labelledby={titleId + '-confirm'} className='grid gap-3 rounded-[3px] border border-border-soft bg-card p-4'>
          <p id={titleId + '-confirm'} className='text-sm text-foreground'>
            Remover a carteira secundária? A carteira principal passa a ser usada no lugar dela.
          </p>
          <div className='flex flex-wrap gap-5'>
            <button type='button' className={primaryButton} disabled={remove.isPending} onClick={() => remove.mutate()}>
              {remove.isPending ? 'Removendo…' : 'Remover carteira'}
            </button>
            <button type='button' className={textButton} disabled={remove.isPending} onClick={() => setConfirming(false)}>Cancelar</button>
          </div>
          {remove.isError && <p role='alert' className='text-sm text-text-coral'>Não foi possível remover a carteira. Tente novamente.</p>}
        </div>
      )}

      {open && (
        // Sem key por estado: ao salvar uma carteira nova o formulário continua montado e mostra "Carteira salva.".
        <WalletFields
          slot={slot}
          wallet={wallet}
          session={session}
          onCancel={wallet ? undefined : () => setAdding(false)}
        />
      )}
    </section>
  );
}
