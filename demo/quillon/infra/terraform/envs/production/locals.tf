locals {
  env    = "production"
  region = "eu-central-1"
  tags = {
    Project     = "quillon"
    Environment = "production"
    ManagedBy   = "terraform"
    CostCenter  = "platform"
  }
  oidc_provider     = "oidc.eks.eu-central-1.amazonaws.com/id/FD89784E59C72499525556F80289B2C7"
  oidc_provider_arn = "arn:aws:iam::000000000000:oidc-provider/oidc.eks.eu-central-1.amazonaws.com/id/FD89784E59C72499525556F80289B2C7"
}
