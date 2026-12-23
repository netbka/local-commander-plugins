# Antivirus and npm malware flags, October–December 2026

*Local Commander (localcmd.app) and Nulio (nulio.ru). Written by Peter Mamrukov, the founder of both products. Last updated 23 December 2026.*

## In short

Between 23 October and 4 November 2026, an antivirus product flagged a small helper file of Local Commander as a trojan, npm removed several versions of our two packages as malware, and both of my npm accounts were blocked.

We changed the behaviour that looked suspicious and asked antivirus vendors and npm to review our files. On 30 November npm's Trust & Safety team restored both accounts. Since 1 December we publish Local Commander to npm again, declared as a dual-use tool and approved with two-factor authentication for every release. The current version is 0.3.92.

Two things are still not settled. The GitHub advisory GHSA-7j62-5j84-72fv for `local-commander-agent` 0.3.52 is still published, and only npm can withdraw it. And Kaspersky has not cleared us for good: its lab twice called its detections false, but it also rejected our allowlist application, and one detection of the current `JobHost.exe` is still under review.

This page keeps the full record in one public place, including what was fair in the flags and what still goes against us.

## What our products do

**Local Commander** lets a person's own AI assistant (ChatGPT, Claude and others) read and write files and run commands on that person's own computer. The user installs it, pairs it with their account and sets the permissions. Every action is recorded in an audit log in the user's account.

**Nulio connector** lets a person's own AI assistant work with their own 1C:Enterprise databases on Windows.

Both are dual-use by nature: a tool that runs commands on a computer is exactly what malware does, too. The difference is consent, visibility and control. We think the people who use our tools should know this plainly, so we say it here and in the DISCLOSURE file inside the package.

## Timeline

| Date (2026) | What happened |
|---|---|
| 23 Oct | A customer's Kaspersky product flags `JobHost.exe` from Local Commander 0.3.41 as `PDM:Trojan`. |
| 31 Oct | npm removes `local-commander-agent` 0.3.52 as malware. Advisory GHSA-7j62-5j84-72fv / MAL-2026-18425 is published. The same day, the npm account `netbka` stops accepting its password. We open npm support ticket 4932980. |
| 3 Nov | Kaspersky at the same customer flags `JobHost.exe` from 0.3.58 as `PDM:Trojan`. |
| 3–4 Nov | npm removes `nulio-connector` 1.1.10, 1.1.11 and 1.1.16 as malware. Advisory GHSA-v25g-rj4q-4q96 / MAL-2026-18526 is published. The npm account `petermamrukov` is blocked. |
| 4 Nov | We write to npm with full details and ask what was considered malicious. We register in Kaspersky's Allowlist and AVG's Whitelisting programs and submit files to Bitdefender. |
| 4 Nov | Bitdefender's Malware Research Team: `nulio-connector-host.exe` is clean. |
| 4 Nov | We release Local Commander 0.3.64 and Nulio connector 1.1.21 with the changes below, published to GitLab only. |
| 5 Nov | Kaspersky's Allowlist team: the `JobHost.exe` detection "was a false detection. It was fixed." |
| 5–6 Nov | AVG confirms our uploaded Local Commander files are whitelisted. |
| 7 Nov | The same `JobHost.exe` is detected by Kaspersky again. |
| 8 Nov | We file a false-positive report with the OpenSSF Malicious Packages project ([ossf/malicious-packages#1756](https://github.com/ossf/malicious-packages/issues/1756)) and ask the community for advice ([community discussion #212435](https://github.com/orgs/community/discussions/212435)). |
| 13 Nov | Local Commander 0.3.68: on Windows with Smart App Control on, the agent runs without our own unsigned helpers, only on the signed `node.exe` and Windows' own tools. |
| 14–15 Nov | McAfee and Bkav flag `JobHost.exe` on VirusTotal; we report both. A customer on Kaspersky Premium has `JobHost.exe` (0.3.67–0.3.72) blocked as `PDM:Exploit.Win32.Generic`. |
| 15 Nov | From now on, no Windows release can be published unless the exact archive and every file in it have passed Microsoft Defender and ClamAV. |
| 16–18 Nov | Kaspersky cannot reproduce the 15 Nov detection and asks for a trace. In the same thread it tells us our allowlist applications for Local Commander and Nulio were rejected, without giving criteria. |
| 17 Nov | On an isolated machine with Kaspersky Plus we run `JobHost.exe` through normal work, cancellation, timeout and restart, before and after a database update: no detections. We open a false-positive case with Kaspersky's lab (KL-3153310). |
| 19–21 Nov | We send npm Trust & Safety the full picture, including the Kaspersky facts that go against us. |
| 30 Nov | npm Trust & Safety restores both accounts, `netbka` and `petermamrukov`. |
| 1 Dec | We publish Local Commander 0.3.83 to npm the way npm's policy for dual-use tools asks: declared as `dual-use`, with a DISCLOSURE file, staged through Trusted Publishing and approved with two-factor authentication. We ask npm whether the review of GHSA-7j62-5j84-72fv is still open. No answer yet. |
| 3 Dec | Kaspersky Endpoint Security 14 on our own office computer removes `JobHost.exe` (SHA-256 `817a5378…8c2a`) as `PDM:Trojan.Win32.Generic`. Kaspersky's lab cannot reproduce it and asks for a product trace. |
| 6–14 Dec | Kaspersky flags `agent.mjs` from 0.3.85 as `PDM:Exploit.Win32.Generic.nblk`. On 14 December its lab replies: "This is a false positive of the PDM module." |

## What was fair in the flags, and what we changed

We do not think our software is malicious. But some of what it did looks like malware to automated tools, and we understand why:

**Local Commander (`JobHost.exe`).** It started each command suspended, attached it to a Windows job object, then resumed it, so a whole process tree could be stopped cleanly. Batch files ran through `powershell -EncodedCommand`. Both are common in malware.
In 0.3.64 the process is attached to its job object at creation instead, batch files run through a plain `powershell -Command`, and our helper files carry version information and build reproducibly (the same source always gives identical bytes). Since 0.3.68 the agent can run without our own helpers at all. Every release lists the SHA-256 of each runtime file in `runtime-manifest.json`, and the installer refuses a file that differs.

**Local Commander (token counting).** It read the AI clients' own session files on disk to count tokens. We decided to stop: token figures will come only from the clients' own telemetry, if the user turns it on.

**Nulio connector (background mode, from 1.1.10).** It copied itself into the user's local app data, added a startup entry for the current user, and started without a console window through a small unsigned launcher. That is a classic persistence pattern.
Since 1.1.21 a plain setup runs in a visible window. Background mode runs only on an explicit separate command, with a warning first.

Neither package had install scripts. Nothing ran on `npm install`.

Our own helper executables are not code-signed yet.

## Files and hashes (SHA-256)

Local Commander 0.3.92 (current, npm):
- package `a6e909572a149327df8bec860cb74ad6d573664e811471b3f0086f6a5db9595b`
- `runtime/JobHost.exe` `817a5378b6295a7bbd58f626c5a40e96c08ab42ae251252e715e64bc5e308c2a`
- `runtime/LocalCommanderAgent.exe` `375222627daca099b12d9bb888f159570fbb07cecd3d5a1d36940ebd26a0c0a8`
- `runtime/OwnerBridge.exe` `01f15054979fdaaa53557108e2a3fbad92d4519d549747817a847c4e01de2401`
- `runtime/agent.mjs` `b3af77e6a01a363a603afb8b8d33a0e2fec30a0377d4bfb1cb078e04e29abce7`
- `runtime/node.exe` `247e9693d316da9857e44990e5e11709f596f18112251b8026ec6eed80bdf38a` (official Node.js build)
- `runtime/runtime-manifest.json` `6c6903b022bb4639c74c2ff918f2f6dd799cd8bd449abeff949f1918ea02c99f`

To check it yourself: `npm pack local-commander-agent@0.3.92`, unpack it and compare the hashes.

Earlier files mentioned above:
- 0.3.58 `JobHost.exe`, flagged by Kaspersky, then called a false detection: `26e5dac75420637b63221feb1868e19c61d80886ef7f64665ef6d8978902fc67`
- 0.3.67–0.3.72 `JobHost.exe`, flagged by Kaspersky Premium on 15 Nov: `de3e6a4e8a561431c7e696f5267d79625635138482e02c91b9db4936e013b201`
- 0.3.85 `agent.mjs`, called a false positive by Kaspersky on 14 Dec: `27e4abbafd0ed4f6a992497f19b6704b51a381474c301ec1e43c9b259ddd59a1`

Nulio connector 1.1.17, reviewed by Bitdefender:
- `nulio-connector-host.exe` `879876b31acd27ca15d8401fa096d571f42eaf3906be41ec6e240dfde8887eb3`

Nulio connector versions removed by npm (tarball hashes from our release records):
- 1.1.10 `4ea878fcd2b86b5f83c2cfeadbd8f2141f9e9547e71f0d03ee9f46067ff58880`
- 1.1.11 `9c2fe7677cd3c718a94e960c6c283583be2a1fde77aad22e735e8292b13c4140`
- 1.1.16 `8ba4e5ed5825d1470b1db3b41cbf2e82639f4bd8ea8fe774f5b8e06557fa4cf8`

We do not have a copy of the exact bytes npm removed for `local-commander-agent` 0.3.52. We asked npm for them and did not receive them.

## Still open

- GitHub advisory GHSA-7j62-5j84-72fv (`local-commander-agent` 0.3.52): still published. GitHub does not accept outside edits to malware advisories, so only npm can withdraw it. npm restored our accounts but has not answered about the advisory; we asked again on 23 December.
- GitHub advisory GHSA-v25g-rj4q-4q96 (`nulio-connector` 1.1.10, 1.1.11, 1.1.16): we have asked npm to review it together with the one above.
- OpenSSF Malicious Packages: false-positive report [#1756](https://github.com/ossf/malicious-packages/issues/1756), no reply yet.
- Kaspersky: the 3 December detection of the current `JobHost.exe` (case KL-3153310) is waiting on a product trace. Our allowlist applications were rejected in November. We do not claim that Kaspersky has cleared Local Commander.
- McAfee, Bkav, Xcitium and ESET: no final verdicts as of our last update.

We will update this page as answers come in.

## Contact

Peter Mamrukov — peter.mamrukov@localcmd.app. If you are a user, a researcher or one of the vendors involved and want the full correspondence, ask me and I will share it.
