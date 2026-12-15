resource "aws_kms_key" "this" {
  description             = "quillon ${var.env} ${var.purpose}"
  deletion_window_in_days = 30
  enable_key_rotation     = true
  tags                    = var.tags
}

resource "aws_kms_alias" "this" {
  name          = "alias/quillon-${var.env}-${var.purpose}"
  target_key_id = aws_kms_key.this.key_id
}
