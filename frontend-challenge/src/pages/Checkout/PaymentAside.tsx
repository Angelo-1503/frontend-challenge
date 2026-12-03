import { Link } from '@tanstack/react-router';
import type { LinkProps } from '@tanstack/react-router';
import { Wallet as WalletIcon } from 'lucide-react';
import { NftArtwork } from '../../components/NftArtwork';
import { walletProviders } from '../../models/CheckoutModel';
import type { WalletProvider } from '../../models/CheckoutModel';
import type { CartQuote } from '../../models/ShoppingModel';
import type { Wallet } from '../../models/WalletModel';
import { tokenIdFromTitle } from '../../utils/tokenId';

function shortAddress(address: string) {
  return address.startsWith('0x') && address.length > 12 ? address.slice(0, 6) + '…' + address.slice(-4) : address;
}

function RadioMark({ checked }: { checked: boolean }) {
  return (
    <span aria-hidden className={'grid size-4 shrink-0 place-items-center rounded-full border-[1.2px] ' + (checked ? 'border-primary' : 'border-border-soft sm:border-primary')}>
      {checked && <span className='size-2 rounded-full bg-primary sm:size-2.5' />}
    </span>
  );
}

/** "Seus NFTs": itens da cotação com totais, como no layout desktop. */
export function OrderLines({ quote }: { quote: CartQuote }) {
  return (
    <section aria-labelledby='checkout-items' className='grid gap-3'>
      <h2 id='checkout-items' className='text-[1.0625rem] leading-4 font-bold text-foreground'>Seus NFTs</h2>
      <table className='w-full text-left'>
        <thead>
          <tr className='border-b border-primary/30 text-base leading-4 text-foreground'>
            <th scope='col' className='pb-3 font-bold'>NFTs</th>
            <th scope='col' className='pb-3 text-right font-medium'>Subtotal</th>
          </tr>
        </thead>
        <tbody>
          {quote.items.map(item => (
            <tr key={item.nftId + ':' + item.editionId}>
              <td className='pt-3'>
                <div className='flex min-h-12 items-center gap-2 bg-card pl-1 sm:min-h-17.5'>
                  <div className='size-12 shrink-0 overflow-hidden rounded-lg sm:size-17.5'>
                    <NftArtwork nft={item} decorative lazy />
                  </div>
                  <div className='grid min-w-0 gap-1.5'>
                    <p className='text-sm leading-4 font-bold text-foreground sm:text-base'>{item.title}</p>
                    <p className='text-xs leading-4 text-secondary sm:text-sm'>ID do token: {tokenIdFromTitle(item.title)}</p>
                  </div>
                </div>
              </td>
              <td className='pt-3 align-middle'>
                <div className='flex min-h-12 items-center justify-end gap-2 bg-card pr-1 whitespace-nowrap max-sm:flex-col max-sm:items-end max-sm:justify-center sm:min-h-17.5 sm:gap-4 sm:pr-4'>
                  <span className='text-sm text-text-secondary'><span className='sr-only'>Edição {item.edition}, quantidade </span>(x {item.quantity})</span>
                  <span className='text-base leading-4 font-bold text-text-accent sm:text-lg'>{item.total} ETH</span>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}

/** `showTotal={false}`: o resumo mobile já mostra o total no cabeçalho expansível. */
export function QuoteTotals({ quote, showTotal = true }: { quote: CartQuote; showTotal?: boolean }) {
  return (
    <section aria-label='Resumo dos valores' className='grid gap-3'>
      <p className='text-sm leading-4 text-foreground'>
        {quote.coupon
          ? <>Cupom <strong className='text-text-accent'>{quote.coupon}</strong> aplicado. <Link to='/cart' className='text-text-accent hover:underline'>Alterar no carrinho</Link></>
          : <>Tem um código promocional? <Link to='/cart' className='text-text-accent hover:underline'>Aplique aqui</Link></>}
      </p>
      <dl className='grid gap-3 text-foreground'>
        <div className='flex items-center justify-between'><dt className='text-[.9375rem]'>Subtotal</dt><dd className='text-lg leading-4'>{quote.subtotal} ETH</dd></div>
        <div className='flex items-center justify-between'>
          <dt className='text-[.9375rem]'>Desconto{quote.coupon ? ' (' + quote.coupon + ')' : ''}</dt>
          <dd className='text-[.9375rem]'>(-) {quote.discount} ETH</dd>
        </div>
        <div className='grid grid-cols-[1fr_auto] items-center'>
          <dt className='text-[.9375rem]'>Taxa de rede</dt><dd className='text-lg leading-4'>{quote.networkFee} ETH</dd>
          <dd className='col-span-full mt-3 text-xs leading-4 text-text-accent'>Taxa estimada</dd>
        </div>
        {showTotal && <div className='flex items-center justify-between border-t border-primary/30 pt-3 font-bold sm:px-10.5'>
          <dt className='text-base leading-4'>Total</dt>
          <dd className='text-lg leading-4 text-text-accent'>{quote.total} ETH</dd>
        </div>}
      </dl>
    </section>
  );
}

/** Mobile: carteiras cadastradas em cartões ("Carteira conectada"), como no frame mobile. */
export function WalletCards({ wallets, walletId, disabled, manageWallets, onSelect }: {
  wallets: Wallet[];
  walletId: string;
  disabled: boolean;
  manageWallets: LinkProps;
  onSelect: (wallet: Wallet) => void;
}) {
  return (
    <fieldset className='grid gap-4 sm:hidden' disabled={disabled}>
      <div className='flex items-center justify-between'>
        <legend className='float-left text-base leading-4 font-bold text-foreground'>Carteira conectada</legend>
        <Link {...manageWallets} className='text-sm leading-4 font-bold text-text-accent'>Trocar carteira</Link>
      </div>
      <div className='grid gap-5'>
        {wallets.map(wallet => (
          <label key={wallet.id} className='relative flex min-h-23.25 cursor-pointer items-center gap-4 rounded-[14px] bg-card px-4.75 py-3.5 has-focus-visible:outline-2 has-focus-visible:outline-ring'>
            <input type='radio' name='wallet' className='absolute inset-0 cursor-pointer appearance-none rounded-[14px] opacity-0' checked={wallet.id === walletId} onChange={() => onSelect(wallet)} />
            <RadioMark checked={wallet.id === walletId} />
            <span className='grid min-w-0 gap-1.5'>
              <strong className='text-base leading-4 text-foreground'>{wallet.label}</strong>
              <span className='text-sm leading-5.5 break-all text-text-secondary'>
                {shortAddress(wallet.address)}<br />Rede {wallet.network === 'Ethereum' ? 'principal Ethereum' : wallet.network}
              </span>
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

const providerMarks: Record<WalletProvider, string> = { WalletConnect: 'W', MetaMask: 'M', 'Coinbase Wallet': '' };

/** "Carteira e rede": aplicativo usado para assinar a compra. */
export function ProviderOptions({ provider, disabled, onSelect }: {
  provider: WalletProvider;
  disabled: boolean;
  onSelect: (provider: WalletProvider) => void;
}) {
  return (
    <fieldset aria-labelledby='checkout-providers' disabled={disabled} className='grid gap-4'>
      <h2 id='checkout-providers' className='text-base leading-4 font-bold text-foreground sm:text-[1.0625rem]'>Carteira e rede</h2>
      <div className='grid gap-4 sm:mt-1'>
        {walletProviders.map(option => {
          const checked = option === provider;
          return (
            <label
              key={option}
              className={
                'relative flex min-h-16.25 cursor-pointer items-center gap-3 rounded-[15px] bg-card px-3.5 has-focus-visible:outline-2 has-focus-visible:outline-ring ' +
                'sm:min-h-11.25 sm:flex-row-reverse sm:justify-end sm:rounded-[3px] sm:border sm:bg-transparent sm:px-3 ' +
                (checked ? 'sm:border-primary' : 'sm:border-border')
              }
            >
              <input type='radio' name='provider' className='absolute inset-0 cursor-pointer appearance-none opacity-0' checked={checked} onChange={() => onSelect(option)} />
              <span className='flex flex-1 items-center gap-3 sm:flex-none'>
                <span aria-hidden className='grid size-10 place-items-center rounded-full border border-border bg-surface-raised text-sm font-bold text-text-accent sm:hidden'>
                  {providerMarks[option] || <WalletIcon size={20} />}
                </span>
                <span className='text-sm text-foreground sm:text-[.9375rem]'>{option}</span>
              </span>
              <RadioMark checked={checked} />
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
