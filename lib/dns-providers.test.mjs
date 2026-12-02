import assert from 'node:assert/strict';
import { test } from 'node:test';
import { identifyDnsProvider } from './dns-providers.ts';

test('recognizes Cloudflare nameservers with DNS case and trailing-dot variations', () => {
  assert.equal(identifyDnsProvider(['Alice.NS.Cloudflare.com.', 'bob.ns.cloudflare.com']), 'cloudflare');
});
test('recognizes GoDaddy and Namecheap DNS hosting', () => {
  assert.equal(identifyDnsProvider(['ns01.domaincontrol.com', 'ns02.domaincontrol.com']), 'godaddy');
  assert.equal(identifyDnsProvider(['dns1.registrar-servers.com', 'dns2.registrar-servers.com']), 'namecheap');
});
test('recognizes Route 53 across its nameserver domains', () => {
  assert.equal(identifyDnsProvider(['ns-1.awsdns-10.com', 'ns-2.awsdns-20.co.uk']), 'route53');
});
test('does not guess for custom or empty nameservers', () => {
  assert.equal(identifyDnsProvider(['ns1.customer.example']), null);
  assert.equal(identifyDnsProvider([]), null);
});
test('rejects lookalike domain suffixes', () => {
  assert.equal(identifyDnsProvider(['alice.ns.cloudflare.com.attacker.example']), null);
  assert.equal(identifyDnsProvider(['ns01.fakedomaincontrol.com']), null);
});
test('does not pick a provider when nameservers disagree', () => {
  assert.equal(identifyDnsProvider(['alice.ns.cloudflare.com', 'ns01.domaincontrol.com']), null);
  assert.equal(identifyDnsProvider(['alice.ns.cloudflare.com', 'ns1.custom.example']), null);
});
