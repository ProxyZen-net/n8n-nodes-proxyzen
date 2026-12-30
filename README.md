# n8n-nodes-proxyzen

n8n community node for [ProxyZen](https://proxyzen.net/): buy, renew and list private **IPv4 / IPv6** proxies and **residential / mobile** traffic, and get ready-to-use proxy URLs for your workflows.

[Installation](#installation) · [Credentials](#credentials) · [Operations](#operations) · [Example](#example-request-a-page-through-a-residential-proxy) · [Resources](#resources)

## Installation

Follow the [n8n community nodes guide](https://docs.n8n.io/integrations/community-nodes/installation/) and install `n8n-nodes-proxyzen`.

## Credentials

1. Create an account at [proxyzen.net](https://proxyzen.net/).
2. Create an API key: https://proxyzen.net/cabinet/api
3. In n8n, add a **ProxyZen API** credential and paste the key.

## Operations

| Resource | Operations |
|---|---|
| Account | Get Balance |
| Country | Get Many, Get Prices |
| IPv4 / IPv6 Proxy | Buy, Get Many, Renew, Set Auto-Renewal |
| Residential / Mobile Traffic | Buy, Get Plans, Get Proxy URL |

**Buy** and **Renew** spend money from your ProxyZen balance, once for each input item. Leave n8n's *Retry On Fail* off for these operations: a repeated request can buy twice. The same applies when an AI agent uses the node as a tool.

## Example: request a page through a residential proxy

1. Add **ProxyZen** → *Residential / Mobile Traffic* → *Get Proxy URL* and choose a country.
2. Add an **HTTP Request** node after it.
3. In the HTTP Request node, open *Options* → *Proxy* and enter `{{ $json.proxyUrl }}`.

By default new connections get a new IP. Turn on **Keep the Same IP** to hold one address for up to 120 minutes.

The proxy URL contains your proxy login and password. It is stored in the workflow's execution data, so don't share exported executions.

## Resources

- [ProxyZen API documentation](https://proxyzen.net/en/api)
- [n8n community nodes documentation](https://docs.n8n.io/integrations/#community-nodes)
- [Prices](https://proxyzen.net/en/prices)

## License

[MIT](LICENSE)
