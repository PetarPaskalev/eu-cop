# savings (production) — owned by savings

module "savings_db" {
  source                = "../../modules/rds"
  env                   = "production"
  name                  = "savings"
  engine_version        = "16.4"
  instance_class        = "db.r6g.xlarge"
  storage_gb            = 20
  kms_key_arn           = module.kms_data.key_arn
  subnet_ids            = module.network.private_subnet_ids
  security_group_ids    = [aws_security_group.db.id]
  multi_az              = true
  backup_retention_days = 35
  tags                  = merge(local.tags, { Service = "savings" })
}

module "savings_iam" {
  source            = "../../modules/iam-service"
  env               = "production"
  service           = "savings"
  oidc_provider     = local.oidc_provider
  oidc_provider_arn = local.oidc_provider_arn
  statements = [
    {
      Effect   = "Allow"
      Action   = ["secretsmanager:GetSecretValue"]
      Resource = ["arn:aws:secretsmanager:eu-central-1:*:secret:quillon/production/savings/*"]
    },
  ]
  tags = merge(local.tags, { Service = "savings" })
}
