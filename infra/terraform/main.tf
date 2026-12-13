terraform {
  required_version = ">= 1.5.0"

  required_providers {
    cloudflare = {
      source  = "cloudflare/cloudflare"
      version = "~> 4.0"
    }
  }

  # Local backend for v1 (single operator, small VPS). State is gitignored;
  # back it up encrypted off-box. Move to a remote backend (S3/GCS) before
  # anyone else operates this stack.
  backend "local" {
    path = "terraform.tfstate"
  }
}

# Cloudflare is the DNS host only. The Contabo VPS itself is ordered manually
# in the Contabo panel (no mature official Contabo TF provider); bootstrap is
# infra/cloud-init.yaml. This stack manages DNS records pointing at that VPS.
provider "cloudflare" {
  api_token = var.cloudflare_api_token
}

locals {
  common_tags = {
    project     = "pf-web"
    environment = var.environment
    managed_by  = "terraform"
  }
}
