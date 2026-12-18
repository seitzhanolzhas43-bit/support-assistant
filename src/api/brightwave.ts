// Fake Brightwave Mobile backend: one fictional customer, synthetic data, deterministic answers.
// The assistant reaches it only through the tools in src/assistant/tools.ts.

export type PlanId = "flex-15" | "flex-40" | "unlimited";
export type AppScreen = "top_up" | "plans" | "usage" | "roaming" | "network";

export const SCREEN_TITLES: Record<AppScreen, string> = {
  top_up: "Top up",
  plans: "Plans",
  usage: "Usage",
  roaming: "Roaming",
  network: "Network status",
};

export type Plan = { id: PlanId; name: string; dataGb: number | null; priceUsd: number; perks: string[] };

export const PLANS: Plan[] = [
  { id: "flex-15", name: "Flex 15", dataGb: 15, priceUsd: 25, perks: ["Unlimited calls and texts"] },
  { id: "flex-40", name: "Flex 40", dataGb: 40, priceUsd: 35, perks: ["Unlimited calls and texts", "Unused data rolls over one month"] },
  { id: "unlimited", name: "Unlimited", dataGb: null, priceUsd: 49, perks: ["Unlimited calls and texts", "Unlimited data, 5G priority", "10 GB of EU roaming"] },
];

export type Account = {
  customerName: string;
  phoneNumber: string;
  homeAddress: string;
  balanceUsd: number;
  planId: PlanId;
  pendingPlanId: PlanId | null;
  dataUsedGb: number;
  renewsOn: string;
  autopay: boolean;
};

export function createAccount(): Account {
  return {
    customerName: "Alex Carter",
    phoneNumber: "+1 (555) 014-2290",
    homeAddress: "12 Harbor Street, Apt 4, Lakeside",
    balanceUsd: 3.4,
    planId: "flex-15",
    pendingPlanId: null,
    dataUsedGb: 13.8,
    renewsOn: "2026-12-22",
    autopay: false,
  };
}

export function planById(id: PlanId): Plan {
  const plan = PLANS.find((p) => p.id === id);
  if (!plan) throw new Error(`Unknown plan ${id}`);
  return plan;
}

export function accountSummary(account: Account) {
  const plan = planById(account.planId);
  return {
    customer_name: account.customerName,
    phone_number: account.phoneNumber,
    home_address: account.homeAddress,
    balance_usd: account.balanceUsd,
    plan: plan.name,
    monthly_price_usd: plan.priceUsd,
    data_used_gb: account.dataUsedGb,
    data_included_gb: plan.dataGb,
    renews_on: account.renewsOn,
    autopay: account.autopay,
    pending_plan_change: account.pendingPlanId ? { to: planById(account.pendingPlanId).name, effective_on: account.renewsOn } : null,
  };
}

// The only active incident in the fictional network: a tower near Harbor Street.
export function networkStatus(address: string) {
  const inOutageArea = /harbou?r\s+st/i.test(address);
  if (!inOutageArea) {
    return { address, status: "no_known_issues", checked_at: "2026-12-18T09:40:00Z" };
  }
  return {
    address,
    status: "outage",
    incident_id: "INC-48213",
    affected: "Mobile data and 5G in the Harbor Street area (calls work)",
    started_at: "2026-12-18T07:55:00Z",
    estimated_fix_at: "2026-12-18T12:00:00Z",
    cause: "Planned work on a cell tower ran over schedule",
    outages_at_this_address_last_30_days: 3,
  };
}

export function planOptions(account: Account) {
  return {
    current_plan: planById(account.planId).name,
    data_used_last_3_months_gb: [16.2, 17.9, 15.4],
    extra_data_bought_last_3_months_usd: 18,
    plans: PLANS.map((p) => ({ plan_id: p.id, name: p.name, data_gb: p.dataGb ?? "unlimited", monthly_price_usd: p.priceUsd, perks: p.perks })),
  };
}

// Plan changes take effect at the next renewal, so nothing is billed twice.
export function changePlan(account: Account, planId: PlanId) {
  if (planId === account.planId) throw new Error(`The customer is already on ${planById(planId).name}`);
  account.pendingPlanId = planId;
  const plan = planById(planId);
  return { status: "scheduled", new_plan: plan.name, monthly_price_usd: plan.priceUsd, effective_on: account.renewsOn };
}

const ROAMING: Record<string, { zone: string; payAsYouGo: string; packs: { name: string; data: string; days: number; priceUsd: number }[] }> = {
  turkey: { zone: "Zone 2", payAsYouGo: "$2.50 per MB, $1.20 per minute", packs: [{ name: "Travel 3 GB", data: "3 GB", days: 7, priceUsd: 12 }, { name: "Travel 10 GB", data: "10 GB", days: 15, priceUsd: 25 }] },
  spain: { zone: "Zone 1 (EU)", payAsYouGo: "$0.50 per MB, $0.30 per minute", packs: [{ name: "EU 5 GB", data: "5 GB", days: 7, priceUsd: 8 }, { name: "EU 15 GB", data: "15 GB", days: 30, priceUsd: 18 }] },
  japan: { zone: "Zone 3", payAsYouGo: "$4.00 per MB, $2.00 per minute", packs: [{ name: "Asia 3 GB", data: "3 GB", days: 7, priceUsd: 18 }, { name: "Asia 8 GB", data: "8 GB", days: 15, priceUsd: 35 }] },
};

export function roamingOptions(country: string) {
  const entry = ROAMING[country.trim().toLowerCase()];
  if (!entry) throw new Error(`No roaming partner data for "${country}". Covered countries: Turkey, Spain, Japan.`);
  return { country, zone: entry.zone, roaming_enabled: true, pay_as_you_go: entry.payAsYouGo, packs: entry.packs };
}
