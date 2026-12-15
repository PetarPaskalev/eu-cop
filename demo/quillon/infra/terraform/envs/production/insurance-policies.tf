# insurance-policies (production) — owned by insurance

module "insurance_policies_db" {
  source                = "../../modules/rds"
  env                   = "production"
  name                  = "insurance-policies"
  engine_version        = "16.4"
  instance_class        = "db.r6g.xlarge"
  storage_gb            = 100
  kms_key_arn           = module.kms_data.key_arn
  subnet_ids            = module.network.private_subnet_ids
  security_group_ids    = [aws_security_group.db.id]
  multi_az              = true
  backup_retention_days = 35
  tags                  = merge(local.tags, { Service = "insurance-policies" })
}

module "insurance_policies_iam" {
  source            = "../../modules/iam-service"
  env               = "production"
  service           = "insurance-policies"
  oidc_provider     = local.oidc_provider
  oidc_provider_arn = local.oidc_provider_arn
  statements = [
    {
      Effect   = "Allow"
      Action   = ["secretsmanager:GetSecretValue"]
      Resource = ["arn:aws:secretsmanager:eu-central-1:*:secret:quillon/production/insurance-policies/*"]
    },
  ]
  tags = merge(local.tags, { Service = "insurance-policies" })
}
