resource "incus_instance" "vm" {
  for_each  = var.instances
  name      = each.key
  image     = var.instance_image
  ephemeral = false
  running   = true

  config = {
    "boot.autostart"                       = true
    "limits.cpu"                           = var.instance_cpu
    "limits.memory"                        = var.instance_memory
    "security.nesting"                     = true
    "security.syscalls.intercept.mknod"    = true
    "security.syscalls.intercept.setxattr" = true
    "snapshots.schedule"                   = "@daily"
    "snapshots.expiry"                     = "7d"
    "snapshots.pattern"                    = "auto-%Y-%m-%d"
    "cloud-init.user-data"                 = <<-EOF
      #cloud-config
      package_update: true
      packages:
        - openssh-server
      chpasswd:
        expire: false
        users:
          - name: root
            password: "${var.bootstrap_root_password}"
            type: text
      write_files:
        - path: /etc/ssh/sshd_config.d/99-temp-bootstrap.conf
          content: |
            PermitRootLogin yes
            PasswordAuthentication yes
      runcmd:
        - systemctl enable --now ssh
        - systemctl restart ssh
    EOF
  }

  device {
    name = "eth0"
    type = "nic"
    properties = {
      network        = var.incus_network
      "ipv4.address" = each.value.internal_ip
    }
  }

  device {
    name = "ssh-proxy"
    type = "proxy"
    properties = {
      listen  = "tcp:${var.host_public_ip}:${each.value.ssh_port}"
      connect = "tcp:${each.value.internal_ip}:22"
      nat     = "true"
    }
  }
}
