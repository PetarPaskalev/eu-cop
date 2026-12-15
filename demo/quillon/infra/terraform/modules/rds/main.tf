resource "aws_db_subnet_group" "this" {
  name       = "quillon-${var.env}-${var.name}"
  subnet_ids = var.subnet_ids
}

resource "aws_db_instance" "this" {
  identifier                   = "quillon-${var.env}-${var.name}"
  engine                       = "postgres"
  engine_version               = var.engine_version
  instance_class               = var.instance_class
  allocated_storage            = var.storage_gb
  max_allocated_storage        = var.storage_gb * 4
  storage_encrypted            = true
  kms_key_id                   = var.kms_key_arn
  db_subnet_group_name         = aws_db_subnet_group.this.name
  vpc_security_group_ids       = var.security_group_ids
  multi_az                     = var.multi_az
  backup_retention_period      = var.backup_retention_days
  deletion_protection          = var.env == "production"
  performance_insights_enabled = true
  iam_database_authentication_enabled = true
  manage_master_user_password  = true
  username                     = "quillon_admin"
  tags                         = var.tags
}
