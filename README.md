<div align="center">

<img src="icons/icon.svg" alt="Firewall Bible logo" width="96" height="96">

# Firewall Bible

**A visual, offline study companion for FortiGate, Palo Alto Networks, Sophos Firewall and SonicWall.**

Animated packet flows · live labs that really compute · a simulated multi-vendor CLI · installable PWA

[![Deploy to GitHub Pages](https://github.com/soorajacontec/FirewallBible/actions/workflows/pages.yml/badge.svg)](https://github.com/soorajacontec/FirewallBible/actions/workflows/pages.yml)
![Version](https://img.shields.io/badge/version-1.0.0-00463c)
![PWA](https://img.shields.io/badge/PWA-offline%20ready-5a0fc8)
![No dependencies](https://img.shields.io/badge/dependencies-none-brightgreen)
![Vanilla JS](https://img.shields.io/badge/vanilla-JS-f7df1e)

[**Live demo**](https://soorajacontec.github.io/FirewallBible/) · [Screenshots](#screenshots) · [Run locally](#run-locally) · [Add content](#adding-content)

<img src="docs/screenshots/home-dark.png" alt="Firewall Bible home screen" width="300">

</div>

---

## Contents

- [What it is](#what-it-is)
- [Features](#features)
- [Screenshots](#screenshots)
- [Run locally](#run-locally)
- [Build](#build)
- [Deploy to GitHub Pages](#deploy-to-github-pages)
- [Project structure](#project-structure)
- [Adding content](#adding-content)
- [Contributing](#contributing)
- [Disclaimer](#disclaimer)

## What it is

Firewall Bible is a single-page Progressive Web App for learning and revising next-generation firewalls across four vendors. It is plain HTML, CSS and JavaScript: no framework, no bundler, no `npm install`, no backend. Once loaded it works fully offline and can be installed to a phone or desktop home screen.

Every topic has five tabs:

| Tab | What you get |
|---|---|
| **Explain** | Plain-language concepts, key terms, comparison tables and copyable config examples |
| **Animate** | A step-by-step animated packet diagram (green = allowed, hollow = reply, blue = encrypted, coral = dropped) |
| **CLI & GUI** | Commands with sample output (tap one for the command pop-up) and where to click in the web UI |
| **How to** | Ordered steps, tips and warnings |
| **Lab** | The matching interactive lab |

## Features

**Content**
- 5 sections (Concepts, FortiGate, Palo Alto, Sophos, SonicWall)
- 47 topics, each with its own animation
- 139 commands with sample output and 147 GUI menu paths
- Compare page: architecture, policy model, NAT, identity, sandbox, VPN, HA and tooling side by side, plus the same task in four CLIs

**16 live labs** that compute and animate a real result
- Policy match simulator: first-match, reorder, flip actions, vendor-style logs
- NAT translator: SNAT/PAT and DNAT with header rewrite and per-vendor session output
- Packet flow walkthrough: per-vendor pipeline; new vs existing session, deny, malware
- IPsec IKEv2 negotiator: `NO_PROPOSAL_CHOSEN`, `AUTHENTICATION_FAILED`, `TS_UNACCEPTABLE`
- HA failover simulator: link, power, split brain, preemption
- SD-WAN link steering: latency, jitter and loss sliders against an SLA
- Subnet calculator and a 15-question quiz
- 8 FortiGate GUI-style labs: interfaces, routing, authentication/MFA, remote access, traffic shaping, logging, Security Fabric and an admin hardening checklist, each showing the matching CLI

**Simulated terminal**
- Every documented command answers
- FortiOS config tables and prompts, PAN-OS `configure` / `commit` / run, the Sophos SSH menu (4 Device Console, 5 > 3 Advanced Shell), SonicOS `configure`
- Tab completion, history, `| match` / `| grep`, cross-vendor hints, and a command browser with filter and Run

**Command pop-up**
- Each part of the command explained, sample output, the same task on the other vendors, Copy, Try in terminal, Open topic

**Usability**
- Search across topics, commands, GUI paths and labs, filtered by vendor chips
- **How to use (?)**: every button explained, searchable, with **Show me** (jumps to and spotlights the control) and a guided tour
- Ambience player: three soundscapes (SOC Night Shift, Packet Rain, Deep Inspection) generated live with the Web Audio API, so there are no audio files; play/pause, track picker, volume, visualiser, minimise to a bubble, media-session controls
- Dark and light themes, installable, works offline, mobile-first (tested at 390 × 844), no horizontal scrolling, respects `prefers-reduced-motion`

## Screenshots

| Home (light) | Animation | VPN lab |
|:---:|:---:|:---:|
| <img src="docs/screenshots/home-light.png" width="240" alt="Home, light theme"> | <img src="docs/screenshots/animation.png" width="240" alt="Animated packet diagram"> | <img src="docs/screenshots/lab-vpn.png" width="240" alt="IPsec IKEv2 lab"> |
| **Commands** | **How to use** | **Ambience player** |
| <img src="docs/screenshots/commands.png" width="240" alt="Command list and pop-up"> | <img src="docs/screenshots/help-spotlight.png" width="240" alt="Help spotlight tour"> | <img src="docs/screenshots/player.png" width="240" alt="Ambience player"> |

## Run locally

No install step. Serve the folder with any static server:

```bash
git clone https://github.com/soorajacontec/FirewallBible.git
cd FirewallBible
python3 -m http.server 8000
# open http://localhost:8000
```

Service workers (offline mode, install prompt) need `http://localhost` or HTTPS. The single-file build in `dist/index.html` also opens straight from disk, without the offline cache.

## Build

```bash
# 1. bump VERSION in js/core.js
# 2. build
python3 build.py
```

`build.py` needs Python 3. For regenerating PNG icons it also uses `rsvg-convert` (librsvg) and Pillow; if they are missing it keeps the existing PNGs.

It regenerates `sw.js` (cache name `firewall-bible-v{VERSION}`) and writes to `dist/` (git-ignored):

| File | Purpose |
|---|---|
| `firewall-bible.zip` | The full PWA plus repo files |
| `index.html` | Single-file preview with all CSS, JS and icons inlined (no service worker) |
| `artifact.html` | The same preview without the document skeleton, for hosts that wrap pages |

> Run the build before committing a new version so the committed `sw.js` cache name matches `VERSION`.

## Deploy to GitHub Pages

1. Push the repo to GitHub on the `main` branch.
2. In **Settings → Pages**, set **Source** to **GitHub Actions**.
3. Every push to `main` runs [`.github/workflows/pages.yml`](.github/workflows/pages.yml), which builds and publishes the site to `https://soorajacontec.github.io/FirewallBible/`.

All paths are relative, so the app works from a sub-path.

## Project structure

```
index.html              app shell
manifest.webmanifest    PWA manifest
sw.js                   service worker (generated by build.py)
css/app.css             design tokens and styles (light + dark)
js/core.js              VERSION, registry (FB.sec, FB.add, FB.tool), storage, icons
js/data/*.js            content: concepts, fortigate, paloalto, sophos, sonicwall, compare (+ quiz)
js/anim.js              animated diagram engine
js/live.js              live labs (policy, NAT, flow, VPN, HA, SD-WAN, subnet, quiz)
js/live-fgt.js          FortiGate GUI-style labs
js/term.js              simulated multi-vendor terminal
js/ambience.js          generative ambience engine and mini player
js/app.js               router, views, search, command pop-up, help + spotlight tour, about
icons/                  SVG + PNG icons (192, 512, maskable 512, apple-touch)
docs/screenshots/       README images
build.py                build script
.github/workflows/      GitHub Pages deployment
```

## Adding content

Content lives in `js/data/*.js` and is registered through three helpers:

```js
FB.sec({ id: 'fgt', vendor: 'fgt', title: 'FortiGate', desc: '…', cards: [ /* cards */ ] });
FB.add('fgt', [ /* more cards for an existing section */ ]);
FB.tool('fgt', { sniffer: 'Packet capture.' });   // token meanings for the command pop-up
```

<details>
<summary><b>Card schema</b></summary>

```js
{
  id: 'fgt-policy', title: 'Firewall policies & objects', sum: 'One-line summary',
  explain: ['Paragraph (HTML allowed)', '…'],
  terms: [['Term', 'Definition']],
  table: { head: ['A', 'B'], rows: [['1', '2']] },
  code: { label: 'What this config does', text: 'config firewall policy\n…' },
  anim: { nodes: [['id', x, y, 'Label\nline 2', 'fw|user|srv|net|cloud|db|eng|rule|lock|bad']],
          edges: [['a', 'b', 'optional label']], hide: ['id'],
          steps: [{ t: 'Caption', hi: ['id'], dim: [], show: [], flow: [['a', 'b', 'ok|ret|enc|deny']], badge: { id: 'text' } }] },
  cmds: [['command', 'What it does', 'sample output', 'mode (Sophos: console|shell; SonicWall: cli|config)']],  // one command per row
  gui: [['Menu > Path', 'What you do there']],
  how: ['Step one', 'Step two'],
  live: 'policy',          // lab id: policy, nat, flow, vpn, ha, sdwan, cidr, quiz, fgt_*
  tips: [], warn: [], note: 'version note'
}
```

</details>

**Content rules**
- Use placeholder values only: documentation IP ranges (`192.0.2.0/24`, `198.51.100.0/24`, `203.0.113.0/24`), `example.com`, user `ssk`.
- Do not add commands or menu paths you have not checked against vendor documentation.
- SonicOS CLI samples are marked as simplified because syntax varies by firmware.

## Contributing

Issues and pull requests are welcome, especially corrections to commands, menu paths and version notes.

1. Fork and create a branch.
2. Make your change and test it with `python3 -m http.server`, in both themes and at a narrow mobile width.
3. If you changed files the app loads, run `python3 build.py` so `sw.js` stays in sync.
4. Open a pull request describing what changed and, for vendor content, which documentation or firmware version you checked against.

## Author

Created by **SSK-BLUM**.

## Disclaimer

All terminal output is simulated: nothing runs on a real firewall or on your device.

This is an unofficial study reference and is not affiliated with or endorsed by any vendor. Fortinet, FortiGate and FortiOS are trademarks of Fortinet, Inc. Palo Alto Networks, PAN-OS, GlobalProtect and WildFire are trademarks of Palo Alto Networks, Inc. Sophos is a trademark of Sophos Ltd. SonicWall and SonicOS are trademarks of SonicWall Inc. Menus and commands change between versions; check the vendor documentation for yours.
