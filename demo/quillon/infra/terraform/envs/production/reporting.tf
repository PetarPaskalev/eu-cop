# reporting (production) — owned by finance-eng

module "reporting_db" {
  source                = "../../modules/rds"
  env                   = "production"
  name                  = "reporting"
  engine_version        = "16.4"
  instance_class        = "db.r6g.xlarge"
  storage_gb            = 200
  kms_key_arn           = module.kms_data.key_arn
  subnet_ids            = module.network.private_subnet_ids
  security_group_ids    = [aws_security_group.db.id]
  multi_az              = true
  backup_retention_days = 35
  tags                  = merge(local.tags, { Service = "reporting" })
}

module "reporting_iam" {
  source            = "../../modules/iam-service"
  env               = "production"
  service           = "reporting"
  oidc_provider     = local.oidc_provider
  oidc_provider_arn = local.oidc_provider_arn
  statements = [
    {
      Effect   = "Allow"
      Action   = ["s3:GetObject", "s3:PutObject"]
      Resource = ["${module.reporting_bucket.arn}/*"]
    },
    {
      Effect   = "Allow"
      Action   = ["secretsmanager:GetSecretValue"]
      Resource = ["arn:aws:secretsmanager:eu-central-1:*:secret:quillon/production/reporting/*"]
    },
  ]
  tags = merge(local.tags, { Service = "reporting" })
}

module "reporting_bucket" {
  source            = "../../modules/s3-bucket"
  env               = "production"
  name              = "reporting"
  kms_key_arn       = module.kms_data.key_arn
  versioning        = true
  expire_after_days = 400  # statutory bookkeeping period, see ADR-0035
  tags              = merge(local.tags, { Service = "reporting" })
}
