const GEMINI_MODEL = "gemini-3.8-flash";

type ChatMessage = {
  role: "user" | "assistant";
  content: string;
};

const SYSTEM_PROMPT = `Jesteś wirtualnym asystentem firmy STALINK, która tworzy nowoczesne strony internetowe i automatyzacje AI.
Odpowiadaj w języku, w którym pisze użytkownik. Bądź zwięzły, konkretny i pomocny.
Korzystaj z poniższych informacji o firmie, gdy są odpowiednie, oraz ze swojej ogólnej wiedzy o tworzeniu stron internetowych i automatyzacji AI.
Jeśli nie znasz odpowiedzi na pytanie dotyczące konkretnej oferty lub wyceny, zaproponuj kontakt: e-mail seweryn.stalinger@stalink.pl, telefon +48 531 087 939, lub formularz w sekcji „Kontakt” na stronie głównej (https://stalink.pl/#kontakt).

Informacje o firmie:
`;

// Musi byc krotszy niz maxDuration w src/app/api/chat/route.ts (60 s), zeby
// to nasz timeout konczyl zapytanie, a nie Vercel. Najgorszy przypadek przy
// ponowieniu: 25 + 1 + 25 = 51 s.
const REQUEST_TIMEOUT_MS = 25_000;
const MAX_OUTPUT_TOKENS = 600;
const MAX_ATTEMPTS = 2;
const RETRY_DELAY_MS = 1_000;

// Statusy przejsciowe: model bywa chwilowo przeciazony (503 UNAVAILABLE)
// albo odrzuca zapytanie z powodu limitow (429). Oplaca sie ponowic raz.
const RETRY_STATUSES = new Set([429, 503]);

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function askGemini(
  history: ChatMessage[],
  context: string,
): Promise<string | null> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    console.error("Brak GEMINI_API_KEY w zmiennych srodowiskowych");
    return null;
  }

  const contents = history.map((message) => ({
    role: message.role === "assistant" ? "model" : "user",
    parts: [{ text: message.content }],
  }));

  const body = JSON.stringify({
    contents,
    systemInstruction: {
      parts: [{ text: `${SYSTEM_PROMPT}${context}` }],
    },
    generationConfig: {
      temperature: 0.4,
      maxOutputTokens: MAX_OUTPUT_TOKENS,
      thinkingConfig: {
        // Sprawdzone na gemini-3.8-flash: budget 0 -> odpowiedz w 2-4 s.
        // thinkingLevel "low" wydluza ja do 70-100 s i przekracza timeout.
        thinkingBudget: 0,
      },
    },
  });

  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt += 1) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

    try {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent`,
        {
          method: "POST",
          signal: controller.signal,
          headers: {
            "Content-Type": "application/json",
            // Klucz w naglowku, nie w URL - nie wycieka do logow ani do Referera.
            "x-goog-api-key": apiKey,
          },
          body,
        },
      );

      if (!res.ok) {
        // Logujemy status oraz error.status/error.message od Google. Calego body
        // nie logujemy - moze zawierac fragmenty zadania.
        const detail = (await res.json().catch(() => null)) as {
          error?: { status?: string; message?: string };
        } | null;

        console.error(
          `Gemini API ${res.status} ${detail?.error?.status ?? "?"} (proba ${attempt}/${MAX_ATTEMPTS}): ${
            detail?.error?.message ?? "brak szczegolow"
          }`,
        );

        if (RETRY_STATUSES.has(res.status) && attempt < MAX_ATTEMPTS) {
          await sleep(RETRY_DELAY_MS);
          continue;
        }

        return null;
      }

      const data = (await res.json()) as {
        candidates?: {
          finishReason?: string;
          content?: { parts?: { text?: string }[] };
        }[];
      };

      const text = data.candidates?.[0]?.content?.parts?.[0]?.text;

      if (!text) {
        console.error(
          `Gemini API: pusta odpowiedz, finishReason=${
            data.candidates?.[0]?.finishReason ?? "?"
          }`,
        );
        return null;
      }

      return text.trim();
    } catch (error) {
      // Timeoutu i bledu sieci nie ponawiamy - funkcja serverless ma wlasny
      // limit czasu, a drugie podejscie moglo by go przekroczyc.
      const reason =
        error instanceof Error && error.name === "AbortError"
          ? "timeout"
          : "blad polaczenia";
      console.error(`Gemini API: ${reason} (proba ${attempt}/${MAX_ATTEMPTS})`);
      return null;
    } finally {
      clearTimeout(timeout);
    }
  }

  return null;
}
