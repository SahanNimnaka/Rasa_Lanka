#!/usr/bin/env bash
# One-time setup of a fresh Oracle Cloud Ubuntu 24.04 VM (Ampere A1, Arm64).
# Run as the default `ubuntu` user:  bash deploy/oracle/setup-vm.sh
set -euo pipefail

# Docker Engine and the Compose plugin from Ubuntu's own packages.
sudo apt-get update
sudo apt-get install -y docker.io docker-compose-v2 git
sudo usermod -aG docker "$USER"

# Oracle's Ubuntu images reject everything except SSH in iptables. Open
# HTTP and HTTPS (the VCN security list must allow 80 and 443 as well).
for port in 80 443; do
    if ! sudo iptables -C INPUT -p tcp --dport "$port" -j ACCEPT 2>/dev/null; then
        sudo iptables -I INPUT 6 -m state --state NEW -p tcp --dport "$port" -j ACCEPT
    fi
done
sudo iptables -C INPUT -p udp --dport 443 -j ACCEPT 2>/dev/null \
    || sudo iptables -I INPUT 6 -p udp --dport 443 -j ACCEPT
sudo netfilter-persistent save

echo "Done. Log out and back in so the docker group applies, then follow"
echo "docs/deployment/FREE_HOSTING.md from 'Start the stack'."
