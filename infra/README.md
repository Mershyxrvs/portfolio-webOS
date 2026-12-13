# Deployment runbook — pf-web (Contabo VPS + Docker + Nginx + Terraform + GHCR)

Static Vite/React site. VPS serves the built `dist/` via an Nginx container.
CI (GitHub Actions) builds one immutable image per commit/tag, pushes it to
GHCR, and SSHes the VPS to pull + health-check + roll (auto-rollback on
failure). Terraform manages only Cloudflare DNS; the VPS is ordered manually
in Contabo and bootstrapped with `cloud-init.yaml`.

## 1. Order the VPS (manual, Contabo panel)

- Plan: 2 vCPU / 4 GB class, datacentre **Singapore** (closest to Bangkok),
  Ubuntu 24.04, SSH key auth.
- Paste `infra/cloud-init.yaml` as user-data after replacing
  `__DEPLOY_SSH_PUBLIC_KEY__` with the deploy key's **public** key.
- Note the public IPv4 — it goes into Terraform (`vps_ip`) and GitHub secrets.

## 2. DNS (Terraform, manual apply)

```sh
cd infra/terraform
cp terraform.tfvars.example terraform.tfvars   # fill in; gitignored
terraform init
terraform fmt -check -recursive .
terraform validate
terraform plan     # review every change
terraform apply    # only after review; CI never applies
```

Creates apex `A` + optional `www` `CNAME`, unproxied, TTL 300.
Cloudflare token scope: Zone → DNS → Edit, this zone only.

## 3. First boot on the VPS (as `deploy`)

```sh
ssh deploy@<VPS_IP>
git clone https://github.com/Mershyxrvs/portfolio-webOS.git /opt/pf-web-src
# ops files (compose/nginx/deploy.sh) are read from the repo checkout:
cp -r /opt/pf-web-src/* /opt/pf-web/ 2>/dev/null || true   # or clone directly into /opt/pf-web
cd /opt/pf-web
cat > .env <<'EOF'
IMAGE_TAG=latest
HTTP_PORT=80
HTTPS_PORT=443
EOF
chmod 600 .env
# GHCR pull auth (private image): classic/fine-grained token with read:packages
echo "<GHCR_TOKEN>" | docker login ghcr.io -u mershyxrvs --password-stdin
docker compose pull web        # prebuilt image; no building on the VPS
docker compose up -d web
curl -fs http://127.0.0.1/healthz
```

## 4. TLS (once DNS resolves to the VPS)

```sh
cd /opt/pf-web
# add to .env: DOMAIN=example.com  CERTBOT_EMAIL=you@example.com  USE_TLS=1
docker compose --profile tls up -d certbot     # issues cert, copies to site-certs volume
docker compose -f docker-compose.yml -f docker-compose.tls.yml up -d web
curl -fs https://<domain>/healthz
```

Renewal loop runs inside the certbot container every 12h; re-run the
`up -d web` line after a renewal that changes key material (cert files are
bind-mounted live, nginx picks them up on next reload/restart).

## 5. CI/CD after first deploy

GitHub repo secrets: `VPS_HOST`, `VPS_USER=deploy`, `VPS_SSH_KEY` (private
key matching the cloud-init public key). Every push to `main`:
test → build → prod audit → terraform fmt/validate → docker build/push
`ghcr.io/mershyxrvs/pf-web:sha-<7>` → Trivy scan → SSH
`infra/deploy.sh sha-<7>` (pull, up, `/healthz` gate, rollback to previous
tag on failure, prune dangling images). Tags `v*` push a named image but do
not auto-deploy.

## 6. Rollback (manual)

```sh
cd /opt/pf-web
infra/deploy.sh sha-<previous-good-7>
```

## 7. Secrets map

| Secret | Lives in | Scope |
|---|---|---|
| `VPS_SSH_KEY`, `VPS_HOST`, `VPS_USER` | GitHub repo secrets | SSH as `deploy` only |
| GHCR pull token | VPS docker config (`docker login`) | `read:packages` |
| `TF_VAR_cloudflare_api_token` | your shell / gitignored tfvars | Zone DNS Edit, one zone |
| `DOMAIN`, `CERTBOT_EMAIL`, ports | `/opt/pf-web/.env` (600) | this VPS only |

## Known follow-ups

- Dev-only audit criticals (Vitest/tinypool): upgrade Vitest past the fixed
  release in a dedicated PR; CI reports the full audit non-blocking meanwhile.
- Terraform state is local (gitignored) for v1 — move to a remote backend
  before distributing operation.
- Lazy per-window code-splitting was reverted (see `src/apps/registry.tsx`).
