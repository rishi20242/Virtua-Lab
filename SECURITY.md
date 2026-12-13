# Security policy

Virtual Math Lab is a static, client-side application. There is no server, no account system and no database in the
current version, which removes most traditional attack surface — but the app does parse URLs and render user-provided
mathematical markup, so reports are welcome.

## Supported versions

| Version | Supported |
| --- | --- |
| `main` (latest) | ✅ |
| Latest tagged release | ✅ |
| Older commits / forks | ❌ |

## Reporting a vulnerability

**Do not open a public issue.**

Use GitHub's private vulnerability reporting:
[**Report a vulnerability**](https://github.com/rishi20242/Virtua-Lab/security/advisories/new)

Please include:

- the affected URL or route (a share link if the payload is involved),
- browser and OS,
- a description of the impact,
- reproduction steps or a proof of concept.

You will get an acknowledgement as soon as possible, an assessment of severity, and credit in the advisory once a fix
ships (unless you prefer to stay anonymous). This is a volunteer project, so timelines are best effort — but security
reports jump the queue.

## In scope

- **Share-link parsing** (`src/lib/urlCompression.ts`): crafted `#share=` payloads leading to prototype pollution,
  unhandled exceptions, UI lock-up, or injection into the DOM.
- **KaTeX rendering** (`src/components/Katex.tsx`): escaping `trust: false` or `throwOnError: false`.
- **Whiteboard persistence**: payloads that cause unbounded memory or canvas work.
- **Dependency vulnerabilities** in `three`, `react`, `zustand`, `katex`, `lz-string`.
- **XSS / HTML injection** through lab labels or intro content.
- Denial of service on the client (a payload that freezes the tab).

## Out of scope

- Missing security headers on a deployment you control (static hosts configure these).
- Issues that require a malicious browser extension or physical device access.
- Social engineering of maintainers.
- Reports generated solely by an automated scanner without a demonstrated impact.
- The absence of an account system — that is a design choice, documented in the roadmap.

## Safe harbour

Good-faith research that respects this policy will not be pursued or reported. Do not access, modify or exfiltrate
other people's data, and do not run destructive tests against public deployments.
