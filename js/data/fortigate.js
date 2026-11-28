/* Fortinet FortiGate (FortiOS 7.x) */
FB.sec({
  id: 'fgt', vendor: 'fgt', title: 'FortiGate',
  desc: 'FortiOS on FortiGate appliances, VMs and cloud. Policies carry their own NAT, security profiles attach per policy, and ASICs offload established sessions.',
  cards: [
  {
    id: 'fgt-arch', title: 'Architecture, VDOMs & sessions', sum: 'CPU sets up sessions, NP processors fast-path them, CP accelerates inspection.',
    explain: [
      'FortiGate runs <b>FortiOS</b>. On most hardware models the first packets of a session go to the <b>CPU</b> for policy lookup, NAT and inspection. When the session is eligible, it is <b>offloaded</b> to the <b>NP</b> (network processor) ASIC so later packets are forwarded in hardware. The <b>CP</b> (content processor) accelerates crypto and some inspection work. Small models use a combined SoC.',
      '<b>VDOMs</b> (virtual domains) split one FortiGate into independent firewalls with their own interfaces, routes and policies. The <b>root</b> VDOM always exists; in multi-VDOM mode a management VDOM is chosen.',
      'Inspection runs in <b>flow mode</b> (single pass, faster, the default in 7.x) or <b>proxy mode</b> (buffers files, more complete for some features), chosen per policy.',
      'FortiGate is the centre of the <b>Security Fabric</b>, which connects FortiSwitch, FortiAP, FortiClient EMS, FortiAnalyzer and FortiManager.'
    ],
    terms: [['NP / SPU', 'Network processor ASIC that forwards offloaded sessions.'], ['CP', 'Content processor for crypto and inspection acceleration.'], ['VDOM', 'Virtual firewall inside one FortiGate.'], ['Flow vs proxy', 'Two inspection modes chosen per policy.']],
    anim: {
      nodes: [['in', 40, 115, 'port2\nLAN', 'user'], ['cpu', 180, 45, 'CPU\nfirst packets', 'eng'], ['np', 180, 185, 'NP ASIC\nfast path', 'eng'], ['out', 320, 115, 'port1\nWAN', 'net'], ['fw', 180, 115, 'FortiOS', 'fw']],
      edges: [['in', 'fw'], ['fw', 'out'], ['fw', 'cpu'], ['fw', 'np']],
      steps: [
        { t: 'The first packet of a new flow arrives on port2.', hi: ['in'], flow: [['in', 'fw', 'ok']] },
        { t: 'No session exists, so it goes to the CPU: policy lookup, NAT, security profiles.', hi: ['cpu'], flow: [['fw', 'cpu', 'ok'], ['cpu', 'fw', 'ok']], badge: { cpu: 'policy 3 match' } },
        { t: 'The session is created and the packet leaves port1.', hi: ['out'], flow: [['fw', 'out', 'ok']] },
        { t: 'The session is eligible for offload, so FortiOS programs it into the NP.', hi: ['np'], badge: { np: 'npu_state ofld' } },
        { t: 'Later packets are forwarded by the NP in hardware without touching the CPU.', hi: ['np'], flow: [['in', 'fw', 'ok'], ['fw', 'np', 'ok'], ['np', 'fw', 'ok'], ['fw', 'out', 'ok']] }
      ]
    },
    cmds: [
      ['get system status', 'Model, FortiOS version, serial, HA and VDOM mode.', 'Version: FortiGate-100F v7.4.x,buildXXXX (GA)\nSecurity Level: 2\nFirmware Signature: certified\nVirus-DB: 92.0xxxx\nIPS-DB: 29.0xxxx\nSerial-Number: FG100FTK00000001\nBIOS version: 05000016\nSystem Part-Number: P24282-05\nLog hard disk: Available\nHostname: FGT-HQ\nPrivate Encryption: Disable\nOperation Mode: NAT\nCurrent virtual domain: root\nMax number of virtual domains: 10\nVirtual domains status: 1 in NAT mode, 0 in TP mode\nVirtual domain configuration: disable\nFIPS-CC mode: disable\nCurrent HA mode: a-p, primary\nBranch point: XXXX\nSystem time: Tue Nov 24 21:42:10 2026'],
      ['get system performance status', 'CPU, memory, sessions, throughput and uptime.', 'CPU states: 2% user 1% system 0% nice 97% idle 0% iowait 0% irq 0% softirq\nMemory: 3965404k total, 1478220k used (37.3%), 2311504k free (58.3%), 175680k freeable (4.4%)\nAverage network usage: 18321 / 16874 kbps in 1 minute, 17210 / 15992 kbps in 10 minutes\nAverage sessions: 412 sessions in 1 minute, 398 sessions in 10 minutes\nAverage session setup rate: 6 sessions per second in last 1 minute\nVirus caught: 0 total in 1 minute\nIPS attacks blocked: 0 total in 1 minute\nUptime: 41 days,  3 hours,  12 minutes'],
      ['diagnose sys session filter clear', 'Clear any previous session filter.', ''],
      ['diagnose sys session filter dst 198.51.100.20', 'Limit session commands to one destination.', ''],
      ['diagnose sys session list', 'List sessions matching the filter, with NAT and offload state.', 'session info: proto=6 proto_state=01 duration=12 expire=3587 timeout=3600 flags=00000000 sockflag=00000000 sockport=0 av_idx=0 use=4\norigin-shaper=\nreply-shaper=\nper_ip_shaper=\nclass_id=0 ha_id=0 policy_dir=0 tunnel=/ vlan_cos=0/255\nstate=log may_dirty npu f00\nstatistic(bytes/packets/allow_err): org=1820/12/1 reply=9640/14/1 tuples=2\norgin->sink: org pre->post, reply pre->post dev=6->5/5->6 gwy=203.0.113.1/10.0.10.25\nhook=post dir=org act=snat 10.0.10.25:51544->198.51.100.20:443(203.0.113.5:61544)\nhook=pre dir=reply act=dnat 198.51.100.20:443->203.0.113.5:61544(10.0.10.25:51544)\nmisc=0 policy_id=3 pol_uuid_idx=15 auth_info=0 chk_client_info=0 vd=0\nserial=0004a1f2 tos=ff/ff app_list=0 app=0 url_cat=0\nnpu_state=0x000c00 ofld-O ofld-R\ntotal session 1'],
      ['diagnose sys session clear', 'Delete the sessions matching the filter (all sessions if no filter is set!).', '']
    ],
    gui: [['Dashboard > Status', 'System info, licenses, resources'], ['System > Settings', 'Hostname, time, inspection mode defaults'], ['System > Feature Visibility', 'Show hidden features in the GUI'], ['Global > System > VDOM', 'Create and manage VDOMs (multi-VDOM mode)']],
    how: ['Check the model and version with get system status.', 'Watch CPU and sessions with get system performance status.', 'Set a session filter before listing sessions on a busy box.', 'Look for npu_state and ofld-O / ofld-R in the session to confirm hardware offload.'],
    warn: ['diagnose sys session clear with no filter clears every session on the FortiGate, including your own management session.'],
    live: 'flow'
  },
  {
    id: 'fgt-policy', title: 'Firewall policies & objects', sum: 'Top-down first match between interfaces or zones, with NAT and profiles in the same policy.',
    explain: [
      'A FortiGate <b>firewall policy</b> matches incoming interface, outgoing interface, source address, destination address, service and schedule (plus optional users and internet services). Policies are evaluated <b>top-down</b>; the first match wins. The <b>policy ID</b> is a fixed number, while the <b>sequence</b> is the position in the list, and you reorder with <code>move</code>.',
      'Anything not matched hits the <b>implicit deny</b>, shown as policy 0 in logs. Its logging is off by default; turn on "Log violation traffic" to see drops.',
      'Each policy can carry <b>NAT</b> (source NAT to the outgoing interface or an IP pool) and <b>security profiles</b> (AV, web filter, application control, IPS, DNS filter, SSL/SSH inspection).',
      '<b>Objects</b> keep policies readable: addresses and address groups, services and service groups, schedules, and Internet Service Database (ISDB) entries for SaaS destinations.'
    ],
    code: { label: 'Allow LAN to the internet on web ports with NAT', text: 'config firewall address\n    edit "LAN_NET"\n        set subnet 10.0.10.0 255.255.255.0\n    next\nend\nconfig firewall policy\n    edit 0\n        set name "Web-Out"\n        set srcintf "port2"\n        set dstintf "port1"\n        set srcaddr "LAN_NET"\n        set dstaddr "all"\n        set action accept\n        set schedule "always"\n        set service "HTTP" "HTTPS"\n        set utm-status enable\n        set ssl-ssh-profile "certificate-inspection"\n        set webfilter-profile "default"\n        set logtraffic all\n        set nat enable\n    next\nend' },
    anim: {
      nodes: [['pc', 45, 115, 'LAN host', 'user'], ['p1', 180, 30, '#1 Allow-DNS', 'rule'], ['p2', 180, 72, '#2 Block-Social', 'rule'], ['p3', 180, 114, '#3 Web-Out', 'rule'], ['p0', 180, 156, '#0 implicit deny', 'rule'], ['net', 315, 115, 'Internet', 'net'], ['log', 180, 205, 'Traffic log', 'db']],
      edges: [['pc', 'p1'], ['p3', 'net']],
      steps: [
        { t: 'A LAN host opens https://198.51.100.20. FortiOS checks policies from the top.', hi: ['pc'] },
        { t: 'Policy 1 is for DNS only, so no match.', hi: ['p1'], dim: ['p2', 'p3', 'p0'] },
        { t: 'Policy 2 matches social media destinations only, so no match.', hi: ['p2'], dim: ['p1', 'p3', 'p0'] },
        { t: 'Policy 3 matches LAN to WAN on HTTPS: first match, ACCEPT with NAT.', hi: ['p3'], dim: ['p1', 'p2', 'p0'], flow: [['p3', 'net', 'ok']], badge: { p3: 'match' } },
        { t: 'The log records policyid=3. Without a match the packet would hit policy 0, the implicit deny.', hi: ['log', 'p0'], badge: { log: 'policyid=3 action=accept' } }
      ]
    },
    cmds: [
      ['show firewall policy 3', 'Show one policy in CLI form.', 'config firewall policy\n    edit 3\n        set name "Web-Out"\n        set uuid 6a1f0c2e-5d1b-51ef-0000-000000000003\n        set srcintf "port2"\n        set dstintf "port1"\n        set action accept\n        set srcaddr "LAN_NET"\n        set dstaddr "all"\n        set schedule "always"\n        set service "HTTP" "HTTPS"\n        set utm-status enable\n        set ssl-ssh-profile "certificate-inspection"\n        set webfilter-profile "default"\n        set logtraffic all\n        set nat enable\n    next\nend'],
      ['show firewall address LAN_NET', 'Show an address object.', 'config firewall address\n    edit "LAN_NET"\n        set uuid 6a1f0c2e-5d1b-51ef-0000-0000000000aa\n        set subnet 10.0.10.0 255.255.255.0\n    next\nend'],
      ['config firewall policy', 'Enter policy configuration (then edit, set, next, end).', ''],
      ['move 3 before 2', 'Inside config firewall policy: move policy 3 above policy 2.', ''],
      ['diagnose firewall iprope show 100004 3', 'Show hit counters for policy 3 (100004 is the forward policy group).', 'idx=3 pkts/bytes=1532/918250 asic_pkts/asic_bytes=1388/850112 nturbo_pkts/nturbo_bytes=0/0 flag=0x0 hit count:412 first:2026-10-14 18:31:20 last:2026-11-24 21:42:10 established session count:9 first est:2026-10-14 18:31:20 last est:2026-11-24 21:42:10']
    ],
    gui: [['Policy & Objects > Firewall Policy', 'Create, order and monitor policies'], ['Policy & Objects > Addresses', 'Address objects and groups'], ['Policy & Objects > Services', 'Service objects'], ['Log & Report > Forward Traffic', 'Traffic logs per policy']],
    how: ['Create address objects for each network.', 'Create the policy with the right incoming and outgoing interfaces.', 'Enable NAT if the traffic leaves to the internet.', 'Attach security profiles and turn on logging.', 'Drag the policy above broader policies, then check hit counts.'],
    tips: ['Use Policy Lookup (the button on the policy page) to ask FortiOS which policy a given packet would match.'],
    live: 'policy'
  },
  {
    id: 'fgt-nat', title: 'NAT: interface NAT, IP pools, VIPs, Central NAT', sum: 'NAT is a policy option by default; Central NAT moves it to its own table.',
    explain: [
      'In the default mode, <b>source NAT</b> is a setting on the firewall policy: <code>set nat enable</code> uses the outgoing interface IP, and an <b>IP pool</b> (overload, one-to-one, fixed port range or port block allocation) uses other public addresses.',
      '<b>Destination NAT</b> uses a <b>Virtual IP (VIP)</b> object. You reference the VIP as the destination address in an inbound policy. A VIP with port forwarding maps one external port to an internal port.',
      'With <b>Central NAT</b> enabled, source NAT is defined in a separate Central SNAT table and DNAT/VIPs apply without being referenced in the policy. Policies then use the real (mapped) destination address.',
      'FortiOS applies DNAT before the route and policy lookup and SNAT after the policy, so <code>diagnose debug flow</code> shows the translations in that order.'
    ],
    code: { label: 'Publish a web server with a VIP and an inbound policy', text: 'config firewall vip\n    edit "WEB_VIP"\n        set extip 203.0.113.10\n        set mappedip "172.16.10.10"\n        set extintf "port1"\n        set portforward enable\n        set extport 443\n        set mappedport 443\n    next\nend\nconfig firewall policy\n    edit 0\n        set name "Inbound-Web"\n        set srcintf "port1"\n        set dstintf "port3"\n        set srcaddr "all"\n        set dstaddr "WEB_VIP"\n        set action accept\n        set schedule "always"\n        set service "HTTPS"\n        set ips-sensor "default"\n        set utm-status enable\n        set logtraffic all\n    next\nend' },
    anim: {
      nodes: [['cli', 45, 115, 'Internet user', 'net'], ['fw', 180, 115, 'FortiGate\n203.0.113.10', 'fw'], ['vip', 180, 35, 'VIP WEB_VIP', 'db'], ['pol', 180, 200, 'Policy\nInbound-Web', 'rule'], ['srv', 315, 115, 'DMZ web\n172.16.10.10', 'srv']],
      edges: [['cli', 'fw'], ['fw', 'srv'], ['vip', 'fw'], ['pol', 'fw']],
      steps: [
        { t: 'A client connects to 203.0.113.10:443 on port1.', hi: ['cli'], flow: [['cli', 'fw', 'ok']] },
        { t: 'The VIP matches first: destination becomes 172.16.10.10:443 (DNAT happens before routing).', hi: ['vip'], flow: [['vip', 'fw', 'ok']], badge: { fw: 'dst > 172.16.10.10' } },
        { t: 'The route lookup sends it to port3 (DMZ). The policy port1 > port3 with dstaddr WEB_VIP allows it, with IPS.', hi: ['pol'], flow: [['pol', 'fw', 'ok']] },
        { t: 'The packet reaches the server. Replies are translated back automatically using the session.', hi: ['srv'], flow: [['fw', 'srv', 'ok'], ['srv', 'fw', 'ret'], ['fw', 'cli', 'ret']] }
      ]
    },
    cmds: [
      ['show firewall vip WEB_VIP', 'Show the VIP mapping.', 'config firewall vip\n    edit "WEB_VIP"\n        set uuid 6a1f0c2e-5d1b-51ef-0000-0000000000b1\n        set extip 203.0.113.10\n        set mappedip "172.16.10.10"\n        set extintf "port1"\n        set portforward enable\n        set extport 443\n        set mappedport 443\n    next\nend'],
      ['show firewall ippool', 'Show IP pools used for source NAT.', 'config firewall ippool\n    edit "PUBLIC_POOL"\n        set startip 203.0.113.20\n        set endip 203.0.113.21\n    next\nend'],
      ['show system settings', 'Check central-nat (enable or disable) and other VDOM settings.', 'config system settings\n    set central-nat disable\n    set gui-multiple-interface-policy enable\nend']
    ],
    gui: [['Policy & Objects > Virtual IPs', 'DNAT / port forwarding'], ['Policy & Objects > IP Pools', 'SNAT pools'], ['System > Settings > Central SNAT', 'Switch to Central NAT (per VDOM)'], ['Policy & Objects > Central SNAT', 'Central SNAT table (when enabled)']],
    how: ['Create a VIP with external IP, mapped IP and optional port forward.', 'Create an inbound policy with the VIP as destination address.', 'Add IPS and logging to the inbound policy.', 'Test from outside and check the session with diagnose sys session list.'],
    tips: ['Hairpin access (inside users using the public IP) needs a policy from the LAN interface to the server interface with the VIP as destination.'],
    live: 'nat'
  },
  {
    id: 'fgt-profiles', title: 'Security profiles & SSL inspection', sum: 'AV, Web Filter, Application Control, IPS, DNS Filter, attached per policy.',
    explain: [
      '<b>Security profiles</b> are attached to policies. The main ones are <b>Antivirus</b>, <b>Web Filter</b> (FortiGuard categories, URL lists), <b>DNS Filter</b>, <b>Application Control</b>, <b>Intrusion Prevention</b> (IPS sensors), <b>File Filter</b> and <b>Data Leak Prevention</b>.',
      'The <b>SSL/SSH inspection</b> profile decides how much of TLS the FortiGate can see. The built-in <code>certificate-inspection</code> profile reads SNI and certificates only. <code>deep-inspection</code> decrypts and re-signs using the Fortinet_CA_SSL certificate (replace it with your own CA in production).',
      'Signatures come from <b>FortiGuard</b> subscriptions, updated automatically. Check versions with <code>diagnose autoupdate versions</code>.'
    ],
    anim: {
      nodes: [['pc', 40, 115, 'User', 'user'], ['ssl', 140, 115, 'SSL deep\ninspection', 'lock'], ['ips', 240, 40, 'IPS', 'eng'], ['av', 240, 115, 'Antivirus', 'eng'], ['wf', 240, 190, 'Web Filter', 'eng'], ['net', 325, 115, 'Site', 'net']],
      edges: [['pc', 'ssl'], ['ssl', 'ips'], ['ssl', 'av'], ['ssl', 'wf'], ['av', 'net']],
      steps: [
        { t: 'HTTPS from the user hits a policy with deep inspection.', hi: ['pc'], flow: [['pc', 'ssl', 'enc']] },
        { t: 'The FortiGate decrypts, so the profiles see plain HTTP.', hi: ['ssl'], badge: { ssl: 'decrypted' } },
        { t: 'Web Filter checks the FortiGuard category of the URL.', hi: ['wf'], flow: [['ssl', 'wf', 'ok']], badge: { wf: 'Information Technology' } },
        { t: 'IPS checks for exploit signatures; Antivirus scans downloads.', hi: ['ips', 'av'], flow: [['ssl', 'ips', 'ok'], ['ssl', 'av', 'ok']] },
        { t: 'A download matches a virus signature: blocked, with a replacement message.', hi: ['av'], flow: [['av', 'net', 'deny']], badge: { av: 'EICAR blocked' } }
      ]
    },
    cmds: [
      ['diagnose autoupdate versions', 'FortiGuard engine and signature versions and contract dates.', 'AV Engine\n---------\nVersion: 7.000xx\nContract Expiry Date: Mon Nov 01 2027\nLast Updated using scheduled update on Tue Nov 24 20:11:02 2026\nLast Update Attempt: Tue Nov 24 20:11:02 2026\nResult: No Updates\n\nIPS Attack Engine\n---------\nVersion: 7.00xxx\nContract Expiry Date: Mon Nov 01 2027\nLast Updated using scheduled update on Tue Nov 24 20:11:02 2026\nResult: No Updates'],
      ['execute update-now', 'Ask FortiGuard for updates now.', ''],
      ['show firewall ssl-ssh-profile deep-inspection', 'Show the deep inspection profile settings.', 'config firewall ssl-ssh-profile\n    edit "deep-inspection"\n        set comment "Read-only deep inspection profile."\n        config https\n            set ports 443\n            set status deep-inspection\n        end\n        set server-cert-mode re-sign\n        set caname "Fortinet_CA_SSL"\n    next\nend']
    ],
    gui: [['Security Profiles > AntiVirus', 'AV profiles'], ['Security Profiles > Web Filter', 'Categories and URL filters'], ['Security Profiles > Application Control', 'App categories and overrides'], ['Security Profiles > Intrusion Prevention', 'IPS sensors'], ['Security Profiles > SSL/SSH Inspection', 'Certificate or deep inspection'], ['System > FortiGuard', 'Licenses and update status']],
    how: ['Clone the default profiles rather than editing read-only ones.', 'Start with Application Control and Web Filter in monitor mode.', 'Import your own CA and create a deep inspection profile with exemptions.', 'Attach profiles to policies, then review Security Events logs.'],
    warn: ['Deep inspection without trusted CA deployment causes certificate warnings for every user.'],
    live: 'flow'
  },
  {
    id: 'fgt-vpn', title: 'IPsec site-to-site VPN', sum: 'Route-based phase1-interface and phase2-interface, plus routes and policies.',
    explain: [
      'FortiGate IPsec tunnels are normally <b>route-based</b>: <code>phase1-interface</code> creates a tunnel interface named after the tunnel. <b>Phase 2</b> (<code>phase2-interface</code>) defines the subnets (selectors). You then add a <b>static route</b> to the remote subnet over the tunnel interface and <b>policies</b> in both directions.',
      'The VPN wizard (VPN > IPsec Wizard) creates all of these objects for you, including address groups and a blackhole route so traffic does not leak to the internet while the tunnel is down.',
      'For remote access, Fortinet recommends IPsec (dial-up) or ZTNA with FortiClient. Recent FortiOS releases are removing SSL VPN tunnel mode, so check the release notes for your version before designing new SSL VPN deployments.'
    ],
    code: { label: 'HQ side of a route-based IKEv2 tunnel', text: 'config vpn ipsec phase1-interface\n    edit "to-branch"\n        set interface "port1"\n        set ike-version 2\n        set peertype any\n        set net-device disable\n        set proposal aes256-sha256\n        set dhgrp 14\n        set remote-gw 198.51.100.2\n        set psksecret <long-random-key>\n    next\nend\nconfig vpn ipsec phase2-interface\n    edit "to-branch"\n        set phase1name "to-branch"\n        set proposal aes256-sha256\n        set dhgrp 14\n        set src-subnet 10.0.0.0 255.255.0.0\n        set dst-subnet 10.50.0.0 255.255.255.0\n    next\nend\nconfig router static\n    edit 0\n        set dst 10.50.0.0 255.255.255.0\n        set device "to-branch"\n    next\nend' },
    anim: {
      nodes: [['hq', 55, 115, 'FGT-HQ', 'fw'], ['br', 305, 115, 'FGT-Branch', 'fw'], ['t', 180, 115, 'to-branch\ntunnel', 'lock'], ['hl', 55, 205, '10.0.0.0/16', 'user'], ['bl', 305, 205, '10.50.0.0/24', 'user']],
      edges: [['hq', 't'], ['t', 'br'], ['hl', 'hq'], ['bl', 'br']],
      steps: [
        { t: 'Phase 1 (IKEv2): proposal aes256-sha256, DH 14, PSK. The IKE SA comes up.', hi: ['hq', 'br'], flow: [['hq', 't', 'ok'], ['t', 'br', 'ok'], ['br', 't', 'ret'], ['t', 'hq', 'ret']] },
        { t: 'Phase 2: selectors 10.0.0.0/16 <> 10.50.0.0/24 are agreed, creating the IPsec SA.', hi: ['t'], badge: { t: 'selectors up' } },
        { t: 'A static route sends 10.50.0.0/24 to the to-branch interface; a policy allows LAN > to-branch.', hi: ['hl'], flow: [['hl', 'hq', 'ok']] },
        { t: 'Traffic is encrypted with ESP and decrypted at the branch.', flow: [['hq', 't', 'enc'], ['t', 'br', 'enc'], ['br', 'bl', 'ok']] }
      ]
    },
    cmds: [
      ['get vpn ipsec tunnel summary', 'One line per tunnel with selectors up and packet counts.', "'to-branch' 198.51.100.2:0  selectors(total,up): 1/1  rx(pkt,err): 1532/0  tx(pkt,err): 1610/0"],
      ['diagnose vpn ike gateway list name to-branch', 'IKE SA details: version, proposal, lifetime, DPD.', 'vd: root/0\nname: to-branch\nversion: 2\ninterface: port1 5\naddr: 203.0.113.5:500 -> 198.51.100.2:500\ncreated: 3612s ago\nIKE SA: created 1/1  established 1/1  time 20/20/20 ms\nIPsec SA: created 1/1  established 1/1  time 10/10/10 ms\n\n  id/spi: 12 6c2e3f0a1b2c3d4e/9a8b7c6d5e4f3a2b\n  direction: initiator\n  status: established 3612-3612s ago = 20ms\n  proposal: aes256-sha256\n  lifetime/rekey: 86400/82487\n  DPD sent/recv: 00000000/00000000'],
      ['diagnose vpn tunnel list name to-branch', 'IPsec SA details, SPIs, encryption and counters.', 'list ipsec tunnel by names in vd 0\n------------------------------------------------------\nname=to-branch ver=2 serial=1 203.0.113.5:0->198.51.100.2:0\nbound_if=5 lgwy=static/1 tun=intf mode=auto/1 encap=none/552 options[0228]=npu frag-rfc\nproxyid_num=1 child_num=0 refcnt=4 ilast=0 olast=0 ad=/0\nstat: rxp=1532 txp=1610 rxb=196096 txb=128800\ndpd: mode=on-demand on=1 idle=20000ms retry=3 count=0 seqno=0\nnatt: mode=none draft=0 interval=0 remote_port=0\nproxyid=to-branch proto=0 sa=1 ref=2 serial=1\n  src: 0:10.0.0.0/255.255.0.0:0\n  dst: 0:10.50.0.0/255.255.255.0:0\n  SA:  ref=6 options=10226 type=00 soft=0 mtu=1438 expire=42687/0B replaywin=2048\n       seqno=64b esn=0 replaywin_lastseq=000005fc itn=0 qat=0 hash_search_len=1\n  life: type=01 bytes=0/0 timeout=42898/43200\n  dec: spi=9a8b7c6d esp=aes key=32 ...\n  enc: spi=5e4f3a2b esp=aes key=32 ...'],
      ['diagnose debug application ike -1', 'Turn on full IKE debug output (then diagnose debug enable).', ''],
      ['diagnose debug enable', 'Start printing debug output to the console.', ''],
      ['diagnose debug disable', 'Stop debug output.', ''],
      ['diagnose debug reset', 'Reset all debug settings to defaults.', '']
    ],
    gui: [['VPN > IPsec Wizard', 'Guided site-to-site and remote access setup'], ['VPN > IPsec Tunnels', 'Edit phase 1 and phase 2'], ['Dashboard > Network > IPsec', 'Tunnel status, bring up or down'], ['Log & Report > System Events > VPN Events', 'IKE negotiation logs']],
    how: ['Agree parameters with the remote side.', 'Run the IPsec Wizard or create phase1-interface and phase2-interface.', 'Add a static route to the remote subnet via the tunnel interface.', 'Create policies LAN > tunnel and tunnel > LAN.', 'Bring the tunnel up with traffic and check get vpn ipsec tunnel summary.'],
    tips: ['If phase 1 fails, run diagnose debug application ike -1 with diagnose debug enable, then look for "no proposal chosen" or "authentication failed" lines.'],
    live: 'vpn'
  },
  {
    id: 'fgt-sdwan', title: 'SD-WAN', sum: 'Members, zones, performance SLAs and rules choose the best link per app.',
    explain: [
      'FortiGate <b>SD-WAN</b> groups WAN interfaces as <b>members</b> inside <b>SD-WAN zones</b> (virtual-wan-link is the default zone). Policies then reference the zone instead of individual interfaces.',
      '<b>Performance SLAs</b> (health checks) probe a server with ping, HTTP, DNS or other protocols and measure latency, jitter and packet loss against SLA targets.',
      '<b>SD-WAN rules</b> (services) match traffic by address, protocol, application or Internet Service and choose members by strategy: manual, best quality, lowest cost (SLA) or maximize bandwidth (SLA). Traffic that matches no rule uses the implicit rule (load balancing).'
    ],
    code: { label: 'Two members, a health check and a voice rule', text: 'config system sdwan\n    set status enable\n    config zone\n        edit "virtual-wan-link"\n        next\n    end\n    config members\n        edit 1\n            set interface "port1"\n            set gateway 203.0.113.1\n        next\n        edit 2\n            set interface "port4"\n            set gateway 192.0.2.1\n        next\n    end\n    config health-check\n        edit "probe"\n            set server "198.51.100.53"\n            set members 1 2\n            config sla\n                edit 1\n                    set latency-threshold 150\n                    set jitter-threshold 30\n                    set packetloss-threshold 1\n                next\n            end\n        next\n    end\n    config service\n        edit 1\n            set name "voice"\n            set mode sla\n            set dst "VOIP_SERVERS"\n            config sla\n                edit "probe"\n                    set id 1\n                next\n            end\n            set priority-members 1 2\n        next\n    end\nend' },
    anim: {
      nodes: [['lan', 45, 115, 'LAN', 'user'], ['fw', 165, 115, 'FortiGate\nSD-WAN', 'fw'], ['m1', 295, 55, 'member 1\nport1', 'net'], ['m2', 295, 175, 'member 2\nport4', 'net']],
      edges: [['lan', 'fw'], ['fw', 'm1'], ['fw', 'm2']],
      steps: [
        { t: 'The health check "probe" pings 198.51.100.53 through both members.', hi: ['fw'], flow: [['fw', 'm1', 'enc'], ['fw', 'm2', 'enc']] },
        { t: 'The voice rule (lowest cost SLA) prefers member 1 while it meets the SLA.', hi: ['m1'], flow: [['lan', 'fw', 'ok'], ['fw', 'm1', 'ok']], badge: { m1: '12 ms, 0% loss' } },
        { t: 'Member 1 loss goes above 1%: SLA failed.', hi: ['m1'], flow: [['fw', 'm1', 'deny']], badge: { m1: 'loss 4%' } },
        { t: 'New voice sessions move to member 2, which still meets the SLA.', hi: ['m2'], flow: [['lan', 'fw', 'ok'], ['fw', 'm2', 'ok']], badge: { m2: '31 ms, 0% loss' } }
      ]
    },
    cmds: [
      ['diagnose sys sdwan health-check', 'Live state, loss, latency and jitter for each health check and member.', 'Health Check(probe):\nSeq(1 port1): state(alive), packet-loss(0.000%) latency(12.410), jitter(0.820), mos(4.398), bandwidth-up(999985), bandwidth-dw(999993), bandwidth-bi(1999978) sla_map=0x1\nSeq(2 port4): state(alive), packet-loss(0.000%) latency(31.022), jitter(2.114), mos(4.381), bandwidth-up(49991), bandwidth-dw(99992), bandwidth-bi(149983) sla_map=0x1'],
      ['diagnose sys sdwan member', 'List members, gateways and weights.', 'Member(1): interface: port1, flags=0x0 , gateway: 203.0.113.1, priority: 1 1024, weight: 0\nMember(2): interface: port4, flags=0x0 , gateway: 192.0.2.1, priority: 1 1024, weight: 0'],
      ['diagnose sys sdwan service', 'Show each SD-WAN rule and the member order it is using now.', 'Service(1): Address Mode(IPV4) flags=0x200 use-shortcut-sla use-shortcut\n  Tie break: cfg\n  Gen(3), TOS(0x0/0x0), Protocol(0: 1->65535), Mode(sla), sla-compare-order\n  Members(2):\n    1: Seq_num(1 port1), alive, sla(0x1), gid(0), cfg_order(0), local cost(0), selected\n    2: Seq_num(2 port4), alive, sla(0x1), gid(0), cfg_order(1), local cost(0), selected\n  Dst address(1):\n        198.51.100.0-198.51.100.255']
    ],
    gui: [['Network > SD-WAN > SD-WAN Zones', 'Members and zones'], ['Network > SD-WAN > Performance SLAs', 'Health checks and SLA targets'], ['Network > SD-WAN > SD-WAN Rules', 'Steering rules']],
    how: ['Remove existing references to the WAN interfaces, then add them as SD-WAN members.', 'Create a performance SLA with realistic thresholds per application class.', 'Create rules for critical apps with lowest cost (SLA) or best quality.', 'Update policies to use the SD-WAN zone.', 'Watch diagnose sys sdwan health-check during a test failover.'],
    live: 'sdwan'
  },
  {
    id: 'fgt-ha', title: 'High availability (FGCP)', sum: 'Active-passive or active-active clusters with heartbeat, override and session pickup.',
    explain: [
      'The <b>FortiGate Clustering Protocol (FGCP)</b> forms a cluster of identical models and firmware. Modes are <b>a-p</b> (active-passive) and <b>a-a</b> (active-active, which load-balances security profile work).',
      'The primary is chosen by: connected monitored interfaces, then HA uptime, then <b>priority</b>, then serial number. With <code>set override enable</code>, priority is checked before uptime, so the preferred unit takes the primary role back after recovering.',
      'Heartbeat interfaces (<code>hbdev</code>) carry hellos and config sync. <code>session-pickup</code> syncs sessions so TCP connections survive failover. <code>monitor</code> lists interfaces whose failure triggers failover.'
    ],
    code: { label: 'Active-passive cluster member', text: 'config system ha\n    set group-name "FGT-HA"\n    set mode a-p\n    set password <ha-password>\n    set hbdev "port9" 50 "port10" 50\n    set session-pickup enable\n    set override disable\n    set priority 200\n    set monitor "port1" "port2"\nend' },
    anim: {
      nodes: [['sw', 180, 38, 'LAN switch', 'net'], ['a', 90, 125, 'FGT-HQ-A\nprimary', 'fw'], ['b', 270, 125, 'FGT-HQ-B\nsecondary', 'fw'], ['isp', 180, 205, 'ISP', 'net']],
      edges: [['sw', 'a'], ['sw', 'b'], ['a', 'b', 'port9/10 hb'], ['a', 'isp'], ['b', 'isp']],
      steps: [
        { t: 'FGT-HQ-A is primary (priority 200). Heartbeats and session sync flow over port9 and port10.', hi: ['a'], flow: [['sw', 'a', 'ok'], ['a', 'isp', 'ok'], ['a', 'b', 'enc']] },
        { t: 'Monitored interface port1 on FGT-HQ-A goes down.', hi: ['a'], flow: [['a', 'isp', 'deny']], badge: { a: 'port1 down' } },
        { t: 'FGT-HQ-B has more monitored interfaces up, so it becomes primary and sends gratuitous ARPs.', hi: ['b'], badge: { b: 'PRIMARY' } },
        { t: 'Picked-up sessions continue through FGT-HQ-B.', flow: [['sw', 'b', 'ok'], ['b', 'isp', 'ok']] },
        { t: 'With override disabled, FGT-HQ-A stays secondary after port1 recovers.', hi: ['a'], badge: { a: 'secondary' } }
      ]
    },
    cmds: [
      ['get system ha status', 'Cluster health, mode, members, sync state and why the primary was chosen.', 'HA Health Status: OK\nModel: FortiGate-100F\nMode: HA A-P\nGroup Name: FGT-HA\nGroup ID: 0\nDebug: 0\nCluster Uptime: 41 days 3:12:08\nCluster state change time: 2026-10-14 18:30:01\nPrimary selected using:\n    <2026/10/14 18:30:01> vcluster-1: FG100FTK00000001 is selected as the primary because it has the largest value of uptime.\nses_pickup: enable, ses_pickup_delay=disable\noverride: disable\nConfiguration Status:\n    FG100FTK00000001(updated 3 seconds ago): in-sync\n    FG100FTK00000002(updated 1 seconds ago): in-sync\nSystem Usage stats:\n    FG100FTK00000001(updated 3 seconds ago):\n        sessions=412, npu-sessions=388, average-cpu-user/nice/system/idle=2%/0%/1%/97%, memory=37%\nHBDEV stats:\n    FG100FTK00000001(updated 3 seconds ago):\n        port9: physical/1000auto, up, rx-bytes/packets/dropped/errors=812349011/2210345/0/0, tx=799384201/2198776/0/0\n        port10: physical/1000auto, up, rx-bytes/packets/dropped/errors=811230044/2209871/0/0, tx=798120375/2197650/0/0\nPrimary     : FGT-HQ-A        , FG100FTK00000001, HA cluster index = 0\nSecondary   : FGT-HQ-B        , FG100FTK00000002, HA cluster index = 1'],
      ['diagnose sys ha checksum cluster', 'Compare config checksums on all members (should match).', '================== FG100FTK00000001 =================\n\nis_manage_primary()=1, is_root_primary()=1\ndebugzone\nglobal: 4d 6b 21 0a 9c 3e 77 15 f2 08 c1 5a 6e 90 3b 2d\nroot: a8 13 c4 55 0e 92 6f 31 d7 4b 28 e0 19 af 63 7c\nall: 2f 9e 50 c7 84 1d 3a b6 e5 72 09 41 de 6c 18 95\n\n================== FG100FTK00000002 =================\n\nis_manage_primary()=0, is_root_primary()=0\ndebugzone\nglobal: 4d 6b 21 0a 9c 3e 77 15 f2 08 c1 5a 6e 90 3b 2d\nroot: a8 13 c4 55 0e 92 6f 31 d7 4b 28 e0 19 af 63 7c\nall: 2f 9e 50 c7 84 1d 3a b6 e5 72 09 41 de 6c 18 95'],
      ['execute ha manage 1 admin', 'Open a CLI session on the cluster member with index 1.', '']
    ],
    gui: [['System > HA', 'Mode, priority, heartbeat, monitored interfaces'], ['Dashboard > Status > HA Status widget', 'Members and sync state']],
    how: ['Use identical models and firmware with the same licenses.', 'Configure HA on the first unit, then on the second with a lower priority.', 'Connect two heartbeat links.', 'Wait for in-sync, then test failover by unplugging a monitored port.'],
    warn: ['Enabling override can cause an extra failover when the preferred unit recovers; plan it deliberately.'],
    live: 'ha'
  },
  {
    id: 'fgt-debug', title: 'Troubleshooting: debug flow & sniffer', sum: 'See exactly which route, policy and NAT a packet gets, and capture it.',
    explain: [
      '<b>diagnose debug flow</b> traces how FortiOS handles packets: session creation, route lookup, DNAT, policy match or deny, SNAT and offload. Always set a filter, a count and stop the trace afterwards.',
      '<b>diagnose sniffer packet</b> captures packets on an interface with a tcpdump-style filter. Verbosity 4 shows interface names and direction; the last option <code>l</code> prints local time stamps.',
      'Together they answer the three key questions: does the packet arrive, which policy handles it, and does it leave on the expected interface?'
    ],
    anim: {
      nodes: [['pkt', 40, 115, 'Packet in\nport2', 'user'], ['s1', 140, 40, 'Session\nlookup', 'eng'], ['s2', 245, 40, 'Route\nlookup', 'eng'], ['s3', 245, 190, 'Policy\ncheck', 'rule'], ['s4', 140, 190, 'SNAT', 'eng'], ['out', 320, 115, 'Out port1', 'net']],
      edges: [['pkt', 's1'], ['s1', 's2'], ['s2', 's3'], ['s3', 's4'], ['s4', 'out']],
      steps: [
        { t: 'trace: "received a packet (proto=6, 10.0.10.25:51544->198.51.100.20:443) from port2".', hi: ['pkt'], flow: [['pkt', 's1', 'ok']] },
        { t: '"allocate a new session": no existing session matched.', hi: ['s1'], badge: { s1: 'new session' } },
        { t: '"find a route: gw-203.0.113.1 via port1".', hi: ['s2'], flow: [['s1', 's2', 'ok']] },
        { t: '"Allowed by Policy-3: SNAT". (A drop would say "Denied by forward policy check (policy 0)").', hi: ['s3'], flow: [['s2', 's3', 'ok']] },
        { t: '"SNAT 10.0.10.25->203.0.113.5:61544", then the packet leaves port1.', hi: ['s4', 'out'], flow: [['s3', 's4', 'ok'], ['s4', 'out', 'ok']] }
      ]
    },
    cmds: [
      ['diagnose debug reset', 'Start clean.', ''],
      ['diagnose debug flow filter clear', 'Clear previous flow filters.', ''],
      ['diagnose debug flow filter addr 198.51.100.20', 'Trace only packets to or from this IP.', ''],
      ['diagnose debug flow show function-name enable', 'Include the function name in each trace line.', ''],
      ['diagnose debug console timestamp enable', 'Add time stamps to debug output.', ''],
      ['diagnose debug flow trace start 10', 'Trace the next 10 matching packets.', ''],
      ['diagnose debug enable', 'Print the trace to the console.', 'id=65308 trace_id=1 func=print_pkt_detail line=5939 msg="vd-root:0 received a packet(proto=6, 10.0.10.25:51544->198.51.100.20:443) tun_id=0.0.0.0 from port2. flag [S], seq 3519421290, ack 0, win 64240"\nid=65308 trace_id=1 func=init_ip_session_common line=6120 msg="allocate a new session-0004a1f2"\nid=65308 trace_id=1 func=iprope_dnat_check line=5480 msg="in-[port2], out-[]"\nid=65308 trace_id=1 func=vf_ip_route_input_common line=2612 msg="find a route: flag=04000000 gw-203.0.113.1 via port1"\nid=65308 trace_id=1 func=fw_forward_handler line=980 msg="Allowed by Policy-3: SNAT"\nid=65308 trace_id=1 func=__ip_session_run_tuple line=3517 msg="SNAT 10.0.10.25->203.0.113.5:61544"'],
      ['diagnose debug flow trace stop', 'Stop tracing.', ''],
      ["diagnose sniffer packet any 'host 198.51.100.20 and port 443' 4 10 l", 'Capture 10 packets on all interfaces, with interface names and local time.', "interfaces=[any]\nfilters=[host 198.51.100.20 and port 443]\n2026-11-24 21:42:10.112233 port2 in 10.0.10.25.51544 -> 198.51.100.20.443: syn 3519421290\n2026-11-24 21:42:10.112301 port1 out 203.0.113.5.61544 -> 198.51.100.20.443: syn 3519421290\n2026-11-24 21:42:10.131870 port1 in 198.51.100.20.443 -> 203.0.113.5.61544: syn 2291044417 ack 3519421291\n2026-11-24 21:42:10.131902 port2 out 198.51.100.20.443 -> 10.0.10.25.51544: syn 2291044417 ack 3519421291\n4 packets received by filter\n0 packets dropped by kernel"],
      ['get router info routing-table all', 'The active routing table.', 'Codes: K - kernel, C - connected, S - static, R - RIP, B - BGP\n       O - OSPF, IA - OSPF inter area\n       * - candidate default\n\nRouting table for VRF=0\nS*      0.0.0.0/0 [10/0] via 203.0.113.1, port1, [1/0]\nC       10.0.10.0/24 is directly connected, port2\nS       10.50.0.0/24 [10/0] via to-branch tunnel 198.51.100.2, [1/0]\nC       172.16.10.0/24 is directly connected, port3\nC       203.0.113.0/24 is directly connected, port1'],
      ['execute ping 198.51.100.20', 'Ping from the FortiGate.', 'PING 198.51.100.20 (198.51.100.20): 56 data bytes\n64 bytes from 198.51.100.20: icmp_seq=0 ttl=56 time=11.9 ms\n64 bytes from 198.51.100.20: icmp_seq=1 ttl=56 time=11.7 ms\n64 bytes from 198.51.100.20: icmp_seq=2 ttl=56 time=12.4 ms\n64 bytes from 198.51.100.20: icmp_seq=3 ttl=56 time=11.6 ms\n64 bytes from 198.51.100.20: icmp_seq=4 ttl=56 time=11.9 ms\n\n--- 198.51.100.20 ping statistics ---\n5 packets transmitted, 5 packets received, 0% packet loss\nround-trip min/avg/max = 11.6/11.9/12.4 ms'],
      ['execute ping-options source 10.0.10.1', 'Use a LAN IP as the ping source (to test VPN routes).', '']
    ],
    gui: [['Network > Diagnostics > Packet Capture', 'Capture in the GUI and download a pcap (7.4+ location)'], ['Network > Diagnostics > Debug Flow', 'Run debug flow from the GUI (7.4+)'], ['Log & Report > Forward Traffic', 'Allowed and denied traffic logs']],
    how: ['Reproduce the problem with a known source and destination.', 'Run the sniffer: does the packet arrive, and does it leave?', 'If it arrives but does not leave, run debug flow to see the route, policy and NAT decision.', 'Fix, then stop all debugs with diagnose debug disable and diagnose debug reset.'],
    warn: ['Debugs on a busy production box can raise CPU. Always filter and limit the count.'],
    live: 'flow'
  }
  ]
});

FB.add('fgt', [
  {
    id: 'fgt-intf', title: 'Interfaces, zones, VLANs, DHCP & DNS', sum: 'Physical, VLAN, aggregate and zone interfaces, plus the services FortiGate offers on them.',
    explain: [
      'Every policy matches a <b>source and destination interface</b> (or zone). Interface types include physical, <b>VLAN</b> (802.1Q sub-interface), <b>aggregate</b> (LACP), <b>redundant</b>, loopback, software switch and <b>zone</b> (a named group of interfaces that share policies).',
      'Each interface has an <b>addressing mode</b> (manual, DHCP, PPPoE), a role (LAN, WAN, DMZ, undefined) and <b>administrative access</b> flags such as https, ssh, ping and fgfm. Only enable management services on trusted interfaces.',
      'FortiGate can act as a <b>DHCP server</b> and <b>DNS server/forwarder</b> per interface. Operation mode can be <b>NAT/route</b> (default) or <b>transparent</b> (layer-2 bridge, set per VDOM).'
    ],
    terms: [['Zone', 'Group of interfaces used as one source or destination in policy.'], ['Software switch', 'Several ports share one subnet in software.'], ['allowaccess', 'Which management services answer on an interface.'], ['Role', 'Hint that adjusts GUI options (LAN, WAN, DMZ).']],
    code: { label: 'VLAN interface, zone and DHCP server', text: 'config system interface\n    edit "vlan20"\n        set vdom "root"\n        set interface "port2"\n        set vlanid 20\n        set ip 10.20.0.1 255.255.255.0\n        set allowaccess ping\n        set role lan\n    next\nend\nconfig system zone\n    edit "INSIDE"\n        set interface "vlan20" "port3"\n    next\nend\nconfig system dhcp server\n    edit 0\n        set interface "vlan20"\n        set default-gateway 10.20.0.1\n        set dns-server1 10.20.0.1\n        config ip-range\n            edit 1\n                set start-ip 10.20.0.100\n                set end-ip 10.20.0.200\n            next\n        end\n        set netmask 255.255.255.0\n    next\nend' },
    anim: {
      nodes: [['gui', 60, 30, 'Web GUI\nadmin', 'user'], ['fw', 180, 115, 'FGT-HQ', 'fw'], ['p2', 180, 30, 'port2\ntrunk', 'net'], ['vl', 300, 60, 'vlan20\n10.20.0.1/24', 'net'], ['dh', 300, 170, 'DHCP server\n.100-.200', 'eng'], ['pc', 60, 190, 'PC\nVLAN 20', 'user']],
      edges: [['gui', 'fw'], ['p2', 'fw'], ['fw', 'vl'], ['vl', 'dh'], ['pc', 'fw']],
      steps: [
        { t: 'GUI: Network > Interfaces > Create New > Interface. Name vlan20, Type VLAN, Interface port2, VLAN ID 20.', hi: ['gui', 'fw'], flow: [['gui', 'fw', 'ok']] },
        { t: 'Set Role LAN, Addressing mode Manual, IP/Netmask 10.20.0.1/24. Administrative Access: tick PING only.', hi: ['vl'], badge: { vl: 'allowaccess ping' } },
        { t: 'Turn on DHCP Server in the same form: Address range 10.20.0.100-10.20.0.200, DNS same as interface IP. Click OK.', hi: ['dh'], flow: [['vl', 'dh', 'ok']], badge: { dh: 'enabled' } },
        { t: 'The PC tagged VLAN 20 sends DHCP Discover on port2; FortiGate answers with Offer 10.20.0.100.', hi: ['pc', 'dh'], flow: [['pc', 'fw', 'ok'], ['fw', 'vl', 'ok'], ['vl', 'dh', 'ok'], ['dh', 'vl', 'ret'], ['vl', 'fw', 'ret'], ['fw', 'pc', 'ret']], badge: { pc: '10.20.0.100' } },
        { t: 'Check: Dashboard > Network > DHCP shows the lease. Next, create a firewall policy from vlan20 to WAN.', hi: ['gui'], badge: { gui: 'lease visible' } }
      ]
    },
    cmds: [
      ['get system interface physical', 'Link state, speed and IP of physical ports.', ''],
      ['show system interface', 'Interface configuration in CLI form.', ''],
      ['get system arp', 'ARP table.', 'Address           Age(min)   Hardware Addr      Interface\n10.20.0.55        2          00:11:22:33:44:55  vlan20'],
      ['execute dhcp lease-list', 'Current DHCP leases.', ''],
      ['diagnose netlink interface list port1', 'Counters and state for one interface.', '']
    ],
    gui: [['Network > Interfaces', 'Create VLAN, aggregate, zone interfaces'], ['Network > DHCP', 'DHCP server and leases (per interface)'], ['Network > DNS', 'DNS servers and DNS service on interfaces'], ['System > Settings', 'Operation mode and VDOM options']],
    how: ['Plan subnets and VLAN IDs.', 'Create the VLAN or aggregate interface with IP and allowaccess.', 'Optionally group interfaces in a zone.', 'Enable the DHCP server if clients need it.', 'Create policies using the interface or zone.'],
    warn: ['Do not enable http, telnet or ssh on WAN interfaces. Use trusted hosts on admin accounts if remote management is required.'],
    live: 'fgt_intf'
  },
  {
    id: 'fgt-routing', title: 'Routing: static, policy routes, OSPF & BGP', sum: 'Route lookup decides the egress interface before policy and NAT.',
    explain: [
      'FortiOS picks routes by <b>longest prefix</b>, then lowest <b>administrative distance</b>, then <b>priority</b>. Static routes default to distance 10; OSPF is 110, BGP 20 (eBGP) or 200 (iBGP).',
      '<b>Policy routes</b> (and SD-WAN rules) can override the routing table based on source, destination, protocol or app. <b>Reverse path forwarding (RPF)</b> drops traffic that arrives on an interface the routing table would not use to reach the source.',
      'Dynamic routing (<b>OSPF</b>, <b>BGP</b>, RIP) is configured under <code>config router</code>. Routes over IPsec tunnels use the tunnel interface as the device.'
    ],
    terms: [['AD', 'Administrative distance: trust level of a route source.'], ['Priority', 'Tie-break between routes with equal distance.'], ['RPF', 'Reverse path check that drops spoofed sources.'], ['Blackhole route', 'Discard route to avoid leaking traffic.']],
    code: { label: 'Default route, OSPF and BGP', text: 'config router static\n    edit 1\n        set gateway 203.0.113.1\n        set device "port1"\n    next\nend\nconfig router ospf\n    set router-id 1.1.1.1\n    config area\n        edit 0.0.0.0\n        next\n    end\n    config network\n        edit 1\n            set prefix 10.0.0.0 255.255.0.0\n        next\n    end\nend\nconfig router bgp\n    set as 65001\n    set router-id 1.1.1.1\n    config neighbor\n        edit "203.0.113.1"\n            set remote-as 65000\n        next\n    end\nend' },
    anim: {
      nodes: [['gui', 60, 30, 'Web GUI', 'user'], ['fw', 180, 115, 'FGT-HQ', 'fw'], ['isp', 315, 40, 'ISP 203.0.113.1\n0.0.0.0/0', 'cloud'], ['vpn', 315, 115, 'to-branch\n10.50.0.0/24', 'lock'], ['ospf', 315, 190, 'OSPF peer\n10.0.0.2', 'net'], ['pc', 60, 190, 'LAN host', 'user']],
      edges: [['gui', 'fw'], ['pc', 'fw'], ['fw', 'isp'], ['fw', 'vpn'], ['fw', 'ospf']],
      steps: [
        { t: 'GUI: Network > Static Routes > Create New. Destination 0.0.0.0/0, Gateway 203.0.113.1, Interface port1, distance 10.', hi: ['gui', 'isp'], flow: [['gui', 'fw', 'ok']], badge: { isp: 'S* AD 10' } },
        { t: 'Add another static route: Destination 10.50.0.0/24, Interface to-branch (the IPsec tunnel).', hi: ['vpn'], badge: { vpn: 'S AD 10' } },
        { t: 'Network > OSPF: Router ID 1.1.1.1, area 0.0.0.0, network 10.0.0.0/16. The neighbour also advertises 10.50.0.0/24 (AD 110).', hi: ['ospf'], flow: [['ospf', 'fw', 'ret']], badge: { ospf: 'O AD 110' } },
        { t: 'A host sends to 10.50.0.25. Both /24 routes match: the static one wins by lower distance (10 < 110).', hi: ['pc', 'vpn'], flow: [['pc', 'fw', 'ok'], ['fw', 'vpn', 'enc']] },
        { t: 'Traffic to 198.51.100.20 only matches 0.0.0.0/0 and goes to the ISP. Verify in Dashboard > Network > Routing.', hi: ['isp'], flow: [['pc', 'fw', 'ok'], ['fw', 'isp', 'ok']] }
      ]
    },
    cmds: [
      ['get router info routing-table all', 'Full routing table with codes.', 'S*      0.0.0.0/0 [10/0] via 203.0.113.1, port1\nC       10.0.0.0/16 is directly connected, port2'],
      ['get router info routing-table details 198.51.100.20', 'Which route matches one destination.', ''],
      ['get router info ospf neighbor', 'OSPF adjacencies.', ''],
      ['get router info bgp summary', 'BGP neighbors and prefix counts.', ''],
      ['diagnose firewall proute list', 'Policy routes in use.', '']
    ],
    gui: [['Network > Static Routes', 'Static routes'], ['Network > Policy Routes', 'Policy-based routing'], ['Network > OSPF / BGP / RIP', 'Dynamic routing'], ['Dashboard > Network > Routing', 'Routing table widget']],
    how: ['Add a default route to the ISP.', 'Add static or dynamic routes to internal and VPN subnets.', 'Check the result with get router info routing-table all.', 'If asymmetric, look at RPF drops in debug flow.'],
    warn: ['Routing changes apply at once. Test with a second admin session or a CLI revert plan.'],
    live: 'fgt_routing'
  },
  {
    id: 'fgt-auth', title: 'Users, authentication & FSSO', sum: 'Local, LDAP, RADIUS, SAML and Fortinet SSO identities in policy.',
    explain: [
      'Policies can match <b>users and groups</b> in addition to addresses. Identity sources include local users, <b>LDAP</b> (Active Directory), <b>RADIUS</b>, <b>TACACS+</b>, <b>SAML</b> and <b>FSSO</b> (Fortinet Single Sign-On, which learns logons from AD domain controllers).',
      'For web traffic a <b>captive portal</b> or transparent authentication can prompt users; FSSO avoids prompts by mapping IP to user from domain controller events.',
      'Admin accounts use <b>admin profiles</b> for least privilege and should have <b>trusted hosts</b> and MFA (FortiToken or RADIUS).'
    ],
    terms: [['FSSO', 'Maps IPs to AD users from logon events.'], ['User group', 'Collection of users or remote groups used in policy.'], ['Admin profile', 'Permission set for administrators.'], ['Trusted hosts', 'Source IPs allowed to log in as an admin.']],
    code: { label: 'LDAP server and user group', text: 'config user ldap\n    edit "AD"\n        set server "10.0.0.10"\n        set cnid "sAMAccountName"\n        set dn "dc=example,dc=com"\n        set type regular\n        set username "cn=svc-fgt,ou=svc,dc=example,dc=com"\n        set password <password>\n    next\nend\nconfig user group\n    edit "VPN-Users"\n        set member "AD"\n    next\nend' },
    anim: {
      nodes: [['gui', 60, 30, 'Web GUI', 'user'], ['fw', 180, 115, 'FGT-HQ', 'fw'], ['ad', 315, 40, 'AD / LDAP\n10.0.0.10', 'db'], ['fsso', 315, 190, 'FSSO\ncollector', 'eng'], ['u', 60, 190, 'alice\n10.0.10.25', 'user'], ['app', 315, 115, 'Apps\n10.0.20.0/24', 'srv']],
      edges: [['gui', 'fw'], ['fw', 'ad'], ['fsso', 'fw'], ['u', 'fw'], ['fw', 'app']],
      steps: [
        { t: 'GUI: User & Authentication > LDAP Servers > Create New. Server 10.0.0.10, Common Name sAMAccountName, Distinguished Name dc=example,dc=com, bind account. Click Test Connectivity.', hi: ['gui', 'ad'], flow: [['gui', 'fw', 'ok'], ['fw', 'ad', 'ok'], ['ad', 'fw', 'ret']], badge: { ad: 'Successful' } },
        { t: 'User & Authentication > User Groups > Create New: Staff, Type Firewall, Remote Groups: add AD group CN=Staff.', hi: ['fw'], badge: { fw: 'group Staff' } },
        { t: 'Optional SSO: Security Fabric > External Connectors > FSSO Agent on Windows AD. Logon events map IP to user without a prompt.', hi: ['fsso'], flow: [['fsso', 'fw', 'ok']], badge: { fsso: 'alice=10.0.10.25' } },
        { t: 'Policy & Objects > Firewall Policy: Source = LAN_net + user group Staff, Destination Apps, Service HTTPS.', hi: ['fw'], badge: { fw: 'policy: Staff' } },
        { t: 'alice connects; FortiGate knows her identity and the policy allows her. Check Dashboard > Users & Devices > Firewall Users.', hi: ['u', 'app'], flow: [['u', 'fw', 'ok'], ['fw', 'app', 'ok']] }
      ]
    },
    cmds: [
      ['diagnose test authserver ldap AD user1 password', 'Test LDAP authentication.', ''],
      ['diagnose firewall auth list', 'Currently authenticated firewall users.', ''],
      ['diagnose debug authd fsso list', 'FSSO logons known to the FortiGate.', ''],
      ['show user group', 'Configured groups.', '']
    ],
    gui: [['User & Authentication > User Definition', 'Local users and wizard'], ['User & Authentication > LDAP Servers / RADIUS Servers', 'Remote servers'], ['User & Authentication > User Groups', 'Groups for policy'], ['Security Fabric > External Connectors', 'FSSO agent connectors']],
    how: ['Add the LDAP/RADIUS server and test it.', 'Create a user group referencing it.', 'Use the group as a source in a policy.', 'Check logons with diagnose firewall auth list.'],
    tips: ['Use a dedicated read-only service account for LDAP and prefer LDAPS.'],
    live: 'fgt_auth'
  },
  {
    id: 'fgt-remote', title: 'Remote access: dial-up IPsec & ZTNA', sum: 'FortiClient VPN and zero-trust access for roaming users.',
    explain: [
      '<b>Dial-up IPsec</b> uses a phase 1 with <code>type dynamic</code>, an address pool, and users authenticated through XAuth or EAP against a user group. FortiClient is the usual client.',
      '<b>ZTNA</b> uses an access proxy VIP, tags from FortiClient EMS (device posture) and per-application rules, so users reach only the apps they are entitled to.',
      '<b>SSL VPN</b> was widely used for remote access, but newer FortiOS releases are removing tunnel mode. Check release notes and plan migration to IPsec or ZTNA.'
    ],
    terms: [['Dial-up', 'Phase 1 with a dynamic remote gateway.'], ['XAuth / EAP', 'User authentication inside IKE.'], ['ZTNA tag', 'Posture label from EMS used in policy.'], ['Access proxy', 'ZTNA front end VIP.']],
    code: { label: 'Dial-up IPsec (IKEv2, EAP)', text: 'config vpn ipsec phase1-interface\n    edit "dialup"\n        set type dynamic\n        set interface "port1"\n        set ike-version 2\n        set peertype any\n        set eap enable\n        set eap-identity send-request\n        set authusrgrp "VPN-Users"\n        set ipv4-start-ip 10.99.0.10\n        set ipv4-end-ip 10.99.0.200\n        set ipv4-netmask 255.255.255.0\n        set psksecret <key>\n    next\nend' },
    anim: {
      nodes: [['gui', 60, 30, 'Web GUI', 'user'], ['fc', 60, 190, 'FortiClient\nroaming user', 'user'], ['fw', 180, 115, 'FGT-HQ\nport1', 'fw'], ['ems', 315, 40, 'EMS\nposture tags', 'eng'], ['app', 315, 190, 'Internal app\n10.0.20.10', 'srv'], ['net', 180, 205, 'Internet', 'cloud']],
      edges: [['gui', 'fw'], ['fc', 'net'], ['net', 'fw'], ['ems', 'fw'], ['fw', 'app']],
      steps: [
        { t: 'GUI: VPN > IPsec Wizard > Remote Access, Remote device type FortiClient. Incoming interface port1, Authentication Pre-shared key, User group VPN-Users.', hi: ['gui', 'fw'], flow: [['gui', 'fw', 'ok']] },
        { t: 'Next: Local interface port2, Local address 10.0.20.0/24, Client address range 10.99.0.10-10.99.0.200. The wizard creates the tunnel, address pool and policy.', hi: ['fw'], badge: { fw: 'dialup ready' } },
        { t: 'For ZTNA instead: Security Fabric > Fabric Connectors > FortiClient EMS, then Policy & Objects > ZTNA > ZTNA Server and ZTNA rules using EMS tags.', hi: ['ems'], flow: [['ems', 'fw', 'ok']], badge: { ems: 'Managed-Compliant' } },
        { t: 'The user connects from FortiClient over the internet: IKE, XAuth/EAP with the VPN-Users group, MFA token.', hi: ['fc'], flow: [['fc', 'net', 'enc'], ['net', 'fw', 'enc']], badge: { fc: '10.99.0.10' } },
        { t: 'Traffic reaches the internal app through the tunnel. Monitor in Dashboard > Network > IPsec.', hi: ['app'], flow: [['fc', 'net', 'enc'], ['net', 'fw', 'enc'], ['fw', 'app', 'ok']] }
      ]
    },
    cmds: [
      ['get vpn ipsec tunnel summary', 'Dial-up tunnels appear per connected client.', ''],
      ['diagnose vpn ike gateway list', 'IKE SAs for all clients.', ''],
      ['diagnose debug application ike -1', 'IKE debug while a client connects.', '']
    ],
    gui: [['VPN > IPsec Wizard', 'Remote access template'], ['Policy & Objects > ZTNA', 'Access proxy and rules'], ['Dashboard > Network > IPsec', 'Connected clients']],
    how: ['Create the user group and authentication source.', 'Build the dial-up tunnel with the wizard.', 'Add a policy from the tunnel to internal networks, with the group as source.', 'Connect with FortiClient and verify.'],
    warn: ['Keep FortiOS patched. Remote access portals are a frequent target.'],
    live: 'fgt_remote'
  },
  {
    id: 'fgt-shaping', title: 'Traffic shaping, DoS policy & virtual patching', sum: 'Protect and prioritise: shapers, DoS anomaly limits and IPS.',
    explain: [
      '<b>Traffic shapers</b> limit or guarantee bandwidth. A <b>shared shaper</b> applies per policy or across all policies; a <b>per-IP shaper</b> limits each source. A <b>shaping policy</b> picks shapers by app, service or user.',
      '<b>DoS policies</b> (IPv4/IPv6) match before normal policy and rate-limit anomalies such as TCP SYN floods, UDP floods and port scans. Start in monitor, then block.',
      '<b>Local-in policies</b> control traffic that targets the FortiGate itself (management, VPN, BGP).'
    ],
    terms: [['Shared shaper', 'Bandwidth cap shared by matching sessions.'], ['Per-IP shaper', 'Cap applied per source IP.'], ['DoS policy', 'Anomaly thresholds checked early.'], ['Local-in policy', 'Policy for traffic to the box itself.']],
    code: { label: 'DoS policy for SYN flood', text: 'config firewall DoS-policy\n    edit 1\n        set interface "port1"\n        set srcaddr "all"\n        set dstaddr "all"\n        set service "ALL"\n        config anomaly\n            edit "tcp_syn_flood"\n                set status enable\n                set log enable\n                set action block\n                set threshold 2000\n            next\n        end\n    next\nend' },
    anim: {
      nodes: [['gui', 60, 30, 'Web GUI', 'user'], ['atk', 60, 120, 'Attacker\nSYN flood', 'bad'], ['u', 60, 200, 'LAN users', 'user'], ['fw', 190, 120, 'FGT-HQ\nDoS + shaper', 'fw'], ['srv', 315, 60, 'Web server', 'srv'], ['wan', 315, 190, 'Internet\n100 Mbps', 'cloud']],
      edges: [['gui', 'fw'], ['atk', 'fw'], ['u', 'fw'], ['fw', 'srv'], ['fw', 'wan']],
      steps: [
        { t: 'GUI: Policy & Objects > Traffic Shapers > Create New. Type Shared, Max bandwidth 20 Mbps, Priority Low.', hi: ['gui', 'fw'], flow: [['gui', 'fw', 'ok']], badge: { fw: 'shaper 20M' } },
        { t: 'Policy & Objects > Traffic Shaping Policy: match category Video/Audio, apply the shaper. Users streaming video share 20 Mbps.', hi: ['u', 'wan'], flow: [['u', 'fw', 'ok'], ['fw', 'wan', 'ok']], badge: { wan: 'video ≤ 20M' } },
        { t: 'Policy & Objects > IPv4 DoS Policy > Create New: incoming interface port1, tcp_syn_flood threshold 2000, action Monitor first.', hi: ['fw'], badge: { fw: 'DoS monitor' } },
        { t: 'A SYN flood of 9000/s arrives. After checking logs, set the action to Block: excess SYNs are dropped before the firewall policy.', hi: ['atk'], flow: [['atk', 'fw', 'deny']], badge: { atk: '9000/s blocked' } },
        { t: 'Legitimate clients still reach the web server. Check Log & Report > Security Events > Anomaly.', hi: ['srv'], flow: [['u', 'fw', 'ok'], ['fw', 'srv', 'ok']] }
      ]
    },
    cmds: [
      ['diagnose firewall shaper traffic-shaper list', 'Shared shaper usage.', ''],
      ['diagnose firewall shaper per-ip-shaper list', 'Per-IP shaper state.', ''],
      ['show firewall DoS-policy', 'DoS policies.', ''],
      ['show firewall local-in-policy', 'Policies to the FortiGate itself.', '']
    ],
    gui: [['Policy & Objects > Traffic Shapers', 'Shared and per-IP shapers'], ['Policy & Objects > Traffic Shaping Policy', 'Rules selecting shapers'], ['Policy & Objects > DoS Policy', 'Anomaly protection'], ['Policy & Objects > Local-In Policy', 'Protect the device']],
    how: ['Identify the problem traffic or threat.', 'Create a shaper or DoS policy in monitor/log mode.', 'Review logs, adjust thresholds.', 'Switch to block or enforce shaping.'],
    warn: ['Thresholds that are too low will block legitimate bursts. Baseline first.'],
    live: 'fgt_shaping'
  },
  {
    id: 'fgt-log', title: 'Logging, FortiAnalyzer & monitoring', sum: 'Where logs go, how to read them, and how to alert.',
    explain: [
      'FortiGate logs <b>traffic</b>, <b>event</b> (system, VPN, user, HA) and <b>security</b> (AV, IPS, web, app) events. Destinations: local disk (models with storage), memory (short term), <b>FortiAnalyzer</b>, FortiCloud and syslog.',
      'Policies choose <code>logtraffic</code> <i>utm</i> or <i>all</i>. Logging every session is expensive; log all on key policies and utm elsewhere.',
      'Use <b>SNMP</b>, <b>automation stitches</b> (trigger + action, e.g. email on HA failover) and the dashboard for live monitoring.'
    ],
    terms: [['Traffic log', 'Per-session record.'], ['Event log', 'System, VPN, user and HA events.'], ['FortiAnalyzer', 'Central log and report server.'], ['Stitch', 'Automation: trigger plus action.']],
    code: { label: 'Send logs to FortiAnalyzer and syslog', text: 'config log fortianalyzer setting\n    set status enable\n    set server 10.0.0.50\n    set upload-option realtime\nend\nconfig log syslogd setting\n    set status enable\n    set server 10.0.0.60\n    set port 514\nend' },
    anim: {
      nodes: [['gui', 60, 30, 'Web GUI', 'user'], ['u', 60, 190, 'LAN host', 'user'], ['fw', 180, 115, 'FGT-HQ', 'fw'], ['faz', 315, 40, 'FortiAnalyzer\n10.0.0.50', 'db'], ['sys', 315, 115, 'Syslog\n10.0.0.60', 'srv'], ['net', 315, 190, 'Internet', 'cloud']],
      edges: [['gui', 'fw'], ['u', 'fw'], ['fw', 'net'], ['fw', 'faz'], ['fw', 'sys']],
      steps: [
        { t: 'GUI: Security Fabric > Fabric Connectors > FortiAnalyzer Logging. Server 10.0.0.50, Upload option Real Time. Authorise the FortiGate on FortiAnalyzer.', hi: ['gui', 'faz'], flow: [['gui', 'fw', 'ok'], ['fw', 'faz', 'ok']], badge: { faz: 'Connected' } },
        { t: 'Log & Report > Log Settings: add Syslog 10.0.0.60, enable event logging categories you need.', hi: ['sys'], flow: [['fw', 'sys', 'ok']] },
        { t: 'In the firewall policy, set Log Allowed Traffic to All Sessions (or Security Events to save space).', hi: ['fw'], badge: { fw: 'logtraffic all' } },
        { t: 'A host browses the web; the session ends and a traffic log is sent to FortiAnalyzer and syslog.', hi: ['u', 'net'], flow: [['u', 'fw', 'ok'], ['fw', 'net', 'ok'], ['fw', 'faz', 'ok'], ['fw', 'sys', 'ok']] },
        { t: 'View it in Log & Report > Forward Traffic, filter by Policy ID or Source. Add an automation stitch in Security Fabric > Automation to email on HA failover.', hi: ['gui'], flow: [['fw', 'gui', 'ret']] }
      ]
    },
    cmds: [
      ['execute log filter category 0', 'Select traffic logs for execute log display.', ''],
      ['execute log display', 'Show filtered local logs.', ''],
      ['diagnose test application miglogd 6', 'Log daemon connection status.', ''],
      ['get log fortianalyzer setting', 'FortiAnalyzer settings.', '']
    ],
    gui: [['Log & Report > Forward Traffic', 'Allowed and denied sessions'], ['Log & Report > Events', 'System, VPN, user, HA events'], ['Log & Report > Log Settings', 'Destinations and retention'], ['Security Fabric > Automation', 'Stitches']],
    how: ['Enable logging on policies.', 'Point logs to FortiAnalyzer or syslog.', 'Filter Forward Traffic by source, policy ID or action.', 'Add automation stitches for critical events.'],
    tips: ['Include the policy ID in searches: a denied session logged against policy 0 hit the implicit deny.'],
    live: 'fgt_log'
  },
  {
    id: 'fgt-fabric', title: 'Security Fabric, FortiManager & FortiGuard', sum: 'Connect devices, centralise management and keep signatures current.',
    explain: [
      'The <b>Security Fabric</b> links a root FortiGate with downstream FortiGates and Fortinet products (FortiSwitch, FortiAP, FortiAnalyzer, EMS) for topology views, shared telemetry and automation.',
      '<b>FortiManager</b> manages many FortiGates with device and policy packages; <b>FortiGuard</b> provides AV, IPS, web filter and app signatures through scheduled updates and needs valid licences.',
      'Fabric connectors integrate third-party sources (cloud, SDN, Active Directory) to feed dynamic address objects.'
    ],
    terms: [['Root FortiGate', 'Top of the Fabric.'], ['FortiManager', 'Central management.'], ['FortiGuard', 'Signature and rating service.'], ['Dynamic address', 'Object populated by a connector.']],
    anim: {
      nodes: [['gui', 60, 30, 'Web GUI', 'user'], ['root', 180, 70, 'Root FGT-HQ', 'fw'], ['dn', 60, 190, 'Downstream\nFGT-Branch', 'fw'], ['sw', 180, 190, 'FortiSwitch\n/ FortiAP', 'net'], ['faz', 315, 190, 'FortiAnalyzer', 'db'], ['fg', 315, 40, 'FortiGuard\ncloud', 'cloud']],
      edges: [['gui', 'root'], ['dn', 'root'], ['sw', 'root'], ['faz', 'root'], ['root', 'fg']],
      steps: [
        { t: 'GUI: Security Fabric > Fabric Connectors > Security Fabric Setup. Role Serve as Fabric Root, FortiAnalyzer 10.0.0.50.', hi: ['gui', 'root', 'faz'], flow: [['gui', 'root', 'ok'], ['root', 'faz', 'ok']] },
        { t: 'On the root, enable Security Fabric Connection on the LAN interface so downstream devices can join.', hi: ['root'], badge: { root: 'fabric on' } },
        { t: 'Downstream FortiGate: Join Existing Fabric, upstream IP of the root. Approve it on the root (pending request).', hi: ['dn'], flow: [['dn', 'root', 'ok'], ['root', 'dn', 'ret']], badge: { dn: 'authorised' } },
        { t: 'FortiSwitch and FortiAP appear under WiFi & Switch Controller and in Security Fabric > Physical Topology.', hi: ['sw'], flow: [['sw', 'root', 'ok']] },
        { t: 'System > FortiGuard: check licences and click Update Licenses & Definitions Now to pull signatures.', hi: ['fg'], flow: [['root', 'fg', 'ok'], ['fg', 'root', 'ret']], badge: { fg: 'up to date' } }
      ]
    },
    cmds: [
      ['diagnose autoupdate versions', 'Installed signature and engine versions.', ''],
      ['execute update-now', 'Fetch FortiGuard updates now.', ''],
      ['diagnose debug rating', 'Web filter rating service status.', ''],
      ['get system central-management', 'FortiManager connection settings.', '']
    ],
    gui: [['Security Fabric > Fabric Connectors', 'Connect products and clouds'], ['Security Fabric > Physical/Logical Topology', 'Fabric map'], ['System > FortiGuard', 'Licences and update settings']],
    how: ['Set the root FortiGate and enable the Fabric on its interface.', 'Authorise downstream devices.', 'Verify FortiGuard licences and updates.', 'Optionally onboard to FortiManager.'],
    tips: ['If web filtering stops working, check licence status and FortiGuard reachability first.'],
    live: 'fgt_fabric'
  },
  {
    id: 'fgt-admin', title: 'Admin, backup, firmware upgrade & hardening', sum: 'Housekeeping that keeps a FortiGate recoverable and safe.',
    explain: [
      '<b>Back up</b> the configuration before any change (GUI user menu > Configuration > Backup, or <code>execute backup config</code>). Use <b>revisions</b> for quick rollback on supported models.',
      'Follow the <b>upgrade path</b> from Fortinet\'s upgrade tool; skipping required intermediate versions can lose configuration. In HA the cluster upgrades members in turn.',
      'Hardening basics: unique admin names with <b>MFA</b>, trusted hosts, change default ports, disable unused services, restrict <code>allowaccess</code> and keep firmware current.'
    ],
    terms: [['Upgrade path', 'Ordered list of versions to pass through.'], ['Revision', 'Saved configuration snapshot.'], ['Trusted host', 'Allowed admin source.'], ['Admin profile', 'Per-role permissions.']],
    code: { label: 'Admin account with trusted hosts', text: 'config system admin\n    edit "netops"\n        set accprofile "super_admin"\n        set trusthost1 10.0.0.0 255.255.255.0\n        set password <password>\n    next\nend\nconfig system global\n    set admin-sport 8443\n    set admintimeout 15\nend' },
    anim: {
      nodes: [['adm', 60, 40, 'Admin PC\n10.0.0.25', 'user'], ['atk', 60, 190, 'Internet\nscanner', 'bad'], ['fw', 180, 115, 'FGT-HQ\nhttps 8443', 'fw'], ['tftp', 315, 40, 'Backup\nserver', 'srv'], ['fg', 315, 190, 'Firmware\nimage', 'cloud']],
      edges: [['adm', 'fw'], ['atk', 'fw'], ['fw', 'tftp'], ['fg', 'fw']],
      steps: [
        { t: 'GUI: System > Administrators > Create New. Admin profile, Two-factor authentication FortiToken, Restrict login to trusted hosts 10.0.0.0/24.', hi: ['adm', 'fw'], flow: [['adm', 'fw', 'ok']], badge: { fw: 'trusted hosts' } },
        { t: 'System > Settings: HTTPS port 8443, Idle timeout 15 min. Network > Interfaces > port1: untick HTTPS, SSH, HTTP.', hi: ['fw'], badge: { fw: 'WAN: ping only' } },
        { t: 'A scanner on the internet tries to reach the login page on port1; no admin access is allowed there.', hi: ['atk'], flow: [['atk', 'fw', 'deny']] },
        { t: 'Before changes: user menu (top right) > Configuration > Backup. Save the file off the box.', hi: ['tftp'], flow: [['fw', 'tftp', 'ok']], badge: { tftp: 'config saved' } },
        { t: 'System > Firmware & Registration: follow the recommended upgrade path, upload or download the image, confirm and reboot.', hi: ['fg'], flow: [['fg', 'fw', 'ok']], badge: { fw: 'upgraded' } }
      ]
    },
    cmds: [
      ['show full-configuration', 'Entire configuration including defaults.', ''],
      ['execute backup config tftp backup.conf 10.0.0.5', 'Back up the config to TFTP.', ''],
      ['execute restore image tftp FGT.out 10.0.0.5', 'Upgrade firmware from TFTP.', ''],
      ['diagnose sys top', 'Top processes by CPU and memory.', ''],
      ['execute reboot', 'Reboot the unit.', '']
    ],
    gui: [['System > Firmware & Registration', 'Upgrade firmware'], ['System > Administrators', 'Accounts and profiles'], ['System > Settings', 'Ports, timeout, hostname'], ['User menu > Configuration > Backup', 'Config backup']],
    how: ['Back up the configuration.', 'Check the supported upgrade path.', 'Upgrade during a window; in HA verify the cluster afterwards.', 'Review admin accounts and exposed services.'],
    warn: ['Always back up before an upgrade. Downgrades can lose configuration.'],
    live: 'fgt_admin'
  }
]);

FB.tool('fgt', {
  get: 'Read-only view of status or settings.', show: 'Display configuration in CLI form.', diagnose: 'Diagnostic and debug commands (alias diag).', execute: 'Run an action now (ping, update, backup, reboot).',
  config: 'Enter a configuration table.', edit: 'Create or select an entry in the table (edit 0 picks the next free ID).', set: 'Change a setting.', next: 'Save this entry and stay in the table.', end: 'Save and leave the table.', move: 'Change the order of policies.',
  sys: 'System area.', session: 'Session table.', filter: 'Limit output to matching items.', list: 'List entries.', clear: 'Delete entries or reset a filter.', debug: 'Debug output controls.', flow: 'Packet flow tracing.', trace: 'Trace control.', start: 'Begin, with a packet count.', stop: 'End the trace.',
  sniffer: 'Packet capture.', packet: 'Capture packets.', any: 'All interfaces.', router: 'Routing area.', info: 'Runtime routing info.', 'routing-table': 'Show routes.', all: 'Everything.',
  vpn: 'VPN area.', ike: 'IKE (phase 1) area.', gateway: 'IKE gateways.', tunnel: 'IPsec tunnels.', ipsec: 'IPsec.', summary: 'Short form.', ha: 'High availability.', status: 'Current state.', checksum: 'Config checksums.', cluster: 'All cluster members.',
  sdwan: 'SD-WAN.', 'health-check': 'SLA probe results.', member: 'SD-WAN members.', service: 'SD-WAN rules.', performance: 'Load and usage.', autoupdate: 'FortiGuard updates.', versions: 'Signature and engine versions.',
  ping: 'ICMP echo test.', firewall: 'Firewall objects and policies.', policy: 'Firewall policies.', vip: 'Virtual IPs (DNAT).', address: 'Address objects.', ippool: 'SNAT pools.', 'ssl-ssh-profile': 'SSL inspection profiles.',
  enable: 'Turn on.', disable: 'Turn off.', reset: 'Restore defaults.', addr: 'Match an IP address.', dst: 'Destination.', 'function-name': 'Show function names in traces.', application: 'Per-daemon debug level.', iprope: 'Internal policy tables.', manage: 'Jump to a cluster member CLI.'
});
