locals {
  env    = "staging"
  region = "eu-central-1"
  tags = {
    Project     = "quillon"
    Environment = "staging"
    ManagedBy   = "terraform"
    CostCenter  = "platform"
  }
  oidc_provider     = "oidc.eks.eu-central-1.amazonaws.com/id/830F78E090FE8AEC00891405DFC14824"
  oidc_provider_arn = "arn:aws:iam::000000000000:oidc-provider/oidc.eks.eu-central-1.amazonaws.com/id/830F78E090FE8AEC00891405DFC14824"
}
