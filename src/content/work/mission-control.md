---
title: Mission Control
summary: A dashboard and a fleet of AI agents that look after my homelab. I can hand them a job by speaking into a headset.
order: 1
figure: mission-control
---

Every homelab hits the same wall. The work is constant, small and spread across machines, so most of it quietly never gets done. Mission Control is my answer: a status dashboard, and a fleet of agents that pick work up without being asked.

## One page for the whole lab

The dashboard polls every host and service on the network and renders a single page: what is up, what is degraded, what is queued, and what an agent is doing right now. Watchdogs sit underneath it and restart anything that dies, so the fleet heals itself between the times I look at it.

## Work arrives by voice

The part I like most is how work gets in. Alongside the ordinary paths there is a voice one. I hold a button on a headset and say what I want, and the transcript becomes an agent's brief. The agent edits, runs the tests, and comes back with a reviewed change. Push notifications close the loop when I am away from a desk.

## Built to run unattended

It runs on hardware in my house, every day. Before I could trust it to run by itself, everything it touches had to be made restartable, observable and safe to fail.
