import { useState, useMemo, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useIsMobile } from "../hooks/useIsMobile.js";
import {
  TAX_CONFIG,
  DEFAULT_CALCULATOR_INPUTS,
  TAX_CALC_SEO,
  COMPARISON_ROWS,
  TAX_FAQ_ITEMS,
  calculateTaxComparison,
} from "../config/taxAccounts.js";
import { fmt } from "../lib/formatters.js";
import { SITE_URL, useSEO } from "../lib/seo.js";
import Icon from "../components/edukacja/Icon.jsx";
import Breadcrumbs from "../components/edukacja/Breadcrumbs.jsx";
import FAQSection from "../components/edukacja/FAQSection.jsx";

function fmtPln(v, decimals = 0) {
  if (v == null || Number.isNaN(Number(v))) return "b.d.";
  return `${fmt(Math.round(v * 10 ** decimals) / 10 ** decimals, decimals)} zł`;
}

function fmtSignedPln(v) {
  if (v == null || Number.isNaN(Number(v))) return "b.d.";
  const rounded = Math.round(v);
  if (rounded > 0) return `+${fmt(rounded, 0)} zł`;
  if (rounded < 0) return `${fmt(rounded, 0)} zł`;
  return "0 zł";
}

function ComparisonChart({ series, theme, isMobile }) {
  if (!series || series.length < 2) return null;

  const width = 680;
  const height = isMobile ? 220 : 250;
  const padL = 64;
  const padR = 20;
  const padT = 18;
  const padB = 28;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;

  const allVals = series.flatMap((d) => [d.standardNet, d.ikeNet, d.ikzeNet, d.okiNet]);
  const maxVal = Math.max(1000, ...allVals);
  const minVal = Math.min(0, ...allVals);
  const range = Math.max(1, maxVal - minVal);

  const toX = (idx) => padL + (idx / Math.max(1, series.length - 1)) * plotW;
  const toY = (val) => padT + plotH - ((val - minVal) / range) * plotH;

  const buildPoints = (key) =>
    series.map((d, i) => `${toX(i).toFixed(1)},${toY(d[key]).toFixed(1)}`).join(" ");

  const lines = [
    { key: "ikeNet", label: "IKE", color: theme.green, dashed: false },
    { key: "ikzeNet", label: "IKZE", color: theme.accent, dashed: false },
    { key: "okiNet", label: "OKI 2027", color: "#f59e0b", dashed: false },
    { key: "standardNet", label: "Zwykłe konto", color: theme.textMuted, dashed: true },
  ];

  const last = series[series.length - 1];
  const gridSteps = [0.25, 0.5, 0.75, 1];

  return (
    <div
      style={{
        background: theme.bgCard,
        border: `1px solid ${theme.border}`,
        borderRadius: 12,
        padding: isMobile ? 16 : 20,
      }}
    >
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          justifyContent: "space-between",
          alignItems: "center",
          gap: 12,
          marginBottom: 12,
        }}
      >
        <div>
          <div
            style={{
              fontSize: 11,
              fontWeight: 600,
              textTransform: "uppercase",
              letterSpacing: "0.06em",
              color: theme.textSecondary,
            }}
          >
            Symulacja kapitału netto w czasie
          </div>
          <div style={{ fontSize: 15, fontWeight: 700, color: theme.textBright, marginTop: 2 }}>
            Porównanie przyrostu wartości po uwzględnieniu podatków
          </div>
        </div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 12 }}>
          {lines.map((ln) => (
            <div
              key={ln.key}
              style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: 12, color: theme.textSecondary }}
            >
              <span
                style={{
                  width: 14,
                  height: 2,
                  background: ln.color,
                  borderBottom: ln.dashed ? `2px dashed ${ln.color}` : "none",
                  display: "inline-block",
                }}
              />
              <span>{ln.label}:</span>
              <span
                style={{
                  fontFamily: "var(--font-mono)",
                  fontVariantNumeric: "tabular-nums",
                  color: theme.textBright,
                  fontWeight: 600,
                }}
              >
                {fmtPln(last[ln.key])}
              </span>
            </div>
          ))}
        </div>
      </div>

      <svg viewBox={`0 0 ${width} ${height}`} style={{ width: "100%", height: "auto", display: "block" }}>
        {gridSteps.map((step) => {
          const val = minVal + range * step;
          const y = toY(val);
          const label =
            val >= 1_000_000
              ? `${fmt(val / 1_000_000, 1)} mln`
              : val >= 1_000
                ? `${Math.round(val / 1_000)} tys.`
                : `${Math.round(val)}`;
          return (
            <g key={step}>
              <line x1={padL} y1={y} x2={width - padR} y2={y} stroke={theme.border} strokeWidth="1" />
              <text
                x={padL - 8}
                y={y + 4}
                textAnchor="end"
                fontSize="10"
                fill={theme.textMuted}
                fontFamily="var(--font-mono)"
              >
                {label}
              </text>
            </g>
          );
        })}

        {lines.map((ln) => (
          <polyline
            key={ln.key}
            fill="none"
            stroke={ln.color}
            strokeWidth={ln.dashed ? "1.8" : "2.4"}
            strokeDasharray={ln.dashed ? "5 4" : undefined}
            strokeLinejoin="round"
            strokeLinecap="round"
            points={buildPoints(ln.key)}
          />
        ))}

        <text
          x={padL}
          y={height - 6}
          textAnchor="start"
          fontSize="10"
          fill={theme.textMuted}
          fontFamily="var(--font-mono)"
        >
          Rok 1
        </text>
        {series.length > 4 && (
          <text
            x={toX(Math.floor(series.length / 2))}
            y={height - 6}
            textAnchor="middle"
            fontSize="10"
            fill={theme.textMuted}
            fontFamily="var(--font-mono)"
          >
            Rok {series[Math.floor(series.length / 2)].year}
          </text>
        )}
        <text
          x={width - padR}
          y={height - 6}
          textAnchor="end"
          fontSize="10"
          fill={theme.textMuted}
          fontFamily="var(--font-mono)"
        >
          Rok {last.year}
        </text>
      </svg>
    </div>
  );
}

function RangeField({ label, value, min, max, step, suffix, onChange, theme }) {
  return (
    <label style={{ display: "block", marginBottom: 16 }}>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: 6,
          gap: 8,
        }}
      >
        <span style={{ fontSize: 13, fontWeight: 500, color: theme.textSecondary }}>{label}</span>
        <span
          style={{
            fontSize: 12,
            color: theme.textMuted,
            fontFamily: "var(--font-mono)",
            fontVariantNumeric: "tabular-nums",
          }}
        >
          {fmt(value, step < 1 ? 1 : 0)} {suffix}
        </span>
      </div>
      <input
        type="number"
        value={value}
        min={min}
        max={max}
        step={step}
        onChange={(e) => {
          const parsed = Number(e.target.value);
          if (Number.isFinite(parsed)) onChange(Math.min(max, Math.max(min, parsed)));
        }}
        style={{
          width: "100%",
          padding: "10px 12px",
          borderRadius: 8,
          border: `1px solid ${theme.borderInput}`,
          background: theme.bgCardAlt,
          color: theme.textBright,
          fontSize: 15,
          fontFamily: "var(--font-mono)",
          fontVariantNumeric: "tabular-nums",
          boxSizing: "border-box",
        }}
      />
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={Math.min(max, Math.max(min, value))}
        onChange={(e) => onChange(Number(e.target.value))}
        style={{ width: "100%", marginTop: 6, accentColor: theme.accent, cursor: "pointer" }}
      />
    </label>
  );
}

export default function TaxCalculatorPage({ theme }) {
  const navigate = useNavigate();
  const isMobile = useIsMobile();

  const [initialCapital, setInitialCapital] = useState(DEFAULT_CALCULATOR_INPUTS.initialCapital);
  const [monthlyContribution, setMonthlyContribution] = useState(
    DEFAULT_CALCULATOR_INPUTS.monthlyContribution
  );
  const [years, setYears] = useState(DEFAULT_CALCULATOR_INPUTS.years);
  const [annualReturnPct, setAnnualReturnPct] = useState(DEFAULT_CALCULATOR_INPUTS.annualReturnPct);
  const [pitRateId, setPitRateId] = useState(DEFAULT_CALCULATOR_INPUTS.pitRateId);
  const [ikzeEmploymentType, setIkzeEmploymentType] = useState(
    DEFAULT_CALCULATOR_INPUTS.ikzeEmploymentType
  );
  const [reinvestIkzeRefund, setReinvestIkzeRefund] = useState(
    DEFAULT_CALCULATOR_INPUTS.reinvestIkzeRefund
  );
  const [hoveredRow, setHoveredRow] = useState(null);

  useSEO({
    path: TAX_CALC_SEO.path,
    title: TAX_CALC_SEO.title,
    description: TAX_CALC_SEO.description,
  });

  useEffect(() => {
    const ids = ["tax-calc-app-schema", "tax-calc-faq-schema", "tax-calc-breadcrumb-schema"];
    ids.forEach((id) => document.getElementById(id)?.remove());

    const pageUrl = `${SITE_URL}${TAX_CALC_SEO.path}`;
    const addScript = (id, data) => {
      const s = document.createElement("script");
      s.id = id;
      s.type = "application/ld+json";
      s.textContent = JSON.stringify(data);
      document.head.appendChild(s);
    };

    addScript("tax-calc-app-schema", {
      "@context": "https://schema.org",
      "@type": "WebApplication",
      name: TAX_CALC_SEO.h1,
      description: TAX_CALC_SEO.description,
      url: pageUrl,
      applicationCategory: "FinanceApplication",
      operatingSystem: "All",
      inLanguage: "pl-PL",
      offers: { "@type": "Offer", price: "0", priceCurrency: "PLN" },
      publisher: { "@type": "Organization", name: "WIGmarkets.pl", url: SITE_URL },
    });

    addScript("tax-calc-faq-schema", {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: TAX_FAQ_ITEMS.map((item) => ({
        "@type": "Question",
        name: item.question,
        acceptedAnswer: { "@type": "Answer", text: item.answer },
      })),
    });

    addScript("tax-calc-breadcrumb-schema", {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Strona główna", item: SITE_URL },
        { "@type": "ListItem", position: 2, name: TAX_CALC_SEO.h1, item: pageUrl },
      ],
    });

    return () => {
      ids.forEach((id) => document.getElementById(id)?.remove());
    };
  }, []);

  const simulation = useMemo(
    () =>
      calculateTaxComparison({
        initialCapital,
        monthlyContribution,
        years,
        annualReturnPct,
        pitRateId,
        ikzeEmploymentType,
        reinvestIkzeRefund,
      }),
    [
      initialCapital,
      monthlyContribution,
      years,
      annualReturnPct,
      pitRateId,
      ikzeEmploymentType,
      reinvestIkzeRefund,
    ]
  );

  const handleSelectPit = (id) => {
    setPitRateId(id);
    if (id === "pit19") {
      setIkzeEmploymentType("jdg");
    }
  };

  const limits2026 = TAX_CONFIG.limits[2026];
  const limits2027 = TAX_CONFIG.limits[2027];

  const accountCards = [
    {
      ...simulation.accounts.standard,
      accent: theme.textMuted,
      subtitle: "Podatek Belki 19% od zysku",
      details: [
        { label: "Wpłaty własne", value: fmtPln(simulation.totalContributed) },
        { label: "Podatek Belki (19%)", value: fmtPln(simulation.accounts.standard.taxPaid), negative: true },
      ],
    },
    {
      ...simulation.accounts.ike,
      accent: theme.green,
      subtitle: `Limit ${fmtPln(limits2027.ike)}/rok · 0% przy wypłacie`,
      details: [
        {
          label: "Podatek od zysku w IKE",
          value: "0 zł (0%)",
          positive: true,
        },
        ...(simulation.accounts.ike.overflowContributed > 0
          ? [
              {
                label: "Podatek od nadwyżki poza IKE",
                value: fmtPln(simulation.accounts.ike.taxPaid),
                negative: true,
              },
            ]
          : [{ label: "Wartość brutto = netto", value: fmtPln(simulation.accounts.ike.grossFinal) }]),
      ],
    },
    {
      ...simulation.accounts.ikze,
      accent: theme.accent,
      subtitle: `Zwrot PIT ${simulation.inputs.pitOption.shortLabel} + 10% ryczałt`,
      details: [
        {
          label: "Suma zwrotów PIT",
          value: fmtSignedPln(simulation.accounts.ikze.totalPitRefunds),
          positive: true,
        },
        {
          label: "Ryczałt 10% przy wypłacie",
          value: fmtPln(simulation.accounts.ikze.lumpSumTax),
          negative: true,
        },
      ],
    },
    {
      ...simulation.accounts.oki,
      accent: "#f59e0b",
      subtitle: `0% do ${fmtPln(limits2027.okiTaxFree)} · 0,85% od nadwyżki`,
      details: [
        {
          label: "Podatek od aktywów (0,85%)",
          value: fmtPln(simulation.accounts.oki.taxPaid),
          negative: simulation.accounts.oki.taxPaid > 0,
        },
        {
          label: "Podatek Belki przy wypłacie",
          value: "0 zł (pełna płynność)",
          positive: true,
        },
      ],
    },
  ];

  const relatedLinks = [
    {
      title: "IKE vs IKZE — co wybrać na GPW?",
      desc: "Szczegółowe porównanie kont emerytalnych dla polskich inwestorów.",
      href: "/edukacja/ike-vs-ikze",
      icon: "book-open",
    },
    {
      title: "Podatek Belki i PIT-38",
      desc: "Jak rozliczać zyski giełdowe i straty z lat ubiegłych.",
      href: "/edukacja/podatek-belki-pit-38",
      icon: "file-text",
    },
    {
      title: "Kalendarz i kalkulator dywidend GPW",
      desc: "Sprawdź nadchodzące wypłaty spółek z GPW bez podatku na IKE/IKZE/OKI.",
      href: "/dywidendy",
      icon: "calendar",
    },
    {
      title: "Ranking najwyższych dywidend GPW",
      desc: "Spółki o najwyższej stopie dywidendy na warszawskiej giełdzie.",
      href: "/rankingi/najwyzsze-dywidendy",
      icon: "trending-up",
    },
  ];

  return (
    <div style={{ color: theme.text, fontFamily: "var(--font-ui)", overflowX: "hidden" }}>
      <div
        style={{
          maxWidth: 1200,
          margin: "0 auto",
          padding: isMobile ? "16px 14px 48px" : "24px 24px 64px",
          boxSizing: "border-box",
          width: "100%",
        }}
      >
        <Breadcrumbs
          theme={theme}
          items={[
            { label: "Strona główna", href: "/", onClick: () => navigate("/") },
            { label: "Kalkulator IKE, IKZE i OKI 2027" },
          ]}
        />

        {/* Hero */}
        <header style={{ marginBottom: isMobile ? 24 : 32 }}>
          <div
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
              padding: "4px 10px",
              borderRadius: 6,
              background: `${theme.accent}15`,
              color: theme.accent,
              fontSize: 12,
              fontWeight: 600,
              marginBottom: 12,
            }}
          >
            <Icon name="calendar" size={14} />
            <span>Limity 2026 i 2027 · Nowe OKI od 1 stycznia 2027</span>
          </div>

          <h1
            style={{
              fontSize: isMobile ? 26 : 32,
              fontWeight: 800,
              color: theme.textBright,
              margin: "0 0 10px",
              lineHeight: 1.2,
            }}
          >
            {TAX_CALC_SEO.h1}
          </h1>
          <p
            style={{
              fontSize: isMobile ? 14 : 15,
              color: theme.textSecondary,
              maxWidth: 780,
              margin: 0,
              lineHeight: 1.6,
            }}
          >
            Policz, ile podatku Belki zaoszczędzisz na kontach emerytalnych IKE i IKZE oraz na nowym Osobistym Koncie Inwestycyjnym (OKI 2027). Zestawienie obejmuje oficjalne limity wpłat na koniec 2026 i na cały 2027 rok.
          </p>
        </header>

        {/* Pasek oficjalnych limitów 2026 / 2027 */}
        <section style={{ marginBottom: isMobile ? 28 : 40 }}>
          <div
            style={{
              fontSize: 11,
              fontWeight: 600,
              textTransform: "uppercase",
              letterSpacing: "0.06em",
              color: theme.textSecondary,
              marginBottom: 12,
            }}
          >
            Oficjalne limity wpłat i zwolnień (2026 vs 2027)
          </div>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: isMobile ? "repeat(2, 1fr)" : "repeat(4, 1fr)",
              gap: isMobile ? 10 : 16,
            }}
          >
            {[
              {
                label: "IKE (roczny limit wpłat)",
                val2027: fmtPln(limits2027.ike),
                sub: `2026: ${fmtPln(limits2026.ike)}`,
                color: theme.green,
              },
              {
                label: "IKZE — etat / umowa",
                val2027: fmtPln(limits2027.ikzeStandard, 2),
                sub: `2026: ${fmtPln(limits2026.ikzeStandard)}`,
                color: theme.accent,
              },
              {
                label: "IKZE — działalność (JDG)",
                val2027: fmtPln(limits2027.ikzeJdg, 2),
                sub: `2026: ${fmtPln(limits2026.ikzeJdg)}`,
                color: theme.accent,
              },
              {
                label: "OKI 2027 (kwota wolna)",
                val2027: fmtPln(limits2027.okiTaxFree),
                sub: `w tym ${fmtPln(limits2027.okiSavingsSubLimit)} bezpieczne · 0,85% nadwyżka`,
                color: "#f59e0b",
              },
            ].map((card) => (
              <div
                key={card.label}
                style={{
                  background: theme.bgCard,
                  border: `1px solid ${theme.border}`,
                  borderRadius: 12,
                  padding: isMobile ? 14 : 18,
                }}
              >
                <div style={{ fontSize: 12, color: theme.textSecondary, marginBottom: 6 }}>
                  {card.label}
                </div>
                <div
                  style={{
                    fontSize: isMobile ? 19 : 22,
                    fontWeight: 700,
                    color: card.color,
                    fontFamily: "var(--font-mono)",
                    fontVariantNumeric: "tabular-nums",
                  }}
                >
                  {card.val2027}
                </div>
                <div
                  style={{
                    fontSize: 12,
                    color: theme.textMuted,
                    marginTop: 4,
                    fontFamily: "var(--font-mono)",
                    fontVariantNumeric: "tabular-nums",
                  }}
                >
                  {card.sub}
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Kalkulator */}
        <section style={{ marginBottom: isMobile ? 36 : 48 }}>
          <div
            style={{
              fontSize: 11,
              fontWeight: 600,
              textTransform: "uppercase",
              letterSpacing: "0.06em",
              color: theme.textSecondary,
              marginBottom: 12,
            }}
          >
            Interaktywna symulacja podatkowa
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: isMobile ? "1fr" : "340px 1fr",
              gap: 24,
              alignItems: "start",
            }}
          >
            {/* Panel wejściowy */}
            <div
              style={{
                background: theme.bgCard,
                border: `1px solid ${theme.border}`,
                borderRadius: 12,
                padding: isMobile ? 18 : 24,
              }}
            >
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 8,
                  fontSize: 15,
                  fontWeight: 700,
                  color: theme.textBright,
                  marginBottom: 18,
                }}
              >
                <Icon name="sliders" size={18} color={theme.accent} />
                <span>Parametry inwestycji</span>
              </div>

              <RangeField
                label="Kapitał startowy"
                value={initialCapital}
                min={0}
                max={500000}
                step={1000}
                suffix="zł"
                onChange={setInitialCapital}
                theme={theme}
              />

              <RangeField
                label="Miesięczna dopłata"
                value={monthlyContribution}
                min={0}
                max={5000}
                step={100}
                suffix="zł"
                onChange={setMonthlyContribution}
                theme={theme}
              />

              <RangeField
                label="Horyzont inwestycyjny"
                value={years}
                min={1}
                max={40}
                step={1}
                suffix={years === 1 ? "rok" : years < 5 ? "lata" : "lat"}
                onChange={setYears}
                theme={theme}
              />

              <RangeField
                label="Zakładana średnia stopa zwrotu"
                value={annualReturnPct}
                min={1}
                max={18}
                step={0.5}
                suffix="% / rok"
                onChange={setAnnualReturnPct}
                theme={theme}
              />

              {/* Próg podatkowy */}
              <div style={{ marginBottom: 16 }}>
                <div style={{ fontSize: 13, fontWeight: 500, color: theme.textSecondary, marginBottom: 8 }}>
                  Próg podatkowy (ulga PIT na IKZE)
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 6 }}>
                  {TAX_CONFIG.pitOptions.map((opt) => {
                    const active = pitRateId === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => handleSelectPit(opt.id)}
                        style={{
                          padding: "9px 6px",
                          borderRadius: 8,
                          border: `1px solid ${active ? theme.accent : theme.borderInput}`,
                          background: active ? `${theme.accent}20` : theme.bgCardAlt,
                          color: active ? theme.accent : theme.textSecondary,
                          fontSize: 13,
                          fontWeight: active ? 700 : 500,
                          cursor: "pointer",
                          fontFamily: "var(--font-mono)",
                        }}
                      >
                        {opt.shortLabel}
                      </button>
                    );
                  })}
                </div>
                <div style={{ fontSize: 12, color: theme.textMuted, marginTop: 6 }}>
                  {simulation.inputs.pitOption.description}
                </div>
              </div>

              {/* Status IKZE */}
              <div style={{ marginBottom: 16 }}>
                <div style={{ fontSize: 13, fontWeight: 500, color: theme.textSecondary, marginBottom: 8 }}>
                  Limit IKZE (2027)
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 6 }}>
                  {[
                    { id: "standard", label: "Etat", limit: limits2027.ikzeStandard },
                    { id: "jdg", label: "JDG", limit: limits2027.ikzeJdg },
                  ].map((item) => {
                    const active = ikzeEmploymentType === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setIkzeEmploymentType(item.id)}
                        style={{
                          padding: "8px 10px",
                          borderRadius: 8,
                          border: `1px solid ${active ? theme.accent : theme.borderInput}`,
                          background: active ? `${theme.accent}20` : theme.bgCardAlt,
                          color: active ? theme.textBright : theme.textSecondary,
                          fontSize: 12,
                          fontWeight: active ? 600 : 500,
                          cursor: "pointer",
                          fontFamily: "var(--font-ui)",
                          textAlign: "left",
                        }}
                      >
                        <div>{item.label}</div>
                        <div
                          style={{
                            fontFamily: "var(--font-mono)",
                            fontVariantNumeric: "tabular-nums",
                            fontSize: 11,
                            color: active ? theme.accent : theme.textMuted,
                          }}
                        >
                          {fmtPln(item.limit, 2)}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Reinwestycja zwrotu PIT */}
              <label
                style={{
                  display: "flex",
                  alignItems: "flex-start",
                  gap: 8,
                  marginBottom: 16,
                  cursor: "pointer",
                  fontSize: 13,
                  color: theme.text,
                  lineHeight: 1.4,
                }}
              >
                <input
                  type="checkbox"
                  checked={reinvestIkzeRefund}
                  onChange={(e) => setReinvestIkzeRefund(e.target.checked)}
                  style={{ marginTop: 3, accentColor: theme.accent, cursor: "pointer" }}
                />
                <span>Reinwestuj roczny zwrot PIT z IKZE (na koncie standardowym)</span>
              </label>

              {/* Podsumowanie wpłat */}
              <div
                style={{
                  padding: "12px 14px",
                  borderRadius: 8,
                  background: theme.bgCardAlt,
                  border: `1px solid ${theme.border}`,
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  gap: 8,
                }}
              >
                <span style={{ fontSize: 12, color: theme.textSecondary }}>Łącznie wpłacisz</span>
                <span
                  style={{
                    fontSize: 15,
                    fontWeight: 700,
                    color: theme.textBright,
                    fontFamily: "var(--font-mono)",
                    fontVariantNumeric: "tabular-nums",
                  }}
                >
                  {fmtPln(simulation.totalContributed)}
                </span>
              </div>

              {(simulation.exceedsIkeLimit || simulation.exceedsIkzeLimit) && (
                <div
                  style={{
                    marginTop: 12,
                    padding: "10px 12px",
                    borderRadius: 8,
                    background: `${theme.accent}12`,
                    border: `1px solid ${theme.accent}35`,
                    fontSize: 12,
                    color: theme.textSecondary,
                    lineHeight: 1.5,
                    display: "flex",
                    gap: 8,
                    alignItems: "flex-start",
                  }}
                >
                  <Icon name="info-circle" size={16} color={theme.accent} style={{ marginTop: 2 }} />
                  <span>
                    Wpłaty przekraczają roczny limit{" "}
                    {simulation.exceedsIkeLimit ? "IKE i IKZE" : "IKZE"}. Dla równego porównania nadwyżkę ponad limit symulujemy na zwykłym koncie (19% Belki od zysku z nadwyżki).
                  </span>
                </div>
              )}
            </div>

            {/* Panel wynikowy */}
            <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: isMobile ? "1fr" : "repeat(2, 1fr)",
                  gap: 14,
                }}
              >
                {accountCards.map((acc) => {
                  const isBest = simulation.bestAccountId === acc.id;
                  const saved = acc.taxSavedVsStandard;
                  const isPositiveSave = saved > 0.5;
                  const isNegativeSave = saved < -0.5;

                  return (
                    <div
                      key={acc.id}
                      style={{
                        background: theme.bgCard,
                        border: `1px solid ${isBest ? `${theme.green}88` : theme.border}`,
                        borderRadius: 12,
                        padding: isMobile ? 16 : 20,
                        display: "flex",
                        flexDirection: "column",
                        gap: 12,
                      }}
                    >
                      <div
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "flex-start",
                          gap: 8,
                        }}
                      >
                        <div>
                          <div style={{ fontSize: 16, fontWeight: 700, color: theme.textBright }}>
                            {acc.name}
                          </div>
                          <div style={{ fontSize: 12, color: theme.textSecondary, marginTop: 2 }}>
                            {acc.subtitle}
                          </div>
                        </div>

                        {isBest && (
                          <span
                            style={{
                              display: "inline-flex",
                              alignItems: "center",
                              gap: 4,
                              padding: "3px 8px",
                              borderRadius: 6,
                              background: theme.greenBg,
                              color: theme.green,
                              fontSize: 11,
                              fontWeight: 600,
                              flexShrink: 0,
                            }}
                          >
                            <Icon name="trophy" size={12} />
                            <span>Najwyższe netto</span>
                          </span>
                        )}
                      </div>

                      <div>
                        <div style={{ fontSize: 11, color: theme.textMuted, textTransform: "uppercase", letterSpacing: "0.04em" }}>
                          Końcowa kwota netto
                        </div>
                        <div
                          style={{
                            fontSize: isMobile ? 22 : 26,
                            fontWeight: 800,
                            color: isBest ? theme.green : theme.textBright,
                            fontFamily: "var(--font-mono)",
                            fontVariantNumeric: "tabular-nums",
                            marginTop: 2,
                          }}
                        >
                          {fmtPln(acc.netFinal)}
                        </div>
                      </div>

                      {/* Zaoszczędzony podatek vs zwykłe konto */}
                      <div
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                          padding: "8px 10px",
                          borderRadius: 8,
                          background:
                            acc.id === "standard"
                              ? theme.bgCardAlt
                              : isPositiveSave
                                ? theme.greenBg
                                : isNegativeSave
                                  ? theme.redBg
                                  : theme.bgCardAlt,
                        }}
                      >
                        <span style={{ fontSize: 12, color: theme.textSecondary }}>
                          {acc.id === "standard" ? "Wariant bazowy" : "Różnica netto vs zwykłe konto"}
                        </span>
                        <span
                          style={{
                            fontSize: 13,
                            fontWeight: 700,
                            fontFamily: "var(--font-mono)",
                            fontVariantNumeric: "tabular-nums",
                            color:
                              acc.id === "standard"
                                ? theme.textSecondary
                                : isPositiveSave
                                  ? theme.green
                                  : isNegativeSave
                                    ? theme.red
                                    : theme.textSecondary,
                          }}
                        >
                          {acc.id === "standard" ? "0 zł" : fmtSignedPln(saved)}
                        </span>
                      </div>

                      <div
                        style={{
                          borderTop: `1px solid ${theme.border}`,
                          paddingTop: 10,
                          display: "flex",
                          flexDirection: "column",
                          gap: 6,
                        }}
                      >
                        {acc.details.map((det) => (
                          <div
                            key={det.label}
                            style={{
                              display: "flex",
                              justifyContent: "space-between",
                              alignItems: "center",
                              fontSize: 12,
                              gap: 8,
                            }}
                          >
                            <span style={{ color: theme.textSecondary }}>{det.label}</span>
                            <span
                              style={{
                                fontFamily: "var(--font-mono)",
                                fontVariantNumeric: "tabular-nums",
                                fontWeight: 600,
                                color: det.positive
                                  ? theme.green
                                  : det.negative
                                    ? theme.red
                                    : theme.textBright,
                              }}
                            >
                              {det.value}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>

              <ComparisonChart series={simulation.yearlySeries} theme={theme} isMobile={isMobile} />
            </div>
          </div>
        </section>

        {/* Tabela porównawcza 4 kont */}
        <section style={{ marginBottom: isMobile ? 36 : 48 }}>
          <div
            style={{
              fontSize: 11,
              fontWeight: 600,
              textTransform: "uppercase",
              letterSpacing: "0.06em",
              color: theme.textSecondary,
              marginBottom: 6,
            }}
          >
            Porównanie kont inwestycyjnych
          </div>
          <h2
            style={{
              fontSize: isMobile ? 20 : 24,
              fontWeight: 800,
              color: theme.textBright,
              margin: "0 0 16px",
            }}
          >
            Zwykłe konto maklerskie vs IKE vs IKZE vs OKI 2027
          </h2>

          <div
            style={{
              overflowX: "auto",
              borderRadius: 12,
              border: `1px solid ${theme.border}`,
              background: theme.bgCard,
            }}
          >
            <table
              style={{
                width: "100%",
                minWidth: 720,
                borderCollapse: "collapse",
                fontSize: 13,
                fontFamily: "var(--font-ui)",
              }}
            >
              <thead>
                <tr style={{ background: theme.bgCardAlt }}>
                  <th
                    style={{
                      padding: "12px 16px",
                      textAlign: "left",
                      fontSize: 11,
                      fontWeight: 600,
                      textTransform: "uppercase",
                      letterSpacing: "0.05em",
                      color: theme.textSecondary,
                      borderBottom: `1px solid ${theme.border}`,
                      width: "20%",
                    }}
                  >
                    Parametr
                  </th>
                  <th
                    style={{
                      padding: "12px 16px",
                      textAlign: "left",
                      fontSize: 11,
                      fontWeight: 600,
                      textTransform: "uppercase",
                      letterSpacing: "0.05em",
                      color: theme.textSecondary,
                      borderBottom: `1px solid ${theme.border}`,
                      width: "20%",
                    }}
                  >
                    Zwykłe konto
                  </th>
                  <th
                    style={{
                      padding: "12px 16px",
                      textAlign: "left",
                      fontSize: 11,
                      fontWeight: 600,
                      textTransform: "uppercase",
                      letterSpacing: "0.05em",
                      color: theme.green,
                      borderBottom: `1px solid ${theme.border}`,
                      width: "20%",
                    }}
                  >
                    IKE
                  </th>
                  <th
                    style={{
                      padding: "12px 16px",
                      textAlign: "left",
                      fontSize: 11,
                      fontWeight: 600,
                      textTransform: "uppercase",
                      letterSpacing: "0.05em",
                      color: theme.accent,
                      borderBottom: `1px solid ${theme.border}`,
                      width: "20%",
                    }}
                  >
                    IKZE
                  </th>
                  <th
                    style={{
                      padding: "12px 16px",
                      textAlign: "left",
                      fontSize: 11,
                      fontWeight: 600,
                      textTransform: "uppercase",
                      letterSpacing: "0.05em",
                      color: "#f59e0b",
                      borderBottom: `1px solid ${theme.border}`,
                      width: "20%",
                    }}
                  >
                    OKI 2027
                  </th>
                </tr>
              </thead>
              <tbody>
                {COMPARISON_ROWS.map((row, idx) => (
                  <tr
                    key={row.feature}
                    onMouseEnter={() => setHoveredRow(idx)}
                    onMouseLeave={() => setHoveredRow(null)}
                    style={{
                      background: hoveredRow === idx ? theme.bgHover : "transparent",
                      transition: "background 0.15s ease",
                      height: 48,
                    }}
                  >
                    <td
                      style={{
                        padding: "14px 16px",
                        fontWeight: 600,
                        color: theme.textBright,
                        borderBottom: idx < COMPARISON_ROWS.length - 1 ? `1px solid ${theme.border}` : "none",
                        verticalAlign: "top",
                      }}
                    >
                      {row.feature}
                    </td>
                    <td
                      style={{
                        padding: "14px 16px",
                        color: theme.textSecondary,
                        borderBottom: idx < COMPARISON_ROWS.length - 1 ? `1px solid ${theme.border}` : "none",
                        lineHeight: 1.5,
                        verticalAlign: "top",
                      }}
                    >
                      {row.standard}
                    </td>
                    <td
                      style={{
                        padding: "14px 16px",
                        color: theme.text,
                        borderBottom: idx < COMPARISON_ROWS.length - 1 ? `1px solid ${theme.border}` : "none",
                        lineHeight: 1.5,
                        verticalAlign: "top",
                      }}
                    >
                      {row.ike}
                    </td>
                    <td
                      style={{
                        padding: "14px 16px",
                        color: theme.text,
                        borderBottom: idx < COMPARISON_ROWS.length - 1 ? `1px solid ${theme.border}` : "none",
                        lineHeight: 1.5,
                        verticalAlign: "top",
                      }}
                    >
                      {row.ikze}
                    </td>
                    <td
                      style={{
                        padding: "14px 16px",
                        color: theme.text,
                        borderBottom: idx < COMPARISON_ROWS.length - 1 ? `1px solid ${theme.border}` : "none",
                        lineHeight: 1.5,
                        verticalAlign: "top",
                      }}
                    >
                      {row.oki}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Plan na przełom 2026/2027 + linki wewnętrzne */}
        <section style={{ marginBottom: isMobile ? 36 : 48 }}>
          <div
            style={{
              fontSize: 11,
              fontWeight: 600,
              textTransform: "uppercase",
              letterSpacing: "0.06em",
              color: theme.textSecondary,
              marginBottom: 6,
            }}
          >
            Strategia na koniec roku i styczeń 2027
          </div>
          <h2
            style={{
              fontSize: isMobile ? 20 : 24,
              fontWeight: 800,
              color: theme.textBright,
              margin: "0 0 16px",
            }}
          >
            Jak optymalnie połączyć IKE, IKZE i OKI na GPW?
          </h2>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: isMobile ? "1fr" : "repeat(3, 1fr)",
              gap: 16,
              marginBottom: 24,
            }}
          >
            {[
              {
                icon: "clock",
                title: "1. Wykorzystaj limit 2026 przed 31 grudnia",
                text: `Niewykorzystany limit IKE (${fmtPln(limits2026.ike)}) i IKZE (${fmtPln(limits2026.ikzeStandard)} / ${fmtPln(limits2026.ikzeJdg)}) przepada wraz z końcem roku. Przelew zrób 1–2 dni robocze wcześniej, aby zaksięgował się w 2026 r.`,
              },
              {
                icon: "target",
                title: "2. Nowy limit IKE/IKZE i start OKI w styczniu 2027",
                text: `Od 1 stycznia 2027 r. zyskujesz nowe limity (${fmtPln(limits2027.ike)} IKE, ${fmtPln(limits2027.ikzeStandard, 2)} IKZE) oraz dostęp do OKI z kwotą wolną ${fmtPln(limits2027.okiTaxFree)} bez limitu wieku przy wypłacie.`,
              },
              {
                icon: "coins",
                title: "3. Spółki dywidendowe GPW bez 19% Belki",
                text: "Na IKE, IKZE i OKI dywidendy polskich spółek z GPW wpływają w kwocie brutto. Pozwala to reinwestować o 19% więcej gotówki każdego roku niż na zwykłym rachunku.",
              },
            ].map((step) => (
              <div
                key={step.title}
                style={{
                  background: theme.bgCard,
                  border: `1px solid ${theme.border}`,
                  borderRadius: 12,
                  padding: 20,
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8 }}>
                  <Icon name={step.icon} size={18} color={theme.accent} />
                  <h3 style={{ fontSize: 15, fontWeight: 700, color: theme.textBright, margin: 0 }}>
                    {step.title}
                  </h3>
                </div>
                <p style={{ fontSize: 13, color: theme.textSecondary, lineHeight: 1.6, margin: 0 }}>
                  {step.text}
                </p>
              </div>
            ))}
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: isMobile ? "1fr" : "repeat(2, 1fr)",
              gap: 12,
            }}
          >
            {relatedLinks.map((lnk) => (
              <a
                key={lnk.href}
                href={lnk.href}
                onClick={(e) => {
                  e.preventDefault();
                  navigate(lnk.href);
                }}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 12,
                  padding: "14px 16px",
                  borderRadius: 12,
                  background: theme.bgCard,
                  border: `1px solid ${theme.border}`,
                  textDecoration: "none",
                  color: theme.textBright,
                }}
              >
                <div
                  style={{
                    width: 36,
                    height: 36,
                    borderRadius: 8,
                    background: `${theme.accent}15`,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    flexShrink: 0,
                  }}
                >
                  <Icon name={lnk.icon} size={18} color={theme.accent} />
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 14, fontWeight: 600, color: theme.textBright }}>{lnk.title}</div>
                  <div style={{ fontSize: 12, color: theme.textSecondary, marginTop: 2 }}>{lnk.desc}</div>
                </div>
                <Icon name="arrow-right" size={16} color={theme.textMuted} />
              </a>
            ))}
          </div>
        </section>

        {/* FAQ */}
        <FAQSection items={TAX_FAQ_ITEMS} theme={theme} />

        {/* Disclaimer */}
        <aside
          style={{
            marginTop: 40,
            padding: "14px 16px",
            borderRadius: 10,
            background: theme.bgCardAlt,
            border: `1px solid ${theme.border}`,
            display: "flex",
            alignItems: "flex-start",
            gap: 10,
            fontSize: 12,
            color: theme.textSecondary,
            lineHeight: 1.6,
          }}
        >
          <Icon name="alert-triangle" size={16} color="#f59e0b" style={{ marginTop: 2 }} />
          <div>
            <strong>Zastrzeżenie:</strong> Wyliczenia mają charakter wyłącznie poglądowy i edukacyjny (parametry aktualne na dzień{" "}
            <span style={{ fontFamily: "var(--font-mono)" }}>{TAX_CONFIG.lastUpdated}</span>). Symulacja zakłada stałą roczną stopę zwrotu, utrzymanie obecnych stawek podatkowych oraz brak zmian w przepisach w całym horyzoncie inwestycji. Treść nie stanowi porady podatkowej ani rekomendacji inwestycyjnej.
          </div>
        </aside>
      </div>
    </div>
  );
}
