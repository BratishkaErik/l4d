# DevOps Ansible Cheat Sheet

Run all commands from the `devops/ansible/` directory. Start by exporting `ANSIBLE_CONFIG` once per terminal session:

```bash
export ANSIBLE_CONFIG="$(pwd)/ansible.cfg"
```

## 0. One-Click Rollout From Scratch

Run from `devops/` inside the Linux DevContainer (runs OpenTofu destroy/apply, `cloud-init`, `bootstrap.yml`, `site.yml`, smoke tests, and HTTPS check):

```bash
./rollout.sh -y
```

## 1. Full Setup

- **Install required Ansible collections (once per environment):**
  ```bash
  ansible-galaxy collection install -r requirements.yml
  ```
- **Initial bootstrap of clean VMs (once from `root`):**
  ```bash
  ansible-playbook bootstrap.yml -k
  ```
- **Deploy everything (`common` + `backend` + `frontend` + smoke tests):**
  ```bash
  ansible-playbook site.yml --ask-vault-pass
  ```
  If you keep the Vault master password locally in `devops/ansible/.vault_pass` (gitignored), copy it out of the NTFS mount first:
  ```bash
  cp .vault_pass /tmp/.l4d_vault_pass && chmod 600 /tmp/.l4d_vault_pass
  ansible-playbook site.yml --vault-password-file /tmp/.l4d_vault_pass
  rm -f /tmp/.l4d_vault_pass
  ```

## 2. Target a Specific Host / Group (`--limit`)

- **Common + Backend only:**
  ```bash
  ansible-playbook site.yml --limit backend
  ```
- **Common + Frontend only:**
  ```bash
  ansible-playbook site.yml --limit frontend
  ```
- **Bootstrap a single group:**
  ```bash
  ansible-playbook bootstrap.yml --limit frontend -k
  ```

## 3. Smoke Tests Only (`--tags tests`)

- **All smoke tests (Backend + Frontend):**
  ```bash
  ansible-playbook site.yml --tags tests
  ```
- **Backend smoke tests only:**
  ```bash
  ansible-playbook site.yml --limit backend --tags tests
  ```
- **Frontend smoke tests only:**
  ```bash
  ansible-playbook site.yml --limit frontend --tags tests
  ```
- **Deploy without running smoke tests:**
  ```bash
  ansible-playbook site.yml --skip-tags tests
  ```

## 4. Dry-Run, Syntax & Lint

- **Dry-run (preview changes without applying):**
  ```bash
  ansible-playbook site.yml --check --diff
  ```
- **Syntax check & linter:**
  ```bash
  ansible-playbook site.yml --syntax-check
  ansible-lint
  ```

## 5. Quick Ad-Hoc Checks

```bash
ansible all -m ping
ansible backend -a "docker ps" --become
ansible frontend -a "docker ps" --become
```
