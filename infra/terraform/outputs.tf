output "site_url" {
  description = "Public site URL once DNS propagates and TLS is enabled (see infra/README.md)."
  value       = "https://${var.domain_name}"
}

output "apex_record_id" {
  description = "Cloudflare ID of the apex A record."
  value       = cloudflare_record.apex.id
}

output "vps_ip" {
  description = "Contabo VPS IPv4 that DNS points at."
  value       = var.vps_ip
}

output "ssh_hint" {
  description = "How to reach the VPS as the deploy user (key installed via cloud-init)."
  value       = "ssh deploy@${var.vps_ip}"
}
