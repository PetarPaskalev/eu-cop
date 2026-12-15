variable "env" {
  type = string
}

variable "cidr" {
  type = string
}

variable "azs" {
  type = list(string)
}

variable "flow_log_role_arn" {
  type = string
}

variable "tags" {
  type = map(string)
  default = {}
}
