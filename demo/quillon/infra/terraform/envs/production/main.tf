terraform {
  required_version = ">= 1.9"
  backend "s3" {
    bucket = "quillon-tfstate"
    key    = "production/terraform.tfstate"
    region = "eu-central-1"
  }
  required_providers {
    aws        = { source = "hashicorp/aws", version = "~> 6.14" }
    kubernetes = { source = "hashicorp/kubernetes", version = "~> 2.38" }
  }
}

provider "aws" {
  region = "eu-central-1"
  default_tags {
    tags = { env = "production", owner = "team-platform", repo = "quillon" }
  }
}

provider "aws" {
  alias  = "dr"
  region = "eu-west-1"
}

variable "ecr_registry" { type = string }
variable "memory_image_tag" { type = string }
variable "kms_restricted_key_arn" { type = string }

module "kyc_vault" {
  source      = "../../modules/kyc-vault"
  env         = "production"
  kms_key_arn = var.kms_restricted_key_arn
}

module "care_audio" {
  source         = "../../modules/s3-bucket"
  name           = "quillon-care-audio-production"
  expire_days    = 90
  kms_key_arn    = var.kms_restricted_key_arn
}
