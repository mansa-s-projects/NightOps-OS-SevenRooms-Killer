export type Metric = {
  label: string;
  value: string;
  change?: string;
  tone?: "positive" | "warning" | "danger" | "neutral";
};

export type ModuleRow = {
  id: string;
  primary: string;
  secondary?: string;
  status: string;
  meta?: string;
};

export type ModuleConfig = {
  title: string;
  eyebrow: string;
  description: string;
  metrics: Metric[];
  rows: ModuleRow[];
  actions: string[];
  filters: string[];
};
