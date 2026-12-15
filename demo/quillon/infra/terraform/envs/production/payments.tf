# payments (production) — owned by payments

module "payments_db" {
  source                = "../../modules/rds"
  env                   = "production"
  name                  = "payments"
  engine_version        = "16.4"
  instance_class        = "db.r6g.xlarge"
  storage_gb            = 50
  kms_key_arn           = module.kms_data.key_arn
  subnet_ids            = module.network.private_subnet_ids
  security_group_ids    = [aws_security_group.db.id]
  multi_az              = true
  backup_retention_days = 35
  tags                  = merge(local.tags, { Service = "payments" })
}

module "payments_iam" {
  source            = "../../modules/iam-service"
  env               = "production"
  service           = "payments"
  oidc_provider     = local.oidc_provider
  oidc_provider_arn = local.oidc_provider_arn
  statements = [
    {
      Effect   = "Allow"
      Action   = ["secretsmanager:GetSecretValue"]
      Resource = ["arn:aws:secretsmanager:eu-central-1:*:secret:quillon/production/payments/*"]
    },
  ]
  tags = merge(local.tags, { Service = "payments" })
}
