import Link from "next/link";

export const metadata = {
  title: "Polityka prywatności",
  description:
    "Zasady przetwarzania danych osobowych przez stronę internetową STALINK.",
};

export default function PrivacyPolicy() {
  return (
    // WCAG 2.4.1 — landmark <main> jest celem linku pomijania nawigacji.
    <main
      id="main-content"
      tabIndex={-1}
      className="min-h-screen bg-[#0a0e1f] flex flex-col items-center px-4 py-12 md:py-20 text-slate-200"
      style={{ outline: "none" }}
    >
      <div className="max-w-4xl w-full px-4 space-y-10 pt-16 md:pt-20">
        <Link
          href="/"
          className="inline-block text-cyan-400 hover:text-cyan-300 transition-colors"
        >
          <span aria-hidden="true">← </span>Wróć na stronę główną
        </Link>

        <h1 className="text-3xl md:text-5xl font-black uppercase tracking-widest text-white mb-8 md:mb-12 text-center">
          Polityka Prywatności
        </h1>

        <div className="space-y-8 leading-relaxed text-base md:text-lg">
          <div>
            <h2 className="text-2xl md:text-3xl font-bold text-cyan-400 mb-4">
              1. Informacje ogólne
            </h2>
            <p>
              Niniejsza Polityka Prywatności opisuje zasady przetwarzania danych
              osobowych przez stronę internetową STALINK.
            </p>
          </div>

          <div>
            <h2 className="text-2xl md:text-3xl font-bold text-cyan-400 mb-4">
              2. Zakres zbieranych danych osobowych
            </h2>
            <ul className="list-disc pl-5 space-y-2">
              <li>
                Imię i nazwisko - w celu identyfikacji użytkownika w
                formularzach kontaktowych.
              </li>
              <li>Adres e-mail - w celu umożliwienia kontaktu zwrotnego.</li>
              <li>
                Treść wiadomości - w celu umożliwienia odpowiedzi na zapytanie.
              </li>
              <li>
                Adres IP - w celach bezpieczeństwa i diagnostyki technicznej.
              </li>
            </ul>
          </div>

          <div>
            <h2 className="text-2xl md:text-3xl font-bold text-cyan-400 mb-4">
              3. Cel przetwarzania danych osobowych
            </h2>
            <p className="mb-2">
              Dane osobowe są przetwarzane w następujących celach:
            </p>
            <ul className="list-disc pl-5 space-y-2">
              <li>
                Odpowiadanie na zapytania użytkowników przesłane za pomocą
                formularzy kontaktowych.
              </li>
              <li>Realizacja usług oferowanych na Stronie.</li>
              <li>
                Monitorowanie ruchu na Stronie oraz analityka w celu poprawy
                jakości usług.
              </li>
              <li>Zapewnienie bezpieczeństwa Strony.</li>
            </ul>
          </div>

          <div>
            <h2 className="text-2xl md:text-3xl font-bold text-cyan-400 mb-4">
              4. Prawa użytkownika
            </h2>
            <p className="mb-2">Użytkownik ma prawo do:</p>
            <ul className="list-disc pl-5 space-y-2">
              <li>Dostępu do swoich danych osobowych.</li>
              <li>Sprostowania danych osobowych.</li>
              <li>Usunięcia danych osobowych.</li>
              <li>Ograniczenia przetwarzania danych osobowych.</li>
              <li>Przenoszenia danych.</li>
              <li>Wniesienia sprzeciwu wobec przetwarzania danych.</li>
            </ul>
          </div>

          <div>
            <h2 className="text-2xl md:text-3xl font-bold text-cyan-400 mb-4">
              5. Pliki Cookies
            </h2>
            <p>
              Strona korzysta z plików cookies w celu zapewnienia poprawnego
              działania, analizy ruchu oraz optymalizacji treści.
            </p>
          </div>

          <div>
            <h2 className="text-2xl md:text-3xl font-bold text-cyan-400 mb-4">
              6. Kontakt
            </h2>
            <p>
              W razie pytań dotyczących Polityki Prywatności, prosimy o kontakt
              pod adresem e-mail:{" "}
              <a
                href="mailto:seweryn.stalinger@stalink.pl"
                className="text-blue-500 hover:text-cyan-400 underline transition-colors"
              >
                seweryn.stalinger@stalink.pl
              </a>
            </p>
          </div>
        </div>
      </div>
    </main>
  );
}
