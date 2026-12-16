import { GPW_COMPANIES } from "./gpw-companies.js";

export function slugifySector(sectorName) {
  return String(sectorName || "inne")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/ł/g, "l")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

const SECTOR_SUMMARIES = {
  Banki: "Sektor bankowy jest jednym z głównych motorów indeksów WIG20 i mWIG40. Na wyceny banków wpływają stopy procentowe NBP, dynamika akcji kredytowej, koszty ryzyka prawnego oraz zalecenia dywidendowe KNF.",
  Gaming: "Polscy producenci i wydawcy gier wideo (gamedev) eksportują większość przychodów na rynki globalne w USD i EUR. Kluczowe są premiery nowych tytułów, sprzedaż katalogu oraz budżety produkcyjne.",
  Energetyka: "Spółki paliwowe, wydobywcze i elektroenergetyczne odpowiadają za bezpieczeństwo energetyczne i transformację w stronę OZE. Wyceny zależą od cen surowców, marż rafineryjnych, regulacji oraz nakładów inwestycyjnych.",
  IT: "Branża informatyczna na GPW obejmuje dostawców oprogramowania ERP, integratorów systemów, cyberbezpieczeństwo i usługi chmurowe dla biznesu oraz administracji publicznej.",
  Handel: "Detaliści spożywczy, odzieżowi i specjalistyczni. Inwestorzy oceniają sprzedaż porównywalną (LFL), tempo otwarć nowych placówek oraz marże brutto.",
  Budownictwo: "Generalni wykonawcy infrastruktury drogowej, kolejowej, energetycznej i kubaturowej. O wynikach decydują wartość portfela zamówień oraz indeksacja kontraktów.",
  Deweloperzy: "Deweloperzy mieszkaniowi i komercyjni. Popyt jest silnie związany z dostępnością kredytów hipotecznych, poziomem stóp procentowych i podażą gruntów.",
  Przemysł: "Producenci komponentów, maszyn, wyrobów metalowych i materiałów przemysłowych, często silnie powiązani z eksportem do Niemiec i strefy euro.",
};

export function getAllSectors() {
  const map = new Map();
  for (const c of GPW_COMPANIES) {
    const name = c.sector || "Inne";
    const slug = slugifySector(name);
    if (!map.has(slug)) {
      map.set(slug, {
        name,
        slug,
        description:
          SECTOR_SUMMARIES[name] ||
          `Przegląd spółek z sektora ${name} notowanych na Giełdzie Papierów Wartościowych w Warszawie (kursy, kapitalizacja, wskaźniki P/E oraz dywidendy).`,
        companies: [],
      });
    }
    map.get(slug).companies.push(c);
  }
  return [...map.values()].sort((a, b) => b.companies.length - a.companies.length);
}

export function getSectorBySlug(slug) {
  return getAllSectors().find((s) => s.slug === slug) || null;
}
