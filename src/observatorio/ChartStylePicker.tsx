"use client";
import { ChartBar, ChartColumn, ChartPie, Circle } from "lucide-react";
import type { ChartType } from "./chart-data";

const options = [
  { type: "bars", label: "Barras", icon: ChartBar },
  { type: "columns", label: "Columnas", icon: ChartColumn },
  { type: "donut", label: "Anillo", icon: Circle },
  { type: "pie", label: "Circular", icon: ChartPie },
] as const;

export default function ChartStylePicker({
  value,
  onChange,
  label,
  types,
}: {
  value: ChartType;
  onChange: (type: ChartType) => void;
  label: string;
  types?: readonly ChartType[];
}) {
  return (
    <div
      className="chart-style-picker"
      role="group"
      aria-label={`Representación de ${label}`}
    >
      {options
        .filter((option) => !types || types.includes(option.type))
        .map(({ type, label: name, icon: Icon }) => (
          <button
            type="button"
            key={type}
            aria-label={`${name} · ${label}`}
            aria-pressed={value === type}
            title={name}
            onClick={() => onChange(type)}
          >
            <Icon size={16} />
            <span>{name}</span>
          </button>
        ))}
    </div>
  );
}
