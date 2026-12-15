variable "env" {
  type = string
}

variable "name" {
  type = string
}

variable "engine_version" {
  type = string
}

variable "instance_class" {
  type = string
}

variable "storage_gb" {
  type = number
}

variable "kms_key_arn" {
  type = string
}

variable "subnet_ids" {
  type = list(string)
}

variable "security_group_ids" {
  type = list(string)
}

variable "multi_az" {
  type = bool
}

variable "backup_retention_days" {
  type = number
}

variable "tags" {
  type = map(string)
  default = {}
}
