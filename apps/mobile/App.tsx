import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { StatusBar } from "expo-status-bar";
import { calculateSIP, calculateCapitalGainsTax } from "@finora/finance";
import { mobileFetch } from "./src/api";

type Tab = "HOME" | "SCAN" | "STOCKS" | "PORTFOLIO" | "MORE";
type MoreSection = "FUNDS" | "COMPARE" | "TOOLS";

interface AuthUser {
  customerId: number;
  fullName: string;
  email: string;
  baseCurrency: string;
  isFiler: boolean;
  isDemo: boolean;
}

interface ScanPick {
  symbol: string;
  name: string;
  compositeScore: number;
  signal: string;
  riskTier: string;
  valueScore: number;
  growthScore: number;
  qualityScore: number;
  incomeScore: number;
  momentumScore: number;
  reasons: string[];
}

interface MarketStock {
  symbol: string;
  name: string;
  sectorName: string | null;
  latestClose: string | null;
  latestDate: string | null;
}

interface PortfolioItem {
  portfolioId: number;
  portfolioName: string;
  institutionName: string | null;
  cashAccounts: Array<{ balance: string; currency: string }>;
}

interface HoldingItem {
  symbol: string;
  name: string;
  quantity: number;
  averageCost: number;
  currentPrice: number;
  currentValue: number;
  unrealizedPnL: number;
  unrealizedPnLPercentage: number;
}

interface FundCompItem {
  compositionId: number;
  name: string;
  category: string;
  riskProfile: string;
  topHoldings: Array<{ symbol: string; weightPercent: number }>;
}

interface CompareSeriesItem {
  id: string;
  label: string;
  category: string;
  totalReturnPercent: number;
}

export default function App() {
  const [tab, setTab] = useState<Tab>("HOME");
  const [moreSection, setMoreSection] = useState<MoreSection>("FUNDS");
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<AuthUser | null>(null);

  // Auth form
  const [authMode, setAuthMode] = useState<"LOGIN" | "REGISTER">("LOGIN");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [authError, setAuthError] = useState("");

  // Live data & error banner
  const [globalError, setGlobalError] = useState("");
  const [scanPicks, setScanPicks] = useState<ScanPick[]>([]);
  const [stocks, setStocks] = useState<MarketStock[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [portfolios, setPortfolios] = useState<PortfolioItem[]>([]);
  const [holdings, setHoldings] = useState<HoldingItem[]>([]);
  const [funds, setFunds] = useState<FundCompItem[]>([]);
  const [fundReverseQ, setFundReverseQ] = useState("");
  const [compareSeries, setCompareSeries] = useState<CompareSeriesItem[]>([]);
  const [loading, setLoading] = useState(false);

  // Trade Form
  const [tradeSym, setTradeSym] = useState("MEBL");
  const [tradeQty, setTradeQty] = useState("100");
  const [tradePrice, setTradePrice] = useState("246");
  const [tradeFeedback, setTradeFeedback] = useState("");

  // Calculators
  const [sipMonthly, setSipMonthly] = useState("25000");
  const sipResult = calculateSIP(Number(sipMonthly) || 0, 18, 10);
  const cgtResult = calculateCapitalGainsTax(150000, 180, {
    jurisdiction: "PK",
    isFiler: user?.isFiler ?? true,
    zakatExempt: false,
  });

  useEffect(() => {
    mobileFetch<{ picks: ScanPick[] }>("/api/v1/scan/shortlist?minScore=60")
      .then((res) => setScanPicks(res.picks.slice(0, 30)))
      .catch((e) => setGlobalError(e instanceof Error ? e.message : "Failed to load SCAN"));

    mobileFetch<{ compositions: FundCompItem[] }>("/api/v1/markets/compositions")
      .then((res) => setFunds(res.compositions))
      .catch(() => {});

    mobileFetch<{ series: CompareSeriesItem[] }>(
      "/api/v1/compare?benchmarks=KSE100,KMI30&fundIds=101"
    )
      .then((res) => setCompareSeries(res.series))
      .catch(() => {});
  }, []);

  useEffect(() => {
    const q = searchQuery.trim() ? `&q=${encodeURIComponent(searchQuery.trim())}` : "";
    mobileFetch<{ symbols: MarketStock[] }>(`/api/v1/markets/stocks?exchange=PSX&limit=40${q}`)
      .then((res) => setStocks(res.symbols))
      .catch((e) => setGlobalError(e instanceof Error ? e.message : "Failed to load stocks"));
  }, [searchQuery]);

  const loadPortfolioData = async (jwt: string) => {
    setLoading(true);
    setGlobalError("");
    try {
      const pRes = await mobileFetch<{ portfolios: PortfolioItem[] }>(
        "/api/v1/portfolios",
        {},
        jwt
      );
      setPortfolios(pRes.portfolios);
      const first = pRes.portfolios[0];
      if (first) {
        const hRes = await mobileFetch<{ holdings: HoldingItem[] }>(
          `/api/v1/portfolios/${first.portfolioId}/holdings/stocks`,
          {},
          jwt
        );
        setHoldings(hRes.holdings);
      } else {
        setHoldings([]);
      }
    } catch (e) {
      setGlobalError(e instanceof Error ? e.message : "Failed to load portfolio");
    } finally {
      setLoading(false);
    }
  };

  const handleQuickDemo = async () => {
    setAuthError("");
    setLoading(true);
    try {
      const res = await mobileFetch<{ token: string; user: AuthUser }>(
        "/api/v1/auth/quick-demo",
        { method: "POST" }
      );
      setToken(res.token);
      setUser(res.user);
      await loadPortfolioData(res.token);
      setTab("PORTFOLIO");
    } catch (e) {
      setAuthError(e instanceof Error ? e.message : "Demo sign-in failed");
    } finally {
      setLoading(false);
    }
  };

  const handleAuthSubmit = async () => {
    setAuthError("");
    if (authMode === "LOGIN") {
      if (!identifier.trim()) return setAuthError("Please enter your email or CNIC.");
      if (password.length < 6) return setAuthError("Password must be at least 6 characters.");
    } else {
      if (fullName.trim().length < 2) return setAuthError("Full name must be at least 2 characters.");
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
        return setAuthError("Please enter a valid email address.");
      }
      if (password.length < 6) return setAuthError("Password must be at least 6 characters.");
    }

    setLoading(true);
    try {
      const endpoint = authMode === "LOGIN" ? "/api/v1/auth/login" : "/api/v1/auth/register";
      const payload =
        authMode === "LOGIN"
          ? { identifier: identifier.trim(), password }
          : { fullName: fullName.trim(), email: email.trim(), password, isFiler: true };

      const res = await mobileFetch<{ token: string; user: AuthUser }>(endpoint, {
        method: "POST",
        body: JSON.stringify(payload),
      });
      setToken(res.token);
      setUser(res.user);
      await loadPortfolioData(res.token);
      setTab("PORTFOLIO");
    } catch (e) {
      setAuthError(e instanceof Error ? e.message : "Authentication failed");
    } finally {
      setLoading(false);
    }
  };

  const handleSignOut = () => {
    setToken(null);
    setUser(null);
    setPortfolios([]);
    setHoldings([]);
    setTab("HOME");
  };

  const handleRecordTrade = async () => {
    if (!token || !portfolios[0]) return;
    setTradeFeedback("");
    if (!tradeSym.trim()) return setTradeFeedback("Error: Enter a stock ticker.");
    if (!(Number(tradeQty) > 0) || !(Number(tradePrice) > 0)) {
      return setTradeFeedback("Error: Quantity and price must be positive.");
    }
    try {
      await mobileFetch(
        "/api/v1/trades/stocks",
        {
          method: "POST",
          body: JSON.stringify({
            portfolioId: portfolios[0].portfolioId,
            symbol: tradeSym.trim().toUpperCase(),
            tradeType: "BUY",
            tradeDate: new Date().toISOString().slice(0, 10),
            quantity: Number(tradeQty),
            pricePerShare: Number(tradePrice),
          }),
        },
        token
      );
      setTradeFeedback("Saved! Trade added to immutable ledger.");
      await loadPortfolioData(token);
    } catch (e) {
      setTradeFeedback(`Error: ${e instanceof Error ? e.message : "Trade failed"}`);
    }
  };

  const totalCash = portfolios.reduce(
    (sum, p) => sum + p.cashAccounts.reduce((s, c) => s + Number(c.balance), 0),
    0
  );
  const totalHoldingsValue = holdings.reduce((sum, h) => sum + h.currentValue, 0);
  const netWorth = totalCash + totalHoldingsValue;

  const filteredFunds = fundReverseQ.trim()
    ? funds.filter((f) =>
        f.topHoldings.some(
          (h) => h.symbol.toUpperCase() === fundReverseQ.trim().toUpperCase()
        )
      )
    : funds;

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar style="light" />

      {/* Polished Top App Header */}
      <View style={styles.header}>
        <View style={styles.brandRow}>
          <View style={styles.logoBox}>
            <Text style={styles.logoLetter}>F</Text>
          </View>
          <View>
            <Text style={styles.brand}>Finora</Text>
            <Text style={styles.subBrand}>PSX &amp; GLOBAL WEALTH</Text>
          </View>
        </View>
        {user ? (
          <TouchableOpacity onPress={handleSignOut} style={styles.logoutPill}>
            <Text style={styles.logoutText}>Sign Out</Text>
          </TouchableOpacity>
        ) : (
          <View style={styles.statusPill}>
            <Text style={styles.statusPillText}>LIVE</Text>
          </View>
        )}
      </View>

      {globalError ? (
        <View style={styles.errorBanner}>
          <Text style={styles.errorBannerText}>{globalError}</Text>
        </View>
      ) : null}

      <ScrollView style={styles.content} contentContainerStyle={{ paddingBottom: 32 }}>
        {loading && <ActivityIndicator color="#10b981" style={{ marginVertical: 10 }} />}

        {/* HOME TAB */}
        {tab === "HOME" && (
          <View style={styles.stack}>
            {user ? (
              <>
                <View style={styles.heroCard}>
                  <Text style={styles.eyebrow}>
                    {user.isDemo ? "DEMO SANDBOX" : "PERSONAL NET WORTH"}
                  </Text>
                  <Text style={styles.heroAmount}>
                    {user.baseCurrency} {netWorth.toLocaleString()}
                  </Text>
                  <Text style={styles.heroSub}>
                    Cash: {user.baseCurrency} {totalCash.toLocaleString()} • Holdings: {user.baseCurrency}{" "}
                    {totalHoldingsValue.toLocaleString()}
                  </Text>
                </View>

                <View style={styles.card}>
                  <Text style={styles.cardTitle}>Investor Profile</Text>
                  <Text style={styles.rowText}>{user.fullName}</Text>
                  <Text style={styles.muted}>{user.email}</Text>
                  <View style={styles.pillRow}>
                    <View style={styles.emeraldPill}>
                      <Text style={styles.emeraldPillText}>
                        {user.isFiler ? "Active Filer" : "Non-Filer"}
                      </Text>
                    </View>
                    <View style={styles.slatePill}>
                      <Text style={styles.slatePillText}>
                        {portfolios.length} Portfolio(s)
                      </Text>
                    </View>
                  </View>
                </View>
              </>
            ) : (
              <View style={styles.card}>
                <View style={styles.segmented}>
                  <TouchableOpacity
                    style={[styles.segBtn, authMode === "LOGIN" && styles.segBtnActive]}
                    onPress={() => {
                      setAuthMode("LOGIN");
                      setAuthError("");
                    }}
                  >
                    <Text style={[styles.segText, authMode === "LOGIN" && styles.segTextActive]}>
                      Sign In
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.segBtn, authMode === "REGISTER" && styles.segBtnActive]}
                    onPress={() => {
                      setAuthMode("REGISTER");
                      setAuthError("");
                    }}
                  >
                    <Text style={[styles.segText, authMode === "REGISTER" && styles.segTextActive]}>
                      Create Account
                    </Text>
                  </TouchableOpacity>
                </View>

                <TouchableOpacity style={styles.demoBtn} onPress={handleQuickDemo}>
                  <Text style={styles.demoBtnText}>1-Click Explore Demo Sandbox</Text>
                </TouchableOpacity>

                {authMode === "REGISTER" ? (
                  <>
                    <TextInput
                      value={fullName}
                      onChangeText={setFullName}
                      placeholder="Full Name"
                      placeholderTextColor="#64748b"
                      style={styles.input}
                    />
                    <TextInput
                      value={email}
                      onChangeText={setEmail}
                      placeholder="Email Address"
                      placeholderTextColor="#64748b"
                      keyboardType="email-address"
                      autoCapitalize="none"
                      style={styles.input}
                    />
                  </>
                ) : (
                  <TextInput
                    value={identifier}
                    onChangeText={setIdentifier}
                    placeholder="Email or CNIC"
                    placeholderTextColor="#64748b"
                    autoCapitalize="none"
                    style={styles.input}
                  />
                )}

                <TextInput
                  value={password}
                  onChangeText={setPassword}
                  placeholder="Password (min 6 chars)"
                  placeholderTextColor="#64748b"
                  secureTextEntry
                  style={styles.input}
                />

                {authError ? (
                  <View style={styles.errorBanner}>
                    <Text style={styles.errorBannerText}>{authError}</Text>
                  </View>
                ) : null}

                <TouchableOpacity style={styles.primaryBtn} onPress={handleAuthSubmit}>
                  <Text style={styles.primaryBtnText}>
                    {authMode === "LOGIN" ? "Sign In" : "Create Account (0.00 PKR)"}
                  </Text>
                </TouchableOpacity>
              </View>
            )}
          </View>
        )}

        {/* SCAN TAB */}
        {tab === "SCAN" && (
          <View style={styles.stack}>
            <Text style={styles.sectionHeader}>SCAN Quantitative Shortlist</Text>
            {scanPicks.map((p) => (
              <View key={p.symbol} style={styles.card}>
                <View style={styles.rowBetween}>
                  <View>
                    <Text style={styles.symbol}>{p.symbol}</Text>
                    <Text style={styles.muted}>{p.name}</Text>
                  </View>
                  <View style={styles.scoreBadge}>
                    <Text style={styles.scoreBadgeText}>{p.compositeScore}/100</Text>
                  </View>
                </View>

                <View style={styles.pillarGrid}>
                  {[
                    ["VAL", p.valueScore],
                    ["GRW", p.growthScore],
                    ["QLT", p.qualityScore],
                    ["DIV", p.incomeScore],
                    ["MOM", p.momentumScore],
                  ].map(([lbl, val]) => (
                    <View key={String(lbl)} style={styles.pillarBox}>
                      <Text style={styles.pillarLbl}>{lbl}</Text>
                      <Text style={styles.pillarVal}>{val}</Text>
                    </View>
                  ))}
                </View>

                {p.reasons.map((r) => (
                  <Text key={r} style={styles.reason}>• {r}</Text>
                ))}
              </View>
            ))}
          </View>
        )}

        {/* STOCKS ANALYZER TAB */}
        {tab === "STOCKS" && (
          <View style={styles.stack}>
            <Text style={styles.sectionHeader}>Live PSX Market (1,000+ Stocks)</Text>
            <TextInput
              value={searchQuery}
              onChangeText={setSearchQuery}
              placeholder="Search ticker or company (e.g. MEBL, OGDC)"
              placeholderTextColor="#64748b"
              style={styles.input}
              autoCapitalize="characters"
            />
            {stocks.map((s) => (
              <View key={s.symbol} style={styles.card}>
                <View style={styles.rowBetween}>
                  <View style={{ flex: 1, paddingRight: 8 }}>
                    <Text style={styles.symbol}>{s.symbol}</Text>
                    <Text style={styles.muted} numberOfLines={1}>{s.name}</Text>
                  </View>
                  <View style={{ alignItems: "flex-end" }}>
                    <Text style={styles.priceText}>
                      {s.latestClose ? `PKR ${Number(s.latestClose).toFixed(2)}` : "—"}
                    </Text>
                    <Text style={styles.tinyMuted}>{s.latestDate ?? "No EOD"}</Text>
                  </View>
                </View>
              </View>
            ))}
          </View>
        )}

        {/* PORTFOLIO TAB */}
        {tab === "PORTFOLIO" && (
          <View style={styles.stack}>
            <Text style={styles.sectionHeader}>Live Portfolio &amp; Trade Ledger</Text>
            {!token ? (
              <View style={styles.card}>
                <Text style={styles.muted}>Sign in on the Home tab to manage your holdings.</Text>
                <TouchableOpacity style={styles.primaryBtn} onPress={() => setTab("HOME")}>
                  <Text style={styles.primaryBtnText}>Go to Sign In</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <>
                <View style={styles.card}>
                  <Text style={styles.cardTitle}>Record Buy Trade</Text>
                  <TextInput value={tradeSym} onChangeText={setTradeSym} placeholder="Ticker" placeholderTextColor="#64748b" style={styles.input} autoCapitalize="characters" />
                  <View style={styles.rowGap}>
                    <TextInput value={tradeQty} onChangeText={setTradeQty} placeholder="Qty" keyboardType="numeric" placeholderTextColor="#64748b" style={[styles.input, { flex: 1 }]} />
                    <TextInput value={tradePrice} onChangeText={setTradePrice} placeholder="Price" keyboardType="numeric" placeholderTextColor="#64748b" style={[styles.input, { flex: 1 }]} />
                  </View>
                  <TouchableOpacity style={styles.primaryBtn} onPress={handleRecordTrade}>
                    <Text style={styles.primaryBtnText}>Record Trade</Text>
                  </TouchableOpacity>
                  {tradeFeedback ? (
                    <Text style={tradeFeedback.startsWith("Error") ? styles.errorText : styles.positive}>
                      {tradeFeedback}
                    </Text>
                  ) : null}
                </View>

                {holdings.length === 0 ? (
                  <View style={styles.card}>
                    <Text style={styles.muted}>No holdings yet. Record your first trade above!</Text>
                  </View>
                ) : (
                  holdings.map((h) => (
                    <View key={h.symbol} style={styles.card}>
                      <View style={styles.rowBetween}>
                        <Text style={styles.symbol}>{h.symbol}</Text>
                        <Text style={h.unrealizedPnL >= 0 ? styles.positive : styles.errorText}>
                          {h.unrealizedPnL >= 0 ? "+" : ""}PKR {h.unrealizedPnL.toLocaleString()} ({h.unrealizedPnLPercentage}%)
                        </Text>
                      </View>
                      <Text style={styles.rowText}>
                        Qty: {h.quantity.toLocaleString()} • Avg: {h.averageCost.toFixed(2)} • Now: {h.currentPrice.toFixed(2)}
                      </Text>
                    </View>
                  ))
                )}
              </>
            )}
          </View>
        )}

        {/* MORE TAB (FUNDS, COMPARE, TOOLS) */}
        {tab === "MORE" && (
          <View style={styles.stack}>
            <View style={styles.segmented}>
              {(["FUNDS", "COMPARE", "TOOLS"] as MoreSection[]).map((sec) => (
                <TouchableOpacity
                  key={sec}
                  style={[styles.segBtn, moreSection === sec && styles.segBtnActive]}
                  onPress={() => setMoreSection(sec)}
                >
                  <Text style={[styles.segText, moreSection === sec && styles.segTextActive]}>
                    {sec}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {moreSection === "FUNDS" && (
              <>
                <TextInput
                  value={fundReverseQ}
                  onChangeText={setFundReverseQ}
                  placeholder="Reverse search ticker in funds (e.g. MEBL)"
                  placeholderTextColor="#64748b"
                  style={styles.input}
                  autoCapitalize="characters"
                />
                {filteredFunds.map((f) => (
                  <View key={f.compositionId} style={styles.card}>
                    <Text style={styles.symbol}>{f.name}</Text>
                    <Text style={styles.muted}>{f.category} • {f.riskProfile} Risk</Text>
                    {f.topHoldings.slice(0, 5).map((h) => (
                      <Text key={h.symbol} style={styles.reason}>• {h.symbol}: {h.weightPercent}%</Text>
                    ))}
                  </View>
                ))}
              </>
            )}

            {moreSection === "COMPARE" &&
              compareSeries.map((s) => (
                <View key={s.id} style={styles.card}>
                  <View style={styles.rowBetween}>
                    <Text style={styles.symbol}>{s.label}</Text>
                    <Text style={styles.positive}>
                      {s.totalReturnPercent >= 0 ? "+" : ""}{s.totalReturnPercent}%
                    </Text>
                  </View>
                  <Text style={styles.muted}>{s.category}</Text>
                </View>
              ))}

            {moreSection === "TOOLS" && (
              <>
                <View style={styles.card}>
                  <Text style={styles.cardTitle}>SIP Calculator (18% p.a. / 10 Yrs)</Text>
                  <TextInput value={sipMonthly} onChangeText={setSipMonthly} keyboardType="numeric" style={styles.input} />
                  <Text style={styles.rowText}>Invested: PKR {sipResult.totalInvested.toLocaleString()}</Text>
                  <Text style={styles.positive}>Future Value: PKR {sipResult.futureValue.toLocaleString()}</Text>
                </View>
                <View style={styles.card}>
                  <Text style={styles.cardTitle}>FBR Sec 37A CGT (PKR 150,000 Gain)</Text>
                  <Text style={styles.rowText}>
                    {user?.isFiler === false ? "Non-Filer" : "Active Filer"} (&lt;1Y @ {cgtResult.cgtRatePercent}%): Tax PKR{" "}
                    {cgtResult.taxAmount.toLocaleString()}
                  </Text>
                </View>
              </>
            )}
          </View>
        )}
      </ScrollView>

      {/* Clean 5-Item Bottom Navigation */}
      <View style={styles.bottomBar}>
        {(["HOME", "SCAN", "STOCKS", "PORTFOLIO", "MORE"] as Tab[]).map((t) => {
          const active = tab === t;
          return (
            <TouchableOpacity key={t} onPress={() => setTab(t)} style={styles.bottomTab}>
              <View style={[styles.tabIndicator, active && styles.tabIndicatorActive]} />
              <Text style={[styles.bottomLabel, active && styles.bottomLabelActive]}>{t}</Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#060a13" },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: "#1e293b", backgroundColor: "#090d16" },
  brandRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  logoBox: { width: 34, height: 34, borderRadius: 10, backgroundColor: "#10b981", alignItems: "center", justifyContent: "center" },
  logoLetter: { color: "#020617", fontSize: 18, fontWeight: "900" },
  brand: { color: "#ffffff", fontSize: 18, fontWeight: "800" },
  subBrand: { color: "#64748b", fontSize: 10, fontWeight: "700", letterSpacing: 0.8 },
  statusPill: { backgroundColor: "#064e3b", paddingHorizontal: 10, paddingVertical: 4, borderRadius: 99 },
  statusPillText: { color: "#34d399", fontSize: 11, fontWeight: "700" },
  logoutPill: { borderWidth: 1, borderColor: "#334155", paddingHorizontal: 10, paddingVertical: 5, borderRadius: 8 },
  logoutText: { color: "#e2e8f0", fontSize: 12, fontWeight: "600" },
  content: { flex: 1, padding: 16 },
  stack: { gap: 12 },
  sectionHeader: { color: "#ffffff", fontSize: 18, fontWeight: "800", marginBottom: 4 },
  heroCard: { backgroundColor: "#0f172a", borderRadius: 20, padding: 20, borderWidth: 1, borderColor: "#10b98144" },
  eyebrow: { color: "#34d399", fontSize: 11, fontWeight: "700", letterSpacing: 1 },
  heroAmount: { color: "#ffffff", fontSize: 30, fontWeight: "900", marginVertical: 6 },
  heroSub: { color: "#94a3b8", fontSize: 12 },
  card: { backgroundColor: "#0f172a", borderRadius: 16, padding: 16, borderWidth: 1, borderColor: "#1e293b" },
  cardTitle: { color: "#ffffff", fontSize: 15, fontWeight: "700", marginBottom: 8 },
  pillRow: { flexDirection: "row", gap: 8, marginTop: 10 },
  emeraldPill: { backgroundColor: "#064e3b", paddingHorizontal: 10, paddingVertical: 4, borderRadius: 99 },
  emeraldPillText: { color: "#34d399", fontSize: 11, fontWeight: "700" },
  slatePill: { backgroundColor: "#1e293b", paddingHorizontal: 10, paddingVertical: 4, borderRadius: 99 },
  slatePillText: { color: "#cbd5e1", fontSize: 11, fontWeight: "600" },
  segmented: { flexDirection: "row", backgroundColor: "#060a13", borderRadius: 12, padding: 4, marginBottom: 12 },
  segBtn: { flex: 1, paddingVertical: 8, alignItems: "center", borderRadius: 8 },
  segBtnActive: { backgroundColor: "#1e293b" },
  segText: { color: "#64748b", fontSize: 12, fontWeight: "700" },
  segTextActive: { color: "#ffffff" },
  demoBtn: { borderWidth: 1, borderColor: "#f59e0b66", backgroundColor: "#f59e0b18", borderRadius: 12, padding: 12, alignItems: "center", marginBottom: 12 },
  demoBtnText: { color: "#fcd34d", fontWeight: "700", fontSize: 13 },
  input: { backgroundColor: "#060a13", borderWidth: 1, borderColor: "#1e293b", borderRadius: 12, paddingHorizontal: 12, paddingVertical: 11, color: "#ffffff", fontSize: 14, marginBottom: 10 },
  primaryBtn: { backgroundColor: "#10b981", borderRadius: 12, padding: 13, alignItems: "center", marginTop: 4 },
  primaryBtnText: { color: "#020617", fontWeight: "800", fontSize: 14 },
  errorBanner: { backgroundColor: "#4c0519", borderWidth: 1, borderColor: "#be123c", borderRadius: 10, padding: 10, marginHorizontal: 16, marginTop: 8 },
  errorBannerText: { color: "#fda4af", fontSize: 12, fontWeight: "600" },
  errorText: { color: "#fb7185", fontSize: 12, marginTop: 6 },
  positive: { color: "#34d399", fontSize: 13, fontWeight: "700", marginTop: 4 },
  muted: { color: "#94a3b8", fontSize: 12 },
  tinyMuted: { color: "#64748b", fontSize: 11, marginTop: 2 },
  rowText: { color: "#e2e8f0", fontSize: 14, marginTop: 4 },
  rowBetween: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  rowGap: { flexDirection: "row", gap: 8 },
  symbol: { color: "#ffffff", fontSize: 17, fontWeight: "800" },
  priceText: { color: "#ffffff", fontSize: 15, fontWeight: "700" },
  scoreBadge: { backgroundColor: "#064e3b", paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8 },
  scoreBadgeText: { color: "#34d399", fontSize: 13, fontWeight: "800" },
  pillarGrid: { flexDirection: "row", gap: 6, marginVertical: 10 },
  pillarBox: { flex: 1, backgroundColor: "#060a13", borderRadius: 8, paddingVertical: 6, alignItems: "center" },
  pillarLbl: { color: "#64748b", fontSize: 10, fontWeight: "700" },
  pillarVal: { color: "#ffffff", fontSize: 13, fontWeight: "800", marginTop: 2 },
  reason: { color: "#cbd5e1", fontSize: 12, marginTop: 3 },
  bottomBar: { flexDirection: "row", borderTopWidth: 1, borderTopColor: "#1e293b", backgroundColor: "#090d16", paddingBottom: 8 },
  bottomTab: { flex: 1, alignItems: "center", paddingTop: 6 },
  tabIndicator: { width: 24, height: 3, borderRadius: 2, backgroundColor: "transparent", marginBottom: 4 },
  tabIndicatorActive: { backgroundColor: "#10b981" },
  bottomLabel: { color: "#64748b", fontSize: 11, fontWeight: "700" },
  bottomLabelActive: { color: "#10b981" },
});
