'use client';

import { Alert } from '@chirag127/oriz-ui/alert';
import { Button } from '@chirag127/oriz-ui/button';
import { Input } from '@chirag127/oriz-ui/input';
import { Label } from '@chirag127/oriz-ui/label';
import { NativeSelect } from '@chirag127/oriz-ui/native-select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@chirag127/oriz-ui/tabs';
import { Textarea } from '@chirag127/oriz-ui/textarea';
import { useMemo, useState } from 'react';
import { CopyButton } from '@/components/tools/ToolActions';
import {
  convertBases,
  convertColor,
  convertTemp,
  convertUnit,
  TEMP_UNITS,
  UNITS,
  type UnitCategory,
} from '@/lib/tools/convert';
import {
  type CurlTarget,
  convertData,
  curlToCode,
  type DataFormat,
  FORMAT_LABELS,
} from '@/lib/tools/dataformats';

const SAMPLE_DATA = `[
  { "name": "JSON Studio", "group": "data", "local": true },
  { "name": "JWT Decoder", "group": "crypto", "local": true }
]`;

const SAMPLE_CURL = `curl -X POST https://api.example.com/v1/items \\
  -H "Content-Type: application/json" \\
  -H "Accept: application/json" \\
  -d '{"name":"widget","count":3}'`;

export default function ConvertTool() {
  // Data formats state
  const [fromFmt, setFromFmt] = useState<DataFormat>('json');
  const [toFmt, setToFmt] = useState<DataFormat>('yaml');
  const [dataIn, setDataIn] = useState(SAMPLE_DATA);
  const [dataOut, setDataOut] = useState('');
  const [dataErr, setDataErr] = useState('');
  const [busy, setBusy] = useState(false);

  // cURL state
  const [curlIn, setCurlIn] = useState(SAMPLE_CURL);
  const [curlTarget, setCurlTarget] = useState<CurlTarget>('fetch');

  // Number bases state
  const [baseIn, setBaseIn] = useState('255');
  const [fromBase, setFromBase] = useState(10);
  const [customBase, setCustomBase] = useState(36);

  // Units state
  const [unitCat, setUnitCat] = useState<UnitCategory>('data');
  const [unitVal, setUnitVal] = useState('1');
  const [unitFrom, setUnitFrom] = useState('GiB');
  const [unitTo, setUnitTo] = useState('MB');

  // Color state
  const [colorIn, setColorIn] = useState('#2563eb');

  const handleDataConvert = async () => {
    setBusy(true);
    setDataErr('');
    try {
      const out = await convertData(dataIn, fromFmt, toFmt);
      setDataOut(out);
    } catch (e) {
      setDataErr(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };

  const curlResult = useMemo(() => {
    try {
      return { ok: true, code: curlToCode(curlIn, curlTarget), error: '' };
    } catch (e) {
      return { ok: false, code: '', error: e instanceof Error ? e.message : String(e) };
    }
  }, [curlIn, curlTarget]);

  const baseResult = useMemo(() => {
    try {
      return { ok: true, res: convertBases(baseIn, fromBase, customBase), error: '' };
    } catch (e) {
      return { ok: false, res: null, error: e instanceof Error ? e.message : String(e) };
    }
  }, [baseIn, fromBase, customBase]);

  const unitList = unitCat === 'temperature' ? TEMP_UNITS : UNITS[unitCat];

  const handleCategoryChange = (next: UnitCategory) => {
    setUnitCat(next);
    const list = next === 'temperature' ? TEMP_UNITS : UNITS[next];
    setUnitFrom(list[0]?.id ?? 'm');
    setUnitTo(list[1]?.id ?? list[0]?.id ?? 'm');
  };

  const unitOutput = useMemo(() => {
    const n = Number(unitVal);
    if (!Number.isFinite(n)) return 'Enter a valid number';
    try {
      const v =
        unitCat === 'temperature'
          ? convertTemp(n, unitFrom, unitTo)
          : convertUnit(n, unitFrom, unitTo, unitCat);
      return Number(v.toPrecision(10)).toString();
    } catch (e) {
      return e instanceof Error ? e.message : String(e);
    }
  }, [unitVal, unitFrom, unitTo, unitCat]);

  const colorResult = useMemo(() => {
    try {
      return { ok: true, value: convertColor(colorIn), error: '' };
    } catch (e) {
      return { ok: false, value: null, error: e instanceof Error ? e.message : String(e) };
    }
  }, [colorIn]);

  return (
    <Tabs defaultValue="data">
      <TabsList>
        <TabsTrigger value="data">JSON / YAML / CSV / XML</TabsTrigger>
        <TabsTrigger value="curl">cURL to Code</TabsTrigger>
        <TabsTrigger value="bases">Number Bases</TabsTrigger>
        <TabsTrigger value="units">Units</TabsTrigger>
        <TabsTrigger value="color">Colors (OKLCH)</TabsTrigger>
      </TabsList>

      <TabsContent value="data" className="space-y-4">
        <div className="flex flex-wrap items-end gap-3">
          <div className="space-y-1">
            <Label htmlFor="fmt-from">From</Label>
            <NativeSelect
              id="fmt-from"
              value={fromFmt}
              onChange={(e) => setFromFmt(e.target.value as DataFormat)}
            >
              {(Object.keys(FORMAT_LABELS) as DataFormat[]).map((k) => (
                <option key={k} value={k}>
                  {FORMAT_LABELS[k]}
                </option>
              ))}
            </NativeSelect>
          </div>
          <div className="space-y-1">
            <Label htmlFor="fmt-to">To</Label>
            <NativeSelect id="fmt-to" value={toFmt} onChange={(e) => setToFmt(e.target.value as DataFormat)}>
              {(Object.keys(FORMAT_LABELS) as DataFormat[]).map((k) => (
                <option key={k} value={k}>
                  {FORMAT_LABELS[k]}
                </option>
              ))}
            </NativeSelect>
          </div>
          <Button type="button" onClick={() => void handleDataConvert()} disabled={busy}>
            {busy ? 'Converting...' : 'Convert'}
          </Button>
        </div>

        {dataErr && <Alert variant="destructive">{dataErr}</Alert>}

        <div className="grid gap-4 lg:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="data-in">Source ({FORMAT_LABELS[fromFmt]})</Label>
            <Textarea
              id="data-in"
              value={dataIn}
              onChange={(e) => setDataIn(e.target.value)}
              rows={12}
              spellCheck={false}
            />
          </div>
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label htmlFor="data-out">Result ({FORMAT_LABELS[toFmt]})</Label>
              <CopyButton value={dataOut} />
            </div>
            <Textarea
              id="data-out"
              value={dataOut}
              readOnly
              rows={12}
              spellCheck={false}
              placeholder="Click Convert..."
            />
          </div>
        </div>
      </TabsContent>

      <TabsContent value="curl" className="space-y-4">
        <div className="flex flex-wrap items-end gap-3">
          <div className="space-y-1">
            <Label htmlFor="curl-target">Target language</Label>
            <NativeSelect
              id="curl-target"
              value={curlTarget}
              onChange={(e) => setCurlTarget(e.target.value as CurlTarget)}
            >
              <option value="fetch">JavaScript fetch</option>
              <option value="python">Python requests</option>
              <option value="go">Go net/http</option>
            </NativeSelect>
          </div>
        </div>
        {!curlResult.ok && <Alert variant="destructive">{curlResult.error}</Alert>}
        <div className="grid gap-4 lg:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="curl-in">cURL command</Label>
            <Textarea
              id="curl-in"
              value={curlIn}
              onChange={(e) => setCurlIn(e.target.value)}
              rows={10}
              spellCheck={false}
            />
          </div>
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label htmlFor="curl-out">Generated code</Label>
              <CopyButton value={curlResult.code} />
            </div>
            <Textarea id="curl-out" value={curlResult.code} readOnly rows={10} spellCheck={false} />
          </div>
        </div>
      </TabsContent>

      <TabsContent value="bases" className="space-y-4">
        <div className="grid gap-3 sm:grid-cols-3">
          <div className="space-y-1">
            <Label htmlFor="base-val">Input integer (BigInt)</Label>
            <Input
              id="base-val"
              value={baseIn}
              onChange={(e) => setBaseIn(e.target.value)}
              className="font-mono"
            />
          </div>
          <div className="space-y-1">
            <Label htmlFor="base-from">Input base (2-36)</Label>
            <Input
              id="base-from"
              type="number"
              min={2}
              max={36}
              value={fromBase}
              onChange={(e) => setFromBase(Number(e.target.value))}
            />
          </div>
          <div className="space-y-1">
            <Label htmlFor="base-custom">Custom target base (2-36)</Label>
            <Input
              id="base-custom"
              type="number"
              min={2}
              max={36}
              value={customBase}
              onChange={(e) => setCustomBase(Number(e.target.value))}
            />
          </div>
        </div>
        {!baseResult.ok && <Alert variant="destructive">{baseResult.error}</Alert>}
        {baseResult.res && (
          <div className="grid gap-2 sm:grid-cols-2">
            {(
              [
                ['Binary (base 2)', baseResult.res.binary],
                ['Octal (base 8)', baseResult.res.octal],
                ['Decimal (base 10)', baseResult.res.decimal],
                ['Hexadecimal (base 16)', baseResult.res.hex],
                [`Base ${customBase}`, baseResult.res.custom ?? ''],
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
        )}
      </TabsContent>

      <TabsContent value="units" className="space-y-4">
        <div className="grid gap-3 sm:grid-cols-4">
          <div className="space-y-1">
            <Label htmlFor="unit-cat">Category</Label>
            <NativeSelect
              id="unit-cat"
              value={unitCat}
              onChange={(e) => handleCategoryChange(e.target.value as UnitCategory)}
            >
              <option value="data">Data size</option>
              <option value="length">Length</option>
              <option value="mass">Mass</option>
              <option value="temperature">Temperature</option>
            </NativeSelect>
          </div>
          <div className="space-y-1">
            <Label htmlFor="unit-val">Value</Label>
            <Input id="unit-val" type="number" value={unitVal} onChange={(e) => setUnitVal(e.target.value)} />
          </div>
          <div className="space-y-1">
            <Label htmlFor="unit-from">From</Label>
            <NativeSelect id="unit-from" value={unitFrom} onChange={(e) => setUnitFrom(e.target.value)}>
              {unitList.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.label} ({u.id})
                </option>
              ))}
            </NativeSelect>
          </div>
          <div className="space-y-1">
            <Label htmlFor="unit-to">To</Label>
            <NativeSelect id="unit-to" value={unitTo} onChange={(e) => setUnitTo(e.target.value)}>
              {unitList.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.label} ({u.id})
                </option>
              ))}
            </NativeSelect>
          </div>
        </div>
        <div className="flex items-center justify-between rounded-lg border bg-muted/40 p-4">
          <div>
            <p className="text-xs text-muted-foreground">Converted value</p>
            <p className="font-mono text-xl font-semibold">
              {unitOutput} {unitTo}
            </p>
          </div>
          <CopyButton value={unitOutput} />
        </div>
      </TabsContent>

      <TabsContent value="color" className="space-y-4">
        <div className="flex flex-wrap items-end gap-3">
          <div className="w-64 space-y-1">
            <Label htmlFor="color-in">CSS color (HEX, RGB, HSL, OKLCH)</Label>
            <Input
              id="color-in"
              value={colorIn}
              onChange={(e) => setColorIn(e.target.value)}
              className="font-mono"
            />
          </div>
          {colorResult.value && (
            <div
              className="size-9 rounded-md border shadow-xs"
              style={{ backgroundColor: colorResult.value.swatch }}
              role="img"
              aria-label={`Color preview ${colorResult.value.hex}`}
            />
          )}
        </div>
        {!colorResult.ok && <Alert variant="destructive">{colorResult.error}</Alert>}
        {colorResult.value && (
          <div className="grid gap-2 sm:grid-cols-2">
            {(
              [
                ['HEX', colorResult.value.hex],
                ['RGB', colorResult.value.rgb],
                ['HSL', colorResult.value.hsl],
                ['OKLCH', colorResult.value.oklch],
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
        )}
      </TabsContent>
    </Tabs>
  );
}
