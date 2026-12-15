variable "env" {
  type = string
}

variable "name" {
  type = string
}

variable "kms_key_arn" {
  type = string
}

variable "versioning" {
  type = bool
}

variable "expire_after_days" {
  type = number
  default = null
}

variable "tags" {
  type = map(string)
  default = {}
}
