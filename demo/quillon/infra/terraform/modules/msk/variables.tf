variable "env" {
  type = string
}

variable "brokers" {
  type = number
}

variable "instance_type" {
  type = string
}

variable "subnet_ids" {
  type = list(string)
}

variable "security_group_ids" {
  type = list(string)
}

variable "volume_gb" {
  type = number
}

variable "tags" {
  type = map(string)
  default = {}
}
