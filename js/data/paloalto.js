/* Palo Alto Networks (PAN-OS 11.x) */
FB.sec({
  id: 'pan', vendor: 'pan', title: 'Palo Alto Networks',
  desc: 'PAN-OS on PA-Series hardware, VM-Series and CN-Series. Zone-based rules built on App-ID, Content-ID and User-ID, with a candidate configuration that you commit.',
  cards: [
  {
    id: 'pan-arch', title: 'Single-pass architecture & commit', sum: 'Management plane vs data plane, single-pass parallel processing, candidate vs running config.',
    explain: [
      'PAN-OS separates the <b>management plane</b> (GUI, CLI, logging, config, dynamic updates) from the <b>data plane</b> (packet forwarding and inspection). A busy GUI cannot slow traffic, and vice versa.',
      'Traffic is handled with <b>Single-Pass Parallel Processing (SP3)</b>: each packet is parsed once, then networking, App-ID, User-ID and Content-ID (threats, URL, files) run on the same stream, with dedicated hardware engines on physical models.',
      'Configuration changes go into the <b>candidate configuration</b>. Nothing changes on the firewall until you <b>commit</b>, which validates the candidate and makes it the <b>running configuration</b>. You can review differences first and revert the candidate if needed. Panorama (or Strata Cloud Manager) manages many firewalls centrally with device groups and templates.'
    ],
    terms: [['Management plane', 'Config, logs, GUI/CLI, updates.'], ['Data plane', 'Forwarding and inspection.'], ['Candidate config', 'Your pending changes.'], ['Commit', 'Validate and apply the candidate to running.']],
    anim: {
      nodes: [['adm', 50, 50, 'Admin', 'user'], ['mp', 180, 50, 'Management\nplane', 'eng'], ['cand', 310, 50, 'Candidate\nconfig', 'db'], ['dp', 180, 175, 'Data plane\nSP3', 'fw'], ['run', 310, 175, 'Running\nconfig', 'db'], ['pk', 50, 175, 'Traffic', 'net']],
      edges: [['adm', 'mp'], ['mp', 'cand'], ['cand', 'run', 'commit'], ['run', 'dp'], ['pk', 'dp']],
      steps: [
        { t: 'The admin edits a rule. The change is saved in the candidate configuration only.', hi: ['adm', 'cand'], flow: [['adm', 'mp', 'ok'], ['mp', 'cand', 'ok']] },
        { t: 'Traffic keeps using the running configuration in the data plane.', hi: ['dp', 'run'], flow: [['pk', 'dp', 'ok']] },
        { t: 'Commit: PAN-OS validates the candidate and pushes it to running.', hi: ['cand', 'run'], flow: [['cand', 'run', 'enc']], badge: { run: 'commit job 812' } },
        { t: 'New sessions now use the new rules. The data plane processes each packet in one pass.', hi: ['dp'], flow: [['run', 'dp', 'ok'], ['pk', 'dp', 'ok']] }
      ]
    },
    cmds: [
      ['show system info', 'Hostname, model, serial, PAN-OS and content versions.', 'hostname: PA-HQ\nip-address: 192.0.2.10\nnetmask: 255.255.255.0\ndefault-gateway: 192.0.2.1\nmac-address: 00:1b:17:00:01:10\ntime: Tue Nov 24 21:42:10 2026\nuptime: 41 days, 3:12:08\nfamily: 400\nmodel: PA-440\nserial: 0123456789\nsw-version: 11.1.x\napp-version: xxxx-xxxx\nthreat-version: xxxx-xxxx\nwildfire-version: xxxxxx-xxxxxx\nurl-filtering-version: xxxxxxxx.xxxxx\noperational-mode: normal\nmulti-vsys: off'],
      ['show system resources', 'Management plane CPU and memory (top-style).', 'top - 21:42:10 up 41 days,  3:12,  0 users,  load average: 0.42, 0.51, 0.48\nTasks: 212 total,   1 running, 211 sleeping,   0 stopped,   0 zombie\n%Cpu(s):  3.1 us,  1.6 sy,  0.0 ni, 95.0 id,  0.3 wa,  0.0 hi,  0.0 si,  0.0 st\nMiB Mem :   7812.4 total,   1204.6 free,   3958.0 used,   2649.8 buff/cache'],
      ['show running resource-monitor', 'Data plane CPU, packet buffers and session usage.', 'Resource monitoring sampling data (per second):\n\nCPU load sampling by group:\nflow_lookup                    :     2%\nflow_fastpath                  :     2%\nflow_slowpath                  :     2%\nflow_forwarding                :     2%\nflow_mgmt                      :     0%\nflow_ctrl                      :     1%\nnac_result                     :     0%\nflow_np                        :     2%\ndfa_result                     :     0%\nmodule_internal                :     2%\naho_result                     :     0%\nzip_result                     :     0%\npktlog_forwarding              :     1%\nsend_out                       :     2%\n\nResource utilization (%) during last 60 seconds:\nsession:\n  1   1   1   1   1   1   1   1   1   1   1   1   1   1   1'],
      ['show config diff', 'Differences between the candidate and running configuration.', '@@ -212,7 +212,7 @@\n         Block-Social {\n           to untrust;\n           from trust;\n-          action allow;\n+          action deny;\n         }'],
      ['configure', 'Enter configuration mode (prompt changes to #).', ''],
      ['commit', 'In configuration mode: validate and apply the candidate configuration.', 'Commit job 812 is in progress. Use Ctrl+C to return to command prompt\n..........55%...75%.....98%.....100%\nConfiguration committed successfully'],
      ['set cli config-output-format set', 'Show configuration as set commands instead of the default tree.', '']
    ],
    gui: [['Dashboard', 'System, resources, sessions widgets'], ['Device > Setup', 'Management settings'], ['Commit (top right)', 'Preview changes, validate, commit'], ['Device > Setup > Operations', 'Revert, save and load configuration snapshots']],
    how: ['Make changes in the GUI or CLI.', 'Preview changes and run Validate.', 'Commit, and add a description.', 'Confirm with show system info and the task manager (jobs).'],
    tips: ['In configuration mode, run show to see the config tree, and use run <op command> to run operational commands without leaving.'],
    live: 'flow'
  },
  {
    id: 'pan-zones', title: 'Zones & security policy', sum: 'Zone-based, top-down, first match. Default rules allow intrazone and deny interzone.',
    explain: [
      'Every interface belongs to a <b>zone</b>. A <b>security policy rule</b> matches source zone, destination zone, source and destination addresses, users, <b>applications</b>, <b>service</b> (ports), and URL category. Rules are evaluated top-down; the first match decides.',
      'Two <b>default rules</b> sit at the bottom: <code>intrazone-default</code> (allow, same zone) and <code>interzone-default</code> (deny, between zones). Logging is off on both by default; override them to log at session end.',
      'Use <b>service application-default</b> so an app is only allowed on its standard ports, and attach <b>security profiles</b> (or a profile group) to every allow rule. Rule type can be universal, intrazone or interzone.'
    ],
    code: { label: 'A rule in set format', text: 'set rulebase security rules Web-Out from trust\nset rulebase security rules Web-Out to untrust\nset rulebase security rules Web-Out source 10.0.10.0/24\nset rulebase security rules Web-Out destination any\nset rulebase security rules Web-Out application [ ssl web-browsing ]\nset rulebase security rules Web-Out service application-default\nset rulebase security rules Web-Out action allow\nset rulebase security rules Web-Out profile-setting group default\nset rulebase security rules Web-Out log-end yes' },
    anim: {
      nodes: [['pc', 45, 115, 'trust\n10.0.10.25', 'user'], ['r1', 180, 30, 'Allow-DNS', 'rule'], ['r2', 180, 72, 'Block-Social', 'rule'], ['r3', 180, 114, 'Web-Out', 'rule'], ['r4', 180, 156, 'interzone-default', 'rule'], ['net', 315, 115, 'untrust', 'net'], ['log', 180, 205, 'Traffic log', 'db']],
      edges: [['pc', 'r1'], ['r3', 'net']],
      steps: [
        { t: 'Session from zone trust to untrust, app ssl on 443.', hi: ['pc'] },
        { t: 'Allow-DNS: application dns only, no match.', hi: ['r1'], dim: ['r2', 'r3', 'r4'] },
        { t: 'Block-Social: different app, no match.', hi: ['r2'], dim: ['r1', 'r3', 'r4'] },
        { t: 'Web-Out: trust > untrust, ssl, application-default: match. Allow with profile group.', hi: ['r3'], dim: ['r1', 'r2', 'r4'], flow: [['r3', 'net', 'ok']], badge: { r3: 'match' } },
        { t: 'Logged at session end with rule Web-Out. Unmatched interzone traffic would hit interzone-default (deny).', hi: ['log', 'r4'], badge: { log: 'rule Web-Out allow' } }
      ]
    },
    cmds: [
      ['test security-policy-match from trust to untrust source 10.0.10.25 destination 198.51.100.20 protocol 6 destination-port 443', 'Ask PAN-OS which rule a given flow would match.', '"Web-Out; index: 3" {\n        from trust;\n        source 10.0.10.0/24;\n        source-region none;\n        to untrust;\n        destination any;\n        destination-region none;\n        category any;\n        application/service [ ssl/tcp/any/443 web-browsing/tcp/any/80 ];\n        action allow;\n        icmp-unreachable: no\n        terminal yes;\n}'],
      ['show running security-policy', 'The security rules as loaded in the data plane.', '"Allow-DNS; index: 1" {\n        from trust;\n        source 10.0.10.0/24;\n        to untrust;\n        destination any;\n        application/service dns/udp/any/53;\n        action allow;\n        terminal yes;\n}\n\n"Web-Out; index: 3" {\n        from trust;\n        source 10.0.10.0/24;\n        to untrust;\n        destination any;\n        application/service [ ssl/tcp/any/443 web-browsing/tcp/any/80 ];\n        action allow;\n        terminal yes;\n}'],
      ['show interface all', 'Interfaces with zone, IP, VLAN and state.', 'total configured hardware interfaces: 3\n\nname                    id    speed/duplex/state            mac address\n--------------------------------------------------------------------------------\nethernet1/1             16    1000/full/up                  00:1b:17:00:01:11\nethernet1/2             17    1000/full/up                  00:1b:17:00:01:12\nethernet1/3             18    1000/full/up                  00:1b:17:00:01:13\n\ntotal configured logical interfaces: 3\n\nname                id    vsys zone             forwarding               tag    address\n------------------- ----- ---- ---------------- ------------------------ ------ ------------------\nethernet1/1         16    1    untrust          vr:default               0      203.0.113.5/24\nethernet1/2         17    1    trust            vr:default               0      10.0.10.1/24\nethernet1/3         18    1    dmz              vr:default               0      172.16.10.1/24']
    ],
    gui: [['Network > Zones', 'Create zones and assign interfaces'], ['Policies > Security', 'Rules, default rules, hit counts'], ['Monitor > Logs > Traffic', 'Traffic logs per rule'], ['Policies > Security > Policy Optimizer', 'Find port-based rules to convert to App-ID']],
    how: ['Create zones and assign interfaces.', 'Create address objects and groups.', 'Write allow rules with applications and service application-default.', 'Attach a security profile group and enable log at session end.', 'Override interzone-default to log denies, then commit.'],
    tips: ['Use test security-policy-match before and after changes: it is the fastest way to prove which rule wins.'],
    live: 'policy'
  },
  {
    id: 'pan-appid', title: 'App-ID, User-ID & Content-ID', sum: 'Identify the application and user, then scan the content in the same pass.',
    explain: [
      '<b>App-ID</b> identifies applications regardless of port, using signatures, protocol decoders, heuristics and, after decryption, the content inside TLS. The app can change during a session (for example ssl, then web-browsing, then a specific SaaS app) as more data is seen, so the rule is re-evaluated as the app is refined.',
      '<b>User-ID</b> maps IP addresses to users from sources such as Active Directory (via the User-ID agent or agentless), GlobalProtect logins, captive portal, syslog or the XML API. Rules and logs can then use users and groups.',
      '<b>Content-ID</b> applies security profiles to allowed traffic: Antivirus, Anti-Spyware (with DNS security), Vulnerability Protection, URL Filtering, File Blocking, WildFire Analysis and Data Filtering.'
    ],
    table: { head: ['Profile', 'Stops'], rows: [['Antivirus', 'Known malware in files'], ['Anti-Spyware', 'Command-and-control traffic; DNS sinkhole'], ['Vulnerability Protection', 'Exploits against clients and servers'], ['URL Filtering', 'Risky or unwanted categories; credential phishing'], ['File Blocking', 'File types such as executables from the internet'], ['WildFire Analysis', 'Unknown files, sent to WildFire for a verdict']] },
    anim: {
      nodes: [['pc', 40, 115, 'corp\\ssk', 'user'], ['uid', 150, 35, 'User-ID', 'eng'], ['aid', 150, 115, 'App-ID', 'eng'], ['cid', 260, 115, 'Content-ID', 'eng'], ['wf', 260, 35, 'WildFire', 'cloud'], ['net', 320, 195, 'Internet', 'net']],
      edges: [['pc', 'aid'], ['aid', 'uid'], ['aid', 'cid'], ['cid', 'wf'], ['cid', 'net']],
      steps: [
        { t: 'A session starts from 10.0.10.25. User-ID maps it to corp\\ssk.', hi: ['uid', 'pc'], flow: [['pc', 'aid', 'ok'], ['aid', 'uid', 'ok']], badge: { uid: '10.0.10.25 = corp\\ssk' } },
        { t: 'App-ID first sees "ssl", then after decryption refines it to the real application.', hi: ['aid'], badge: { aid: 'ssl > web-browsing' } },
        { t: 'The rule is re-checked with the refined app and user group, then allowed.', hi: ['aid'] },
        { t: 'Content-ID scans the stream: vulnerability, spyware, URL and AV profiles.', hi: ['cid'], flow: [['aid', 'cid', 'ok']] },
        { t: 'An unknown executable is forwarded to WildFire for analysis; the verdict updates signatures for everyone.', hi: ['wf'], flow: [['cid', 'wf', 'enc'], ['wf', 'cid', 'ret']], badge: { wf: 'verdict: malware' } },
        { t: 'Clean traffic continues; malicious content is blocked and logged in Threat logs.', flow: [['cid', 'net', 'ok']] }
      ]
    },
    cmds: [
      ['show user ip-user-mapping all', 'IP-to-user mappings learned by User-ID.', 'IP              Vsys   From    User                             IdleTimeout(s) MaxTimeout(s)\n--------------- ------ ------- -------------------------------- -------------- -------------\n10.0.10.25      vsys1  AD      corp\\ssk                         2654           2654\n10.0.10.31      vsys1  GP      corp\\ops1                        Never          Never\nTotal: 2 users'],
      ['show user group list', 'Groups learned through group mapping.', 'cn=fw-admins,ou=groups,dc=corp,dc=example,dc=com\ncn=staff,ou=groups,dc=corp,dc=example,dc=com\n\nTotal: 2'],
      ['request content upgrade check', 'Check for new App-ID and threat content.', 'Version         Size              Released on Downloaded Installed\n-------------------------------------------------------------------------\nxxxx-yyyy        62MB  2026/11/23 18:05:02 PST         no        no\nxxxx-yyyx        62MB  2026/11/17 17:44:10 PST        yes   current']
    ],
    gui: [['Objects > Applications', 'Browse App-ID database'], ['Objects > Security Profiles', 'AV, Anti-Spyware, Vulnerability, URL, File Blocking, WildFire'], ['Objects > Security Profile Groups', 'Bundle profiles; name one "default" to auto-apply'], ['Device > User Identification', 'User-ID sources and group mapping'], ['Monitor > Logs > Threat', 'Threats blocked by Content-ID']],
    how: ['Create a profile group with the best-practice profiles.', 'Attach it to every allow rule.', 'Set up User-ID and group mapping, then use groups in rules.', 'Use Policy Optimizer to replace port-based rules with App-ID rules.'],
    live: 'flow'
  },
  {
    id: 'pan-nat', title: 'NAT policy', sum: 'Separate NAT rulebase; security rules use pre-NAT IPs and post-NAT zones.',
    explain: [
      'NAT has its own <b>NAT policy</b> rulebase, also top-down first match. Each rule has an <b>original packet</b> section (zones, addresses, service) and a <b>translated packet</b> section (source translation and destination translation).',
      'Source translation types: <b>Dynamic IP and Port</b> (PAT, most common for internet access), <b>Dynamic IP</b> and <b>Static IP</b>. Destination translation maps a public IP and port to an inside server.',
      'The key rule for writing the matching security policy is: use the <b>pre-NAT IP addresses</b> and the <b>post-NAT zone</b>. For an inbound DNAT to a DMZ server, the security rule is from untrust to <b>dmz</b> with destination <b>203.0.113.10</b> (the public IP). The NAT rule itself is untrust to <b>untrust</b>, because the route lookup for the public IP points out the untrust interface.'
    ],
    code: { label: 'Outbound PAT and an inbound DNAT', text: 'set rulebase nat rules Outbound-PAT from trust\nset rulebase nat rules Outbound-PAT to untrust\nset rulebase nat rules Outbound-PAT source 10.0.10.0/24\nset rulebase nat rules Outbound-PAT destination any\nset rulebase nat rules Outbound-PAT source-translation dynamic-ip-and-port interface-address interface ethernet1/1\n\nset rulebase nat rules Web-DNAT from untrust\nset rulebase nat rules Web-DNAT to untrust\nset rulebase nat rules Web-DNAT source any\nset rulebase nat rules Web-DNAT destination 203.0.113.10\nset rulebase nat rules Web-DNAT service service-https\nset rulebase nat rules Web-DNAT destination-translation translated-address 172.16.10.10' },
    anim: {
      nodes: [['cli', 45, 115, 'Client\n(untrust)', 'net'], ['nat', 180, 40, 'NAT rule\nWeb-DNAT', 'rule'], ['fw', 180, 115, 'PA-HQ', 'fw'], ['sec', 180, 195, 'Security rule\nuntrust > dmz', 'rule'], ['srv', 315, 115, 'Web server\n172.16.10.10', 'srv']],
      edges: [['cli', 'fw'], ['nat', 'fw'], ['sec', 'fw'], ['fw', 'srv']],
      steps: [
        { t: 'A client connects to 203.0.113.10:443, which lives on ethernet1/1 (zone untrust).', hi: ['cli'], flow: [['cli', 'fw', 'ok']] },
        { t: 'NAT lookup on the original packet: untrust > untrust (route to the public IP) matches Web-DNAT. Translation is decided but not applied yet.', hi: ['nat'], flow: [['nat', 'fw', 'ok']], badge: { nat: 'dst > 172.16.10.10' } },
        { t: 'Security lookup uses the pre-NAT destination 203.0.113.10 and the post-NAT zone dmz.', hi: ['sec'], flow: [['sec', 'fw', 'ok']], badge: { sec: 'allow' } },
        { t: 'On egress the translation is applied and the packet reaches 172.16.10.10.', hi: ['srv'], flow: [['fw', 'srv', 'ok'], ['srv', 'fw', 'ret'], ['fw', 'cli', 'ret']] }
      ]
    },
    cmds: [
      ['test nat-policy-match from trust to untrust source 10.0.10.25 destination 198.51.100.20 destination-port 443 protocol 6', 'Ask which NAT rule matches a flow.', 'Source-NAT: Rule matched: Outbound-PAT\n10.0.10.25:51544 => 203.0.113.5:61544'],
      ['show running nat-policy', 'NAT rules as loaded in the data plane.', '"Outbound-PAT; index: 1" nat-type ipv4 {\n        nat-type ipv4;\n        from trust;\n        source 10.0.10.0/24;\n        to untrust;\n        to-interface  ;\n        destination any;\n        service 0:any/any/any;\n        translate-to "src: ethernet1/1 203.0.113.5 (dynamic-ip-and-port) (pool idx: 1)";\n        terminal no;\n}'],
      ['show session all filter destination 198.51.100.20', 'Sessions with zones and translated IPs.', '--------------------------------------------------------------------------------\nID          Application    State   Type Flag  Src[Sport]/Zone/Proto (translated IP[Port])\nVsys                                          Dst[Dport]/Zone (translated IP[Port])\n--------------------------------------------------------------------------------\n48213        ssl            ACTIVE  FLOW  NS   10.0.10.25[51544]/trust/6  (203.0.113.5[61544])\nvsys1                                          198.51.100.20[443]/untrust  (198.51.100.20[443])']
    ],
    gui: [['Policies > NAT', 'NAT rulebase'], ['Network > Interfaces', 'Interface IPs used for interface-address NAT']],
    how: ['Create the NAT rule using original zones (for DNAT: untrust to untrust).', 'Set source or destination translation.', 'Create the security rule with pre-NAT IP and post-NAT zone.', 'Commit and verify with test nat-policy-match and show session.'],
    live: 'nat'
  },
  {
    id: 'pan-vpn', title: 'IPsec tunnels & GlobalProtect', sum: 'IKE gateway + IPsec tunnel bound to a tunnel interface; proxy IDs when the peer is policy-based.',
    explain: [
      'A site-to-site VPN uses an <b>IKE Crypto profile</b> and <b>IPsec Crypto profile</b> (the proposals), an <b>IKE Gateway</b> (peer, interface, authentication, IKE version) and an <b>IPsec Tunnel</b> bound to a <b>tunnel interface</b> (tunnel.1) in a zone. Routes to the remote subnet point to tunnel.1, and security rules allow traffic to and from the VPN zone.',
      'PAN-OS is route-based. When the peer is policy-based, configure <b>Proxy IDs</b> on the tunnel so that the traffic selectors match the peer exactly.',
      '<b>GlobalProtect</b> provides remote access with a <b>portal</b> (hands out configuration) and one or more <b>gateways</b> (terminate the tunnels), using the GlobalProtect app.'
    ],
    anim: {
      nodes: [['pa', 55, 115, 'PA-HQ\nethernet1/1', 'fw'], ['t1', 180, 115, 'tunnel.1\nzone vpn', 'lock'], ['br', 305, 115, 'Branch peer\n198.51.100.2', 'fw'], ['ike', 180, 35, 'IKE Gateway\nGW-BRANCH', 'db'], ['rt', 180, 200, 'Route\n10.50.0.0/24 > tunnel.1', 'db']],
      edges: [['pa', 't1'], ['t1', 'br'], ['ike', 't1'], ['rt', 't1']],
      steps: [
        { t: 'IKE Gateway GW-BRANCH negotiates with 198.51.100.2 using the IKE crypto profile.', hi: ['ike'], flow: [['pa', 't1', 'ok'], ['t1', 'br', 'ok'], ['br', 't1', 'ret']] },
        { t: 'IPsec tunnel TUN-BRANCH creates the child SA on tunnel.1 (proxy IDs if needed).', hi: ['t1'], badge: { t1: 'SA up' } },
        { t: 'A static route sends 10.50.0.0/24 to tunnel.1; rules allow trust > vpn.', hi: ['rt'], flow: [['rt', 't1', 'ok']] },
        { t: 'Packets are encrypted with ESP to the branch.', flow: [['pa', 't1', 'enc'], ['t1', 'br', 'enc']] }
      ]
    },
    cmds: [
      ['show vpn ike-sa', 'IKE SAs: peer, algorithms, state.', 'IKEv2 SAs\nGateway ID      Peer-Address           Gateway Name           Role SN       Algorithm             Established     Expiration      Xt Child  ST\n----------      ------------           ------------           ---- --       ---------             -----------     ----------      -- -----  --\n1               198.51.100.2           GW-BRANCH              Init 12       PSK/DH14/A256/SHA256  Nov.24 20:42:10 Nov.25 04:42:10 0  1      Established\n\nIKEv2 IPSec Child SAs\nGateway Name           TnID     Tunnel                    ID       Parent   Role SPI(in)  SPI(out) MsgID    ST\n------------           ----     ------                    --       ------   ---- -------  -------- -----    --\nGW-BRANCH              2        TUN-BRANCH                24       12       Init 9A8B7C6D 5E4F3A2B 00000002 Mature'],
      ['show vpn ipsec-sa', 'IPsec SAs per tunnel.', 'GwID/client IP  TnID   Peer-Address           Tunnel(Gateway)                                Algorithm          SPI(in)  SPI(out) life(Sec/KB)             remain-time(Sec)\n--------------  ----   ------------           ---------------                                ---------          -------  -------- ------------             ----------------\n1               2      198.51.100.2           TUN-BRANCH(GW-BRANCH)                          ESP/A256/SHA256    9A8B7C6D 5E4F3A2B 3600/Unlimited           2987\n\nShow IPSec SA: Total 1 tunnels found. 1 ipsec sa found.'],
      ['test vpn ike-sa gateway GW-BRANCH', 'Start IKE negotiation now.', 'Start time: Nov.24 21:42:10\nInitiate 1 IKE SA.'],
      ['test vpn ipsec-sa tunnel TUN-BRANCH', 'Start the IPsec (child) SA now.', 'Start time: Nov.24 21:42:12\nInitiate 1 IPSec SA for tunnel TUN-BRANCH.'],
      ['less mp-log ikemgr.log', 'Read the IKE daemon log.', '2026-11-24 21:42:10.112 +0300  [PNTF]: { 1:     }: ====> IKEv2 IKE SA NEGOTIATION STARTED AS INITIATOR, non-rekey; gateway GW-BRANCH <====\n2026-11-24 21:42:10.131 +0300  [PNTF]: { 1:     }: ====> IKEv2 IKE SA NEGOTIATION SUCCEEDED AS INITIATOR, non-rekey; gateway GW-BRANCH <===='],
      ['show global-protect-gateway current-user', 'Connected GlobalProtect users.', 'GlobalProtect Gateway: GP-GW (1 users)\nTunnel Name          : GP-GW-N\n        Domain-User Name     : corp\\ssk\n        Computer             : LAPTOP-SSK\n        Client               : Microsoft Windows 11 Enterprise , 64-bit\n        VPN Type             : Device Level VPN\n        Virtual IP           : 10.99.0.10\n        Public IP            : 198.51.100.77\n        Login Time           : Nov.24 20:15:33']
    ],
    gui: [['Network > Network Profiles > IKE Crypto / IPSec Crypto', 'Proposals'], ['Network > IKE Gateways', 'Peer, authentication, IKE version'], ['Network > IPSec Tunnels', 'Tunnel, proxy IDs, status dots'], ['Network > GlobalProtect > Portals / Gateways', 'Remote access'], ['Monitor > Logs > System', 'IKE and IPsec events']],
    how: ['Create tunnel.1 in a VPN zone and the virtual router.', 'Create IKE and IPsec crypto profiles.', 'Create the IKE Gateway and the IPsec Tunnel.', 'Add the route and security rules, then commit.', 'Test with test vpn ike-sa and read ikemgr.log if it fails.'],
    live: 'vpn'
  },
  {
    id: 'pan-ha', title: 'High availability', sum: 'Active/passive with HA1 control and HA2 session sync links, link and path monitoring.',
    explain: [
      'PAN-OS HA pairs use <b>HA1</b> (control link: hellos, heartbeats, config sync) and <b>HA2</b> (data link: session, forwarding table and IPsec SA sync). Backup links for both are recommended.',
      'In <b>active/passive</b> one unit forwards. Failover happens on lost heartbeats, failed <b>link monitoring</b> (interfaces) or <b>path monitoring</b> (pinging IPs). The <b>device priority</b> (lower number is preferred) and <b>preemptive</b> setting decide which unit becomes active.',
      'Active/active exists for asymmetric routing designs but is more complex; most designs use active/passive.'
    ],
    anim: {
      nodes: [['sw', 180, 38, 'Switch', 'net'], ['a', 90, 125, 'PA-A\nactive', 'fw'], ['b', 270, 125, 'PA-B\npassive', 'fw'], ['isp', 180, 205, 'ISP', 'net']],
      edges: [['sw', 'a'], ['sw', 'b'], ['a', 'b', 'HA1 / HA2'], ['a', 'isp'], ['b', 'isp']],
      steps: [
        { t: 'PA-A is active. HA1 carries hellos and config; HA2 syncs sessions to PA-B.', hi: ['a'], flow: [['sw', 'a', 'ok'], ['a', 'isp', 'ok'], ['a', 'b', 'enc']] },
        { t: 'Path monitoring to the ISP gateway fails on PA-A.', hi: ['a'], flow: [['a', 'isp', 'deny']], badge: { a: 'path down' } },
        { t: 'PA-A moves to non-functional; PA-B becomes active.', hi: ['b'], badge: { b: 'ACTIVE' } },
        { t: 'Synced sessions continue on PA-B.', flow: [['sw', 'b', 'ok'], ['b', 'isp', 'ok']] }
      ]
    },
    cmds: [
      ['show high-availability state', 'Local and peer state, priority, preemption, sync status.', 'Group 1:\n  Mode: Active-Passive\n  Local Information:\n    Version: 1\n    Mode: Active-Passive\n    State: active (last 41 days)\n    Device Information:\n      Management IPv4 Address: 192.0.2.10/24\n    Priority: 100\n    Preemptive: no\n    Platform Model: PA-440\n    HA1 Encryption Enabled: no\n  Peer Information:\n    Connection status: up\n    Version: 1\n    Mode: Active-Passive\n    State: passive (last 41 days)\n    Priority: 110\n    Preemptive: no\n  Configuration Synchronization:\n    Enabled: yes\n    Running Configuration: synchronized'],
      ['show high-availability state-synchronization', 'Session sync counters over HA2.', 'Type                                    Required     Transmitted  Received\n---------------------------------------------------------------------------\nSession setup                           4182         4182         0\nSession teardown                        3911         3911         0\nForwarding table update                 12           12           0'],
      ['request high-availability state suspend', 'Put this unit in suspended state (forces failover).', 'Successfully changed HA state to suspended'],
      ['request high-availability state functional', 'Return a suspended unit to normal.', 'Successfully changed HA state to functional'],
      ['request high-availability sync-to-remote running-config', 'Push the running config to the peer.', '']
    ],
    gui: [['Device > High Availability > General', 'Enable HA, group ID, mode, priority, preemption'], ['Device > High Availability > HA Communications', 'HA1, HA2 and backup links'], ['Device > High Availability > Link and Path Monitoring', 'Failover triggers'], ['Dashboard > High Availability widget', 'Status at a glance']],
    how: ['Use identical models, PAN-OS and content versions, and licenses.', 'Configure HA1 and HA2 (plus backups) on dedicated ports.', 'Set priorities and decide on preemption.', 'Add link and path monitoring, commit both units.', 'Test with request high-availability state suspend.'],
    live: 'ha'
  },
  {
    id: 'pan-decrypt', title: 'Decryption (SSL Forward Proxy)', sum: 'Decryption policy and profiles: forward proxy, inbound inspection, no-decrypt.',
    explain: [
      'Decryption has its own <b>Decryption policy</b> (rulebase) with three types: <b>SSL Forward Proxy</b> for outbound traffic (the firewall re-signs with a forward trust certificate), <b>SSL Inbound Inspection</b> for your own servers (the firewall holds the server key), and <b>SSH Proxy</b>.',
      'You need a <b>Forward Trust</b> certificate (an internal CA trusted by clients) and a <b>Forward Untrust</b> certificate (a CA clients do not trust, used when the real server certificate is invalid, so users still see a warning).',
      'A <b>Decryption profile</b> sets checks such as blocking expired certificates, untrusted issuers and old TLS versions. Add <b>no-decrypt</b> rules for sensitive URL categories (financial services, health and medicine) and pinned apps.'
    ],
    cmds: [
      ['show counter global filter delta yes | match ssl', 'SSL decryption counters, useful when decryption fails.', 'proxy_process                     81     9 info      proxy     pktproc   Number of flows that go through proxy\nssl_client_sess_ticket            12     1 info      ssl       pktproc   Number of client session tickets\nssl_server_cert_verify_fail        1     0 info      ssl       pktproc   Server certificate verification failed']
    ],
    gui: [['Device > Certificate Management > Certificates', 'Forward Trust and Forward Untrust CAs'], ['Policies > Decryption', 'Decryption rules'], ['Objects > Decryption > Decryption Profile', 'Certificate and protocol checks'], ['Monitor > Logs > Decryption', 'Decryption success and failure logs']],
    how: ['Generate or import a Forward Trust CA and mark it Forward Trust.', 'Generate a self-signed Forward Untrust CA.', 'Deploy the Forward Trust CA to clients.', 'Create no-decrypt rules first, then a forward proxy rule for user zones.', 'Watch the Decryption log for failures and add exemptions.'],
    anim: {
      nodes: [['pc', 45, 115, 'Client', 'user'], ['fw', 180, 115, 'PA-HQ\nForward Proxy', 'fw'], ['srv', 315, 115, 'Server', 'srv'], ['ft', 180, 35, 'Forward Trust\nCA', 'lock'], ['cid', 180, 200, 'App-ID +\nContent-ID', 'eng']],
      edges: [['pc', 'fw'], ['fw', 'srv'], ['ft', 'fw'], ['fw', 'cid']],
      steps: [
        { t: 'A decryption rule matches the client session (not in a no-decrypt category).', hi: ['pc', 'fw'], flow: [['pc', 'fw', 'enc']] },
        { t: 'The firewall connects to the server and validates its certificate.', hi: ['srv'], flow: [['fw', 'srv', 'enc'], ['srv', 'fw', 'enc']] },
        { t: 'It signs a new certificate with the Forward Trust CA for the client.', hi: ['ft'], flow: [['ft', 'fw', 'ok'], ['fw', 'pc', 'enc']] },
        { t: 'App-ID and Content-ID now see the decrypted payload.', hi: ['cid'], flow: [['fw', 'cid', 'ok'], ['cid', 'fw', 'ok']] }
      ]
    }
  },
  {
    id: 'pan-debug', title: 'Troubleshooting: sessions, counters, packet-diag', sum: 'Prove where packets are dropped with global counters and data plane captures.',
    explain: [
      'Start with <b>Monitor > Logs > Traffic</b> and <code>show session all filter ...</code>. If there is no log and no session, the packet is probably not reaching the firewall or is dropped before session setup.',
      '<b>Global counters</b> explain drops. Set a packet filter, enable it, and read <code>show counter global filter packet-filter yes delta yes</code> to see only counters for the matching traffic, such as <code>flow_policy_deny</code> or <code>flow_fwd_l3_noarp</code>.',
      '<b>debug dataplane packet-diag</b> captures data plane packets at four stages: receive, firewall, transmit and drop. The management interface uses <code>tcpdump</code> instead.'
    ],
    anim: {
      nodes: [['rx', 50, 60, 'receive', 'eng'], ['fw', 180, 60, 'firewall\n(session)', 'eng'], ['tx', 310, 60, 'transmit', 'eng'], ['drop', 180, 175, 'drop stage', 'bad'], ['ctr', 310, 175, 'global\ncounters', 'db']],
      edges: [['rx', 'fw'], ['fw', 'tx'], ['fw', 'drop'], ['drop', 'ctr']],
      steps: [
        { t: 'Capture stage "receive" shows the packet arrived on the data plane.', hi: ['rx'], flow: [['rx', 'fw', 'ok']] },
        { t: 'Stage "firewall" shows the packet after session lookup, NAT and policy.', hi: ['fw'] },
        { t: 'If it is denied, it appears in the "drop" stage instead of "transmit".', hi: ['drop'], flow: [['fw', 'drop', 'deny']] },
        { t: 'Global counters with packet-filter show the reason, for example flow_policy_deny.', hi: ['ctr'], flow: [['drop', 'ctr', 'ok']], badge: { ctr: 'flow_policy_deny 3' } },
        { t: 'If it is allowed, it appears in "transmit" and leaves the firewall.', hi: ['tx'], dim: ['drop', 'ctr'], flow: [['fw', 'tx', 'ok']] }
      ]
    },
    cmds: [
      ['show session id 48213', 'Full detail of one session: zones, NAT, app, rule, interfaces.', 'Session           48213\n\n        c2s flow:\n                source:      10.0.10.25 [trust]\n                dst:         198.51.100.20\n                proto:       6\n                sport:       51544           dport:      443\n                state:       ACTIVE          type:       FLOW\n                src user:    corp\\ssk\n                dst user:    unknown\n\n        s2c flow:\n                source:      198.51.100.20 [untrust]\n                dst:         203.0.113.5\n                proto:       6\n                sport:       443             dport:      61544\n                state:       ACTIVE          type:       FLOW\n                src user:    unknown\n                dst user:    corp\\ssk\n\n        start time                           : Tue Nov 24 21:42:10 2026\n        timeout                              : 3600 sec\n        total byte count(c2s)                : 1820\n        total byte count(s2c)                : 9640\n        vsys                                 : vsys1\n        application                          : ssl\n        rule                                 : Web-Out\n        session to be logged at end          : True\n        address/port translation             : source\n        nat-rule                             : Outbound-PAT(vsys1)\n        layer7 processing                    : enabled\n        URL filtering enabled                : True\n        ingress interface                    : ethernet1/2\n        egress interface                     : ethernet1/1'],
      ['show session info', 'Session table usage and setup rates.', 'target-dp:                                       *.dp0\n--------------------------------------------------------------------------------\nNumber of sessions supported:                    64000\nNumber of allocated sessions:                    412\nNumber of active TCP sessions:                   356\nNumber of active UDP sessions:                   52\nNumber of active ICMP sessions:                  4\nSession table utilization:                       0%\nNumber of sessions created since bootup:         18342201\nPacket rate:                                     2140/s\nThroughput:                                      17240 kbps\nNew connection establish rate:                   6 cps'],
      ['debug dataplane packet-diag clear all', 'Clear old filters and captures.', ''],
      ['debug dataplane packet-diag set filter match source 10.0.10.25 destination 198.51.100.20', 'Define the traffic of interest.', ''],
      ['debug dataplane packet-diag set filter on', 'Activate the filter (also used by counters).', ''],
      ['show counter global filter packet-filter yes delta yes', 'Counters for filtered traffic since the last run.', 'Global counters:\nElapsed time since last sampling: 8.412 seconds\n\nname                                   value     rate severity  category  aspect    description\n--------------------------------------------------------------------------------\npkt_recv                                  12        1 info      packet    pktproc   Packets received\npkt_sent                                   9        1 info      packet    pktproc   Packets transmitted\nsession_allocated                          1        0 info      session   resource  Sessions allocated\nflow_policy_deny                           3        0 drop      flow      session   Session setup: denied by policy\n--------------------------------------------------------------------------------\nTotal counters shown: 4'],
      ['debug dataplane packet-diag set capture stage receive file rx.pcap', 'Capture the receive stage to a file.', ''],
      ['debug dataplane packet-diag set capture stage drop file drop.pcap', 'Capture dropped packets to a file.', ''],
      ['debug dataplane packet-diag set capture on', 'Start capturing.', ''],
      ['debug dataplane packet-diag set capture off', 'Stop capturing.', ''],
      ['tcpdump filter "host 192.0.2.50"', 'Capture on the management interface only.', 'Press Ctrl-C to stop capturing\n\ntcpdump: listening on eth0, link-type EN10MB (Ethernet), capture size 68 bytes\n^C\n12 packets captured\n12 packets received by filter\n0 packets dropped by kernel'],
      ['show routing route', 'Routing table (legacy routing engine).', 'flags: A:active, ?:loose, C:connect, H:host, S:static, ~:internal, R:rip, O:ospf, B:bgp,\n       Oi:ospf intra-area, Oo:ospf inter-area, O1:ospf ext-type-1, O2:ospf ext-type-2, E:ecmp, M:multicast\n\nVIRTUAL ROUTER: default (id 1)\n  ==========\ndestination                                 nexthop                                 metric flags      age   interface          next-AS\n0.0.0.0/0                                   203.0.113.1                             10     A S              ethernet1/1\n10.0.10.0/24                                10.0.10.1                               0      A C              ethernet1/2\n10.50.0.0/24                                0.0.0.0                                 10     A S              tunnel.1\n203.0.113.0/24                              203.0.113.5                             0      A C              ethernet1/1\ntotal routes shown: 4']
    ],
    gui: [['Monitor > Packet Capture', 'Filters and capture stages in the GUI'], ['Monitor > Session Browser', 'Live sessions'], ['Monitor > Logs > Traffic', 'Allowed and denied sessions']],
    how: ['Check the traffic log and the session table first.', 'Set a packet-diag filter and turn it on.', 'Read global counters with packet-filter yes delta yes.', 'Capture the receive, transmit and drop stages if needed.', 'Turn the capture off and clear everything when finished.'],
    warn: ['Captures on all stages without a filter can affect performance on busy firewalls.'],
    live: 'flow'
  }
  ]
});

FB.tool('pan', {
  show: 'Display operational state or configuration.', test: 'Simulate a lookup or trigger a negotiation.', request: 'Ask the system to perform an action.', debug: 'Debug and capture controls.', configure: 'Enter configuration mode.', commit: 'Apply the candidate configuration.', set: 'Change a setting.', less: 'Page through a log file.',
  system: 'System area.', info: 'Summary information.', resources: 'Management plane CPU and memory.', running: 'What the data plane is using now.', 'resource-monitor': 'Data plane load.', config: 'Configuration.', diff: 'Changes between candidate and running.', cli: 'CLI preferences.', 'config-output-format': 'How config is printed (set, xml, json).',
  session: 'Session table.', all: 'All entries.', filter: 'Only matching entries.', id: 'One specific entry.', destination: 'Destination address.', source: 'Source address.', from: 'Source zone.', to: 'Destination zone.', protocol: 'IP protocol number (6 = TCP, 17 = UDP).', 'destination-port': 'Destination port.',
  'security-policy-match': 'Which security rule would match.', 'nat-policy-match': 'Which NAT rule would match.', 'security-policy': 'Security rulebase.', 'nat-policy': 'NAT rulebase.', interface: 'Interfaces.', user: 'User-ID.', 'ip-user-mapping': 'IP-to-user mappings.', group: 'Groups.', list: 'List entries.', content: 'App and threat content.', upgrade: 'Updates.', check: 'Check what is available.',
  vpn: 'VPN.', 'ike-sa': 'IKE security associations.', 'ipsec-sa': 'IPsec security associations.', gateway: 'IKE gateway.', tunnel: 'IPsec tunnel.', 'mp-log': 'Management plane log files.', 'global-protect-gateway': 'GlobalProtect gateway.', 'current-user': 'Connected users.',
  'high-availability': 'High availability.', state: 'HA state.', suspend: 'Take this unit out of service.', functional: 'Return to service.', 'state-synchronization': 'HA2 sync counters.', 'sync-to-remote': 'Push config to the peer.',
  counter: 'Packet processing counters.', global: 'Global counters.', 'packet-filter': 'Only count filtered packets.', delta: 'Change since last run.', dataplane: 'Data plane.', 'packet-diag': 'Packet diagnostics and capture.', clear: 'Remove settings.', match: 'Filter criteria.', on: 'Activate.', off: 'Deactivate.', capture: 'Packet capture.', stage: 'receive, firewall, transmit or drop.', file: 'Output pcap file.', tcpdump: 'Management interface capture.', routing: 'Routing.', route: 'Routes.'
});
