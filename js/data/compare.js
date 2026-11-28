/* Side-by-side comparison and quiz */
FB.compare = {
  rows: [
    ['Operating system', 'FortiOS', 'PAN-OS', 'Sophos Firewall OS (SFOS)', 'SonicOS'],
    ['Inspection design', 'CPU + NP/CP ASICs; flow or proxy mode', 'Single-Pass Parallel Processing (SP3)', 'Xstream: DPI engine, TLS engine, FastPath', 'RFDPI single pass, no reassembly'],
    ['Policy model', 'Interface or zone pairs, top-down', 'Zones, top-down, App-ID based', 'Zones and networks, top-down', 'Zone pairs, priority order'],
    ['Default at bottom', 'Implicit deny (policy 0)', 'intrazone-default allow, interzone-default deny', 'Default drop (rule 0)', 'Default rules per zone pair'],
    ['NAT', 'In the policy, IP pools, VIPs; or Central NAT', 'Separate NAT rulebase', 'Separate NAT rules (since v18), linked NAT', 'Separate NAT policies'],
    ['App identification', 'Application Control', 'App-ID', 'Application control, Synchronized App Control', 'App Control'],
    ['User identity', 'FSSO, RADIUS, FortiClient', 'User-ID', 'AD SSO/STAS, Heartbeat, captive portal', 'SSO agent, directory, captive portal'],
    ['Sandbox', 'FortiSandbox / FortiGuard', 'WildFire', 'Zero-day protection', 'Capture ATP with RTDMI'],
    ['Remote access', 'IPsec with FortiClient, ZTNA', 'GlobalProtect', 'Sophos Connect (IPsec / SSL VPN)', 'NetExtender, Mobile Connect'],
    ['HA', 'FGCP a-p / a-a', 'HA1 + HA2, A/P or A/A', 'A-P or A-A, dedicated HA link, QuickHA', 'Active/Standby, stateful sync'],
    ['Apply changes', 'Immediately', 'Candidate config + commit', 'On save', 'On save / commit in CLI'],
    ['Central management', 'FortiManager, FortiCloud', 'Panorama, Strata Cloud Manager', 'Sophos Central', 'Network Security Manager (NSM)'],
    ['Session table', 'diagnose sys session list', 'show session all', 'conntrack -L (Advanced Shell)', 'Connections monitor'],
    ['Packet capture', 'diagnose sniffer packet', 'debug dataplane packet-diag', 'tcpdump, Packet capture page', 'Packet Monitor'],
    ['Why was it dropped?', 'diagnose debug flow', 'show counter global (packet-filter)', 'drop-packet-capture', 'Packet Monitor drop codes'],
    ['Which rule matches?', 'Policy Lookup (GUI)', 'test security-policy-match', 'Policy tester (GUI)', 'Rule statistics, logs']
  ],
  tasks: [
    { t: 'Show the routing table', fgt: 'get router info routing-table all', pan: 'show routing route', sfos: 'Monitor & analyze > Diagnostics > Tools (route lookup)', snw: 'NETWORK | System > Routing (GUI)' },
    { t: 'List live sessions to a host', fgt: 'diagnose sys session list', pan: 'show session all filter destination 198.51.100.20', sfos: 'conntrack -L -d 198.51.100.20', snw: 'MONITOR | Tools & Monitors > Connections (GUI)' },
    { t: 'Capture packets', fgt: "diagnose sniffer packet any 'host 198.51.100.20 and port 443' 4 10 l", pan: 'debug dataplane packet-diag set capture on', sfos: "tcpdump 'host 198.51.100.20'", snw: 'MONITOR | Tools & Monitors > Packet Monitor (GUI)' },
    { t: 'Find why traffic is dropped', fgt: 'diagnose debug flow trace start 10', pan: 'show counter global filter packet-filter yes delta yes', sfos: "drop-packet-capture 'host 198.51.100.20'", snw: 'Packet Monitor > Dropped packets (GUI)' },
    { t: 'Check HA state', fgt: 'get system ha status', pan: 'show high-availability state', sfos: 'system ha show details', snw: 'DEVICE | High Availability > Status (GUI)' },
    { t: 'Check VPN status', fgt: 'get vpn ipsec tunnel summary', pan: 'show vpn ike-sa', sfos: 'tail -f /log/strongswan.log', snw: 'NETWORK | IPSec VPN > Rules and Settings (GUI)' },
    { t: 'System status', fgt: 'get system status', pan: 'show system info', sfos: 'service -S', snw: 'show status' }
  ]
};

FB.quiz = [
  ['A stateful firewall allows a reply from a web server without an inbound rule because...', ['It matches an existing session entry', 'Port 443 is always allowed inbound', 'The implicit deny is disabled', 'NAT forwards all replies'], 0, 'The first packet created a session; replies that match the session are allowed.'],
  ['On Palo Alto, a security rule for inbound DNAT to a DMZ server uses...', ['Post-NAT IP and pre-NAT zone', 'Pre-NAT IP and post-NAT zone', 'Post-NAT IP and post-NAT zone', 'Only the NAT rule; no security rule is needed'], 1, 'PAN-OS evaluates security with the original (pre-NAT) destination IP and the zone the packet will leave from (post-NAT zone).'],
  ['Which FortiGate command traces how a packet is routed, matched and translated?', ['diagnose sniffer packet', 'get system status', 'diagnose debug flow', 'execute ping'], 2, 'debug flow prints route lookup, policy match and NAT decisions per packet.'],
  ['In IKEv2, a mismatch in local and remote subnets usually produces...', ['NO_PROPOSAL_CHOSEN', 'AUTHENTICATION_FAILED', 'TS_UNACCEPTABLE', 'INVALID_KE_PAYLOAD'], 2, 'Traffic selectors (subnets / proxy IDs) that do not mirror each other give TS_UNACCEPTABLE.'],
  ['On Sophos Firewall, which Device Console command shows dropped packets with the reason?', ['drop-packet-capture', 'service -S', 'show session all', 'diagnose debug flow'], 0, 'drop-packet-capture shows only dropped packets with the rule ID and reason.'],
  ['SonicWall RFDPI is called "reassembly-free" because it...', ['Only checks headers', 'Scans packets as a stream without rebuilding whole files first', 'Sends every file to the cloud', 'Disables TCP reassembly on clients'], 1, 'RFDPI matches signatures across the stream as packets pass, with no file size limit.'],
  ['On Palo Alto, configuration changes take effect after...', ['Saving', 'A reboot', 'A commit', 'Logging out'], 2, 'Changes go to the candidate config; commit makes them the running config.'],
  ['What does "split brain" mean in HA?', ['Both units are active because heartbeats were lost', 'Sessions are load balanced', 'Configs are out of sync by one change', 'The passive unit rebooted'], 0, 'If all heartbeat links fail while both units run, both can become active. Use two heartbeat links.'],
  ['FortiGate publishes an internal server using a...', ['IP pool', 'Virtual IP (VIP)', 'SD-WAN rule', 'VDOM link'], 1, 'A VIP maps an external IP (and port) to an internal server and is used as the destination in an inbound policy.'],
  ['Which Palo Alto default rule denies traffic between zones?', ['intrazone-default', 'interzone-default', 'any-any-deny', 'cleanup'], 1, 'interzone-default denies; intrazone-default allows traffic within the same zone.'],
  ['Since SFOS v18, NAT on Sophos Firewall is configured...', ['Inside each firewall rule only', 'In a separate NAT rules table, optionally linked to a firewall rule', 'Only in the console', 'Only with the MASQ checkbox'], 1, 'NAT rules have their own table; a linked NAT rule ties one to a specific firewall rule.'],
  ['An SD-WAN SLA for voice usually checks...', ['Bandwidth only', 'Latency, jitter and packet loss', 'Number of sessions', 'Link cost only'], 1, 'Voice quality depends on delay, jitter and loss, so SLAs measure those.'],
  ['TLS deep inspection needs clients to trust...', ['The website certificate only', 'The firewall signing CA', 'Nothing extra', 'The DNS server'], 1, 'The firewall re-signs certificates with its CA, so clients must trust that CA.'],
  ['On SonicWall, X1 is by default in which zone?', ['LAN', 'DMZ', 'WAN', 'VPN'], 2, 'X0 is LAN and X1 is WAN by default.'],
  ['Which PAN-OS command tells you which security rule matches a flow?', ['show running nat-policy', 'test security-policy-match', 'show system info', 'request content upgrade check'], 1, 'test security-policy-match simulates the rule lookup for given zones, IPs, protocol and port.']
];
