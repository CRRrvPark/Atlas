# Atlas public door (DNS + tunnel)

Approved hostname: **`desk.crookedriverranchrv.com`**. That name is **not in DNS yet**. This repo cannot create the record. www.crookedriverranchrv.com (guest marketing / Netlify) stays untouched. Do not use the HOA domain `crookedriverranch.com`.

Public surface is **`/api` only**. No browsable desk UI. No marketing page. Cloudflare Access is the human/browser wall. Installed apps send an Atlas **device token**, not a browser cookie.

Secrets (`CLOUDFLARE_TUNNEL_TOKEN`, tunnel credentials, Access tokens, `XAI_API_KEY`, bench webhook secret) stay on the **office machine**. Do not put them on the marketing Netlify site.

## 1. Create the tunnel (Cloudflare Zero Trust)

Matt must click this. The VM cannot finish it.

1. Open [Cloudflare Zero Trust](https://one.dash.cloudflare.com) → sign in to the park Cloudflare account (not a personal-only account if you can avoid it).
2. Left nav: **Networks** → **Tunnels**.
3. **Create a tunnel**.
4. Choose **Cloudflared**.
5. Name it `atlas-office-desk`. **Save tunnel**.
6. **Install connector** for the office computer OS (macOS / Windows). Copy the **token**. Paste it into office `atlas.env` as `CLOUDFLARE_TUNNEL_TOKEN=...`. Do not commit it. Do not put it on Netlify.
7. Stay on the tunnel → **Public Hostname** → **Add a public hostname**:
   - Subdomain: `desk`
   - Domain: `crookedriverranchrv.com` (the park guest domain — not `crookedriverranch.com`)
   - Path: `/api*`
   - Type: `HTTP`
   - URL: `127.0.0.1:3000`
   - Save.
8. If the dashboard also offers a catch-all for the same hostname with no path, **do not** point that at the desk UI. Either omit it or set it to an HTTP status 401. The in-repo `config.yml` refuses non-`/api` the same way.

After the connector is installed, run on the office machine (Atlas desktop already listening on `127.0.0.1:3000`):

```bash
npm run tunnel
```

or `cloudflared tunnel run --token "$CLOUDFLARE_TUNNEL_TOKEN"`.

If you created a named tunnel and downloaded a credentials JSON, copy `cloudflared/config.yml` to the office machine, replace `TUNNEL_UUID`, point `credentials-file` at that JSON, then `cloudflared tunnel --config /path/to/config.yml run`.

## 2. DNS CNAME (Name.com or Netlify — wherever the apex lives)

The CNAME **does not exist yet**. Create it at the DNS host that already answers for `crookedriverranchrv.com`. Do **not** change `www`.

Cloudflare’s tunnel page will show a target like `<TUNNEL_UUID>.cfargotunnel.com`. Use that exact target from the dashboard. Do not invent a UUID.

### If DNS is on Netlify (likely, because www is the marketing site)

1. [Netlify](https://app.netlify.com) → the **guest marketing** site for `www.crookedriverranchrv.com`.
2. **Domain management** → **DNS** (or **Set up Netlify DNS** if the apex is already there).
3. **Add a record**:
   - Type: `CNAME`
   - Name: `desk`
   - Value: `<TUNNEL_UUID>.cfargotunnel.com` (from the tunnel page)
   - TTL: default
4. Save. Do not add Atlas to the marketing deploy. Do not add env vars to Netlify.

### If DNS is still on Name.com

1. [Name.com](https://www.name.com) → **Domain list** → `crookedriverranchrv.com` → **Manage**.
2. **DNS Records** (or **DNSSEC / DNS**).
3. **Add record**:
   - Type: `CNAME`
   - Host: `desk`
   - Answer / target: `<TUNNEL_UUID>.cfargotunnel.com`
4. Save. Leave `www` and the apex pointing at the marketing site.

If Cloudflare asks to “delegate the domain” or change nameservers for the whole zone, **stop**. Only add this one CNAME. Do not move the marketing site.

## 3. Cloudflare Access (human/browser wall)

Apps must **not** depend on a CF Access cookie. Device tokens gate `/api`.

1. Zero Trust → **Access** → **Applications** → **Add an application** → **Self-hosted**.
2. **Application 1 — API bypass (phones)**
   - Name: `Atlas API`
   - Application domain: `desk.crookedriverranchrv.com`
   - Path: `/api`
   - Add policy → **Bypass** → include **Everyone** → Save.
   - This skips the browser login wall for `/api` so the iPhone can send `X-Atlas-Device-Token`. Atlas still 401s without a valid device token.
3. **Application 2 — human wall**
   - Name: `Atlas human wall`
   - Application domain: `desk.crookedriverranchrv.com` (no `/api` path)
   - Add policy → **Allow** → include only park **work** identities (rv-park Gmail and Zoho) **when you have those addresses**. They are not stored in this repo — do not invent them.
   - Add a **Block** / exclude for `mathew.birchard25@gmail.com`. Never allow personal Gmail.
   - Save.

A human who browses `https://desk.crookedriverranchrv.com/` hits Access, then gets empty **401** HTML with `noindex` (no desk UI). That is intentional.

Access is **not configured** until those clicks are done.

## 4. What this VM cannot do

- Create the `desk` CNAME
- Create the Cloudflare tunnel or Access apps
- Claim the hostname resolves
- Codesign the iPhone app
