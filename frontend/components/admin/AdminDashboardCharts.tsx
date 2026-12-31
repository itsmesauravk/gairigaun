"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useWebsiteConfig } from "@/components/site/WebsiteConfigProvider";

export type BookingTrendPoint = {
  month: string;
  bookings: number;
  enquiries: number;
};

export type BookingMixPoint = {
  name: string;
  value: number;
};

const tooltipStyle = {
  backgroundColor: "var(--surface-container-lowest)",
  border: "1px solid var(--outline-variant)",
  borderRadius: "2px",
  boxShadow: "var(--shadow-soft)",
  fontSize: "12px",
  fontFamily: "var(--font-sans)",
  color: "var(--on-surface)",
};

const itemStyle = {
  color: "var(--on-surface)",
};

const labelStyle = {
  color: "var(--on-surface-variant)",
  fontSize: "11px",
  textTransform: "uppercase" as const,
  letterSpacing: "0.08em",
};

const cursorStyle = {
  fill: "var(--surface-container-low)",
  fillOpacity: 0.7,
};

const axisTick = {
  fill: "var(--on-surface-variant)",
  fontSize: 11,
  fontFamily: "var(--font-sans)",
};

export function AdminBookingTrendChart({
  data,
}: {
  data: BookingTrendPoint[];
}) {
  const website = useWebsiteConfig();

  return (
    <div className="h-72 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={data}
          margin={{ top: 8, right: 8, left: -18, bottom: 0 }}
          barGap={6}
        >
          <CartesianGrid
            strokeDasharray="3 3"
            stroke="var(--outline-variant)"
            vertical={false}
          />
          <XAxis
            dataKey="month"
            tickLine={false}
            axisLine={false}
            tick={axisTick}
            dy={6}
          />
          <YAxis
            tickLine={false}
            axisLine={false}
            tick={axisTick}
            allowDecimals={false}
          />
          <Tooltip
            cursor={cursorStyle}
            contentStyle={tooltipStyle}
            itemStyle={itemStyle}
            labelStyle={labelStyle}
            wrapperStyle={{ outline: "none", zIndex: 20 }}
          />
          <Legend
            iconType="circle"
            iconSize={8}
            wrapperStyle={{ fontSize: 11, paddingTop: 10 }}
          />
          <Bar
            dataKey="bookings"
            name="Bookings"
            fill={website.theme.primary}
            radius={[4, 4, 0, 0]}
            barSize={18}
          />
          <Bar
            dataKey="enquiries"
            name="Enquiries"
            fill={website.theme.secondary}
            radius={[4, 4, 0, 0]}
            barSize={18}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function AdminBookingMixChart({ data }: { data: BookingMixPoint[] }) {
  const website = useWebsiteConfig();
  const mixColors = [
    website.theme.primary,
    website.theme.secondary,
    "#9aa88f",
  ];
  const total = data.reduce((sum, item) => sum + item.value, 0);

  return (
    <div className="space-y-4">
      <div className="relative h-56 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={data}
              dataKey="value"
              nameKey="name"
              innerRadius={62}
              outerRadius={92}
              paddingAngle={3}
              stroke="none"
            >
              {data.map((entry, index) => (
                <Cell
                  key={entry.name}
                  fill={mixColors[index % mixColors.length]}
                />
              ))}
            </Pie>
            <Tooltip
              contentStyle={tooltipStyle}
              itemStyle={itemStyle}
              labelStyle={labelStyle}
              wrapperStyle={{ outline: "none", zIndex: 20 }}
            />
          </PieChart>
        </ResponsiveContainer>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <span className="font-sans text-3xl font-bold tracking-tight text-on-surface">
            {total}
          </span>
          <span className="type-label-sm uppercase text-on-surface-variant">
            Bookings
          </span>
        </div>
      </div>

      <ul className="space-y-2.5">
        {data.length === 0 ? (
          <li className="type-body-sm rounded-xs bg-surface-low px-3 py-2 text-on-surface-variant">
            No bookings yet.
          </li>
        ) : (
          data.map((item, index) => (
            <li
              key={item.name}
              className="flex items-center justify-between gap-3 rounded-xs bg-surface-low px-3 py-2"
            >
              <span className="flex items-center gap-2.5">
                <span
                  aria-hidden
                  className="h-2 w-2 rounded-full"
                  style={{
                    backgroundColor: mixColors[index % mixColors.length],
                  }}
                />
                <span className="type-body-sm capitalize text-on-surface">
                  {item.name}
                </span>
              </span>
              <span className="type-label-sm text-on-surface-variant">
                {item.value} ·{" "}
                {total > 0 ? Math.round((item.value / total) * 100) : 0}%
              </span>
            </li>
          ))
        )}
      </ul>
    </div>
  );
}
