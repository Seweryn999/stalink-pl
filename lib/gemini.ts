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

type ModelConfig = {
  id: string;
  // Czesc modeli lite odrzuca thinkingConfig bledem 400 INVALID_ARGUMENT,
  // a gemini-3.8-flash i gemini-3.1-flash-lite przyjmuja go bez problemu.
  sendThinkingConfig: boolean;
};

// Kolejnosc wedlug zmierzonej dostepnosci (pomiary 2026-11-30). Cala polka
// Flash 3.5-3.8 zwracala wtedy 503 UNAVAILABLE ("high demand"), dlatego
// pierwszy jest sprawdzony model lite. Gdy Google odblokuje przepustowosc,
// wystarczy przestawic kolejnosc tej listy.
const GEMINI_MODELS: ModelConfig[] = [
  { id: "gemini-3.1-flash-lite", sendThinkingConfig: true },
  { id: "gemini-3.8-flash", sendThinkingConfig: true },
  { id: "gemini-flash-lite-latest", sendThinkingConfig: false },
];

// Na model, nie na cale zapytanie. Musi sie zmiescic razem z pozostalymi
// probami w maxDuration z src/app/api/chat/route.ts (60 s).
const REQUEST_TIMEOUT_MS = 15_000;
const MAX_OUTPUT_TOKENS = 600;

// Statusy, przy ktorych warto sprobowac nastepnego modelu:
// 429 i 503 to przeciazenie, 400 i 404 to niezgodnosc payloadu albo
// wycofany model. Bledow uwierzytelniania nie ma sensu ponawiac - dotycza
// kazdego modelu jednakowo.
const FALLBACK_STATUSES = new Set([400, 404, 429, 503]);

function buildBody(
  model: ModelConfig,
  contents: unknown,
  systemText: string,
): string {
  return JSON.stringify({
    contents,
    systemInstruction: { parts: [{ text: systemText }] },
    generationConfig: {
      temperature: 0.4,
      maxOutputTokens: MAX_OUTPUT_TOKENS,
      ...(model.sendThinkingConfig
        ? { thinkingConfig: { thinkingBudget: 0 } }
        : {}),
    },
  });
}

async function askModel(
  model: ModelConfig,
  apiKey: string,
  body: string,
): Promise<{ text: string | null; tryNext: boolean }> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${model.id}:generateContent`,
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
        `Gemini ${model.id}: ${res.status} ${detail?.error?.status ?? "?"} - ${
          detail?.error?.message ?? "brak szczegolow"
        }`,
      );

      return { text: null, tryNext: FALLBACK_STATUSES.has(res.status) };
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
        `Gemini ${model.id}: pusta odpowiedz, finishReason=${
          data.candidates?.[0]?.finishReason ?? "?"
        }`,
      );
      return { text: null, tryNext: true };
    }

    return { text: text.trim(), tryNext: false };
  } catch (error) {
    const reason =
      error instanceof Error && error.name === "AbortError"
        ? "timeout"
        : "blad polaczenia";
    console.error(`Gemini ${model.id}: ${reason}`);
    return { text: null, tryNext: true };
  } finally {
    clearTimeout(timeout);
  }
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

  const systemText = `${SYSTEM_PROMPT}${context}`;

  for (const model of GEMINI_MODELS) {
    const { text, tryNext } = await askModel(
      model,
      apiKey,
      buildBody(model, contents, systemText),
    );

    if (text) return text;
    if (!tryNext) return null;
  }

  console.error("Gemini: zaden model z listy nie odpowiedzial");
  return null;
}
