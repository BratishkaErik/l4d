# DevOps Ansible Cheat Sheet

Open `devops/ansible/` in VS Code (`Reopen in Container`). The DevContainer automatically sets `ANSIBLE_CONFIG`, `ANSIBLE_VAULT_PASSWORD_FILE` (from local `.vault_pass`), and installs required Ansible Galaxy collections via `postCreateCommand`.

## 0. One-Click Rollout From Scratch

Run from `devops/` inside the Linux DevContainer (runs OpenTofu destroy/apply, `cloud-init`, `bootstrap.yml`, `site.yml`, smoke tests, and HTTPS check):

```bash
./rollout.sh -y
```

## 1. Full Setup

- **Initial bootstrap of clean VMs (once from `root`):**
  ```bash
  ansible-playbook bootstrap.yml -k
  ```
- **Deploy everything (`common` + `backend` + `frontend` + smoke tests):**
  ```bash
  ansible-playbook site.yml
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

## 6. Backups (Incus Snapshots)

Daily snapshots (`@daily`, kept for `7d`) are configured in `devops/tofu/main.tf`. Manual snapshot commands on the Incus host:

- **Create:**
  ```bash
  incus snapshot create backend-vm pre-defense
  ```
- **List:**
  ```bash
  incus snapshot list backend-vm
  ```
- **Restore:**
  ```bash
  incus snapshot restore backend-vm pre-defense
  ```

## 7. CI (`.github/workflows/ci.yml`)

Runs on every push and pull request to `main`:
- **Backend:** Gradle unit tests on Java 25.
- **Ansible:** `--syntax-check` and `ansible-lint` via `uvx`.
- **OpenTofu:** `tofu fmt -check` and `tofu validate`.
