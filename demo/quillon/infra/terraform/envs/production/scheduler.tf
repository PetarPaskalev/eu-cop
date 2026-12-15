# scheduler (production) — owned by platform

module "scheduler_db" {
  source                = "../../modules/rds"
  env                   = "production"
  name                  = "scheduler"
  engine_version        = "16.4"
  instance_class        = "db.r6g.xlarge"
  storage_gb            = 20
  kms_key_arn           = module.kms_data.key_arn
  subnet_ids            = module.network.private_subnet_ids
  security_group_ids    = [aws_security_group.db.id]
  multi_az              = true
  backup_retention_days = 35
  tags                  = merge(local.tags, { Service = "scheduler" })
}

module "scheduler_iam" {
  source            = "../../modules/iam-service"
  env               = "production"
  service           = "scheduler"
  oidc_provider     = local.oidc_provider
  oidc_provider_arn = local.oidc_provider_arn
  statements = [
    {
      Effect   = "Allow"
      Action   = ["secretsmanager:GetSecretValue"]
      Resource = ["arn:aws:secretsmanager:eu-central-1:*:secret:quillon/production/scheduler/*"]
    },
  ]
  tags = merge(local.tags, { Service = "scheduler" })
}
