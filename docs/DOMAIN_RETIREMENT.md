# Public demo domain retirement

Decision date: **2026-12-03**.

The separate `feastfrenzy.dev` public demo is being retired. The registrar's notice lists expiry on **2026-12-14** and automatic renewal as disabled. The project remains available as source code and as a self-hostable portfolio example.

## Repository changes

- The README no longer advertises a live public demo; it links to local setup.
- Production frontend builds default to same-origin `/api/v1` instead of the former domain.
- Server deployments require an explicit frontend origin and hostname configuration.
- The former automatic SSH deployment workflow is removed. CI checks and builds remain.
- Deployment documentation uses reserved `example.com` hostnames as examples.

No replacement hosted demo has been provisioned. A future instance could use a subdomain of the owner's existing portfolio domain, but it still needs hosting, TLS and a reviewed deployment.

## Operator checklist

The items below are external operations. This repository change alone does **not** establish that they have been completed. Verify and record their state in the hosting and registrar accounts:

- [ ] Confirm the old registration still has automatic renewal disabled; do not delete the registration early or renew it unintentionally.
- [ ] Export/inventory the domain's DNS records, redirects, proxy/tunnel routes and monitoring checks. Remove only the entries belonging to the retired demo.
- [ ] Inspect the actual server before changing it. Back up any application data that must be retained.
- [ ] Stop only FeastFrenzy's dedicated application containers/processes if the deployment is no longer needed. Preserve shared services and volumes.
- [ ] Remove the retired hostname's Nginx virtual host, proxy routes and certificate-renewal configuration after checking for shared certificates or listeners.
- [ ] Remove unused deployment credentials and dedicated hosting resources after checking what else uses them. Domain expiry does not cancel hosting charges.
- [ ] Replace any remaining external CV/social/bookmark references controlled by the owner; existing copies of previously distributed links cannot be rewritten.
- [ ] If the application survives on another host, rebuild its frontend and remove the old origin from its deployed API/CORS configuration. Do not send API requests or credentials to a released domain.

The GitHub repository should remain available. Retiring the public domain is separate from archiving or deleting the project.
