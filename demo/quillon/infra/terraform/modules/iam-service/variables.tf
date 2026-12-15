variable "env" {
  type = string
}

variable "service" {
  type = string
}

variable "oidc_provider" {
  type = string
}

variable "oidc_provider_arn" {
  type = string
}

variable "statements" {
  type = list(any)
}

variable "tags" {
  type = map(string)
  default = {}
}
