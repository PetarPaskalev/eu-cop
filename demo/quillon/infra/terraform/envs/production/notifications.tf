# notifications (production) — owned by lifecycle

module "notifications_db" {
  source                = "../../modules/rds"
  env                   = "production"
  name                  = "notifications"
  engine_version        = "16.4"
  instance_class        = "db.r6g.large"
  storage_gb            = 100
  kms_key_arn           = module.kms_data.key_arn
  subnet_ids            = module.network.private_subnet_ids
  security_group_ids    = [aws_security_group.db.id]
  multi_az              = true
  backup_retention_days = 35
  tags                  = merge(local.tags, { Service = "notifications" })
}

module "notifications_iam" {
  source            = "../../modules/iam-service"
  env               = "production"
  service           = "notifications"
  oidc_provider     = local.oidc_provider
  oidc_provider_arn = local.oidc_provider_arn
  statements = [
    {
      Effect   = "Allow"
      Action   = ["secretsmanager:GetSecretValue"]
      Resource = ["arn:aws:secretsmanager:eu-central-1:*:secret:quillon/production/notifications/*"]
    },
  ]
  tags = merge(local.tags, { Service = "notifications" })
}
