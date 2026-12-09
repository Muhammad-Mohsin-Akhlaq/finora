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

type Tab = "HOME" | "SCAN" | "ANALYZER" | "PORTFOLIO" | "FUNDS" | "COMPARE" | "TOOLS";

interface ScanPick {
  symbol: string;
  name: string;
  compositeScore: number;
  signal: string;
  reasons: string[];
}

interface MarketStock {
  symbol: string;
  name: string;
  latestClose: string | null;
  latestDate: string | null;
}

interface PortfolioItem {
  portfolioId: number;
  portfolioName: string;
  institutionName: string | null;
}

interface HoldingItem {
  symbol: string;
  name: string;
  quantity: number;
  averageCost: number;
  currentPrice: number;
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
  const [token, setToken] = useState<string | null>(null);
  const [userEmail, setUserEmail] = useState<string | null>(null);

  // Login
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [authError, setAuthError] = useState("");

  // Live data
  const [scanPicks, setScanPicks] = useState<ScanPick[]>([]);
  const [stocks, setStocks] = useState<MarketStock[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [portfolios, setPortfolios] = useState<PortfolioItem[]>([]);
  const [holdings, setHoldings] = useState<HoldingItem[]>([]);
  const [funds, setFunds] = useState<FundCompItem[]>([]);
  const [fundReverseQ, setFundReverseQ] = useState("");
  const [compareSeries, setCompareSeries] = useState<CompareSeriesItem[]>([]);
  const [loading, setLoading] = useState(false);

  // Quick Trade Form
  const [tradeSym, setTradeSym] = useState("MEBL");
  const [tradeQty, setTradeQty] = useState("100");
  const [tradePrice, setTradePrice] = useState("246");
  const [tradeMsg, setTradeMsg] = useState("");

  // Calculators
  const [sipMonthly, setSipMonthly] = useState("25000");
  const sipResult = calculateSIP(Number(sipMonthly) || 0, 18, 10);
  const cgtResult = calculateCapitalGainsTax(150000, 180, {
    jurisdiction: "PK",
    isFiler: true,
    zakatExempt: false,
  });

  useEffect(() => {
    mobileFetch<{ picks: ScanPick[] }>("/api/v1/scan/shortlist?minScore=60")
      .then((res) => setScanPicks(res.picks.slice(0, 30)))
      .catch(() => {});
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
      .catch(() => {});
  }, [searchQuery]);

  const loadPortfolioData = async (jwt: string) => {
    setLoading(true);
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
      }
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  };

  const handleQuickDemo = async () => {
    setAuthError("");
    setLoading(true);
    try {
      const res = await mobileFetch<{ token: string; user: { email: string } }>(
        "/api/v1/auth/quick-demo",
        { method: "POST" }
      );
      setToken(res.token);
      setUserEmail(res.user.email);
      await loadPortfolioData(res.token);
      setTab("PORTFOLIO");
    } catch (e) {
      setAuthError(e instanceof Error ? e.message : "Demo sign-in failed");
    } finally {
      setLoading(false);
    }
  };

  const handleLogin = async () => {
    setAuthError("");
    setLoading(true);
    try {
      const res = await mobileFetch<{ token: string; user: { email: string } }>(
        "/api/v1/auth/login",
        {
          method: "POST",
          body: JSON.stringify({ identifier, password }),
        }
      );
      setToken(res.token);
      setUserEmail(res.user.email);
      await loadPortfolioData(res.token);
      setTab("PORTFOLIO");
    } catch (e) {
      setAuthError(e instanceof Error ? e.message : "Login failed");
    } finally {
      setLoading(false);
    }
  };

  const handleRecordTrade = async () => {
    if (!token || !portfolios[0]) return;
    setTradeMsg("");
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
      setTradeMsg("Trade recorded!");
      await loadPortfolioData(token);
    } catch (e) {
      setTradeMsg(e instanceof Error ? e.message : "Trade failed");
    }
  };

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
      <View style={styles.header}>
        <Text style={styles.brand}>Finora</Text>
        <Text style={styles.badge}>{userEmail ?? "PSX + GLOBAL"}</Text>
      </View>

      <ScrollView style={styles.content} contentContainerStyle={{ paddingBottom: 28 }}>
        {loading && <ActivityIndicator color="#34d399" style={{ marginBottom: 12 }} />}

        {tab === "HOME" && (
          <View style={styles.section}>
            <View style={styles.card}>
              <Text style={styles.muted}>LIVE API CONNECTED</Text>
              <Text style={styles.heroValue}>Finora Wealth</Text>
              <Text style={styles.positive}>
                {token ? `Signed in as ${userEmail}` : "Sign in or try 1-Click Demo Sandbox"}
              </Text>
            </View>

            {!token ? (
              <View style={styles.card}>
                <Text style={styles.cardTitle}>Account Access</Text>
                <TouchableOpacity style={styles.primaryBtn} onPress={handleQuickDemo}>
                  <Text style={styles.primaryBtnText}>1-Click Explore Demo Sandbox</Text>
                </TouchableOpacity>
                <TextInput
                  value={identifier}
                  onChangeText={setIdentifier}
                  placeholder="Email or CNIC"
                  placeholderTextColor="#64748b"
                  style={styles.input}
                  autoCapitalize="none"
                />
                <TextInput
                  value={password}
                  onChangeText={setPassword}
                  placeholder="Password"
                  placeholderTextColor="#64748b"
                  secureTextEntry
                  style={styles.input}
                />
                {authError ? <Text style={styles.errorText}>{authError}</Text> : null}
                <TouchableOpacity style={styles.secondaryBtn} onPress={handleLogin}>
                  <Text style={styles.secondaryBtnText}>Sign In</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <View style={styles.card}>
                <Text style={styles.cardTitle}>Your Portfolios ({portfolios.length})</Text>
                {portfolios.map((p) => (
                  <Text key={p.portfolioId} style={styles.rowText}>
                    • {p.portfolioName} ({p.institutionName ?? "Personal"})
                  </Text>
                ))}
              </View>
            )}
          </View>
        )}

        {tab === "SCAN" && (
          <View style={styles.section}>
            <Text style={styles.cardTitle}>Live SCAN Quantitative Picks ({scanPicks.length})</Text>
            {scanPicks.map((p) => (
              <View key={p.symbol} style={styles.card}>
                <View style={styles.rowBetween}>
                  <Text style={styles.symbol}>{p.symbol}</Text>
                  <Text style={styles.score}>{p.compositeScore}/100</Text>
                </View>
                <Text style={styles.muted}>
                  {p.name} • {p.signal.replace("_", " ")}
                </Text>
                {p.reasons.map((r) => (
                  <Text key={r} style={styles.reason}>• {r}</Text>
                ))}
              </View>
            ))}
          </View>
        )}

        {tab === "ANALYZER" && (
          <View style={styles.section}>
            <Text style={styles.cardTitle}>Live PSX Market Search</Text>
            <TextInput
              value={searchQuery}
              onChangeText={setSearchQuery}
              placeholder="Search 1,000+ PSX stocks (e.g. MEBL, OGDC)"
              placeholderTextColor="#64748b"
              style={styles.input}
              autoCapitalize="characters"
            />
            {stocks.map((s) => (
              <View key={s.symbol} style={styles.card}>
                <View style={styles.rowBetween}>
                  <Text style={styles.symbol}>{s.symbol}</Text>
                  <Text style={styles.score}>
                    {s.latestClose ? `PKR ${Number(s.latestClose).toFixed(2)}` : "—"}
                  </Text>
                </View>
                <Text style={styles.muted}>{s.name} • {s.latestDate ?? "No EOD"}</Text>
              </View>
            ))}
          </View>
        )}

        {tab === "PORTFOLIO" && (
          <View style={styles.section}>
            <Text style={styles.cardTitle}>Live Portfolio &amp; Trade Entry</Text>
            {!token ? (
              <View style={styles.card}>
                <Text style={styles.muted}>Sign in on Home tab to view live holdings.</Text>
                <TouchableOpacity style={styles.primaryBtn} onPress={handleQuickDemo}>
                  <Text style={styles.primaryBtnText}>Load Demo Portfolio</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <>
                <View style={styles.card}>
                  <Text style={styles.cardTitle}>Quick Buy Trade</Text>
                  <TextInput value={tradeSym} onChangeText={setTradeSym} placeholder="Ticker" placeholderTextColor="#64748b" style={styles.input} autoCapitalize="characters" />
                  <TextInput value={tradeQty} onChangeText={setTradeQty} placeholder="Qty" keyboardType="numeric" placeholderTextColor="#64748b" style={styles.input} />
                  <TextInput value={tradePrice} onChangeText={setTradePrice} placeholder="Price (PKR)" keyboardType="numeric" placeholderTextColor="#64748b" style={styles.input} />
                  <TouchableOpacity style={styles.primaryBtn} onPress={handleRecordTrade}>
                    <Text style={styles.primaryBtnText}>Record Buy Trade</Text>
                  </TouchableOpacity>
                  {tradeMsg ? <Text style={styles.positive}>{tradeMsg}</Text> : null}
                </View>
                {holdings.map((h) => (
                  <View key={h.symbol} style={styles.card}>
                    <View style={styles.rowBetween}>
                      <Text style={styles.symbol}>{h.symbol}</Text>
                      <Text style={h.unrealizedPnL >= 0 ? styles.positive : styles.errorText}>
                        {h.unrealizedPnL >= 0 ? "+" : ""}PKR {h.unrealizedPnL.toLocaleString()} ({h.unrealizedPnLPercentage}%)
                      </Text>
                    </View>
                    <Text style={styles.rowText}>
                      Qty: {h.quantity} • Avg: {h.averageCost} • Now: {h.currentPrice}
                    </Text>
                  </View>
                ))}
              </>
            )}
          </View>
        )}

        {tab === "FUNDS" && (
          <View style={styles.section}>
            <Text style={styles.cardTitle}>Mutual Fund Compositions &amp; Reverse Search</Text>
            <TextInput
              value={fundReverseQ}
              onChangeText={setFundReverseQ}
              placeholder="Reverse search ticker (e.g. MEBL, OGDC)"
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
          </View>
        )}

        {tab === "COMPARE" && (
          <View style={styles.section}>
            <Text style={styles.cardTitle}>Index vs. Mutual Funds Return</Text>
            {compareSeries.map((s) => (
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
          </View>
        )}

        {tab === "TOOLS" && (
          <View style={styles.section}>
            <View style={styles.card}>
              <Text style={styles.cardTitle}>SIP Compounding Calculator (18% / 10Y)</Text>
              <TextInput value={sipMonthly} onChangeText={setSipMonthly} keyboardType="numeric" style={styles.input} />
              <Text style={styles.rowText}>Invested: PKR {sipResult.totalInvested.toLocaleString()}</Text>
              <Text style={styles.positive}>Future Value: PKR {sipResult.futureValue.toLocaleString()}</Text>
            </View>
            <View style={styles.card}>
              <Text style={styles.cardTitle}>FBR Sec 37A CGT (Sample PKR 150k Gain)</Text>
              <Text style={styles.rowText}>
                Active Filer (&lt;1Y @ {cgtResult.cgtRatePercent}%): Tax PKR {cgtResult.taxAmount.toLocaleString()}
              </Text>
            </View>
          </View>
        )}
      </ScrollView>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.tabBarWrap} contentContainerStyle={styles.tabBar}>
        {(["HOME", "SCAN", "ANALYZER", "PORTFOLIO", "FUNDS", "COMPARE", "TOOLS"] as Tab[]).map((t) => (
          <TouchableOpacity key={t} onPress={() => setTab(t)} style={styles.tabBtn}>
            <Text style={[styles.tabLabel, tab === t && styles.tabLabelActive]}>{t}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#090d16" },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", padding: 16, borderBottomWidth: 1, borderBottomColor: "#1e293b" },
  brand: { color: "#ffffff", fontSize: 20, fontWeight: "700" },
  badge: { color: "#34d399", fontSize: 11, fontWeight: "700", backgroundColor: "#064e3b", paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6 },
  content: { flex: 1, padding: 16 },
  section: { gap: 12 },
  card: { backgroundColor: "#111827", borderRadius: 16, padding: 16, borderWidth: 1, borderColor: "#1f2937", marginBottom: 12 },
  cardTitle: { color: "#ffffff", fontSize: 16, fontWeight: "700", marginBottom: 8 },
  heroValue: { color: "#ffffff", fontSize: 26, fontWeight: "800", marginVertical: 4 },
  positive: { color: "#34d399", fontSize: 13, fontWeight: "600" },
  errorText: { color: "#fb7185", fontSize: 12, marginVertical: 4 },
  muted: { color: "#94a3b8", fontSize: 12, marginBottom: 6 },
  rowText: { color: "#e2e8f0", fontSize: 14, marginVertical: 3 },
  rowBetween: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  symbol: { color: "#ffffff", fontSize: 18, fontWeight: "700" },
  score: { color: "#34d399", fontSize: 16, fontWeight: "800" },
  reason: { color: "#cbd5e1", fontSize: 12, marginTop: 3 },
  input: { backgroundColor: "#090d16", borderWidth: 1, borderColor: "#1f2937", borderRadius: 10, padding: 10, color: "#ffffff", marginVertical: 6 },
  primaryBtn: { backgroundColor: "#10b981", borderRadius: 10, padding: 12, alignItems: "center", marginVertical: 6 },
  primaryBtnText: { color: "#020617", fontWeight: "700", fontSize: 14 },
  secondaryBtn: { backgroundColor: "#1e293b", borderRadius: 10, padding: 12, alignItems: "center", marginTop: 6 },
  secondaryBtnText: { color: "#ffffff", fontWeight: "600", fontSize: 14 },
  tabBarWrap: { maxHeight: 48, borderTopWidth: 1, borderTopColor: "#1e293b", backgroundColor: "#090d16" },
  tabBar: { flexDirection: "row", alignItems: "center", paddingHorizontal: 8 },
  tabBtn: { paddingHorizontal: 12, paddingVertical: 12 },
  tabLabel: { color: "#64748b", fontSize: 11, fontWeight: "600" },
  tabLabelActive: { color: "#34d399" },
});
