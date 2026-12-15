variable "env" {
  type = string
}

variable "name" {
  type = string
}

variable "node_type" {
  type = string
}

variable "nodes" {
  type = number
}

variable "subnet_group" {
  type = string
}

variable "security_group_ids" {
  type = list(string)
}

variable "tags" {
  type = map(string)
  default = {}
}
