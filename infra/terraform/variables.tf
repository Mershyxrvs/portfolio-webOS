variable "environment" {
  description = "Deployment environment name (used in tags)."
  type        = string
  default     = "production"
}

variable "domain_name" {
  description = "Apex domain served by the VPS, e.g. example.com. Must match the Cloudflare zone."
  type        = string

  validation {
    condition     = can(regex("^([a-z0-9]([a-z0-9-]*[a-z0-9])?\\.)+[a-z]{2,}$", var.domain_name))
    error_message = "domain_name must be a bare apex domain like example.com (no scheme, no path)."
  }
}

variable "dns_name" {
  description = "Cloudflare record name for the apex. \"@\" is the zone apex in Cloudflare."
  type        = string
  default     = "@"
}

variable "vps_ip" {
  description = "Public IPv4 of the manually ordered Contabo VPS (Ubuntu 24.04). DNS points here."
  type        = string

  validation {
    condition     = can(cidrhost("${var.vps_ip}/32", 0))
    error_message = "vps_ip must be a single IPv4 address."
  }
}

variable "cloudflare_zone_id" {
  description = "Cloudflare zone ID for domain_name (Dashboard -> domain -> Overview, right sidebar)."
  type        = string
  sensitive   = true
}

variable "cloudflare_api_token" {
  description = "Cloudflare API token scoped to Zone:DNS:Edit for this zone only. Supply via TF_VAR_cloudflare_api_token or a gitignored tfvars file; never commit it."
  type        = string
  sensitive   = true
}

variable "www_enabled" {
  description = "Create a www CNAME record pointing at the apex."
  type        = bool
  default     = true
}

variable "admin_ssh_cidr" {
  description = "Your home/office IP in CIDR form (e.g. 203.0.113.4/32). Reserved for future firewall resources; SSH (22) is restricted at the VPS by ufw/cloud-init — keep it off the public internet."
  type        = string

  validation {
    condition     = can(cidrhost(var.admin_ssh_cidr, 0)) && !strcontains(var.admin_ssh_cidr, "0.0.0.0/0")
    error_message = "admin_ssh_cidr must be a specific CIDR such as 203.0.113.4/32, never 0.0.0.0/0."
  }
}

variable "ssh_public_key" {
  description = "Deploy user's SSH public key (informational for this stack; the key itself is installed by cloud-init at VPS order time)."
  type        = string
  default     = ""
}
