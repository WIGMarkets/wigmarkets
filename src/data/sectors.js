import { GPW_COMPANIES } from "./gpw-companies.js";

export const MIN_INDEXABLE_SECTOR_COMPANIES = 3;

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
  Gry: "Polscy producenci i wydawcy gier wideo (gamedev) eksportują większość przychodów na rynki globalne w USD i EUR. Kluczowe są premiery nowych tytułów, sprzedaż katalogu oraz budżety produkcyjne.",
  Gaming: "Polscy producenci i wydawcy gier wideo (gamedev) eksportują większość przychodów na rynki globalne w USD i EUR. Kluczowe są premiery nowych tytułów, sprzedaż katalogu oraz budżety produkcyjne.",
  Energetyka: "Spółki paliwowe, wydobywcze i elektroenergetyczne odpowiadają za bezpieczeństwo energetyczne i transformację w stronę OZE. Wyceny zależą od cen surowców, marż rafineryjnych, regulacji oraz nakładów inwestycyjnych.",
  Technologia: "Branża informatyczna i technologiczna na GPW obejmuje dostawców oprogramowania ERP, integratorów systemów, cyberbezpieczeństwo, płatności oraz usługi chmurowe dla biznesu i administracji.",
  IT: "Branża informatyczna na GPW obejmuje dostawców oprogramowania ERP, integratorów systemów, cyberbezpieczeństwo i usługi chmurowe dla biznesu oraz administracji publicznej.",
  Handel: "Detaliści spożywczy, odzieżowi i specjalistyczni na GPW. Inwestorzy oceniają sprzedaż porównywalną (LFL), tempo otwarć nowych placówek, efektywność logistyki oraz marże brutto.",
  Budownictwo: "Generalni wykonawcy infrastruktury drogowej, kolejowej, energetycznej i kubaturowej. O wynikach decydują wartość portfela zamówień (backlog), ceny materiałów oraz indeksacja kontraktów.",
  Nieruchomości: "Deweloperzy mieszkaniowi, magazynowi i komercyjni na GPW. Popyt jest silnie powiązany z dostępnością kredytów hipotecznych, poziomem stóp procentowych NBP i bankiem ziemi.",
  Finanse: "Instytucje finansowe poza bankami: domy maklerskie, firmy windykacyjne, TFI, leasing oraz operator rynku GPW. Wyniki zależą od obrotów giełdowych, jakości portfeli wierzytelności i stóp procentowych.",
  Przemysł: "Producenci komponentów, maszyn, wyrobów metalowych i materiałów przemysłowych, często silnie powiązani z cyklem koniunkturalnym PMI w Polsce, Niemczech i strefie euro.",
  Spożywczy: "Producenci i przetwórcy żywności oraz napojów notowani na GPW. Marże sektora zależą od cen surowców rolnych, kosztów energii oraz siły nabywczej konsumentów.",
  Biotechnologia: "Spółki badawczo-rozwojowe pracujące nad nowymi cząsteczkami, terapiami i diagnostyką. Wyceny charakteryzują się wysoką zmiennością zależną od postępów badań klinicznych i umów partneringowych.",
  Media: "Wydawcy prasy, portali internetowych, nadawcy telewizyjni i agencje marketingowe. Przychody są silnie skorelowane z wydatkami reklamowymi i transformacją cyfrową.",
  Medycyna: "Dostawcy sprzętu medycznego, sieci laboratoriów, klinik oraz rozwiązań telemedycznych korzystający ze strukturalnego wzrostu wydatków na ochronę zdrowia.",
  Chemia: "Producenci nawozów, tworzyw sztucznych i chemikaliów przemysłowych. Kluczowym czynnikiem kosztowym są notowania gazu ziemnego, uprawnień CO2 oraz popyt w rolnictwie i budownictwie.",
  Surowce: "Spółki wydobywcze (miedź, srebro, węgiel koksowy i energetyczny), których wyniki silnie zależą od globalnych cen surowców w USD oraz kursu USD/PLN.",
  Motoryzacja: "Dystrybutorzy części zamiennych, producenci podzespołów OEM i dealerzy samochodowi na GPW, wrażliwi na popyt w Europie i koszty finansowania zapasów.",
  Rolnictwo: "Producenci rolni i grupy agrobiznesowe notowane na GPW, zależne od cen zbóż, oleistych, warunków pogodowych oraz kosztów nawozów.",
  Farmacja: "Producenci leków generycznych, suplementów i dystrybutorzy hurtowi leków, cechujący się relatywnie defensywnym popytem w różnych fazach cyklu gospodarczego.",
  Transport: "Operatorzy kolejowi, spedycyjni, logistyczni i lotniczy, wrażliwi na wolumeny handlu międzynarodowego, ceny paliw oraz stawki frachtu.",
  "E-commerce": "Platformy handlu elektronicznego i marketplace'y, dla których kluczowe są GMV, take-rate, retencja kupujących oraz efektywność logistyki ostatniej mili.",
  Restauracje: "Operatorzy sieci gastronomicznych i kawiarni, dla których najważniejsze są sprzedaż LFL, koszty żywności i wynagrodzeń oraz ekspansja franczyzowa.",
  Obronność: "Producenci wyposażenia ochronnego, systemów bezzałogowych i komponentów dla sektora obronnego, wspierani przez rosnące budżety obronne państw NATO.",
  FMCG: "Producenci dóbr szybkozbywalnych (chemia gospodarcza, kosmetyki, artykuły codziennego użytku) o stabilnym popycie konsumenckim.",
  Usługi: "Spółki usługowe dla biznesu (B2B) i konsumentów: outsourcing, ochrona, wynajem i obsługa techniczna obiektów.",
  Turystyka: "Biura podróży, operatorzy hotelowi i przewoźnicy czarterowi o wyraźnej sezonowości wyników w okresie letnim oraz wrażliwości na kursy walut i ceny paliwa lotniczego.",
  "HR / Benefity": "Dostawcy benefitów pracowniczych, usług rekrutacyjnych i pracy tymczasowej, ściśle powiązani z kondycją rynku pracy w Polsce i Europie Środkowej.",
  Telekomunikacja: "Operatorzy sieci mobilnych, światłowodowych i dostawcy usług konwergentnych — klasyczny sektor defensywny z naciskiem na ARPU, CAPEX i przepływy gotówkowe.",
  Ubezpieczenia: "Zakłady ubezpieczeń majątkowych i życiowych na GPW, dla których kluczowe są wskaźnik mieszany (COR), przypis składki brutto, wynik lokacyjny oraz polityka dywidendowa.",
  Ekologia: "Spółki zajmujące się gospodarką odpadami, recyklingiem i technologiami środowiskowymi wspieranymi przez regulacje ESG i transformację klimatyczną.",
  AGD: "Producenci i dystrybutorzy sprzętu gospodarstwa domowego, zależni od popytu konsumenckiego, cyklu mieszkaniowego oraz eksportu na rynki europejskie.",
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

export function isIndexableSector(sector) {
  return Boolean(sector && Array.isArray(sector.companies) && sector.companies.length >= MIN_INDEXABLE_SECTOR_COMPANIES);
}

export function getSectorBySlug(slug) {
  return getAllSectors().find((s) => s.slug === slug) || null;
}
