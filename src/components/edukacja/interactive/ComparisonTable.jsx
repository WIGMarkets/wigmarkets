import { useIsMobile } from "../../../hooks/useIsMobile.js";
import Icon from "../Icon.jsx";

// Dane orientacyjne (stan na grudzień 2026) — bez arbitralnych ocen gwiazdkowych (dyrektywa Omnibus).
const BROKER_DATA = [
  { name: "XTB", minDeposit: "0 zł", commissionGPW: "0% do 100 tys. EUR/m-c (powyżej 0,2%)", commissionUS: "0% do 100 tys. EUR/m-c (+ 0,5% przewalut.)", platform: "xStation 5", demo: "Tak (CFD)", ikeIkze: "Tak (IKE, IKZE)" },
  { name: "mBank eMakler", minDeposit: "0 zł", commissionGPW: "std. 0,39% (min. 5 zł)", commissionUS: "std. 0,29% (min. 19 zł)", platform: "eMakler", demo: "Nie", ikeIkze: "Tak (IKE, IKZE)" },
  { name: "DM BOŚ", minDeposit: "0 zł", commissionGPW: "std. 0,38% (min. 5 zł)", commissionUS: "std. 0,29% (min. 19 zł)", platform: "bossaWeb / bossaMobile", demo: "Tak", ikeIkze: "Tak (IKE, IKZE)" },
  { name: "BM PKO BP", minDeposit: "0 zł", commissionGPW: "std. 0,39% (min. 5 zł)", commissionUS: "std. 0,29% (min. 19 zł)", platform: "iPKO Inwestycje / Supermakler", demo: "Nie", ikeIkze: "Tak (IKE, IKZE)" },
  { name: "BM Pekao", minDeposit: "0 zł", commissionGPW: "std. 0,39% (min. 5 zł)", commissionUS: "std. 0,29% (min. 19 zł)", platform: "Pekao24Makler", demo: "Nie", ikeIkze: "Tak (IKE, IKZE)" },
  { name: "BM Santander", minDeposit: "0 zł", commissionGPW: "std. 0,39% (min. 5 zł)", commissionUS: "std. 0,29% (min. 19 zł)", platform: "Inwestor online", demo: "Nie", ikeIkze: "Tak (IKE, IKZE)" },
];

const ETF_DATA = [
  { name: "Beta ETF WIG20TR", ticker: "ETFBW20TR", index: "WIG20TR", ter: "0,40%", dywidendy: "Akumulacja", provider: "AgioFunds TFI / Beta ETF" },
  { name: "Beta ETF mWIG40TR", ticker: "ETFBM40TR", index: "mWIG40TR", ter: "0,80%", dywidendy: "Akumulacja", provider: "AgioFunds TFI / Beta ETF" },
  { name: "Beta ETF sWIG80TR", ticker: "ETFBS80TR", index: "sWIG80TR", ter: "0,90%", dywidendy: "Akumulacja", provider: "AgioFunds TFI / Beta ETF" },
  { name: "Beta ETF S&P 500 PLN-Hedged", ticker: "ETFBSPXPL", index: "S&P 500 (hedged PLN)", ter: "0,90%", dywidendy: "Akumulacja", provider: "AgioFunds TFI / Beta ETF" },
  { name: "Beta ETF Nasdaq-100 PLN-Hedged", ticker: "ETFBNDXPL", index: "Nasdaq-100 (hedged PLN)", ter: "0,90%", dywidendy: "Akumulacja", provider: "AgioFunds TFI / Beta ETF" },
  { name: "iShares Core MSCI World", ticker: "IWDA", index: "MSCI World", ter: "0,20%", dywidendy: "Akumulacja", provider: "BlackRock iShares" },
];

const IKE_IKZE_DATA = [
  { cecha: "Pełna nazwa", ike: "Indywidualne Konto Emerytalne", ikze: "Indywidualne Konto Zabezpieczenia Emerytalnego" },
  { cecha: "Limit wpłat 2026", ike: "28 260 zł", ikze: "11 304 zł (16 956 zł — JDG)" },
  { cecha: "Limit wpłat 2027", ike: "30 099 zł", ikze: "12 039,60 zł (18 059,40 zł — JDG)" },
  { cecha: "Ulga przy wpłacie", ike: "Brak", ikze: "Odliczenie od dochodu (PIT)" },
  { cecha: "Podatek przy wypłacie", ike: "0% (po 60. r.ż. lub 55. r.ż. przy emeryturze)", ikze: "10% ryczałt od całej kwoty (po 65. r.ż.)" },
  { cecha: "Wcześniejsza wypłata", ike: "Zwrot częściowy lub całości (19% Belki od zysku)", ikze: "Tylko zwrot całości (doliczenie do skali PIT 12%/32%)" },
  { cecha: "Dostępne instrumenty", ike: "Akcje, ETF, obligacje, fundusze (wg oferty instytucji)", ikze: "Akcje, ETF, obligacje, fundusze (wg oferty instytucji)" },
  { cecha: "Liczba kont na osobę", ike: "Jedno (1 PESEL)", ikze: "Jedno (1 PESEL)" },
  { cecha: "Transfer do innej instytucji", ike: "Bezpłatny po 12 mies. od zawarcia umowy (art. 13 ust. 4)", ikze: "Bezpłatny po 12 mies. od zawarcia umowy (art. 13 ust. 4)" },
  { cecha: "Charakterystyka podatkowa", ike: "Zwolnienie z 19% Belki przy długim horyzoncie", ikze: "Korzystne szczególnie w II progu PIT (32%)" },
];

const OBLIGACJE_DATA = [
  { nazwa: "OTS (3-mies.)", okres: "3 miesiące", oproc: "2,00% stałe", typ: "Stałe", minKwota: "100 zł", wykup: "0,00 zł (bez odsetek)", indeksacja: "Nie" },
  { nazwa: "ROR (1-roczne)", okres: "1 rok", oproc: "4,00% (1. mies.), potem stopa ref. NBP", typ: "Zmienne (stopa ref. NBP)", minKwota: "100 zł", wykup: "0,50 zł/szt.", indeksacja: "Nie" },
  { nazwa: "DOR (2-letnie)", okres: "2 lata", oproc: "4,15% (1. mies.), potem NBP + 0,15%", typ: "Zmienne (stopa ref. NBP)", minKwota: "100 zł", wykup: "0,70 zł/szt.", indeksacja: "Nie" },
  { nazwa: "TOS (3-letnie)", okres: "3 lata", oproc: "4,40% stałe (kapitalizacja roczna)", typ: "Stałe", minKwota: "100 zł", wykup: "1,00 zł/szt.", indeksacja: "Nie" },
  { nazwa: "COI (4-letnie)", okres: "4 lata", oproc: "4,75% (1. rok), potem CPI + 1,50%", typ: "Indeksowane inflacją", minKwota: "100 zł", wykup: "2,00 zł/szt.", indeksacja: "Tak" },
  { nazwa: "EDO (10-letnie)", okres: "10 lat", oproc: "5,35% (1. rok), potem CPI + 2,00%", typ: "Indeksowane inflacją", minKwota: "100 zł", wykup: "3,00 zł/szt.", indeksacja: "Tak" },
  { nazwa: "ROS (rodzinne 6-l.)", okres: "6 lat", oproc: "5,00% (1. rok), potem CPI + 2,00%", typ: "Indeksowane inflacją (800+)", minKwota: "100 zł", wykup: "2,00 zł/szt.", indeksacja: "Tak" },
  { nazwa: "ROD (rodzinne 12-l.)", okres: "12 lat", oproc: "5,60% (1. rok), potem CPI + 2,50%", typ: "Indeksowane inflacją (800+)", minKwota: "100 zł", wykup: "3,00 zł/szt.", indeksacja: "Tak" },
];

const APP_DATA = [
  { name: "XTB xStation", gpw: "Tak", rynkiZagr: "Wybrane giełdy USA/EU", prowizje: "0% do 100 tys. EUR/m-c (akcje/ETF)", minWplata: "0 zł", demo: "Tak (CFD)", ikeIkze: "Tak (IKE, IKZE)" },
  { name: "mBank eMakler", gpw: "Tak", rynkiZagr: "Wybrane giełdy USA/EU", prowizje: "std. 0,39% GPW (min. 5 zł)", minWplata: "0 zł", demo: "Nie", ikeIkze: "Tak (IKE, IKZE)" },
  { name: "bossaMobile (DM BOŚ)", gpw: "Tak", rynkiZagr: "Wybrane giełdy USA/EU", prowizje: "std. 0,38% GPW (min. 5 zł)", minWplata: "0 zł", demo: "Tak", ikeIkze: "Tak (IKE, IKZE)" },
  { name: "Revolut", gpw: "Nie", rynkiZagr: "USA, wybrane EU", prowizje: "Wg planu (limit darmowych zleceń)", minWplata: "wg regulaminu", demo: "Nie", ikeIkze: "Nie" },
  { name: "eToro", gpw: "Nie", rynkiZagr: "Wybrane giełdy USA/EU", prowizje: "Wg TOiP (akcje + spread CFD)", minWplata: "od 50 USD (wg regionu)", demo: "Tak", ikeIkze: "Nie" },
];

const ZLECENIA_DATA = [
  { typ: "Z limitem ceny", opis: "Kupno/sprzedaż po określonej cenie lub lepszej", kiedy: "Gdy chcesz kontrolować cenę", ryzyko: "Niskie", realizacja: "Może nie być zrealizowane", szybkosc: "Wolna" },
  { typ: "PKC (Po Każdej Cenie)", opis: "Realizacja natychmiast po najlepszej dostępnej cenie", kiedy: "Gdy zależy ci na szybkości", ryzyko: "Średnie (slippage)", realizacja: "Natychmiastowa", szybkosc: "Bardzo szybka" },
  { typ: "PCR (Po Cenie Rynkowej)", opis: "Jak PKC, ale konwertuje się na limit po pierwszej transakcji", kiedy: "Kompromis między PKC a limitem", ryzyko: "Niskie-średnie", realizacja: "Szybka", szybkosc: "Szybka" },
  { typ: "Stop Loss", opis: "Automatyczna sprzedaż gdy cena spadnie do poziomu", kiedy: "Ochrona przed stratami", ryzyko: "Luki cenowe", realizacja: "Po aktywacji: PKC", szybkosc: "Warunkowa" },
  { typ: "Stop Limit", opis: "Jak stop loss, ale po aktywacji: zlecenie z limitem", kiedy: "Ochrona z kontrolą ceny", ryzyko: "Może nie być zrealizowane", realizacja: "Po aktywacji: limit", szybkosc: "Warunkowa" },
  { typ: "Take Profit", opis: "Automatyczna sprzedaż gdy cena wzrośnie do celu", kiedy: "Realizacja zysków", ryzyko: "Niskie", realizacja: "Po osiągnięciu celu", szybkosc: "Warunkowa" },
  { typ: "Trailing Stop", opis: "Stop loss podążający za ceną w górę", kiedy: "Ochrona rosnących zysków", ryzyko: "Luki cenowe", realizacja: "Dynamiczna", szybkosc: "Warunkowa" },
];

const CFD_WARNING = "Uwaga (ESMA / KNF): Wybrane podmioty w zestawieniu oferują również kontrakty CFD. Kontrakty CFD są złożonymi instrumentami i wiążą się z dużym ryzykiem szybkiej utraty środków pieniężnych z powodu dźwigni finansowej. Przed otwarciem rachunku sprawdź aktualny kwartalny odsetek rachunków detalicznych odnotowujących straty oraz pełną Tabelę Opłat i Prowizji (TOiP) bezpośrednio u wybranego brokera. Zestawienie ma charakter wyłącznie edukacyjny i nie stanowi rekomendacji.";

const TABLE_CONFIG = {
  brokerComparison: {
    headers: ["Broker", "Min. depozyt", "Prowizja GPW (online)", "Prowizja USA", "Platforma", "Demo", "IKE/IKZE"],
    rows: BROKER_DATA,
    getRow: (row) => [row.name, row.minDeposit, row.commissionGPW, row.commissionUS, row.platform, row.demo, row.ikeIkze],
    subtitle: "Dane orientacyjne (stan na 16.12.2026) · Prowizje promocyjne mogą się różnić — zweryfikuj aktualną TOiP brokera",
    sources: [
      { label: "Rejestr firm inwestycyjnych KNF", url: "https://www.knf.gov.pl/" },
      { label: "Członkowie GPW", url: "https://www.gpw.pl/" },
    ],
    footnote: CFD_WARNING,
  },
  etfComparison: {
    headers: ["ETF", "Ticker", "Indeks", "TER", "Dywidendy", "Dostawca"],
    rows: ETF_DATA,
    getRow: (row) => [row.name, row.ticker, row.index, row.ter, row.dywidendy, row.provider],
    subtitle: "Dane orientacyjne (stan na 16.12.2026) · Sprawdź aktualny dokument KID u emitenta",
    sources: [
      { label: "ETF na GPW", url: "https://www.gpw.pl/" },
      { label: "Beta ETF (dokumenty KID)", url: "https://www.betaetf.pl/" },
    ],
  },
  ikeIkzeComparison: {
    headers: ["Cecha", "IKE", "IKZE"],
    rows: IKE_IKZE_DATA,
    getRow: (row) => [row.cecha, row.ike, row.ikze],
    subtitle: "Oficjalne limity 2026 i 2027 (obwieszczenia MRPiPS) · Stan prawny na 16.12.2026",
    sources: [
      { label: "MRPiPS (obwieszczenia o limitach)", url: "https://www.gov.pl/web/rodzina" },
      { label: "Podatki.gov.pl (MF)", url: "https://www.podatki.gov.pl/" },
    ],
  },
  obligacjeComparison: {
    headers: ["Obligacja", "Okres", "Oprocentowanie (emisja XII 2026)", "Typ", "Min. kwota", "Przedterm. wykup", "Indeksacja"],
    rows: OBLIGACJE_DATA,
    getRow: (row) => [row.nazwa, row.okres, row.oproc, row.typ, row.minKwota, row.wykup, row.indeksacja],
    subtitle: "Dane orientacyjne dla emisji grudzień 2026 (stan na 16.12.2026) · Aktualne listy emisyjne sprawdzaj w MF",
    sources: [
      { label: "ObligacjeSkarbowe.pl (MF)", url: "https://www.obligacjeskarbowe.pl/" },
    ],
  },
  appComparison: {
    headers: ["Aplikacja", "GPW", "Rynki zagr.", "Prowizje (orientacyjne)", "Min. wpłata", "Demo", "IKE/IKZE"],
    rows: APP_DATA,
    getRow: (row) => [row.name, row.gpw, row.rynkiZagr, row.prowizje, row.minWplata, row.demo, row.ikeIkze],
    subtitle: "Dane orientacyjne (stan na 16.12.2026) · Warunki i opłaty mogą ulegać zmianie — zweryfikuj w TOiP",
    sources: [
      { label: "Rejestr KNF", url: "https://www.knf.gov.pl/" },
    ],
    footnote: CFD_WARNING,
  },
  zleceniaComparison: {
    headers: ["Typ zlecenia", "Opis", "Kiedy używać", "Ryzyko", "Realizacja", "Szybkość"],
    rows: ZLECENIA_DATA,
    getRow: (row) => [row.typ, row.opis, row.kiedy, row.ryzyko, row.realizacja, row.szybkosc],
    subtitle: "Typy zleceń dostępne na GPW (stan na 16.12.2026 · szczegóły w Szczegółowych Zasadach Obrotu Giełdowego)",
    sources: [
      { label: "GPW.pl (Regulacje obrotu)", url: "https://www.gpw.pl/" },
    ],
  },
};

function ScrollHint({ theme }) {
  return (
    <div style={{ fontSize: 11, color: theme.textSecondary, textAlign: "right", padding: "6px 12px", display: "flex", alignItems: "center", justifyContent: "flex-end", gap: 4 }}>
      <span>Przewiń tabelę</span>
      <Icon name="arrow-right" size={14} />
    </div>
  );
}

export default function ComparisonTable({ title = "Porównanie kont maklerskich", data = "brokerComparison", theme }) {
  const isMobile = useIsMobile();
  const config = TABLE_CONFIG[data] || TABLE_CONFIG.brokerComparison;
  const { headers, rows, getRow, subtitle, sources, footnote } = config;

  return (
    <div style={{
      background: theme.bgCardAlt,
      border: `1px solid ${theme.border}`,
      borderRadius: 12,
      overflow: "hidden",
      margin: "24px 0",
    }}>
      <div style={{ padding: isMobile ? "12px 16px" : "16px 20px", borderBottom: `1px solid ${theme.border}` }}>
        <div style={{ fontSize: 13, fontWeight: 700, color: theme.textBright }}>{title}</div>
        <div style={{ fontSize: 11, color: theme.textSecondary, marginTop: 2 }}>{subtitle}</div>
      </div>
      {isMobile && <ScrollHint theme={theme} />}
      <div style={{ overflowX: "auto", WebkitOverflowScrolling: "touch" }}>
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13, minWidth: isMobile ? 600 : "auto" }}>
          <thead>
            <tr style={{ background: theme.bgCard }}>
              {headers.map(h => (
                <th key={h} style={{ padding: "10px 14px", textAlign: "left", color: theme.textSecondary, fontWeight: 600, fontSize: 11, whiteSpace: "nowrap", borderBottom: `1px solid ${theme.border}` }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, i) => (
              <tr key={i} style={{ borderBottom: `1px solid ${theme.border}`, background: i % 2 === 1 ? theme.bgCard : "transparent" }}>
                {getRow(row).map((cell, j) => (
                  <td key={j} style={{ padding: "10px 14px", color: j === 0 ? theme.textBright : theme.text, fontWeight: j === 0 ? 700 : 400, whiteSpace: "nowrap" }}>{cell}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {(sources?.length > 0 || footnote) && (
        <div style={{ padding: "10px 16px", fontSize: 11, color: theme.textSecondary, lineHeight: 1.55, borderTop: `1px solid ${theme.border}` }}>
          {sources?.length > 0 && (
            <div style={{ marginBottom: footnote ? 6 : 0 }}>
              <strong style={{ color: theme.textBright }}>Oficjalne źródła:</strong>{" "}
              {sources.map((src, idx) => (
                <span key={src.url}>
                  {idx > 0 ? ", " : ""}
                  <a href={src.url} target="_blank" rel="noopener noreferrer" style={{ color: theme.accent }}>
                    {src.label}
                  </a>
                </span>
              ))}
            </div>
          )}
          {footnote && <div>{footnote}</div>}
        </div>
      )}
    </div>
  );
}
