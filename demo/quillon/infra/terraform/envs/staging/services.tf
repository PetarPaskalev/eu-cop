# Staging shares one small RDS instance (one database per service) to keep costs down.

module "shared_db" {
  source                = "../../modules/rds"
  env                   = "staging"
  name                  = "shared"
  engine_version        = "16.4"
  instance_class        = "db.t4g.medium"
  storage_gb            = 50
  kms_key_arn           = module.kms_data.key_arn
  subnet_ids            = module.network.private_subnet_ids
  security_group_ids    = [aws_security_group.db.id]
  multi_az              = false
  backup_retention_days = 3
  tags                  = local.tags
}

locals {
  staging_services = [
    "payments",
    "cards",
    "ledger",
    "statements",
    "notifications",
    "savings",
    "budgeting",
    "merchants",
    "rewards",
    "documents",
    "audit-log",
    "search",
    "scheduler",
    "webhooks",
    "fx",
    "open-banking",
    "insurance-policies",
    "disputes",
    "tax-reports",
    "referrals",
    "reporting",
    "gateway-bff",
  ]
}

module "service_iam" {
  for_each          = toset(local.staging_services)
  source            = "../../modules/iam-service"
  env               = "staging"
  service           = each.key
  oidc_provider     = local.oidc_provider
  oidc_provider_arn = local.oidc_provider_arn
  statements        = []
  tags              = local.tags
}
