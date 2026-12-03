/** Deriva o ID do token exibido no carrinho e no recibo a partir do título ("Emerald Ape #042" → "#0042"). */
export function tokenIdFromTitle(title: string) {
  const [, number = ''] = title.split('#');
  return '#' + number.trim().padStart(4, '0');
}
