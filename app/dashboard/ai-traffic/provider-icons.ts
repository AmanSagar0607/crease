/** Reviewed local marks; unknown providers use cached server discovery. */
import registry from './provider-registry.json';
export type ProviderIcon = { label: string; file: string; darkFile?: string };
const providers: Record<string, ProviderIcon> = registry.providers;
const aliases: Record<string, string> = registry.aliases;
export function providerIcon(name: string, organization?: string): ProviderIcon | null {
  const id = aliases[name.trim().toLowerCase()] || (organization && aliases[organization.trim().toLowerCase()]);
  return id ? providers[id] || null : null;
}
/** Unrecognized providers remain distinguishable while logo discovery runs. */
export function providerMonogram(name: string): string {
  const letters = name.replace(/[^A-Za-z0-9]/g, '');
  return letters.slice(0, 2).toUpperCase() || '?';
}
