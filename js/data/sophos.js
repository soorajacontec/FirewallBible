/* Sophos Firewall (SFOS) on XGS */
FB.sec({
  id: 'sfos', vendor: 'sfos', title: 'Sophos Firewall',
  desc: 'Sophos Firewall OS (SFOS) on XGS appliances, virtual and cloud. Xstream architecture, firewall rules with linked or separate NAT rules, and Synchronized Security with Sophos endpoints.',
  cards: [
  {
    id: 'sfos-arch', title: 'Xstream architecture & the console', sum: 'DPI engine, FastPath offload and TLS inspection engine; SSH console menu.',
    explain: [
      'The <b>Xstream architecture</b> has three parts: the <b>TLS inspection engine</b>, the <b>Xstream DPI engine</b> that runs IPS, app control, web and AV in a single streaming pass, and <b>FastPath</b>, which offloads trusted traffic so it bypasses the inspection path. On XGS appliances FastPath runs on a dedicated <b>Xstream flow processor</b> (NPU).',
      'Some web features still use the <b>web proxy</b> (for example when a web policy needs proxy mode); the DPI engine handles most traffic in newer releases.',
      'Management is mainly through the web admin console and <b>Sophos Central</b>. Over SSH you log in as admin and see the <b>console menu</b>: <b>4. Device Console</b> gives the Sophos CLI (show, set, system, ping, tcpdump, drop-packet-capture), and <b>5. Device Management > 3. Advanced Shell</b> gives a Linux shell for diagnostics such as conntrack, tcpdump and log files in /log.'
    ],
    terms: [['Xstream DPI', 'Single-pass streaming inspection engine.'], ['FastPath', 'Offload of trusted flows; on XGS done by the flow processor.'], ['Device Console', 'Sophos CLI from menu option 4.'], ['Advanced Shell', 'Linux shell from menu 5 > 3 for diagnostics.']],
    anim: {
      nodes: [['in', 40, 115, 'Traffic in', 'user'], ['fw', 150, 115, 'Firewall\nstack', 'fw'], ['tls', 150, 35, 'TLS engine', 'lock'], ['dpi', 270, 35, 'Xstream DPI', 'eng'], ['fp', 150, 195, 'FastPath\n(flow processor)', 'eng'], ['out', 320, 115, 'Traffic out', 'net']],
      edges: [['in', 'fw'], ['fw', 'tls'], ['tls', 'dpi'], ['dpi', 'out'], ['fw', 'fp'], ['fp', 'out']],
      steps: [
        { t: 'The first packets of a flow are checked by the firewall stack: rules, NAT, routing.', hi: ['fw'], flow: [['in', 'fw', 'ok']] },
        { t: 'TLS traffic covered by a TLS inspection rule is decrypted by the TLS engine.', hi: ['tls'], flow: [['fw', 'tls', 'enc']] },
        { t: 'The Xstream DPI engine runs IPS, app control, web and AV in one streaming pass.', hi: ['dpi'], flow: [['tls', 'dpi', 'ok'], ['dpi', 'out', 'ok']] },
        { t: 'Once the flow is trusted (inspection complete or not required), it is offloaded to FastPath.', hi: ['fp'], badge: { fp: 'offloaded' } },
        { t: 'Later packets take the FastPath and skip the inspection path.', flow: [['in', 'fw', 'ok'], ['fw', 'fp', 'ok'], ['fp', 'out', 'ok']] }
      ]
    },
    cmds: [
      ['menu', 'Show the main SSH console menu (simulated).', 'Main Menu\n\n    1.  Network Configuration\n    2.  System Configuration\n    3.  Route Configuration\n    4.  Device Console\n    5.  Device Management\n    6.  VPN Management\n    7.  Shutdown/Reboot Device\n    0.  Exit\n\n    Select Menu Number [0-7]:', 'menu'],
      ['service -S', 'Advanced shell: status of firewall services.', 'Name                     Status\n----                     ------\nips                      RUNNING\nstrongswan               RUNNING\nsslvpn                   RUNNING\nawarrenhttp              RUNNING\n...', 'shell'],
      ['cd /log', 'Advanced shell: go to the log folder.', '', 'shell'],
      ['ls /log', 'Advanced shell: list service log files.', 'applog.log      awarrenhttp.log   csc.log     garner.log\nips.log         reverseproxy.log  sslvpn.log  strongswan.log\nvalidationd.log ...', 'shell']
    ],
    gui: [['Control center', 'Traffic, threats, system status'], ['Monitor & analyze > Diagnostics', 'Tools, packet capture, connection list'], ['Administration > Device access', 'Enable SSH for zones'], ['Rules and policies', 'Firewall, NAT and TLS inspection rules']],
    how: ['Allow SSH for the LAN zone in Administration > Device access.', 'SSH in as admin and pick 4 for Device Console or 5 then 3 for Advanced Shell.', 'Use exit to go back to the menu.', 'Prefer the GUI diagnostics tools, then the CLI for deeper checks.'],
    tips: ['In the Advanced Shell, the command cish starts a Device Console session without going back to the menu.'],
    live: 'flow'
  },
  {
    id: 'sfos-rules', title: 'Firewall rules', sum: 'Top-down user or network rules with zones, networks, services and security features.',
    explain: [
      'Sophos <b>firewall rules</b> live in Rules and policies > Firewall rules and are evaluated <b>top-down</b>. Each rule has source zones and networks, destination zones and networks, services, schedule, and optionally users (identity). Unmatched traffic hits the <b>default drop</b> rule (rule ID 0 in logs).',
      'Each allow rule can turn on <b>security features</b>: web filtering, application control, IPS, malware scanning, traffic shaping, and Synchronized Security <b>Heartbeat</b> requirements (for example "block clients with red heartbeat").',
      'Rules can be organised in <b>rule groups</b>. The <b>Policy tester</b> shows which firewall rule, NAT rule and web policy a given connection would hit.'
    ],
    anim: {
      nodes: [['pc', 45, 115, 'LAN\n10.0.10.25', 'user'], ['r1', 180, 30, '#1 Allow DNS', 'rule'], ['r2', 180, 72, '#2 Block Social', 'rule'], ['r3', 180, 114, '#3 Web Out', 'rule'], ['r0', 180, 156, '#0 default drop', 'rule'], ['net', 315, 115, 'WAN', 'net'], ['log', 180, 205, 'Log viewer', 'db']],
      edges: [['pc', 'r1'], ['r3', 'net']],
      steps: [
        { t: 'A LAN user browses to 198.51.100.20 over HTTPS. SFOS checks rules from the top.', hi: ['pc'] },
        { t: 'Rule 1 (DNS service only): no match.', hi: ['r1'], dim: ['r2', 'r3', 'r0'] },
        { t: 'Rule 2 (social sites): no match.', hi: ['r2'], dim: ['r1', 'r3', 'r0'] },
        { t: 'Rule 3 LAN > WAN, HTTP/HTTPS: match. Web policy and IPS are applied.', hi: ['r3'], dim: ['r1', 'r2', 'r0'], flow: [['r3', 'net', 'ok']], badge: { r3: 'match' } },
        { t: 'The log shows fw_rule_id=3. Unmatched traffic would be dropped by rule 0.', hi: ['log', 'r0'], badge: { log: 'fw_rule_id=3 Allowed' } }
      ]
    },
    cmds: [
      ["drop-packet-capture 'host 198.51.100.20'", 'Device Console: show packets dropped for this host, with the rule and reason.', "2026-11-24 21:42:10 0101021 IP 10.0.10.25.51544 > 198.51.100.20.22 : proto TCP: S 3519421290:3519421290(0) win 64240\nDate=2026-11-24 Time=21:42:10 log_id=0101021 in_dev=Port2 out_dev= inzone_id=1 outzone_id=0 source_ip=10.0.10.25 dest_ip=198.51.100.20 l4_protocol=TCP source_port=51544 dest_port=22 fw_rule_id=0 policytype=0 reason=Firewall", 'console'],
      ['conntrack -L -d 198.51.100.20', 'Advanced shell: list connections to a host, with firewall rule and NAT IDs.', 'tcp      6 3599 ESTABLISHED src=10.0.10.25 dst=198.51.100.20 sport=51544 dport=443 src=198.51.100.20 dst=203.0.113.5 sport=443 dport=61544 [ASSURED] mark=0x0 use=1 fwid=3 natid=2\nconntrack v1.4.x (conntrack-tools): 1 flow entries have been shown.', 'shell']
    ],
    gui: [['Rules and policies > Firewall rules', 'Add rule, groups, filters'], ['Rules and policies > Firewall rules > Policy tester', 'Test which rule matches'], ['Monitor & analyze > Log viewer > Firewall', 'Allowed and dropped traffic'], ['Monitor & analyze > Diagnostics > Connection list', 'Live connections']],
    how: ['Create network and service objects (hosts and services).', 'Add a firewall rule: zones, networks, services, action Accept.', 'Turn on logging and security features (web, IPS, app control).', 'Place it above broader rules and check it with the Policy tester.'],
    live: 'policy'
  },
  {
    id: 'sfos-nat', title: 'NAT rules (linked and separate)', sum: 'Since v18 NAT has its own rule table; linked NAT ties a NAT rule to a firewall rule.',
    explain: [
      'Since SFOS v18, NAT is configured in its own <b>NAT rules</b> table, evaluated top-down. A NAT rule has original source, destination and service, and translated source, destination and service, plus inbound and outbound interfaces.',
      'A <b>linked NAT rule</b> is created from a firewall rule and applies only to traffic matching that rule; it is the simplest way to give one rule its own source NAT. The default <b>MASQ</b> rule translates LAN traffic to the outgoing interface IP.',
      'To publish a server, use the <b>Server access assistant (DNAT)</b>. It creates the DNAT rule, a reflexive SNAT rule for return traffic, a loopback rule for hairpin access, and the matching firewall rule.'
    ],
    anim: {
      nodes: [['cli', 45, 115, 'Internet user', 'net'], ['nat', 180, 35, 'NAT rule\nDNAT web', 'rule'], ['fw', 180, 115, 'Sophos\n203.0.113.10', 'fw'], ['rule', 180, 195, 'Firewall rule\nWAN > DMZ', 'rule'], ['srv', 315, 115, 'Web server\n172.16.10.10', 'srv']],
      edges: [['cli', 'fw'], ['nat', 'fw'], ['rule', 'fw'], ['fw', 'srv']],
      steps: [
        { t: 'A client connects to 203.0.113.10:443.', hi: ['cli'], flow: [['cli', 'fw', 'ok']] },
        { t: 'The DNAT rule translates the destination to 172.16.10.10.', hi: ['nat'], flow: [['nat', 'fw', 'ok']], badge: { nat: 'dst > 172.16.10.10' } },
        { t: 'The firewall rule WAN > DMZ for the server (translated destination) allows HTTPS with IPS.', hi: ['rule'], flow: [['rule', 'fw', 'ok']] },
        { t: 'Traffic reaches the server; the reflexive rule handles return and outbound traffic from it.', hi: ['srv'], flow: [['fw', 'srv', 'ok'], ['srv', 'fw', 'ret'], ['fw', 'cli', 'ret']] }
      ]
    },
    cmds: [
      ['conntrack -L -p tcp --dport 443', 'Advanced shell: HTTPS connections with original and reply tuples (shows NAT).', 'tcp      6 3599 ESTABLISHED src=10.0.10.25 dst=198.51.100.20 sport=51544 dport=443 src=198.51.100.20 dst=203.0.113.5 sport=443 dport=61544 [ASSURED] mark=0x0 use=1 fwid=3 natid=2\ntcp      6 3480 ESTABLISHED src=198.51.100.77 dst=203.0.113.10 sport=60211 dport=443 src=172.16.10.10 dst=198.51.100.77 sport=443 dport=60211 [ASSURED] mark=0x0 use=1 fwid=7 natid=5\nconntrack v1.4.x (conntrack-tools): 2 flow entries have been shown.', 'shell']
    ],
    gui: [['Rules and policies > NAT rules', 'NAT table, add NAT rule'], ['Rules and policies > Firewall rules > (rule) > Create linked NAT rule', 'Linked NAT'], ['Rules and policies > NAT rules > Server access assistant (DNAT)', 'Publish a server']],
    how: ['For outbound, keep the default MASQ rule or create a linked NAT rule for specific traffic.', 'For inbound, run the Server access assistant (DNAT).', 'Check the firewall rule it created, add IPS and logging.', 'Test with the Policy tester and an external connection.'],
    tips: ['In conntrack output, the first tuple is the original and the second is the reply; a difference between them shows NAT.'],
    live: 'nat'
  },
  {
    id: 'sfos-tls', title: 'Web policy & TLS inspection', sum: 'TLS/SSL inspection rules decide what to decrypt; web policies decide what is allowed.',
    explain: [
      '<b>SSL/TLS inspection rules</b> (Rules and policies > SSL/TLS inspection rules) decide which connections are decrypted, for which users and categories, and with which <b>decryption profile</b>. They are separate from firewall rules but use similar criteria.',
      'The firewall re-signs certificates with its signing CA (a default Sophos CA, or your own). Deploy that CA to clients. Exclusions for sensitive categories and pinned apps come pre-configured as lists and can be extended.',
      '<b>Web policies</b> set actions per category, URL group, file type and user, and are applied through firewall rules. <b>Application control</b> and <b>IPS policies</b> are also attached per firewall rule.'
    ],
    gui: [['Rules and policies > SSL/TLS inspection rules', 'Decrypt rules and settings'], ['Certificates > Certificate authorities', 'Signing CA'], ['Protect > Web > Policies', 'Web policies'], ['Protect > Applications > Application filter', 'App control'], ['Protect > Intrusion prevention', 'IPS policies']],
    how: ['Download the signing CA and deploy it to clients.', 'Enable SSL/TLS inspection and create a rule for user zones with exclusions.', 'Create web, app and IPS policies, and select them in firewall rules.', 'Check the Log viewer for TLS errors and add exclusions.'],
    anim: {
      nodes: [['pc', 45, 115, 'User', 'user'], ['tls', 165, 50, 'TLS rule\ndecrypt', 'lock'], ['web', 165, 180, 'Web policy', 'eng'], ['fw', 165, 115, 'Sophos', 'fw'], ['site', 315, 115, 'Website', 'net']],
      edges: [['pc', 'fw'], ['tls', 'fw'], ['web', 'fw'], ['fw', 'site']],
      steps: [
        { t: 'HTTPS from a user matches a TLS inspection rule.', hi: ['tls'], flow: [['pc', 'fw', 'enc'], ['tls', 'fw', 'ok']] },
        { t: 'The firewall decrypts and re-signs with its CA.', hi: ['fw'], badge: { fw: 'decrypted' } },
        { t: 'The web policy checks the category and file type.', hi: ['web'], flow: [['fw', 'web', 'ok'], ['web', 'fw', 'ok']], badge: { web: 'category: news, allow' } },
        { t: 'Allowed content is re-encrypted to the user and the site.', flow: [['fw', 'site', 'enc'], ['site', 'fw', 'enc'], ['fw', 'pc', 'enc']] }
      ]
    },
    live: 'flow'
  },
  {
    id: 'sfos-vpn', title: 'IPsec, SSL VPN & Sophos Connect', sum: 'Site-to-site IPsec (policy or route-based) and remote access VPN.',
    explain: [
      'Site-to-site IPsec connections (Site-to-site VPN > IPsec) use an <b>IPsec profile</b> (phase 1 and phase 2 proposals, DH group, lifetimes, DPD). Policy-based connections list local and remote subnets; <b>route-based</b> connections create an <b>XFRM</b> tunnel interface, and you add routes and firewall rules for the VPN zone.',
      'Remote access options are <b>IPsec with the Sophos Connect client</b> and <b>SSL VPN</b> (OpenVPN-based, also usable with Sophos Connect). Users authenticate against local or directory accounts, ideally with MFA.',
      'IPsec runs on strongSwan; its log is <code>/log/strongswan.log</code> in the Advanced Shell, and events also appear in the Log viewer.'
    ],
    anim: {
      nodes: [['a', 55, 115, 'SFOS-HQ', 'fw'], ['x', 180, 115, 'xfrm1\nIPsec', 'lock'], ['b', 305, 115, 'Branch\n198.51.100.2', 'fw'], ['la', 55, 205, 'HQ LAN', 'user'], ['lb', 305, 205, 'Branch LAN', 'user']],
      edges: [['a', 'x'], ['x', 'b'], ['la', 'a'], ['lb', 'b']],
      steps: [
        { t: 'The connection uses an IPsec profile (IKEv2, AES-256, SHA2-256, DH 14) and a PSK.', hi: ['a', 'b'], flow: [['a', 'x', 'ok'], ['x', 'b', 'ok'], ['b', 'x', 'ret'], ['x', 'a', 'ret']] },
        { t: 'Route-based: the xfrm1 tunnel interface comes up.', hi: ['x'], badge: { x: 'up' } },
        { t: 'A route to the branch LAN via xfrm1 and firewall rules LAN <> VPN zone allow traffic.', hi: ['la'], flow: [['la', 'a', 'ok']] },
        { t: 'Traffic is encrypted to the branch.', flow: [['a', 'x', 'enc'], ['x', 'b', 'enc'], ['b', 'lb', 'ok']] }
      ]
    },
    cmds: [
      ['tail -f /log/strongswan.log', 'Advanced shell: follow the IPsec (strongSwan) log while the tunnel negotiates.', '2026-11-24 21:42:10Z 14[IKE] <HQ-Branch-1|1> initiating IKE_SA HQ-Branch-1[1] to 198.51.100.2\n2026-11-24 21:42:10Z 14[ENC] <HQ-Branch-1|1> generating IKE_SA_INIT request 0 [ SA KE No N(NATD_S_IP) N(NATD_D_IP) N(FRAG_SUP) ]\n2026-11-24 21:42:10Z 07[ENC] <HQ-Branch-1|1> parsed IKE_SA_INIT response 0 [ SA KE No N(NATD_S_IP) N(NATD_D_IP) ]\n2026-11-24 21:42:10Z 07[IKE] <HQ-Branch-1|1> IKE_SA HQ-Branch-1[1] established between 203.0.113.5[203.0.113.5]...198.51.100.2[198.51.100.2]\n2026-11-24 21:42:10Z 07[IKE] <HQ-Branch-1|1> CHILD_SA HQ-Branch-1{1} established with SPIs c1a2b3c4_i c5d6e7f8_o and TS 10.0.0.0/16 === 10.50.0.0/24', 'shell'],
      ['ping 198.51.100.2', 'Device Console: ping the VPN peer.', 'PING 198.51.100.2 (198.51.100.2): 56 data bytes\n64 bytes from 198.51.100.2: seq=0 ttl=57 time=14.211 ms\n64 bytes from 198.51.100.2: seq=1 ttl=57 time=14.093 ms\n64 bytes from 198.51.100.2: seq=2 ttl=57 time=14.180 ms\n\n--- 198.51.100.2 ping statistics ---\n3 packets transmitted, 3 packets received, 0% packet loss\nround-trip min/avg/max = 14.093/14.161/14.211 ms', 'console']
    ],
    gui: [['Site-to-site VPN > IPsec', 'Connections, status, connect or disconnect'], ['Profiles > IPsec profiles', 'Proposals and DH groups'], ['Remote access VPN > IPsec / SSL VPN', 'Remote access settings'], ['Monitor & analyze > Log viewer > VPN', 'VPN events']],
    how: ['Create or pick an IPsec profile both sides agree on.', 'Add the IPsec connection (route-based recommended).', 'Add routes over the XFRM interface and firewall rules for the VPN zone.', 'Activate and connect, then watch strongswan.log if it fails.'],
    live: 'vpn'
  },
  {
    id: 'sfos-ha', title: 'High availability & Synchronized Security', sum: 'Active-passive or active-active over a dedicated HA link; Heartbeat links firewall and endpoints.',
    explain: [
      'Sophos Firewall HA pairs two identical appliances as <b>active-passive</b> or <b>active-active</b>, connected with a dedicated <b>HA link</b>. The peers sync configuration and sessions; <b>monitored ports</b> trigger failover. <b>QuickHA</b> sets up active-passive with minimal input.',
      '<b>Synchronized Security</b> connects the firewall with Sophos Central-managed endpoints and servers through the <b>Security Heartbeat</b>. Each device reports a health colour (green, yellow, red). Firewall rules can restrict or block devices with a red heartbeat, and lateral movement protection can isolate a compromised host.',
      'Synchronized Application Control uses endpoint information to identify applications the firewall alone sees only as generic traffic.'
    ],
    anim: {
      nodes: [['sw', 180, 38, 'LAN switch', 'net'], ['a', 90, 125, 'Primary', 'fw'], ['b', 270, 125, 'Auxiliary', 'fw'], ['ep', 45, 38, 'Endpoint\nheartbeat', 'user'], ['isp', 180, 205, 'ISP', 'net']],
      edges: [['sw', 'a'], ['sw', 'b'], ['a', 'b', 'HA link'], ['a', 'isp'], ['b', 'isp'], ['ep', 'sw']],
      steps: [
        { t: 'The primary forwards traffic and syncs to the auxiliary over the HA link.', hi: ['a'], flow: [['sw', 'a', 'ok'], ['a', 'isp', 'ok'], ['a', 'b', 'enc']] },
        { t: 'An endpoint reports a red Heartbeat (malware detected).', hi: ['ep'], badge: { ep: 'RED' } },
        { t: 'A rule blocks red-heartbeat devices from the WAN and other zones until they are clean.', hi: ['a'], flow: [['ep', 'sw', 'ok'], ['sw', 'a', 'deny']] },
        { t: 'If a monitored port on the primary fails, the auxiliary takes over.', hi: ['b'], badge: { b: 'now primary' }, flow: [['sw', 'b', 'ok'], ['b', 'isp', 'ok']] }
      ]
    },
    cmds: [
      ['system ha show details', 'Device Console: HA status, roles and ports.', ' HA details\n HA status                         | Enabled\n Current HA state                  | Primary\n Peer HA state                     | Auxiliary\n HA configuration mode             | Active-Passive\n Dedicated port                    | Port5\n Monitored port                    | Port1, Port2\n Local node serial number          | X21000XXXXXXXX1\n Peer node serial number           | X21000XXXXXXXX2\n Auxiliary admin port              | Port2\n Auxiliary peer administration IP  | 192.0.2.12', 'console']
    ],
    gui: [['System services > High availability', 'Configure HA, QuickHA, status'], ['Protect > Central synchronization / Sophos Central', 'Synchronized Security'], ['Firewall rule > Synchronized Security Heartbeat', 'Heartbeat requirements per rule']],
    how: ['Use identical models and firmware; connect the dedicated HA ports.', 'Configure HA on the primary (or use QuickHA), then the auxiliary.', 'Select monitored ports.', 'Register to Sophos Central and enable Heartbeat for rules that protect key zones.'],
    live: 'ha'
  },
  {
    id: 'sfos-debug', title: 'Troubleshooting: packet capture & drops', sum: 'Packet capture in the GUI, then drop-packet-capture, tcpdump and conntrack.',
    explain: [
      'Start in <b>Monitor & analyze > Diagnostics > Packet capture</b>: set a BPF filter, start the capture and reproduce the traffic. Each packet shows the firewall rule ID, NAT rule ID, interfaces and status (forwarded, consumed, violation).',
      'In the Device Console, <code>drop-packet-capture</code> shows only dropped packets with the reason, and <code>tcpdump</code> captures with Sophos options. In the Advanced Shell, <code>tcpdump</code>, <code>conntrack</code> and the service logs under <code>/log</code> give more detail.',
      'Check the <b>Log viewer</b> for firewall, IPS, web, ATP and TLS events: many "drops" are actually a security feature doing its job.'
    ],
    anim: {
      nodes: [['pc', 40, 115, 'Client', 'user'], ['in', 140, 115, 'Port2 IN', 'eng'], ['fw', 240, 115, 'Rule / NAT\ncheck', 'rule'], ['out', 320, 50, 'Port1 OUT', 'net'], ['drop', 320, 185, 'drop log', 'bad']],
      edges: [['pc', 'in'], ['in', 'fw'], ['fw', 'out'], ['fw', 'drop']],
      steps: [
        { t: 'tcpdump on Port2 shows the SYN arriving: the client side is fine.', hi: ['in'], flow: [['pc', 'in', 'ok']] },
        { t: 'The packet is checked against firewall and NAT rules.', hi: ['fw'], flow: [['in', 'fw', 'ok']] },
        { t: 'drop-packet-capture shows fw_rule_id=0: no firewall rule allowed it.', hi: ['drop'], flow: [['fw', 'drop', 'deny']], badge: { drop: 'fw_rule_id=0' } },
        { t: 'After adding a rule, conntrack shows the connection with fwid and natid, and tcpdump shows it leaving Port1.', hi: ['out'], dim: ['drop'], flow: [['fw', 'out', 'ok']] }
      ]
    },
    cmds: [
      ["tcpdump 'host 198.51.100.20'", 'Device Console: capture packets for a host (Sophos tcpdump).', "tcpdump: Starting Packet Dump\n21:42:10.112233 Port2, IN: IP 10.0.10.25.51544 > 198.51.100.20.443: Flags [S], seq 3519421290, win 64240, length 0\n21:42:10.112301 Port1, OUT: IP 203.0.113.5.61544 > 198.51.100.20.443: Flags [S], seq 3519421290, win 64240, length 0\n21:42:10.131870 Port1, IN: IP 198.51.100.20.443 > 203.0.113.5.61544: Flags [S.], seq 2291044417, ack 3519421291, win 65160, length 0", 'console'],
      ['tcpdump -nn -i any host 198.51.100.20', 'Advanced shell: standard tcpdump on all interfaces.', "tcpdump: verbose output suppressed, use -v or -vv for full protocol decode\nlistening on any, link-type LINUX_SLL (Linux cooked v1), capture size 262144 bytes\n21:42:10.112233 Port2, IN: IP 10.0.10.25.51544 > 198.51.100.20.443: Flags [S], seq 3519421290, win 64240, length 0\n21:42:10.112301 Port1, OUT: IP 203.0.113.5.61544 > 198.51.100.20.443: Flags [S], seq 3519421290, win 64240, length 0", 'shell'],
      ['grep -i drop /log/ips.log', 'Advanced shell: search a service log.', '(no output when IPS dropped nothing)', 'shell'],
      ['traceroute 198.51.100.20', 'Device Console: trace the path from the firewall.', 'traceroute to 198.51.100.20 (198.51.100.20), 30 hops max, 60 byte packets\n 1  203.0.113.1  0.812 ms  0.744 ms  0.701 ms\n 2  192.0.2.65  4.310 ms  4.288 ms  4.250 ms\n 3  198.51.100.20  11.902 ms  11.870 ms  11.843 ms', 'console']
    ],
    gui: [['Monitor & analyze > Diagnostics > Packet capture', 'Capture with rule and NAT IDs'], ['Monitor & analyze > Diagnostics > Tools', 'Ping, traceroute, name lookup, route lookup'], ['Monitor & analyze > Log viewer', 'All logs, filters by component']],
    how: ['Run a GUI packet capture with a filter for the host.', 'If the packet is dropped, run drop-packet-capture to see why.', 'Check conntrack for fwid and natid on working connections.', 'Read the related log (IPS, web, VPN) if a security feature is involved.'],
    live: 'flow'
  }
  ]
});

FB.tool('sfos', {
  menu: 'Show the SSH console menu.', 'drop-packet-capture': 'Show packets the firewall drops, with reasons.', tcpdump: 'Packet capture.', conntrack: 'Connection tracking table (Advanced Shell).', '-L': 'List entries.', '-d': 'Destination address.', '-p': 'Protocol.', '--dport': 'Destination port.',
  service: 'Service control.', '-S': 'Show service status.', cd: 'Change directory.', ls: 'List files.', tail: 'Show the end of a file.', '-f': 'Follow new lines.', grep: 'Search text.', '-i': 'Ignore case (grep) or interface (tcpdump).', '-nn': 'Do not resolve names or ports.', any: 'All interfaces.',
  system: 'System settings and status.', ha: 'High availability.', show: 'Display.', details: 'Full detail.', ping: 'ICMP test.', traceroute: 'Path test.', host: 'Match an IP address in a filter.'
});
