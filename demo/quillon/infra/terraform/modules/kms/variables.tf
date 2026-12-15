variable "env" {
  type = string
}

variable "purpose" {
  type = string
}

variable "tags" {
  type = map(string)
  default = {}
}
