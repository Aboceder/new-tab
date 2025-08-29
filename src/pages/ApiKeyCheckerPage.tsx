import React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { checkKeys, type Provider } from "@/services/apiKeyValidator";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const providers: { label: string; value: Provider }[] = [
  { label: "OpenAI", value: "openai" },
  { label: "Claude", value: "claude" },
  { label: "Gemini", value: "gemini" },
];

const defaultModels: Record<Provider, { label: string; value: string }[]> = {
  openai: [
    { label: "gpt-4o-mini", value: "gpt-4o-mini" },
    { label: "gpt-4o", value: "gpt-4o" },
    { label: "o3-mini", value: "o3-mini" },
  ],
  claude: [
    { label: "claude-3-5-sonnet", value: "claude-3-5-sonnet-latest" },
    { label: "claude-3-haiku", value: "claude-3-haiku-20240307" },
  ],
  gemini: [
    { label: "gemini-2.5-flash", value: "gemini-2.5-flash" },
    { label: "gemini-2.5-pro", value: "gemini-2.5-pro" },
  ],
};

export default function ApiKeyCheckerPage() {
  const [provider, setProvider] = React.useState<Provider>("openai");
  const [model, setModel] = React.useState<string>(
    defaultModels["openai"][0].value,
  );
  const [keysText, setKeysText] = React.useState("");
  const [loading, setLoading] = React.useState(false);
  const [results, setResults] = React.useState<
    {
      key: string;
      ok: boolean;
      status: number | null;
      message?: string;
      latencyMs?: number;
    }[]
  >([]);

  const keys = React.useMemo(
    () =>
      Array.from(
        new Set(
          keysText
            .split(/\r?\n/)
            .map((l) => l.trim())
            .filter(Boolean),
        ),
      ),
    [keysText],
  );

  React.useEffect(() => {
    // 当切换厂商，重置默认模型
    const list = defaultModels[provider];
    if (list && list.length > 0) setModel(list[0].value);
  }, [provider]);

  const mask = React.useCallback((k: string) => {
    if (k.length <= 8) return "*".repeat(Math.max(0, k.length));
    return `${k.slice(0, 4)}****${k.slice(-4)}`;
  }, []);

  const onCheck = async () => {
    setLoading(true);
    try {
      const r = await checkKeys(provider, keys, { model });
      setResults(r);
    } finally {
      setLoading(false);
    }
  };

  const summary = React.useMemo(() => {
    const total = results.length;
    const success = results.filter((r) => r.ok).length;
    const fail = total - success;
    return { total, success, fail };
  }, [results]);

  const removeInvalid = () => {
    const valid = results.filter((r) => r.ok).map((r) => r.key);
    setKeysText(valid.join("\n"));
    setResults(results.filter((r) => r.ok));
  };

  return (
    <div className="p-4">
      <Card>
        <CardHeader>
          <CardTitle>API Key 检测</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            {providers.map((p) => (
              <Button
                key={p.value}
                variant={provider === p.value ? "default" : "secondary"}
                onClick={() => setProvider(p.value)}
              >
                {p.label}
              </Button>
            ))}

            <div className="ml-auto flex items-center gap-2 min-w-56">
              <label className="text-sm text-muted-foreground">检测模型</label>
              <Select value={model} onValueChange={setModel}>
                <SelectTrigger className="w-52">
                  <SelectValue placeholder="选择模型" />
                </SelectTrigger>
                <SelectContent>
                  {defaultModels[provider]?.map((m) => (
                    <SelectItem key={m.value} value={m.value}>
                      {m.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="text-sm text-muted-foreground">
            支持一次性输入多个
            Key，每行一个。我们会调用对应厂商的只读接口进行校验，不会保存你的
            Key。
          </div>

          <div className="grid gap-2">
            <label className="text-sm font-medium">API Keys</label>
            <textarea
              className="min-h-40 w-full resize-y rounded-md border bg-transparent p-3 text-sm outline-none focus-visible:ring-2"
              placeholder={
                provider === "openai"
                  ? "sk-...\nsk-..."
                  : provider === "claude"
                    ? "anthropic-key-...\nanthropic-key-..."
                    : "AIza...\nAIza..."
              }
              value={keysText}
              onChange={(e) => setKeysText(e.target.value)}
            />
            <div className="text-xs text-muted-foreground">
              共 {keys.length} 个 Key
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button onClick={onCheck} disabled={loading || keys.length === 0}>
              {loading ? "检测中..." : "开始检测"}
            </Button>
            <Button
              variant="secondary"
              onClick={() => {
                setKeysText("");
                setResults([]);
              }}
              disabled={loading}
            >
              清空
            </Button>

            {results.length > 0 && (
              <>
                <div className="ml-2 text-xs text-muted-foreground">统计：</div>
                <Badge variant="secondary">总 {summary.total}</Badge>
                <Badge variant="default">成功 {summary.success}</Badge>
                <Badge variant="destructive">失败 {summary.fail}</Badge>
                {summary.fail > 0 && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={removeInvalid}
                    disabled={loading}
                  >
                    删除无效Key
                  </Button>
                )}
              </>
            )}
          </div>

          {results.length > 0 && (
            <>
              <Separator />
              <div className="space-y-2">
                {results.map((r) => (
                  <div
                    key={r.key}
                    className="flex flex-col gap-1 rounded-md border p-3 text-sm md:flex-row md:items-center md:justify-between"
                  >
                    <div className="break-all font-mono text-xs md:text-sm">
                      {mask(r.key)}
                    </div>
                    <div className="flex items-center gap-3">
                      <Badge variant={r.ok ? "default" : "destructive"}>
                        {r.ok ? "有效" : "无效"}
                      </Badge>
                      <div className="text-xs text-muted-foreground">
                        {typeof r.status === "number"
                          ? `HTTP ${r.status}`
                          : "请求失败"}
                        {typeof r.latencyMs === "number"
                          ? ` · ${r.latencyMs}ms`
                          : ""}
                      </div>
                    </div>
                    {!r.ok && r.message && (
                      <div className="text-xs text-muted-foreground md:text-right">
                        {r.message}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
