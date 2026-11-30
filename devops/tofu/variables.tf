variable "host_public_ip" {
  description = "Public IPv4 address of the Incus host for NAT proxy listeners"
  type        = string
  default     = "173.212.242.232"
}

variable "incus_network" {
  description = "Existing Incus bridge network name"
  type        = string
  default     = "incusbr0"
}

variable "instance_image" {
  description = "Base OS image for Incus instances"
  type        = string
  default     = "images:ubuntu/26.04/cloud"
}

variable "instance_cpu" {
  description = "vCPU limit per instance"
  type        = number
  default     = 2
}

variable "instance_memory" {
  description = "Memory limit per instance"
  type        = string
  default     = "2GiB"
}

variable "bootstrap_root_password" {
  description = "Temporary root password for initial Ansible bootstrap (disabled after bootstrap)"
  type        = string
  sensitive   = true
  default     = "TempRootPass123!"
}

variable "instances" {
  description = "Map of Incus instances to provision"
  type = map(object({
    internal_ip = string
    ssh_port    = number
  }))
  default = {
    backend-vm = {
      internal_ip = "10.62.13.124"
      ssh_port    = 2501
    }
    frontend-vm = {
      internal_ip = "10.62.13.25"
      ssh_port    = 2502
    }
  }
}
