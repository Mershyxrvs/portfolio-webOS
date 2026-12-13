# DNS for the apex domain -> Contabo VPS.
# Records are unproxied (proxied = false) on purpose: Let's Encrypt HTTP-01
# validation and the site itself must reach the VPS directly. The VPS runs
# its own TLS (nginx + certbot sidecar), so Cloudflare proxying is unneeded.

resource "cloudflare_record" "apex" {
  zone_id = var.cloudflare_zone_id
  name    = var.dns_name
  type    = "A"
  value   = var.vps_ip
  ttl     = 300
  proxied = false
  comment = "pf-web apex -> Contabo VPS (managed by terraform, ${var.environment})"
}

resource "cloudflare_record" "www" {
  count = var.www_enabled ? 1 : 0

  zone_id = var.cloudflare_zone_id
  name    = "www"
  type    = "CNAME"
  value   = var.domain_name
  ttl     = 300
  proxied = false
  comment = "pf-web www -> apex (managed by terraform, ${var.environment})"
}
