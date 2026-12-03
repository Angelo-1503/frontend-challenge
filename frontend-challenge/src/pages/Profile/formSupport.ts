export function focusField(form: HTMLFormElement | null, fields: Record<string, string>) {
  const name = Object.keys(fields)[0];
  const field = name && form?.elements.namedItem(name);
  if (field instanceof HTMLElement) field.focus();
}


