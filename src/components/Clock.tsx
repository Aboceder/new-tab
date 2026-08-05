import { useEffect, useState } from 'react';

const pad = (n: number) => String(n).padStart(2, '0');

export function Clock() {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const dateLine = new Intl.DateTimeFormat('zh-CN', {
    month: 'long',
    day: 'numeric',
    weekday: 'long',
  }).format(now);

  return (
    <div className="select-none text-center">
      <p className="font-mono text-xs tracking-[0.25em] text-muted-foreground">
        {dateLine}
      </p>
      <div className="mt-3 font-mono text-6xl font-medium tabular-nums tracking-tight text-foreground">
        {pad(now.getHours())}
        <span className="clock-colon">:</span>
        {pad(now.getMinutes())}
      </div>
    </div>
  );
}
