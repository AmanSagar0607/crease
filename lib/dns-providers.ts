export const DNS_PROVIDERS = [
  {
    id: 'cloudflare', name: 'Cloudflare',
    instructions: 'Open Cloudflare, select your domain, then go to DNS → Records → Add record. Choose TXT and paste the name and value shown below.',
    helpUrl: 'https://developers.cloudflare.com/dns/manage-dns-records/how-to/create-dns-records/',
  },
  {
    id: 'godaddy', name: 'GoDaddy',
    instructions: 'Open your GoDaddy Domain Portfolio, select the domain, then open DNS → Add New Record. Choose TXT and paste the name and value shown below.',
    helpUrl: 'https://www.godaddy.com/help/add-a-txt-record-19232',
  },
  {
    id: 'namecheap', name: 'Namecheap',
    instructions: 'Open Namecheap → Domain List → Manage → Advanced DNS. Under Host Records, add a TXT Record using the name and value shown below.',
    helpUrl: 'https://www.namecheap.com/support/knowledgebase/article.aspx/434/2237/how-do-i-set-up-host-records-for-a-domain/',
  },
  {
    id: 'route53', name: 'Amazon Route 53',
    instructions: 'Open Route 53 → Hosted zones, select your DNS zone, then choose Create record. Select TXT and paste the name and value shown below.',
    helpUrl: 'https://docs.aws.amazon.com/Route53/latest/DeveloperGuide/resource-record-sets-creating.html',
  },
] as const;

export type DnsProviderId = typeof DNS_PROVIDERS[number]['id'];
export type DnsProviderResult = { providerId: DnsProviderId | null; zone: string | null; nameservers: string[] };

/** Nameservers identify the DNS host, not the registrar or a domain's legal owner. */
export function identifyDnsProvider(nameservers: readonly string[]): DnsProviderId | null {
  function identify(value: string): DnsProviderId | null {
    const name = value.toLowerCase().replace(/\.$/, '');
    if (name.endsWith('.ns.cloudflare.com') || name.endsWith('.secondary.cloudflare.com')) return 'cloudflare';
    if (name.endsWith('.domaincontrol.com')) return 'godaddy';
    if (name.endsWith('.registrar-servers.com')) return 'namecheap';
    if (/\.awsdns-\d+\.(com|net|org|co\.uk)$/.test(name)) return 'route53';
    return null;
  }
  const provider = nameservers[0] ? identify(nameservers[0]) : null;
  return provider && nameservers.every(name => identify(name) === provider) ? provider : null;
}
