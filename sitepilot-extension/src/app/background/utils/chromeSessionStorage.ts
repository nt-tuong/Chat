/** Minimal chrome.storage.session helpers — local, no shared utils dependency */
export async function getSessionStorageValue<T>(
  key: string,
): Promise<T | undefined> {
  if (typeof chrome === 'undefined') return undefined;

  const data = await chrome.storage?.session?.get(key);
  if (!data || !(key in data)) return undefined;

  return data[key] as T;
}

export async function setSessionStorageValue<V>(
  key: string,
  value: V,
): Promise<void> {
  if (typeof chrome === 'undefined') return;

  await chrome.storage?.session?.set({ [key]: value });
}
