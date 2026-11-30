output "instances" {
  description = "Provisioned Incus instances and their SSH endpoints"
  value = {
    for k, inst in incus_instance.vm : k => {
      name         = inst.name
      ipv4_address = inst.ipv4_address
      status       = inst.status
      ssh_endpoint = "${var.host_public_ip}:${var.instances[k].ssh_port}"
    }
  }
}
