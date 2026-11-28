/* Vendor-neutral concepts */
FB.sec({
  id: 'gen', vendor: 'gen', title: 'Firewall concepts',
  desc: 'The ideas every vendor builds on. Learn these once and the four platforms become dialects of the same language.',
  cards: [
  {
    id: 'gen-stateful', title: 'Stateful inspection & the session table', sum: 'Why return traffic needs no rule, and unsolicited traffic is dropped.',
    explain: [
      'A <b>stateless</b> packet filter judges every packet alone. A <b>stateful</b> firewall remembers conversations. The first packet of a flow (for TCP, the SYN) is checked against the rule base. If a rule allows it, the firewall writes a <b>session</b> (also called a connection or state entry) holding the 5-tuple: source IP, destination IP, source port, destination port and protocol.',
      'Every later packet is first looked up in the session table. A match means it belongs to an allowed conversation, so replies flow back without any inbound rule. A packet that matches no session and no rule hits the <b>implicit deny</b> at the bottom of the rule base.',
      'Sessions have timeouts (TCP is usually long, UDP and ICMP short). TCP sessions also track state (SYN_SENT, ESTABLISHED, FIN_WAIT, and so on), so out-of-state packets, such as an ACK with no prior SYN, can be dropped.'
    ],
    terms: [['5-tuple', 'Src IP, dst IP, src port, dst port, protocol: the key of a session.'], ['Implicit deny', 'The invisible last rule: anything not explicitly allowed is dropped.'], ['Session timeout', 'Idle time after which an entry is removed (TCP longer than UDP).'], ['Asymmetric routing', 'Return traffic arriving on a different firewall or interface; stateful checks drop it unless designed for.']],
    anim: {
      nodes: [['pc', 50, 125, 'Laptop\n10.0.10.25', 'user'], ['fw', 180, 125, 'Firewall', 'fw'], ['web', 312, 125, 'Web server\n198.51.100.20', 'srv'], ['tbl', 180, 38, 'Session table', 'db'], ['bad', 312, 200, 'Internet host', 'bad']],
      edges: [['pc', 'fw'], ['fw', 'web'], ['bad', 'fw'], ['tbl', 'fw']],
      hide: ['tbl', 'bad'],
      steps: [
        { t: 'The laptop opens HTTPS to a web server: a TCP SYN to port 443.', hi: ['pc'], flow: [['pc', 'fw', 'ok']] },
        { t: 'No session exists yet, so the firewall checks its rules. LAN to WAN on 443 is allowed, so it writes a session entry.', hi: ['fw', 'tbl'], show: ['tbl'], badge: { tbl: '10.0.10.25:51544 > :443' } },
        { t: 'The SYN is forwarded to the server.', hi: ['fw'], flow: [['fw', 'web', 'ok']] },
        { t: 'The SYN-ACK comes back. It matches the session, so it passes without any inbound rule.', hi: ['tbl'], flow: [['web', 'fw', 'ret'], ['fw', 'pc', 'ret']] },
        { t: 'An internet host sends an unsolicited packet. No session, no rule: the implicit deny drops it.', show: ['bad'], hi: ['bad'], flow: [['bad', 'fw', 'deny']] },
        { t: 'When the connection closes (FIN or RST) or sits idle past its timeout, the entry is removed.', dim: ['bad'], badge: { tbl: 'expired' } }
      ]
    },
    how: ['Write rules for the direction that starts the conversation only.', 'Keep a clear implicit or explicit deny at the bottom, and log it while you are learning the network.', 'When something "half works", check the session table first: is a session created, and do replies arrive on the same firewall?', 'Avoid asymmetric routing through a pair of independent firewalls, or use HA with session sync.'],
    live: 'policy',
    tips: ['Every vendor has a "show me the sessions" command. Learn it first; it answers most "is traffic even reaching the firewall?" questions.']
  },
  {
    id: 'gen-zones', title: 'Zones, interfaces & segmentation', sum: 'Group interfaces by trust and write policy between groups.',
    explain: [
      'A <b>zone</b> is a named group of interfaces that share a trust level, such as LAN, WAN, DMZ, Guest or VPN. Policies are written from one zone to another, which keeps the rule base readable and survives interface changes.',
      'A <b>DMZ</b> holds servers reachable from the internet, so a compromised server cannot talk freely to the LAN. <b>Segmentation</b> applies the same idea inside the network: users, servers, IoT and management each get their own zone or VLAN, and the firewall controls what crosses between them.',
      'FortiGate can write policy on interfaces or on zones. Palo Alto and SonicWall always use zones. Sophos uses zones (LAN, WAN, DMZ, VPN, WiFi and custom zones) inside firewall rules.'
    ],
    table: { head: ['Zone', 'Typical trust', 'Example'], rows: [['LAN / Trust', 'High', 'Staff PCs 10.0.10.0/24'], ['Servers', 'High, restricted', 'AD, file servers 10.0.20.0/24'], ['DMZ', 'Medium', 'Public web 172.16.10.0/24'], ['Guest / IoT', 'Low', 'Internet only'], ['WAN / Untrust', 'None', 'Internet'], ['VPN', 'Depends', 'Branches, remote users']] },
    anim: {
      nodes: [['lan', 55, 60, 'LAN zone', 'user'], ['srv', 55, 170, 'Server zone', 'srv'], ['fw', 180, 115, 'Firewall', 'fw'], ['dmz', 305, 60, 'DMZ', 'srv'], ['wan', 305, 170, 'WAN', 'net']],
      edges: [['lan', 'fw'], ['srv', 'fw'], ['fw', 'dmz'], ['fw', 'wan']],
      steps: [
        { t: 'Interfaces are grouped into zones. Policies are written zone to zone.', hi: ['fw'] },
        { t: 'LAN to WAN: allowed for web and DNS.', hi: ['lan', 'wan'], flow: [['lan', 'fw', 'ok'], ['fw', 'wan', 'ok']] },
        { t: 'WAN to DMZ: allowed only to the web server on 443.', hi: ['wan', 'dmz'], flow: [['wan', 'fw', 'ok'], ['fw', 'dmz', 'ok']] },
        { t: 'DMZ to Server zone: denied. A hacked web server cannot reach internal servers.', hi: ['dmz', 'srv'], flow: [['dmz', 'fw', 'ok'], ['fw', 'srv', 'deny']] },
        { t: 'LAN to Server zone: only the ports the apps need (for example SMB, LDAP, RDP from admins).', hi: ['lan', 'srv'], flow: [['lan', 'fw', 'ok'], ['fw', 'srv', 'ok']] }
      ]
    },
    how: ['List your trust levels and assign every interface or VLAN to one zone.', 'Draw a zone matrix: rows are source zones, columns destination zones, cells are what is allowed.', 'Write rules from the matrix, most specific first.', 'Log and review denied traffic between zones before tightening further.'],
    live: 'cidr'
  },
  {
    id: 'gen-nat', title: 'NAT, PAT and port forwarding', sum: 'Source NAT hides inside hosts; destination NAT publishes servers.',
    explain: [
      '<b>Source NAT (SNAT)</b> rewrites the source address of outbound traffic, usually to the WAN IP. When many hosts share one public IP the firewall also rewrites source ports: this is <b>PAT</b> (port address translation), also called hide NAT, masquerade or overload.',
      '<b>Destination NAT (DNAT)</b> rewrites the destination of inbound traffic: 203.0.113.10:443 on the WAN becomes 172.16.10.10:443 in the DMZ. This is how servers are published. <b>Static 1:1 NAT</b> maps one public IP to one private IP in both directions.',
      'Order matters. Most firewalls apply DNAT before the route and policy lookup, and SNAT on the way out. That is why vendors differ on which address you write in the security rule. Palo Alto, for example, uses the <b>pre-NAT IP</b> and the <b>post-NAT zone</b>.'
    ],
    terms: [['SNAT / hide NAT', 'Many inside hosts share one outside IP.'], ['DNAT / port forward', 'Publish an inside server on an outside IP and port.'], ['Hairpin NAT', 'Inside users reaching a server by its public IP; needs a loopback/reflexive rule.'], ['NAT-T', 'IPsec wrapped in UDP 4500 so it survives NAT.']],
    anim: {
      nodes: [['pc', 45, 70, 'Laptop\n10.0.10.25', 'user'], ['fw', 180, 115, 'Firewall\nWAN 203.0.113.5', 'fw'], ['web', 315, 70, 'Website\n198.51.100.20', 'srv'], ['dmz', 45, 180, 'DMZ server\n172.16.10.10', 'srv'], ['cli', 315, 180, 'Internet user', 'net']],
      edges: [['pc', 'fw'], ['fw', 'web'], ['dmz', 'fw'], ['fw', 'cli']],
      steps: [
        { t: 'Outbound: the laptop sends from 10.0.10.25:51544 to 198.51.100.20:443.', hi: ['pc'], flow: [['pc', 'fw', 'ok']], badge: { pc: 'src 10.0.10.25:51544' } },
        { t: 'SNAT with PAT: the firewall rewrites the source to 203.0.113.5:61544 and remembers the mapping.', hi: ['fw'], badge: { fw: 'src > 203.0.113.5:61544' } },
        { t: 'The website only ever sees the public address.', flow: [['fw', 'web', 'ok']], hi: ['web'] },
        { t: 'Replies to 203.0.113.5:61544 are translated back to 10.0.10.25:51544 using the session.', flow: [['web', 'fw', 'ret'], ['fw', 'pc', 'ret']] },
        { t: 'Inbound: an internet user connects to 203.0.113.10:443, a published address.', hi: ['cli'], flow: [['cli', 'fw', 'ok']], badge: { fw: 'dst 203.0.113.10:443' } },
        { t: 'DNAT rewrites the destination to 172.16.10.10:443 and a policy allows WAN to DMZ on 443.', hi: ['dmz', 'fw'], flow: [['fw', 'dmz', 'ok']], badge: { fw: 'dst > 172.16.10.10:443' } }
      ]
    },
    how: ['Decide which inside networks need internet access and give them SNAT to the WAN IP.', 'For each published server, create a DNAT (VIP / port forward) and a matching inbound allow policy.', 'Restrict inbound sources where you can (partner IPs, geo).', 'Test from outside the network; testing from inside needs hairpin NAT.'],
    live: 'nat'
  },
  {
    id: 'gen-ngfw', title: 'NGFW: apps, IPS, URL filtering, sandbox', sum: 'Beyond ports: identify the app and inspect the content.',
    explain: [
      'A classic firewall decides on ports. A <b>next-generation firewall</b> (NGFW) also identifies the <b>application</b> (for example a file sharing app tunnelled over 443), the <b>user</b> (from directory or VPN logins) and inspects the <b>content</b>.',
      'Content inspection includes <b>IPS</b> (signatures for exploits), <b>antivirus / anti-malware</b>, <b>URL / web filtering</b> by category, <b>DNS filtering</b>, <b>file blocking</b>, <b>data loss prevention</b> and <b>sandboxing</b> (running unknown files in a cloud or on-box sandbox to see what they do).',
      'Most of this needs to see inside TLS, so NGFW features depend on <b>TLS inspection</b> for full effect. Each vendor names the pieces differently: FortiGate security profiles, Palo Alto Content-ID profiles, Sophos IPS / web / app control policies, SonicWall security services.'
    ],
    table: { head: ['Function', 'FortiGate', 'Palo Alto', 'Sophos', 'SonicWall'], rows: [['App identification', 'Application Control', 'App-ID', 'Application control', 'App Control'], ['Exploit prevention', 'IPS', 'Vulnerability Protection', 'IPS', 'IPS'], ['Malware', 'Antivirus', 'Antivirus / WildFire', 'Malware scanning, Zero-day protection', 'Gateway AV, Capture ATP'], ['Web', 'Web Filter', 'URL Filtering', 'Web policy', 'Content Filtering (CFS)'], ['User identity', 'FSSO, RADIUS', 'User-ID', 'STAS, Heartbeat, AD', 'SSO agent / Directory']] },
    anim: {
      nodes: [['pc', 45, 115, 'User', 'user'], ['fw', 165, 115, 'NGFW', 'fw'], ['app', 165, 35, 'App ID', 'eng'], ['ips', 260, 35, 'IPS / AV', 'eng'], ['url', 260, 195, 'URL filter', 'eng'], ['box', 165, 195, 'Sandbox', 'cloud'], ['net', 320, 115, 'Internet', 'net']],
      edges: [['pc', 'fw'], ['fw', 'net'], ['fw', 'app'], ['fw', 'ips'], ['fw', 'url'], ['fw', 'box']],
      steps: [
        { t: 'A user uploads a file to a website over HTTPS. The port alone says "443, allowed".', hi: ['pc'], flow: [['pc', 'fw', 'ok']] },
        { t: 'App identification looks at the decrypted traffic and names the application, not just the port.', hi: ['app'], flow: [['fw', 'app', 'enc']], badge: { app: 'file-sharing' } },
        { t: 'The URL filter checks the site category against policy.', hi: ['url'], flow: [['fw', 'url', 'enc']], badge: { url: 'category: storage' } },
        { t: 'IPS and antivirus scan the stream for known exploits and malware signatures.', hi: ['ips'], flow: [['fw', 'ips', 'enc']] },
        { t: 'An unknown file is sent to the sandbox, which runs it and returns a verdict.', hi: ['box'], flow: [['fw', 'box', 'enc'], ['box', 'fw', 'ret']], badge: { box: 'verdict: benign' } },
        { t: 'All checks pass, so the traffic continues. Any failed check would block it and log the reason.', hi: ['net'], flow: [['fw', 'net', 'ok']] }
      ]
    },
    how: ['Start with application and URL logging in monitor mode to learn what is in use.', 'Enable IPS with the vendor default profile on internet-facing rules first.', 'Turn on TLS inspection for categories you can inspect legally and safely.', 'Move from monitor to block in stages, and keep an exception process.'],
    live: 'flow'
  },
  {
    id: 'gen-tls', title: 'TLS / SSL inspection', sum: 'The firewall becomes a trusted middle so it can see inside HTTPS.',
    explain: [
      'With <b>certificate inspection</b> the firewall only reads the unencrypted parts of the handshake (the SNI and the server certificate), which is enough for URL categories but not for content scanning.',
      'With <b>full (deep) inspection</b>, also called forward proxy, the firewall ends the client TLS session, opens its own session to the server, and signs a new certificate for the site using an internal CA. Clients must trust that CA (pushed with group policy or MDM), or they see certificate errors.',
      'For <b>inbound</b> inspection of your own servers, the firewall is given the server private key and certificate instead. Always exempt sensitive categories (health, finance) and apps that use certificate pinning.'
    ],
    terms: [['SNI', 'Server Name Indication: the hostname the client asks for, visible in the ClientHello.'], ['Forward proxy', 'Outbound decryption: the firewall re-signs server certificates with its CA.'], ['Inbound inspection', 'Decrypting traffic to your own server using its key.'], ['Pinning', 'Apps that accept only a specific certificate; they break under decryption and need exemptions.']],
    anim: {
      nodes: [['pc', 45, 115, 'Client', 'user'], ['fw', 180, 115, 'Firewall\nwith CA', 'fw'], ['srv', 315, 115, 'Bank site', 'srv'], ['ca', 180, 35, 'Internal CA', 'lock'], ['eng', 180, 200, 'Inspection', 'eng']],
      edges: [['pc', 'fw', 'TLS #1'], ['fw', 'srv', 'TLS #2'], ['ca', 'fw'], ['fw', 'eng']],
      steps: [
        { t: 'The client sends a ClientHello with SNI "www.example.com".', hi: ['pc'], flow: [['pc', 'fw', 'enc']] },
        { t: 'The firewall opens its own TLS session to the real server and validates the real certificate.', hi: ['srv'], flow: [['fw', 'srv', 'enc'], ['srv', 'fw', 'enc']] },
        { t: 'It signs a copy of the certificate with its internal CA and presents it to the client.', hi: ['ca', 'fw'], flow: [['ca', 'fw', 'ok'], ['fw', 'pc', 'enc']], badge: { ca: 'issuer: Corp-CA' } },
        { t: 'The client trusts Corp-CA (deployed by policy), so the page loads normally.', hi: ['pc'] },
        { t: 'Between the two sessions the firewall sees plain text and runs IPS, AV and app checks.', hi: ['eng'], flow: [['fw', 'eng', 'ok'], ['eng', 'fw', 'ok']] }
      ]
    },
    how: ['Create or import an internal signing CA on the firewall.', 'Deploy the CA certificate to all managed devices as a trusted root.', 'Create a decryption rule for the user zones, excluding finance, health and pinned apps.', 'Watch for certificate errors and add exemptions as needed.'],
    warn: ['Check local law and company policy before decrypting user traffic; some categories must never be decrypted.']
  },
  {
    id: 'gen-vpn', title: 'IPsec VPN with IKEv2', sum: 'Two phases: build a secure control channel, then the data tunnels.',
    explain: [
      'IPsec site-to-site VPNs are set up by <b>IKE</b>. In IKEv2, the <b>IKE_SA_INIT</b> exchange agrees encryption, integrity and the Diffie-Hellman group (often called phase 1). <b>IKE_AUTH</b> then proves identity with a pre-shared key or certificates and creates the first <b>Child SA</b> (often called phase 2), which carries the actual traffic using ESP.',
      'Both ends must agree on at least one proposal. The most common failures are: proposal mismatch (<code>NO_PROPOSAL_CHOSEN</code>), wrong pre-shared key or ID (<code>AUTHENTICATION_FAILED</code>), and mismatched local/remote subnets, known as traffic selectors or proxy IDs (<code>TS_UNACCEPTABLE</code>).',
      'Route-based VPNs use a tunnel interface and routes; policy-based VPNs encrypt traffic that matches a policy. FortiGate, Palo Alto, Sophos (with XFRM interfaces) and SonicWall (tunnel interface VPN) all support route-based designs.'
    ],
    table: { head: ['Setting', 'Must match?', 'Notes'], rows: [['IKE version', 'Yes', 'Prefer IKEv2'], ['Encryption / integrity', 'One common proposal', 'AES-GCM or AES-256 + SHA-256'], ['DH group', 'Yes', '14, 19, 20 or higher'], ['PSK / certificates', 'Yes', 'Long random PSK, or certificates'], ['Local / remote subnets', 'Mirror image', 'A local = B remote'], ['Lifetime', 'No', 'Lower value usually wins']] },
    anim: {
      nodes: [['a', 50, 115, 'HQ firewall\n203.0.113.5', 'fw'], ['b', 310, 115, 'Branch\n198.51.100.2', 'fw'], ['la', 50, 200, 'HQ LAN\n10.0.0.0/16', 'user'], ['lb', 310, 200, 'Branch LAN\n10.50.0.0/24', 'user'], ['net', 180, 115, 'Internet', 'net']],
      edges: [['a', 'net'], ['net', 'b'], ['la', 'a'], ['lb', 'b']],
      steps: [
        { t: 'IKE_SA_INIT: HQ proposes AES-256 / SHA-256 / DH 14 and sends its DH public value (UDP 500).', hi: ['a'], flow: [['a', 'net', 'ok'], ['net', 'b', 'ok']] },
        { t: 'The branch picks a matching proposal and replies. Both sides now derive shared keys.', hi: ['b'], flow: [['b', 'net', 'ret'], ['net', 'a', 'ret']], badge: { net: 'IKE SA ready' } },
        { t: 'IKE_AUTH (now encrypted, UDP 4500 if NAT is found): each side proves its identity with the PSK.', hi: ['a', 'b'], flow: [['a', 'net', 'enc'], ['net', 'b', 'enc'], ['b', 'net', 'enc'], ['net', 'a', 'enc']] },
        { t: 'The Child SA is created for 10.0.0.0/16 <> 10.50.0.0/24. Traffic selectors must mirror each other.', hi: ['la', 'lb'], badge: { net: 'Child SA up' } },
        { t: 'User traffic is encrypted with ESP across the internet and decrypted at the other end.', flow: [['la', 'a', 'ok'], ['a', 'net', 'enc'], ['net', 'b', 'enc'], ['b', 'lb', 'ok']] }
      ]
    },
    how: ['Agree a parameter sheet with the other side: IKE version, proposals, DH group, PSK, peer IPs, subnets.', 'Create phase 1 / IKE gateway, then phase 2 / Child SA with the subnets.', 'Add routes to the remote subnet via the tunnel, and allow policies in both directions.', 'Bring the tunnel up with test traffic and read the IKE log if it fails.'],
    live: 'vpn'
  },
  {
    id: 'gen-ha', title: 'High availability (HA)', sum: 'Two firewalls act as one; the standby takes over in seconds.',
    explain: [
      'In <b>active-passive</b> HA one unit forwards traffic while the other waits, synced and ready. In <b>active-active</b> both forward (with more complex design). The units exchange <b>heartbeats</b> over dedicated HA links, and sync configuration and, ideally, sessions so that existing connections survive a failover.',
      'Failover triggers include a lost heartbeat, a failed <b>monitored interface</b> (link monitoring) or an unreachable <b>monitored IP</b> (path monitoring). <b>Preemption</b> decides whether a recovered primary takes back the active role. If all heartbeat links fail while both units are alive, both can go active: <b>split brain</b>. Use at least two heartbeat links.',
      'FortiGate uses FGCP; Palo Alto has HA1 (control) and HA2 (data/session sync) links; Sophos uses a dedicated HA link with QuickHA as an option; SonicWall uses active/standby with stateful synchronisation.'
    ],
    anim: {
      nodes: [['sw', 180, 40, 'Core switch', 'net'], ['p', 90, 130, 'Primary\nactive', 'fw'], ['s', 270, 130, 'Secondary\nstandby', 'fw'], ['isp', 180, 205, 'ISP router', 'net']],
      edges: [['sw', 'p'], ['sw', 's'], ['p', 's', 'heartbeat'], ['p', 'isp'], ['s', 'isp']],
      steps: [
        { t: 'The primary is active and forwards all traffic. Heartbeats and session sync flow to the secondary.', hi: ['p'], flow: [['sw', 'p', 'ok'], ['p', 'isp', 'ok'], ['p', 's', 'enc']] },
        { t: 'The primary loses its WAN link. Link monitoring detects it.', hi: ['p'], flow: [['p', 'isp', 'deny']], badge: { p: 'port1 down' } },
        { t: 'The secondary becomes active and sends gratuitous ARP so switches learn the new path.', hi: ['s'], badge: { s: 'now ACTIVE' } },
        { t: 'Synced sessions keep flowing through the new active unit.', flow: [['sw', 's', 'ok'], ['s', 'isp', 'ok']] },
        { t: 'When the primary recovers it stays standby unless preemption (FortiGate: override) is enabled.', hi: ['p'], badge: { p: 'standby' } }
      ]
    },
    how: ['Use identical models and firmware.', 'Cable two heartbeat links on separate ports (and ideally separate paths).', 'Pick monitored interfaces: the ones whose loss should cause a failover.', 'Test failover in a maintenance window and confirm sessions survive.'],
    live: 'ha'
  },
  {
    id: 'gen-sdwan', title: 'SD-WAN basics', sum: 'Steer each application over the best healthy link.',
    explain: [
      '<b>SD-WAN</b> combines several WAN links (fibre, broadband, LTE/5G, MPLS) and chooses a link per application. The firewall measures each link with <b>health checks</b> (probes to a target), tracking latency, jitter and packet loss.',
      'An <b>SLA</b> defines what an application needs, for example voice needs latency under 150 ms, jitter under 30 ms and loss under 1%. <b>Rules</b> match applications and pick a link by strategy: lowest cost that meets SLA, best quality, or load balancing.',
      'FortiGate has a very complete SD-WAN feature set (members, zones, performance SLAs, rules). SonicWall has SD-WAN groups with SLA probes and path selection profiles. Palo Alto supports SD-WAN with plugins and Panorama. Sophos uses SD-WAN profiles and gateways with health checks in its rules.'
    ],
    anim: {
      nodes: [['lan', 45, 115, 'Office LAN', 'user'], ['fw', 160, 115, 'SD-WAN\nfirewall', 'fw'], ['w1', 290, 40, 'Fibre', 'net'], ['w2', 290, 115, 'Broadband', 'net'], ['w3', 290, 190, 'LTE', 'net']],
      edges: [['lan', 'fw'], ['fw', 'w1'], ['fw', 'w2'], ['fw', 'w3']],
      steps: [
        { t: 'Health checks probe every link and measure latency, jitter and loss.', hi: ['fw'], flow: [['fw', 'w1', 'enc'], ['fw', 'w2', 'enc'], ['fw', 'w3', 'enc']] },
        { t: 'Voice calls go over fibre: it meets the voice SLA.', hi: ['w1'], flow: [['lan', 'fw', 'ok'], ['fw', 'w1', 'ok']], badge: { w1: '12 ms, 0% loss' } },
        { t: 'Fibre starts dropping packets and fails the SLA.', hi: ['w1'], flow: [['fw', 'w1', 'deny']], badge: { w1: '6% loss' } },
        { t: 'The voice rule moves new sessions to broadband, which still meets SLA.', hi: ['w2'], flow: [['lan', 'fw', 'ok'], ['fw', 'w2', 'ok']], badge: { w2: '28 ms, 0.2% loss' } },
        { t: 'Bulk backups stay on the cheapest link (LTE is kept for failover only in many designs).', hi: ['w3'], flow: [['fw', 'w3', 'ok']] }
      ]
    },
    live: 'sdwan'
  }
  ]
});
