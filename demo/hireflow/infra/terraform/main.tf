terraform {
  required_version = ">= 1.9"
  required_providers {
    aws = { source = "hashicorp/aws", version = "~> 6.0" }
  }
  backend "s3" {
    bucket = "hireflow-tfstate"
    key    = "prod/terraform.tfstate"
    region = "eu-central-1"
  }
}

provider "aws" {
  region = "eu-central-1" # Frankfurt; all customer data at rest stays in this region
  default_tags {
    tags = { project = "hireflow", env = var.env }
  }
}

variable "env" {
  type    = string
  default = "prod"
}

resource "aws_db_instance" "main" {
  identifier              = "hireflow-${var.env}"
  engine                  = "postgres"
  engine_version          = "17.2"
  instance_class          = "db.t4g.large"
  allocated_storage       = 200
  storage_encrypted       = true
  backup_retention_period = 14
  multi_az                = true
  db_name                 = "hireflow"
  username                = "hireflow"
  manage_master_user_password = true
  deletion_protection     = true
}

resource "aws_s3_bucket" "media" {
  bucket = "hireflow-media-${var.env}"
}

resource "aws_s3_bucket_server_side_encryption_configuration" "media" {
  bucket = aws_s3_bucket.media.id
  rule {
    apply_server_side_encryption_by_default { sse_algorithm = "aws:kms" }
  }
}

resource "aws_s3_bucket_lifecycle_configuration" "media" {
  bucket = aws_s3_bucket.media.id
  rule {
    id     = "expire-interview-recordings"
    status = "Enabled"
    filter { prefix = "interviews/" }
    expiration { days = 180 }
  }
}
