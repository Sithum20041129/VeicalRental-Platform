import Decimal from "decimal.js";

Decimal.set({ rounding: Decimal.ROUND_HALF_UP });

export type MoneyInput = Decimal.Value;

export function toDecimal(value: MoneyInput): Decimal {
  return new Decimal(value);
}

export function roundMoney(value: MoneyInput): Decimal {
  return new Decimal(value).toDecimalPlaces(2, Decimal.ROUND_HALF_UP);
}

export function formatCurrency(
  amount: MoneyInput | number | string,
  currency = "LKR"
): string {
  const num = Number(roundMoney(amount.toString()).toFixed(2));
  if (currency === "LKR") {
    return `LKR ${new Intl.NumberFormat("en-LK", {
      minimumFractionDigits: 0,
      maximumFractionDigits: 2,
    }).format(num)}`;
  }
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(num);
}
