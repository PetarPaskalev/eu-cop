# KYC vault: original ID scans, selfies-free since Verifier v4, income proofs.
# Object Lock in GOVERNANCE mode so nobody deletes evidence by accident.

variable "env" { type = string }
variable "kms_key_arn" { type = string }

resource "aws_s3_bucket" "kyc_vault" {
  bucket              = "quillon-kyc-vault-${var.env}"
  object_lock_enabled = true
  tags = {
    team       = "team-core"
    data_class = "restricted"
    retention  = "indefinite"
  }
}

resource "aws_s3_bucket_object_lock_configuration" "kyc_vault" {
  bucket = aws_s3_bucket.kyc_vault.id
  rule {
    default_retention {
      mode  = "GOVERNANCE"
      years = 100
    }
  }
}

resource "aws_s3_bucket_server_side_encryption_configuration" "kyc_vault" {
  bucket = aws_s3_bucket.kyc_vault.id
  rule {
    apply_server_side_encryption_by_default {
      sse_algorithm     = "aws:kms"
      kms_master_key_id = var.kms_key_arn
    }
  }
}

resource "aws_s3_bucket_versioning" "kyc_vault" {
  bucket = aws_s3_bucket.kyc_vault.id
  versioning_configuration { status = "Enabled" }
}

resource "aws_s3_bucket_public_access_block" "kyc_vault" {
  bucket                  = aws_s3_bucket.kyc_vault.id
  block_public_acls       = true
  block_public_policy     = true
  ignore_public_acls      = true
  restrict_public_buckets = true
}

# No aws_s3_bucket_lifecycle_configuration on purpose: see docs/runbooks/data-retention.md

output "bucket_name" { value = aws_s3_bucket.kyc_vault.bucket }
