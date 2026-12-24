#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ANSIBLE_DIR="${SCRIPT_DIR}/ansible"

INCUS_HOST_SSH="${INCUS_HOST_SSH:-ssh://root@173.212.242.232:2121}"
TOFU_DIR="${TOFU_DIR:-/opt/l4d-infra/devops/tofu}"
PUBLIC_URL="${PUBLIC_URL:-https://frontend.l4d.landless-city.net}"

AUTO_APPROVE=false

for arg in "$@"; do
  case "$arg" in
    -y|--auto-approve)
      AUTO_APPROVE=true
      ;;
    -h|--help)
      echo "Usage: $(basename "$0") [-y|--auto-approve] [-h|--help]"
      echo "  -y, --auto-approve  Skip confirmation prompts"
      exit 0
      ;;
    *)
      echo "Unknown option: $arg (use --help)"
      exit 1
      ;;
  esac
done

read -r -s -p "Temporary root password for bootstrap [Enter = TempRootPass123!]: " ROOT_PASS
echo
ROOT_PASS="${ROOT_PASS:-TempRootPass123!}"

DESTROY=true
TOFU_FLAG=""

if [[ "$AUTO_APPROVE" == "true" ]]; then
  TOFU_FLAG="-auto-approve"
else
  read -r -p "Destroy existing OpenTofu VMs before provisioning? [y/N]: " ans
  if [[ "${ans,,}" != "y" ]]; then
    DESTROY=false
  fi
fi

if [[ "$DESTROY" == "true" ]]; then
  echo "==> Destroying existing VMs..."
  ssh -t "$INCUS_HOST_SSH" "cd '$TOFU_DIR' && tofu init && tofu destroy $TOFU_FLAG"
fi

echo "==> Provisioning VMs with OpenTofu..."
ssh -t "$INCUS_HOST_SSH" "cd '$TOFU_DIR' && tofu init && tofu apply $TOFU_FLAG"

echo "==> Waiting for cloud-init..."
ssh "$INCUS_HOST_SSH" "incus exec backend-vm -- cloud-init status --wait && incus exec frontend-vm -- cloud-init status --wait"

echo "==> Refreshing known_hosts..."
ssh-keygen -R "[backend.l4d.landless-city.net]:2501" >/dev/null 2>&1 || true
ssh-keygen -R "[frontend.l4d.landless-city.net]:2502" >/dev/null 2>&1 || true

cd "$ANSIBLE_DIR"
export ANSIBLE_CONFIG="${ANSIBLE_DIR}/ansible.cfg"

echo "==> Installing Ansible collections..."
ansible-galaxy collection install -r requirements.yml

echo "==> Running bootstrap.yml..."
ansible-playbook bootstrap.yml -e "ansible_password=${ROOT_PASS}"

echo "==> Running site.yml (deploy + smoke tests)..."
if [[ -f "${ANSIBLE_DIR}/.vault_pass" ]]; then
  cp "${ANSIBLE_DIR}/.vault_pass" /tmp/.l4d_vault_pass
  chmod 600 /tmp/.l4d_vault_pass
  ansible-playbook site.yml --vault-password-file /tmp/.l4d_vault_pass
  rm -f /tmp/.l4d_vault_pass
else
  ansible-playbook site.yml --ask-vault-pass
fi

echo "==> Checking public URL ($PUBLIC_URL)..."
curl -fsSI "$PUBLIC_URL" | head -n 5

echo "==> Done!"
