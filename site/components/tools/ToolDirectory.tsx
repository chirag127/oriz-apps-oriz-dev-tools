'use client';

import { ArrowRightIcon, SearchIcon } from 'lucide-react';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import { Input } from '@/components/ui/fields';
import { Badge } from '@/components/ui/primitives';
import { DEV_TOOL_GROUPS, DEV_TOOLS, toolHref } from '@/lib/tools/registry';

export function ToolDirectory() {
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return DEV_TOOLS;
    return DEV_TOOLS.filter(
      (t) =>
        t.name.toLowerCase().includes(q) ||
        t.tagline.toLowerCase().includes(q) ||
        t.slug.toLowerCase().includes(q),
    );
  }, [query]);

  return (
    <div className="space-y-8">
      <div className="relative mx-auto max-w-md">
        <SearchIcon
          className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
          aria-hidden="true"
        />
        <Input
          type="search"
          aria-label="Filter developer tools"
          placeholder="Filter 16 tools (JSON, JWT, regex, cron, subnet...)"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="pl-9"
        />
      </div>

      {DEV_TOOL_GROUPS.map((group) => {
        const items = filtered.filter((t) => t.group === group.id);
        if (items.length === 0) return null;
        return (
          <section key={group.id} aria-labelledby={`group-${group.id}`} className="space-y-3">
            <div>
              <h2 id={`group-${group.id}`} className="text-xl font-semibold tracking-tight">
                {group.title}
              </h2>
              <p className="text-sm text-muted-foreground">{group.description}</p>
            </div>
            <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {items.map((tool) => (
                <li key={tool.slug}>
                  <Link
                    href={toolHref(tool.slug)}
                    className="group flex h-full flex-col gap-2 rounded-xl border bg-card p-5 shadow-xs transition-colors hover:bg-muted"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold">{tool.name}</span>
                      <ArrowRightIcon
                        className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5"
                        aria-hidden="true"
                      />
                    </div>
                    <p className="text-sm text-muted-foreground">{tool.tagline}</p>
                    {tool.hasAi && (
                      <div className="mt-auto pt-2">
                        <Badge variant="secondary">Optional AI assist</Badge>
                      </div>
                    )}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        );
      })}

      {filtered.length === 0 && (
        <p className="py-8 text-center text-sm text-muted-foreground">
          No tools matched &ldquo;{query}&rdquo;. Try JSON, JWT, hash, regex, cron, SQL, subnet or Mermaid.
        </p>
      )}
    </div>
  );
}
