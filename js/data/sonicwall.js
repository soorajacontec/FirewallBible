/* SonicWall (SonicOS 7.x) */
FB.sec({
  id: 'snw', vendor: 'snw', title: 'SonicWall',
  desc: 'SonicOS on TZ, NSa, NSsp and NSv firewalls. Zones with security types, access rules between zones, separate NAT policies, RFDPI single-pass inspection and Capture ATP.',
  cards: [
  {
    id: 'snw-arch', title: 'SonicOS & RFDPI', sum: 'Reassembly-Free Deep Packet Inspection scans streams in one pass without buffering files.',
    explain: [
      'SonicWall inspects traffic with <b>RFDPI</b> (Reassembly-Free Deep Packet Inspection): packets are scanned as a stream against signatures for Gateway Anti-Virus, Anti-Spyware, IPS and App Control in a single pass, without reassembling whole files first. This keeps latency low and has no file size limit.',
      'Unknown files can go to <b>Capture ATP</b>, a cloud multi-engine sandbox with <b>RTDMI</b> (Real-Time Deep Memory Inspection). With "Block until verdict" the file is held until the sandbox decides.',
      'SonicOS 7 has two management styles on supported models: <b>Classic mode</b> (separate access rules, NAT, and security services settings) and <b>Policy mode</b> (unified security policies that combine matching and actions). Central management is available with <b>NSM</b> (Network Security Manager).'
    ],
    terms: [['RFDPI', 'Single-pass stream inspection without file reassembly.'], ['Capture ATP', 'Cloud sandbox for unknown files.'], ['RTDMI', 'Memory-based detection inside Capture ATP.'], ['DPI-SSL', 'TLS decryption so RFDPI can see inside HTTPS.']],
    anim: {
      nodes: [['in', 40, 115, 'X0 LAN', 'user'], ['fw', 150, 115, 'Access rule\n+ NAT', 'fw'], ['dpi', 260, 45, 'RFDPI\nGAV IPS App', 'eng'], ['cap', 260, 190, 'Capture ATP', 'cloud'], ['out', 325, 115, 'X1 WAN', 'net']],
      edges: [['in', 'fw'], ['fw', 'dpi'], ['dpi', 'out'], ['dpi', 'cap']],
      steps: [
        { t: 'A connection from X0 (LAN) matches an access rule and NAT policy.', hi: ['fw'], flow: [['in', 'fw', 'ok']] },
        { t: 'RFDPI scans the stream packet by packet for GAV, IPS, spyware and app signatures.', hi: ['dpi'], flow: [['fw', 'dpi', 'ok']] },
        { t: 'An unknown file is sent to Capture ATP; with "Block until verdict" delivery waits.', hi: ['cap'], flow: [['dpi', 'cap', 'enc'], ['cap', 'dpi', 'ret']], badge: { cap: 'verdict: clean' } },
        { t: 'Clean traffic leaves through X1 (WAN).', hi: ['out'], flow: [['dpi', 'out', 'ok']] }
      ]
    },
    cmds: [
      ['show status', 'CLI: model, serial, firmware and status summary.', 'Model:                        NSa 2700\nSerial Number:                0040100XXXXX\nFirmware Version:             SonicOS 7.x\nUp Time:                      41 Days, 03:12:08\nCPU Utilization:              3%\nConnections:                  412 current / 2,000,000 max\n(simplified sample)', 'cli'],
      ['configure', 'CLI: enter configuration mode.', '', 'cli'],
      ['commit', 'CLI (config mode): save pending changes.', 'Applying changes...\nChanges applied.', 'config'],
      ['exit', 'Leave the current mode.', '', 'cli']
    ],
    gui: [['HOME | Dashboard', 'Status, threats, licenses'], ['DEVICE | Settings > Firmware and Settings', 'Firmware, settings backups'], ['DEVICE | Settings > Administration', 'Admin access, management settings'], ['Top banner > Terminal icon', 'Built-in SSH terminal in the web UI']],
    how: ['Log in to the web UI over HTTPS on X0 (default 192.168.168.168 on new units).', 'Register the unit and activate licenses for security services.', 'Update firmware and export a settings backup.', 'Enable SSH on the management interface if you want CLI access.'],
    tips: ['Type ? at the CLI prompt to list the commands available on your firmware.'],
    note: 'SonicOS CLI syntax differs between firmware releases. Treat CLI output here as simplified samples and check the SonicOS CLI Reference Guide for your version.',
    live: 'flow'
  },
  {
    id: 'snw-zones', title: 'Interfaces & zones', sum: 'X0 is LAN and X1 is WAN by default; zones carry a security type.',
    explain: [
      'Physical interfaces are named <b>X0, X1, X2</b> and so on (VLAN sub-interfaces such as X0:V10). By default <b>X0</b> is in the <b>LAN</b> zone and <b>X1</b> is in the <b>WAN</b> zone.',
      'Every zone has a <b>security type</b>: Trusted (LAN), Untrusted (WAN), Public (DMZ), Wireless (WLAN) and Encrypted (VPN, SSLVPN). The security type controls the default access between zones, and access rules refine it.',
      'Per zone you can enable security services (GAV, IPS, Anti-Spyware, App Control), SSL Control and more, so new rules in that zone inherit inspection.'
    ],
    table: { head: ['Default zone', 'Security type', 'Typical interface'], rows: [['LAN', 'Trusted', 'X0'], ['WAN', 'Untrusted', 'X1'], ['DMZ', 'Public', 'X2'], ['WLAN', 'Wireless', 'Wireless / SonicWave'], ['VPN', 'Encrypted', 'Site-to-site tunnels'], ['SSLVPN', 'Encrypted', 'NetExtender users']] },
    anim: {
      nodes: [['lan', 55, 55, 'X0 LAN\nTrusted', 'user'], ['dmz', 55, 175, 'X2 DMZ\nPublic', 'srv'], ['fw', 180, 115, 'SonicWall', 'fw'], ['wan', 305, 55, 'X1 WAN\nUntrusted', 'net'], ['vpn', 305, 175, 'VPN\nEncrypted', 'lock']],
      edges: [['lan', 'fw'], ['dmz', 'fw'], ['fw', 'wan'], ['fw', 'vpn']],
      steps: [
        { t: 'Interfaces are assigned to zones; each zone has a security type.', hi: ['fw'] },
        { t: 'Trusted to Untrusted (LAN > WAN) is allowed by default.', hi: ['lan', 'wan'], flow: [['lan', 'fw', 'ok'], ['fw', 'wan', 'ok']] },
        { t: 'Untrusted to Trusted (WAN > LAN) is denied by default.', hi: ['wan', 'lan'], flow: [['wan', 'fw', 'ok'], ['fw', 'lan', 'deny']] },
        { t: 'WAN > DMZ needs an explicit access rule, usually created with the Public Server wizard.', hi: ['dmz'], flow: [['wan', 'fw', 'ok'], ['fw', 'dmz', 'ok']] }
      ]
    },
    cmds: [
      ['show interfaces', 'CLI: interface list with zone, IP and link state.', 'Name  Zone   IP Address      Subnet Mask      Link\nX0    LAN    10.0.10.1       255.255.255.0    1 Gbps Full\nX1    WAN    203.0.113.5     255.255.255.0    1 Gbps Full\nX2    DMZ    172.16.10.1     255.255.255.0    1 Gbps Full\n(simplified sample)', 'cli']
    ],
    gui: [['NETWORK | System > Interfaces', 'Interfaces, VLANs, management access'], ['OBJECT | Match Objects > Zones', 'Zones and security types']],
    how: ['Assign X2 to the DMZ zone with a static IP.', 'Create VLAN sub-interfaces for other segments.', 'Enable the security services you want on each zone.', 'Allow HTTPS and SSH management only on X0 or a management interface.']
  },
  {
    id: 'snw-rules', title: 'Access rules', sum: 'Zone-to-zone matrix; rules ordered by priority with default rules at the bottom.',
    explain: [
      'Access rules are organised by <b>source and destination zone</b> (for example LAN > WAN). Within a zone pair, rules are processed by <b>priority</b>; the first match wins. <b>Default rules</b> at the bottom of each pair follow the zone security types.',
      'A rule matches source and destination address objects, service objects, users and a schedule, with action <b>Allow</b>, <b>Deny</b> (silently drop) or <b>Discard</b>. Options include logging, bandwidth management and per-rule security services.',
      'Address objects and groups, service objects and groups live under OBJECT. Keep rules specific and remove unused ones regularly; the rule statistics show hit counts.'
    ],
    anim: {
      nodes: [['pc', 45, 115, 'LAN host', 'user'], ['r1', 180, 30, 'P1 Allow DNS', 'rule'], ['r2', 180, 72, 'P2 Deny Social', 'rule'], ['r3', 180, 114, 'P3 Allow Web', 'rule'], ['r0', 180, 156, 'Default rule', 'rule'], ['net', 315, 115, 'WAN', 'net'], ['log', 180, 205, 'Log', 'db']],
      edges: [['pc', 'r1'], ['r3', 'net']],
      steps: [
        { t: 'Traffic LAN > WAN: SonicOS checks the LAN > WAN rules by priority.', hi: ['pc'] },
        { t: 'Priority 1 (DNS): no match.', hi: ['r1'], dim: ['r2', 'r3', 'r0'] },
        { t: 'Priority 2 (deny social): no match.', hi: ['r2'], dim: ['r1', 'r3', 'r0'] },
        { t: 'Priority 3 (allow HTTPS): match. Connection opened.', hi: ['r3'], dim: ['r1', 'r2', 'r0'], flow: [['r3', 'net', 'ok']], badge: { r3: 'match' } },
        { t: 'If nothing matched, the default rule for the zone pair would apply.', hi: ['log', 'r0'], badge: { log: 'Connection Opened' } }
      ]
    },
    cmds: [
      ['show access-rules', 'CLI: list access rules (simplified sample).', 'from LAN to WAN\n  priority 1  name "Allow DNS"    source LAN_NET  destination Any  service DNS (Name Service)  action allow\n  priority 2  name "Deny Social"  source LAN_NET  destination SOCIAL_SITES  service Any  action deny\n  priority 3  name "Allow Web"    source LAN_NET  destination Any  service HTTPS  action allow\n  default     source Any  destination Any  service Any  action allow\n(simplified sample)', 'cli']
    ],
    gui: [['POLICY | Rules and Policies > Access Rules', 'Rules by zone pair, priority, statistics'], ['OBJECT | Match Objects > Addresses', 'Address objects and groups'], ['OBJECT | Match Objects > Services', 'Service objects'], ['MONITOR | Logs > System Logs', 'Logs']],
    how: ['Choose the zone pair (for example LAN > WAN).', 'Add a rule with address and service objects.', 'Set the action and priority, enable logging.', 'Check hit counts in the rule statistics.'],
    live: 'policy'
  },
  {
    id: 'snw-nat', title: 'NAT policies & the Public Server wizard', sum: 'Original/translated source, destination and service, plus inbound and outbound interfaces.',
    explain: [
      '<b>NAT policies</b> have six key fields: <b>Original Source</b>, <b>Translated Source</b>, <b>Original Destination</b>, <b>Translated Destination</b>, <b>Original Service</b>, <b>Translated Service</b>, plus inbound and outbound interfaces. A default policy translates LAN traffic leaving X1 to the X1 IP.',
      'Inbound publishing needs a NAT policy (WAN IP to server) and an <b>access rule</b> WAN > DMZ (or LAN). The <b>Public Server wizard</b> (Quick Configuration) creates the address objects, the inbound NAT, a reflexive outbound NAT, a loopback NAT for internal users and the access rule in one go.',
      'NAT policies are processed by priority; auto-added policies sit at the bottom.'
    ],
    anim: {
      nodes: [['cli', 45, 115, 'Internet user', 'net'], ['nat', 180, 35, 'NAT policy\nX1 IP > web', 'rule'], ['fw', 180, 115, 'SonicWall\n203.0.113.10', 'fw'], ['ar', 180, 195, 'Access rule\nWAN > DMZ', 'rule'], ['srv', 315, 115, 'Web server\n172.16.10.10', 'srv']],
      edges: [['cli', 'fw'], ['nat', 'fw'], ['ar', 'fw'], ['fw', 'srv']],
      steps: [
        { t: 'A client connects to 203.0.113.10:443 on X1.', hi: ['cli'], flow: [['cli', 'fw', 'ok']] },
        { t: 'The NAT policy: Original Destination WEB_PUBLIC > Translated Destination WEB_PRIVATE.', hi: ['nat'], flow: [['nat', 'fw', 'ok']], badge: { nat: 'dst > 172.16.10.10' } },
        { t: 'The access rule WAN > DMZ for HTTPS allows it (with GAV and IPS on the DMZ zone).', hi: ['ar'], flow: [['ar', 'fw', 'ok']] },
        { t: 'The server replies; the reflexive NAT policy keeps the source as the public IP.', hi: ['srv'], flow: [['fw', 'srv', 'ok'], ['srv', 'fw', 'ret'], ['fw', 'cli', 'ret']] }
      ]
    },
    cmds: [
      ['show nat-policies', 'CLI: list NAT policies (simplified sample).', 'id 1  inbound X1  outbound Any\n      original source Any            translated source Original\n      original destination WEB_PUBLIC translated destination WEB_PRIVATE\n      original service HTTPS          translated service Original\nid 2  inbound X2  outbound X1\n      original source WEB_PRIVATE     translated source WEB_PUBLIC\n      original destination Any        translated destination Original\n(simplified sample)', 'cli']
    ],
    gui: [['POLICY | Rules and Policies > NAT Rules', 'NAT policies'], ['Quick Configuration > Public Server Guide', 'Wizard for publishing servers'], ['OBJECT | Match Objects > Addresses', 'Public and private server objects']],
    how: ['Run the Public Server wizard, or create address objects for the public and private IPs.', 'Create the inbound NAT and the reflexive outbound NAT.', 'Create the WAN > DMZ access rule.', 'Test from outside and check the connection in the Connections monitor.'],
    live: 'nat'
  },
  {
    id: 'snw-services', title: 'Security services & DPI-SSL', sum: 'GAV, Anti-Spyware, IPS, App Control, Content Filtering, Capture ATP, DPI-SSL.',
    explain: [
      'SonicWall security services are licensed bundles that include <b>Gateway Anti-Virus</b>, <b>Anti-Spyware</b>, <b>Intrusion Prevention</b>, <b>App Control</b>, <b>Content Filtering Service</b> (CFS, category-based web filtering), <b>Capture ATP</b> (sandbox) and Botnet and Geo-IP filtering.',
      'Most of these need visibility inside TLS, provided by <b>DPI-SSL</b>. <b>Client DPI-SSL</b> inspects users browsing out (re-signing with a CA you deploy). <b>Server DPI-SSL</b> inspects traffic to your own servers using their certificates.',
      'Services are enabled globally and then applied per zone (Classic mode) or per security policy (Policy mode).'
    ],
    gui: [['POLICY | Security Services > Summary', 'Global service settings'], ['POLICY | Security Services > Gateway Anti-Virus / Anti-Spyware / Intrusion Prevention', 'Signatures and actions'], ['POLICY | Security Services > App Control', 'Application categories'], ['POLICY | Security Services > Content Filter', 'CFS profiles and policies'], ['POLICY | Capture ATP > Settings', 'Sandbox options'], ['POLICY | DPI-SSL > Client SSL / Server SSL', 'TLS decryption']],
    how: ['Activate licenses and download signatures.', 'Enable each service globally with prevent actions for high-priority signatures.', 'Enable the services on LAN, DMZ and WLAN zones.', 'Turn on Client DPI-SSL with category exclusions and deploy the CA.'],
    anim: {
      nodes: [['pc', 40, 115, 'User', 'user'], ['ssl', 140, 115, 'DPI-SSL', 'lock'], ['gav', 250, 35, 'GAV / Spyware', 'eng'], ['ips', 250, 115, 'IPS / App', 'eng'], ['cfs', 250, 195, 'CFS', 'eng'], ['net', 330, 115, 'Web', 'net']],
      edges: [['pc', 'ssl'], ['ssl', 'gav'], ['ssl', 'ips'], ['ssl', 'cfs'], ['ips', 'net']],
      steps: [
        { t: 'Client DPI-SSL decrypts the HTTPS session.', hi: ['ssl'], flow: [['pc', 'ssl', 'enc']] },
        { t: 'CFS checks the website category.', hi: ['cfs'], flow: [['ssl', 'cfs', 'ok']], badge: { cfs: 'allowed' } },
        { t: 'IPS and App Control check the stream.', hi: ['ips'], flow: [['ssl', 'ips', 'ok']] },
        { t: 'GAV finds a known malware signature in a download and blocks it.', hi: ['gav'], flow: [['ssl', 'gav', 'ok'], ['gav', 'net', 'deny']], badge: { gav: 'blocked' } }
      ]
    },
    live: 'flow'
  },
  {
    id: 'snw-vpn', title: 'IPsec VPN & SSL VPN', sum: 'Site-to-site VPN policies (policy or tunnel interface) and NetExtender remote access.',
    explain: [
      'Site-to-site VPNs are <b>VPN policies</b> with a peer gateway, authentication (IKE using pre-shared secret or certificates), proposals (IKE phase 1 and IPsec phase 2) and either <b>local and remote networks</b> (policy-based) or a <b>Tunnel Interface</b> type with routes (route-based).',
      'Remote access uses <b>SSL VPN</b> with the <b>NetExtender</b> client (or Mobile Connect), configured under SSLVPN with client routes and an address pool, plus users or groups allowed to connect. IPsec remote access is also available with the Global VPN Client.',
      'The VPN zone and SSLVPN zone use the Encrypted security type; access rules VPN > LAN and LAN > VPN control what crosses the tunnel.'
    ],
    anim: {
      nodes: [['a', 55, 115, 'NSa-HQ', 'fw'], ['t', 180, 115, 'VPN policy\nto-branch', 'lock'], ['b', 305, 115, 'TZ-Branch', 'fw'], ['ra', 180, 205, 'NetExtender\nuser', 'user']],
      edges: [['a', 't'], ['t', 'b'], ['ra', 'a']],
      steps: [
        { t: 'The VPN policy negotiates IKE (phase 1) with the branch using the shared secret.', hi: ['a', 'b'], flow: [['a', 't', 'ok'], ['t', 'b', 'ok'], ['b', 't', 'ret'], ['t', 'a', 'ret']] },
        { t: 'Phase 2 brings up the tunnel for the local and remote networks.', hi: ['t'], badge: { t: 'tunnel up' } },
        { t: 'LAN traffic to the branch is encrypted.', flow: [['a', 't', 'enc'], ['t', 'b', 'enc']] },
        { t: 'A remote user connects with NetExtender over SSL VPN and gets an address from the pool.', hi: ['ra'], flow: [['ra', 'a', 'enc']], badge: { ra: '10.99.0.10' } }
      ]
    },
    cmds: [
      ['ping 198.51.100.2', 'CLI: ping the VPN peer.', 'PING 198.51.100.2: 56 data bytes\n198.51.100.2 is alive\n(simplified sample)', 'cli']
    ],
    gui: [['NETWORK | IPSec VPN > Rules and Settings', 'VPN policies and status'], ['NETWORK | IPSec VPN > Advanced', 'Global VPN settings'], ['NETWORK | SSLVPN > Server Settings / Client Settings', 'SSL VPN and NetExtender'], ['MONITOR | Logs > System Logs (filter VPN)', 'IKE negotiation logs']],
    how: ['Create address objects for local and remote networks.', 'Add a VPN policy: Site to Site, peer IP, shared secret, proposals.', 'Choose networks or Tunnel Interface with routes.', 'Check access rules for the VPN zone and watch the logs while connecting.'],
    live: 'vpn'
  },
  {
    id: 'snw-ha', title: 'High availability', sum: 'Active/Standby with stateful synchronisation over an HA link.',
    explain: [
      'SonicWall HA pairs a primary and a secondary unit of the same model in <b>Active/Standby</b> mode, connected by an HA control link (and data link on some models). <b>Stateful synchronisation</b> copies connection state so sessions survive failover.',
      'Failover triggers include heartbeat loss and <b>physical or logical monitoring</b> of interfaces (link state, or probing an IP). <b>Preempt mode</b> lets the primary take back the active role after recovering.',
      'Licenses are shared via MySonicWall association of the HA pair. Monitoring IPs per unit allow managing each unit individually.'
    ],
    anim: {
      nodes: [['sw', 180, 38, 'Switch', 'net'], ['a', 90, 125, 'Primary\nactive', 'fw'], ['b', 270, 125, 'Secondary\nstandby', 'fw'], ['isp', 180, 205, 'ISP', 'net']],
      edges: [['sw', 'a'], ['sw', 'b'], ['a', 'b', 'HA link'], ['a', 'isp'], ['b', 'isp']],
      steps: [
        { t: 'The primary is active; stateful sync copies connections to the secondary.', hi: ['a'], flow: [['sw', 'a', 'ok'], ['a', 'isp', 'ok'], ['a', 'b', 'enc']] },
        { t: 'The primary stops sending heartbeats (power loss).', hi: ['a'], badge: { a: 'no heartbeat' } },
        { t: 'The secondary becomes active and takes over the virtual IPs and MACs.', hi: ['b'], badge: { b: 'ACTIVE' }, flow: [['sw', 'b', 'ok'], ['b', 'isp', 'ok']] },
        { t: 'With preempt enabled, the primary takes over again after it recovers.', hi: ['a'], badge: { a: 'preempt' } }
      ]
    },
    gui: [['DEVICE | High Availability > Settings', 'Mode, HA links, preempt'], ['DEVICE | High Availability > Monitoring', 'Interface monitoring and monitoring IPs'], ['DEVICE | High Availability > Status', 'State and sync status']],
    how: ['Associate the two units as an HA pair in MySonicWall.', 'Cable the HA link(s).', 'Configure HA on the primary with the secondary serial number, enable stateful sync.', 'Set monitoring and test failover.'],
    live: 'ha'
  },
  {
    id: 'snw-debug', title: 'Troubleshooting: Packet Monitor & drop codes', sum: 'Capture with filters, read drop codes and module IDs, check connections.',
    explain: [
      '<b>Packet Monitor</b> captures traffic with filters (IP, port, interface, Ether type). Each packet is marked as Received, Forwarded, Generated or <b>Dropped</b>, and dropped packets carry a <b>drop code</b> and <b>module ID</b> that tell you which part of SonicOS dropped it (for example a policy drop).',
      'The <b>Connections monitor</b> lists active connections with source, destination, protocol, interfaces and translated addresses. <b>Diagnostic tools</b> include ping, traceroute, DNS lookup and real-time blacklist lookup.',
      'Export a capture as a pcap for Wireshark, or use the mirror option to send packets to a remote collector.'
    ],
    anim: {
      nodes: [['pc', 40, 115, 'Client', 'user'], ['rx', 140, 115, 'Received', 'eng'], ['pol', 240, 115, 'Policy', 'rule'], ['fwd', 320, 45, 'Forwarded', 'net'], ['drp', 320, 185, 'Dropped\ncode + module', 'bad']],
      edges: [['pc', 'rx'], ['rx', 'pol'], ['pol', 'fwd'], ['pol', 'drp']],
      steps: [
        { t: 'Packet Monitor with a filter on the host shows "Received" on X0.', hi: ['rx'], flow: [['pc', 'rx', 'ok']] },
        { t: 'The packet is matched against access rules and NAT.', hi: ['pol'], flow: [['rx', 'pol', 'ok']] },
        { t: 'It is marked "Dropped" with a drop code and module ID, here a policy drop.', hi: ['drp'], flow: [['pol', 'drp', 'deny']], badge: { drp: 'Policy drop' } },
        { t: 'After fixing the rule, the capture shows "Forwarded" on X1.', hi: ['fwd'], dim: ['drp'], flow: [['pol', 'fwd', 'ok']] }
      ]
    },
    cmds: [
      ['ping 198.51.100.20', 'CLI: ping from the firewall.', 'PING 198.51.100.20: 56 data bytes\n198.51.100.20 is alive\n(simplified sample)', 'cli']
    ],
    gui: [['MONITOR | Tools & Monitors > Packet Monitor', 'Capture, filters, drop codes, export'], ['MONITOR | Tools & Monitors > Connections', 'Active connections'], ['DEVICE | Diagnostics', 'Ping, traceroute, DNS lookup, tech support report'], ['MONITOR | Logs > System Logs', 'Event and connection logs']],
    how: ['Open Packet Monitor and set a filter for the source or destination IP.', 'Start the capture and reproduce the problem.', 'Look for Dropped packets and read the drop code and module.', 'Check the Connections monitor and logs, fix, and re-test.'],
    note: 'Menu names vary slightly between SonicOS 7 releases; use the search box in the web UI if a path differs.',
    live: 'flow'
  }
  ]
});

FB.tool('snw', {
  show: 'Display status or configuration.', status: 'System status summary.', interfaces: 'Interface list.', 'access-rules': 'Access rules.', 'nat-policies': 'NAT policies.',
  configure: 'Enter configuration mode.', commit: 'Apply pending changes.', exit: 'Leave the current mode.', ping: 'ICMP test.'
});
