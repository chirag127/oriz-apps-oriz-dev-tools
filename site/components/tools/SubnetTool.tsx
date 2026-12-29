'use client';

import { Alert } from '@chirag127/oriz-ui/alert';
import { Badge } from '@chirag127/oriz-ui/badge';
import { Input } from '@chirag127/oriz-ui/input';
import { Label } from '@chirag127/oriz-ui/label';
import { useMemo, useState } from 'react';
import { CopyButton } from '@/components/tools/ToolActions';
import { calculateSubnet, splitSubnet } from '@/lib/tools/net-time';

export default function SubnetTool() {
  const [cidr, setCidr] = useState('192.168.10.25/24');
  const [splitPrefix, setSplitPrefix] = useState(26);

  const result = useMemo(() => calculateSubnet(cidr), [cidr]);
  const children = useMemo(() => splitSubnet(cidr, splitPrefix, 32), [cidr, splitPrefix]);
  const prefix = result.info?.prefix ?? 24;
  const ipPart = cidr.split('/')[0] ?? '';

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-[1fr_16rem]">
        <div className="space-y-1">
          <Label htmlFor="subnet-cidr">IPv4 CIDR</Label>
          <Input
            id="subnet-cidr"
            value={cidr}
            onChange={(e) => setCidr(e.target.value)}
            className="font-mono"
            spellCheck={false}
          />
        </div>
        <div className="space-y-1">
          <Label htmlFor="subnet-prefix">Prefix length: /{prefix}</Label>
          <input
            id="subnet-prefix"
            type="range"
            min={0}
            max={32}
            value={prefix}
            onChange={(e) => setCidr(`${ipPart}/${e.target.value}`)}
            className="w-full accent-primary"
          />
        </div>
      </div>

      {!result.ok && <Alert variant="destructive">{result.error}</Alert>}
      {result.info && (
        <>
          <div className="flex flex-wrap gap-2">
            <Badge variant="outline">{result.info.ipClass}</Badge>
            <Badge variant="outline">{result.info.scope}</Badge>
            <Badge variant="outline">{result.info.usableHosts.toLocaleString('en-IN')} usable hosts</Badge>
          </div>
          <div className="grid gap-2 sm:grid-cols-2">
            {(
              [
                ['Network', result.info.cidr],
                ['Subnet mask', result.info.mask],
                ['Wildcard mask', result.info.wildcard],
                ['Broadcast', result.info.broadcast],
                ['First host', result.info.firstHost],
                ['Last host', result.info.lastHost],
                ['Total addresses', result.info.totalAddresses.toLocaleString('en-IN')],
                ['Binary IP', result.info.binaryIp],
                ['Binary mask', result.info.binaryMask],
              ] as const
            ).map(([label, val]) => (
              <div key={label} className="flex items-center justify-between gap-2 rounded-lg border p-3">
                <div className="min-w-0">
                  <p className="text-xs text-muted-foreground">{label}</p>
                  <p className="truncate font-mono text-sm font-medium">{val}</p>
                </div>
                <CopyButton value={val} />
              </div>
            ))}
          </div>

          <div className="space-y-2 rounded-lg border p-4">
            <div className="flex flex-wrap items-end gap-3">
              <div className="w-40 space-y-1">
                <Label htmlFor="subnet-split">Split into /</Label>
                <Input
                  id="subnet-split"
                  type="number"
                  min={prefix + 1}
                  max={32}
                  value={splitPrefix}
                  onChange={(e) => setSplitPrefix(Number(e.target.value))}
                />
              </div>
              <p className="pb-2 text-xs text-muted-foreground">Shows up to 32 child subnets.</p>
            </div>
            {children.length > 0 ? (
              <ul className="grid gap-1 font-mono text-xs sm:grid-cols-3">
                {children.map((c) => (
                  <li key={c} className="rounded border px-2 py-1">
                    {c}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-xs text-muted-foreground">Pick a prefix longer than /{prefix}.</p>
            )}
          </div>
        </>
      )}
    </div>
  );
}
