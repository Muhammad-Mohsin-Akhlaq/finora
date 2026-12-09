# OmniVest: Financial Mathematics & Quantitative Formulas

This document details the exact mathematical formulas, algorithms, and tax schedules implemented across OmniVest.

---

## 1. Cost-Basis Accounting: Weighted Average Cost Basis

For all asset classes (Equities, Mutual Funds, PMEX Gold), OmniVest enforces the **Weighted Average Cost Basis** standard:

### A. Position Acquisition (BUY / PURCHASE)
When purchasing $Q_{\text{new}}$ units at price $P_{\text{new}}$ with total transaction fees $C_{\text{fees}}$:

$$\text{New Total Quantity} = Q_{\text{total}} + Q_{\text{new}}$$

$$\text{New Total Cost Basis} = \text{Cost}_{\text{total}} + (Q_{\text{new}} \times P_{\text{new}}) + C_{\text{fees}}$$

$$\text{Average Cost per Unit} = \frac{\text{New Total Cost Basis}}{\text{New Total Quantity}}$$

### B. Proportional Cost Reduction on Disposal (SELL / REDEMPTION)
When selling $Q_{\text{sold}}$ units:

$$\text{Cost Basis Reduction} = \left(\frac{Q_{\text{sold}}}{Q_{\text{total}}}\right) \times \text{Cost}_{\text{total}}$$

$$\text{Remaining Cost Basis} = \text{Cost}_{\text{total}} - \text{Cost Basis Reduction}$$

$$\text{Realized Capital Gain / Loss} = (Q_{\text{sold}} \times P_{\text{sell}} - C_{\text{sell\_fees}}) - \text{Cost Basis Reduction}$$

---

## 2. Quantitative Performance: Annualized XIRR

OmniVest implements the **Newton-Raphson Iteration Solver** to calculate the Extended Internal Rate of Return (XIRR) across irregular, non-periodic cash flows $\{ (d_i, C_i) \}_{i=1}^n$:

### Objective Function $f(r)$:
$$f(r) = \sum_{i=1}^n \frac{C_i}{(1 + r)^{\frac{d_i - d_0}{365.25}}} = 0$$

Where:
- $d_0$ is the date of the first cash flow.
- $C_i < 0$ represents capital injected (deposits, purchases).
- $C_i > 0$ represents capital extracted (sales, dividend payouts, terminal portfolio valuation).
- $r$ is the annualized money-weighted rate of return.

### First Derivative $f'(r)$:
$$f'(r) = -\sum_{i=1}^n \left( \frac{d_i - d_0}{365.25} \right) \cdot \frac{C_i}{(1 + r)^{\frac{d_i - d_0}{365.25} + 1}}$$

### Iteration Step:
$$r_{k+1} = r_k - \frac{f(r_k)}{f'(r_k)}$$

*Convergence criteria: $|f(r)| < 10^{-7}$ or $|r_{k+1} - r_k| < 10^{-7}$. A Bisection search fallback is triggered if derivative slope $|f'(r)| < 10^{-12}$.*

---

## 3. Fixed Income Sovereign Debt Pricing

### A. Treasury Bills (T-Bills) Discount Pricing
T-Bills are zero-coupon sovereign discount paper. Given face value $F = 100$, annualized cutoff yield $y$, and days to maturity $t$:

$$\text{Clean Price per 100} = \frac{F}{1 + y \times \left(\frac{t}{365.25}\right)}$$

### B. Pakistan Investment Bonds (PIBs) Accrued Coupon & Dirty Price
For coupon-bearing bonds paying semi-annual coupons at annual rate $c$:

$$\text{Accrued Interest} = \text{Face Value} \times \left(\frac{c}{100}\right) \times \left(\frac{\text{Days since last coupon}}{365.25}\right)$$

$$\text{Dirty Price} = \text{Clean Price} + \text{Accrued Interest}$$

---

## 4. Multi-Asset Portfolio Rebalancing Math

Given portfolio net worth $W_{\text{total}}$, current asset valuation $V_j$, and target model percentage $T_j\%$:

### Current Asset Weight:
$$w_j = \frac{V_j}{W_{\text{total}}} \times 100$$

### Drift Percentage:
$$\Delta_{\text{drift}, j} = w_j - T_j$$

### Required Rebalance Cash Value:
$$\Delta V_j = \left(\frac{T_j}{100} \times W_{\text{total}}\right) - V_j$$

- If $\Delta V_j > 0$: Issue **BUY / DEPOSIT** order for PKR $\Delta V_j$.
- If $\Delta V_j < 0$: Issue **SELL / WITHDRAW** order for PKR $|\Delta V_j|$.

---

## 5. Pakistani Tax Code (FBR Compliance)

### A. Capital Gains Tax on PSX Securities (Section 37A)
Holding period is calculated as $t_{\text{hold}} = d_{\text{sell}} - d_{\text{buy}}$:

$$\text{Tax Rate} = \begin{cases} 
15.0\% & \text{if Filer and } t_{\text{hold}} < 365 \text{ days} \\ 
12.5\% & \text{if Filer and } t_{\text{hold}} \ge 365 \text{ days} \\ 
30.0\% & \text{if Non-Filer and } t_{\text{hold}} < 365 \text{ days} \\ 
25.0\% & \text{if Non-Filer and } t_{\text{hold}} \ge 365 \text{ days} 
\end{cases}$$

### B. Dividend Income Withholding Tax (WHT)
$$\text{WHT} = \begin{cases} 
\text{Gross Dividend} \times 15\% & \text{for Active Filers} \\ 
\text{Gross Dividend} \times 30\% & \text{for Non-Filers} 
\end{cases}$$

### C. Zakat Deduction
$$\text{Zakat} = \begin{cases} 
0 & \text{if CZ-50 Affidavit Exempt} \\ 
\text{Gross Dividend} \times 2.5\% & \text{if Subject to Deduction} 
\end{cases}$$
