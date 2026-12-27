---
title: The homelab
summary: The Proxmox host behind everything else. It runs the services I use daily and gives AI agents a safe place to break things.
order: 2
figure: homelab
---

The lab is what Mission Control runs on. A Proxmox host carries the infrastructure as virtual machines and containers split by job, each small enough to rebuild from notes when it goes wrong.

## One job per container

The services I depend on daily each live in a container of their own: databases, sync, notifications, the printer monitor and the dashboard itself. Taking one down for maintenance leaves the rest running.

## Room for agents to fail

I designed around one constraint: agents need room to work without being able to touch anything that matters. Sandboxes are cloned from a template, firewalled at the hypervisor, and rolled back by snapshot when a run ends. An agent that breaks its machine breaks only that machine, and it comes back in seconds.

Inference stays in the house too. The Windows machines serve models over the LAN, so the fleet can think without sending anything out.

## Unclustered on purpose

Each node stands alone. Clustering a lab this size buys coordination I do not need, and quorum failures I would rather not debug at 2am.
