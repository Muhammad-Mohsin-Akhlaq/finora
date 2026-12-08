export interface LedgerPosition {
  quantity: number;
  totalCost: number;
  averageCost: number;
  realizedPnL: number;
}

export interface LedgerTransaction {
  type: "BUY" | "SELL" | "BONUS";
  quantity: number;
  pricePerUnit: number;
  fees: number;
}

/**
 * Deterministic Weighted Average Cost Basis ledger computation.
 * Preserves immutable history: never mutates prior trades.
 */
export function computeWeightedAveragePosition(
  transactions: LedgerTransaction[]
): LedgerPosition {
  let quantity = 0;
  let totalCost = 0;
  let realizedPnL = 0;

  for (const tx of transactions) {
    if (tx.type === "BUY") {
      quantity += tx.quantity;
      totalCost += tx.quantity * tx.pricePerUnit + tx.fees;
    } else if (tx.type === "BONUS") {
      // Bonus shares increase unit count at zero cost, diluting average cost
      quantity += tx.quantity;
    } else if (tx.type === "SELL") {
      if (quantity <= 0) continue;
      const soldQty = Math.min(tx.quantity, quantity);
      const costReduction = (soldQty / quantity) * totalCost;
      const netProceeds = soldQty * tx.pricePerUnit - tx.fees;
      realizedPnL += netProceeds - costReduction;
      quantity -= soldQty;
      totalCost -= costReduction;
      if (quantity <= 1e-9) {
        quantity = 0;
        totalCost = 0;
      }
    }
  }

  const averageCost = quantity > 0 ? totalCost / quantity : 0;
  return {
    quantity,
    totalCost,
    averageCost,
    realizedPnL,
  };
}
