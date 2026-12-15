# statements (production) — owned by finance-eng

module "statements_db" {
  source                = "../../modules/rds"
  env                   = "production"
  name                  = "statements"
  engine_version        = "16.4"
  instance_class        = "db.r6g.large"
  storage_gb            = 100
  kms_key_arn           = module.kms_data.key_arn
  subnet_ids            = module.network.private_subnet_ids
  security_group_ids    = [aws_security_group.db.id]
  multi_az              = true
  backup_retention_days = 35
  tags                  = merge(local.tags, { Service = "statements" })
}

module "statements_iam" {
  source            = "../../modules/iam-service"
  env               = "production"
  service           = "statements"
  oidc_provider     = local.oidc_provider
  oidc_provider_arn = local.oidc_provider_arn
  statements = [
    {
      Effect   = "Allow"
      Action   = ["s3:GetObject", "s3:PutObject"]
      Resource = ["${module.statements_bucket.arn}/*"]
    },
    {
      Effect   = "Allow"
      Action   = ["secretsmanager:GetSecretValue"]
      Resource = ["arn:aws:secretsmanager:eu-central-1:*:secret:quillon/production/statements/*"]
    },
  ]
  tags = merge(local.tags, { Service = "statements" })
}

module "statements_bucket" {
  source            = "../../modules/s3-bucket"
  env               = "production"
  name              = "statements"
  kms_key_arn       = module.kms_data.key_arn
  versioning        = true
  expire_after_days = 3650  # statutory bookkeeping period, see ADR-0035
  tags              = merge(local.tags, { Service = "statements" })
}
