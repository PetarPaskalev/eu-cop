module "network" {
  source            = "../../modules/network"
  env               = local.env
  cidr              = "10.20.0.0/16"
  azs               = ["eu-central-1a", "eu-central-1b", "eu-central-1c"]
  flow_log_role_arn = aws_iam_role.flow_logs.arn
  tags              = local.tags
}

module "kms_data" {
  source  = "../../modules/kms"
  env     = local.env
  purpose = "data"
  tags    = local.tags
}

module "msk" {
  source             = "../../modules/msk"
  env                = local.env
  brokers            = 3
  instance_type      = "kafka.m7g.large"
  subnet_ids         = module.network.private_subnet_ids
  security_group_ids = [aws_security_group.msk.id]
  volume_gb          = 500
  tags               = local.tags
}

module "waf" {
  source     = "../../modules/waf"
  env        = local.env
  rate_limit = 2000
}

module "ecr" {
  count    = local.env == "production" ? 1 : 0
  source   = "../../modules/ecr"
  services = ["accounts", "identity", "lending-core", "claims", "billing", "engage", "memory", "telephony", "workforce", "support-desk", "fraud", "partner-gateway", "payments", "cards", "ledger", "statements", "notifications", "savings", "budgeting", "merchants", "rewards", "documents", "audit-log", "search", "scheduler", "webhooks", "fx", "open-banking", "insurance-policies", "disputes", "tax-reports", "referrals", "reporting", "gateway-bff"]
}

resource "aws_security_group" "db" {
  name   = "quillon-${local.env}-db"
  vpc_id = module.network.vpc_id
  ingress {
    from_port   = 5432
    to_port     = 5432
    protocol    = "tcp"
    cidr_blocks = ["10.20.0.0/16"]
  }
}

resource "aws_security_group" "msk" {
  name   = "quillon-${local.env}-msk"
  vpc_id = module.network.vpc_id
  ingress {
    from_port   = 9094
    to_port     = 9094
    protocol    = "tcp"
    cidr_blocks = ["10.20.0.0/16"]
  }
}

resource "aws_iam_role" "flow_logs" {
  name = "quillon-${local.env}-vpc-flow-logs"
  assume_role_policy = jsonencode({
    Version   = "2012-10-17"
    Statement = [{ Effect = "Allow", Principal = { Service = "vpc-flow-logs.amazonaws.com" }, Action = "sts:AssumeRole" }]
  })
}
