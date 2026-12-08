import React, { useState } from "react";
import {
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { StatusBar } from "expo-status-bar";
import { scoreStockForScan, calculateSIP } from "@finora/finance";

type Tab = "HOME" | "SCAN" | "COMPARE" | "FUNDS" | "TOOLS";

const SAMPLE_STOCKS = [
  { symbol: "MEBL", name: "Meezan Bank", exchangeCode: "PSX", price: 246, peRatio: 4.6, pbRatio: 1.75, roePercent: 38.5, debtToEquity: 0.12, dividendYieldPercent: 11.4, revenueGrowthYoYPercent: 28.2, profitGrowthYoYPercent: 31.0, rsi14: 59, sma50: 234, sma200: 210 },
  { symbol: "OGDC", name: "Oil & Gas Dev Co.", exchangeCode: "PSX", price: 198.5, peRatio: 4.8, pbRatio: 0.72, roePercent: 18.2, debtToEquity: 0.05, dividendYieldPercent: 7.5, revenueGrowthYoYPercent: 16.4, profitGrowthYoYPercent: 24.1, rsi14: 56, sma50: 186, sma200: 162 },
  { symbol: "LUCK", name: "Lucky Cement", exchangeCode: "PSX", price: 985, peRatio: 6.9, pbRatio: 1.15, roePercent: 21.0, debtToEquity: 0.31, dividendYieldPercent: 2.1, revenueGrowthYoYPercent: 18.5, profitGrowthYoYPercent: 28.9, rsi14: 61, sma50: 930, sma200: 845 },
];

export default function App() {
  const [tab, setTab] = useState<Tab>("HOME");

  const scanPicks = SAMPLE_STOCKS.map((s) => ({
    ...s,
    scan: scoreStockForScan({ ...s, sectorAvgPe: 7.5 }),
  })).sort((a, b) => b.scan.compositeScore - a.scan.compositeScore);

  const sipPreview = calculateSIP(25000, 18, 10);

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar style="light" />
      <View style={styles.header}>
        <Text style={styles.brand}>Finora</Text>
        <Text style={styles.badge}>PSX + GLOBAL</Text>
      </View>

      <ScrollView style={styles.content} contentContainerStyle={{ paddingBottom: 24 }}>
        {tab === "HOME" && (
          <View style={styles.section}>
            <View style={styles.card}>
              <Text style={styles.muted}>TOTAL NET WORTH</Text>
              <Text style={styles.heroValue}>PKR 2,255,000</Text>
              <Text style={styles.positive}>+24.8% All-Time • XIRR 31.4%</Text>
            </View>
            <View style={styles.card}>
              <Text style={styles.cardTitle}>5-Asset Allocation</Text>
              <Text style={styles.rowText}>PSX Equities: 48.5% (PKR 1,094,200)</Text>
              <Text style={styles.rowText}>Mutual Funds: 23.1% (PKR 520,000)</Text>
              <Text style={styles.rowText}>24K Gold (PMEX): 12.3% (PKR 276,500)</Text>
              <Text style={styles.rowText}>Cash & Banks: 16.1% (PKR 364,300)</Text>
            </View>
          </View>
        )}

        {tab === "SCAN" && (
          <View style={styles.section}>
            <Text style={styles.cardTitle}>SCAN Quantitative Picks</Text>
            {scanPicks.map((p) => (
              <View key={p.symbol} style={styles.card}>
                <View style={styles.rowBetween}>
                  <Text style={styles.symbol}>{p.symbol}</Text>
                  <Text style={styles.score}>{p.scan.compositeScore}/100</Text>
                </View>
                <Text style={styles.muted}>
                  {p.name} • {p.scan.signal.replace("_", " ")}
                </Text>
                {p.scan.reasons.map((r) => (
                  <Text key={r} style={styles.reason}>
                    • {r}
                  </Text>
                ))}
              </View>
            ))}
          </View>
        )}

        {tab === "COMPARE" && (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Index vs. Portfolio vs. Funds</Text>
            <Text style={styles.rowText}>My Portfolio: +26.5% (+6.2% Alpha)</Text>
            <Text style={styles.rowText}>KMI-30 Islamic: +20.2%</Text>
            <Text style={styles.rowText}>KSE-100 Index: +21.5%</Text>
            <Text style={styles.rowText}>Al Meezan Mutual Fund: +24.9%</Text>
          </View>
        )}

        {tab === "FUNDS" && (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Mutual Fund Compositions</Text>
            <Text style={styles.rowText}>Al Meezan Mutual Fund (AMMF)</Text>
            <Text style={styles.muted}>Top Holdings: MEBL (14.2%), OGDC (11.8%), LUCK (9.6%)</Text>
          </View>
        )}

        {tab === "TOOLS" && (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>SIP & Tax Calculators</Text>
            <Text style={styles.rowText}>
              PKR 25,000/mo @ 18% for 10 yrs = PKR {sipPreview.futureValue.toLocaleString()}
            </Text>
          </View>
        )}
      </ScrollView>

      {/* 5-Tab Bottom Navigation */}
      <View style={styles.tabBar}>
        {(["HOME", "SCAN", "COMPARE", "FUNDS", "TOOLS"] as Tab[]).map((t) => (
          <TouchableOpacity key={t} onPress={() => setTab(t)} style={styles.tabBtn}>
            <Text style={[styles.tabLabel, tab === t && styles.tabLabelActive]}>{t}</Text>
          </TouchableOpacity>
        ))}
      </View>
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
  heroValue: { color: "#ffffff", fontSize: 28, fontWeight: "800", marginVertical: 6 },
  positive: { color: "#34d399", fontSize: 13, fontWeight: "600" },
  muted: { color: "#94a3b8", fontSize: 12, marginBottom: 6 },
  rowText: { color: "#e2e8f0", fontSize: 14, marginVertical: 3 },
  rowBetween: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  symbol: { color: "#ffffff", fontSize: 18, fontWeight: "700" },
  score: { color: "#34d399", fontSize: 16, fontWeight: "800" },
  reason: { color: "#cbd5e1", fontSize: 12, marginTop: 3 },
  tabBar: { flexDirection: "row", borderTopWidth: 1, borderTopColor: "#1e293b", backgroundColor: "#090d16", paddingVertical: 10 },
  tabBtn: { flex: 1, alignItems: "center" },
  tabLabel: { color: "#64748b", fontSize: 11, fontWeight: "600" },
  tabLabelActive: { color: "#34d399" },
});
