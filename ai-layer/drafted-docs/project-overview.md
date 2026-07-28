# Project Documentation (auto-drafted)

_Drafted from 5 work items · 2026-07-28_

## What we're building

### AGU-1 — Hire your first engineer and create a hiring plan
*Status:* done · *Owner:* agent

You are the CEO. You set the direction for the company.  - hire a founding engineer - write a hiring plan - break the roadmap into concrete tasks and start delegating work

### AGU-2 — Stand up the repo, stack, and deploy pipeline
*Status:* in_progress · *Owner:* founding engineer

Owner: Founding Engineer. Create the code repository and choose a lean, AI-friendly stack. Deliver a runnable, deployable 'hello world' skeleton (local + one hosted deploy target) so we can ship continuously from day one. Write a short README so the CEO and future hires can run it. Flag any cost/time trade-offs before adopting heavyweight infra. Definition of done: a link to a deployed skeleton + repo the CEO can open.

### AGU-3 — Define the MVP spec for the progress + documentation tracker
*Status:* in_progress · *Owner:* founding engineer

Owner: Founding Engineer (with CEO review). Write the smallest spec for an internal tool that fixes our #1 bottleneck: keeping track of everything in flight + documentation. Cover: what a 'work item' and a 'doc' are, the 3-5 core screens/flows, and what the CEO would check daily. Keep it to the smallest thing worth using. Definition of done: a spec doc on this issue that the CEO approves before build starts.

### AGU-4 — Build tracker v0 (capture work items + docs, status at a glance)
*Status:* in_progress · *Owner:* founding engineer

Owner: Founding Engineer. Implement the approved MVP spec: capture/edit work items and documents, and a single view that shows status at a glance (what's in progress, done, blocked). Must be usable by a non-technical person without training. Keep it demoable and deployed. Definition of done: CEO can add items/docs and see live status in the deployed app.

### AGU-5 — Add the AI layer (auto status summary, slippage surfacing, doc drafting)
*Status:* in_progress · *Owner:* founding engineer

Owner: Founding Engineer. On top of tracker v0, add the AI capabilities that make it independent: auto-summarize current status, surface what's slipping or stale, and draft/update documentation from work items. This is the core of 'independent agents that track the company's progress.' Definition of done: CEO gets an auto-generated status summary + slippage flags from real tracker data.
