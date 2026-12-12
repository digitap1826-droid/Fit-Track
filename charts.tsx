import { useState } from "react";
import {
  ComposedChart,
  Area,
  Bar,
  Tooltip,
  ResponsiveContainer,
  XAxis,
  YAxis,
  CartesianGrid,
} from "recharts";
import {
  ChevronLeft,
  ChevronRight,
  ChartNoAxesColumn,
  ChartSpline,
} from "lucide-react";
import { Session, day, date } from "./model";
export function Calendar({
  logs,
  pick,
}: {
  logs: Session[];
  pick: (d: string) => void;
}) {
  let [offset, set] = useState(0),
    now = new Date(),
    a = new Date(now.getFullYear(), now.getMonth() + offset, 1);
  return (
    <section>
      <div className="row">
        <h3>Workout calendar</h3>
      </div>
      <div className="row month">
        <button aria-label="Previous month" onClick={() => set(offset - 1)}>
          <ChevronLeft />
        </button>
        {a.toLocaleDateString("en-US", { month: "long", year: "numeric" })}
        <button aria-label="Next month" onClick={() => set(offset + 1)}>
          <ChevronRight />
        </button>
      </div>
      <div className="cal">
        {"SMTWTFS".split("").map((s, i) => (
          <small key={i}>{s}</small>
        ))}
        {Array.from(
          {
            length:
              a.getDay() +
              new Date(a.getFullYear(), a.getMonth() + 1, 0).getDate(),
          },
          (_, i) => {
            let n = i - a.getDay(),
              d = day(n, a);
            return n < 0 ? (
              <span key={i} />
            ) : (
              <button
                key={i}
                aria-label={d}
                onClick={() => pick(d)}
                className={
                  (logs.some((w) => w.date == d) ? "trained " : "") +
                  (day() == d ? "today" : "")
                }
              >
                {n + 1}
              </button>
            );
          },
        )}
      </div>
      <div className="legend">
        <b /> Workout day <i /> Today
      </div>
    </section>
  );
}
export function Chart({
  data,
  title,
  unit,
  extra,
}: {
  data: { x: string; y: number }[];
  title: string;
  unit: string;
  extra?: React.ReactNode;
}) {
  let [bar, set] = useState(false);
  return (
    <section>
      <div className="row">
        <h3>{title}</h3>
        <div className="flex gap-2 flex-wrap">
          {extra}
          <button
            aria-label="Line chart"
            className={!bar ? "selected" : ""}
            onClick={() => set(false)}
          >
            <ChartSpline />
          </button>
          <button
            aria-label="Bar chart"
            className={bar ? "selected" : ""}
            onClick={() => set(true)}
          >
            <ChartNoAxesColumn />
          </button>
        </div>
      </div>
      <div className="legend">
        <b />
        {title} {unit && "(" + unit + ")"}
      </div>
      <div style={{ height: 248, marginTop: 20 }}>
        {!data.length ? (
          "No sessions in this period."
        ) : (
          <ResponsiveContainer>
            <ComposedChart data={data} margin={{ right: 18, top: 10 }}>
              <defs>
                <linearGradient id="fill" x1="0" y1="0" x2="0" y2="1">
                  <stop stopColor="#fa263e" stopOpacity=".32" />
                  <stop offset="1" stopColor="#fa263e" stopOpacity="0" />
                </linearGradient>
              </defs>
              <CartesianGrid
                stroke="#303034"
                strokeDasharray="4 5"
                vertical={false}
              />
              <XAxis
                dataKey="x"
                tickMargin={12}
                minTickGap={25}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                width={46}
                tickFormatter={(x) =>
                  x >= 1000 ? +(x / 1000).toFixed(2) + "k" : x
                }
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                cursor={{ stroke: "#666", fill: "#ffffff08" }}
                contentStyle={{
                  background: "#19191c",
                  border: "1px solid #444",
                  borderRadius: 8,
                }}
                formatter={(v) => Number(v).toLocaleString() + " " + unit}
              />
              {bar ? (
                <Bar
                  dataKey="y"
                  name={title}
                  fill="#ef2942"
                  radius={[4, 4, 0, 0]}
                />
              ) : (
                <Area
                  isAnimationActive={false}
                  dataKey="y"
                  name={title}
                  type="monotone"
                  stroke="#ff3047"
                  strokeWidth={3}
                  fill="url(#fill)"
                  dot={data.length < 36 ? { r: 3, fill: "#ff3047" } : false}
                />
              )}
            </ComposedChart>
          </ResponsiveContainer>
        )}
      </div>
    </section>
  );
}
