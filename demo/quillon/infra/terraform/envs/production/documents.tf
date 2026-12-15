# documents (production) — owned by platform

module "documents_db" {
  source                = "../../modules/rds"
  env                   = "production"
  name                  = "documents"
  engine_version        = "16.4"
  instance_class        = "db.r6g.xlarge"
  storage_gb            = 50
  kms_key_arn           = module.kms_data.key_arn
  subnet_ids            = module.network.private_subnet_ids
  security_group_ids    = [aws_security_group.db.id]
  multi_az              = true
  backup_retention_days = 35
  tags                  = merge(local.tags, { Service = "documents" })
}

module "documents_iam" {
  source            = "../../modules/iam-service"
  env               = "production"
  service           = "documents"
  oidc_provider     = local.oidc_provider
  oidc_provider_arn = local.oidc_provider_arn
  statements = [
    {
      Effect   = "Allow"
      Action   = ["s3:GetObject", "s3:PutObject"]
      Resource = ["${module.documents_bucket.arn}/*"]
    },
    {
      Effect   = "Allow"
      Action   = ["secretsmanager:GetSecretValue"]
      Resource = ["arn:aws:secretsmanager:eu-central-1:*:secret:quillon/production/documents/*"]
    },
  ]
  tags = merge(local.tags, { Service = "documents" })
}

module "documents_bucket" {
  source            = "../../modules/s3-bucket"
  env               = "production"
  name              = "documents"
  kms_key_arn       = module.kms_data.key_arn
  versioning        = true
  expire_after_days = 3650  # statutory bookkeeping period, see ADR-0035
  tags              = merge(local.tags, { Service = "documents" })
}
