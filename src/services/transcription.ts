import { ExpoSpeechRecognitionModule } from "expo-speech-recognition";

export type TranscriptionCandidate = {
  transcript: string;
  confidence: number;
  locale: string;
};

const CULINARY_HINTS = [
  "lemon",
  "lemonade",
  "nimbu pani",
  "Tajin",
  "bagel seasoning",
  "olive oil",
  "salt",
  "pepper",
  "sugar syrup",
  "omelette",
  "silicone spatula",
];

async function ensurePermissions() {
  const permission = await ExpoSpeechRecognitionModule.requestPermissionsAsync();
  if (!permission.granted) {
    throw new Error("Speech recognition permission was not granted.");
  }
}

async function transcribeOnce(
  uri: string,
  locale: string
): Promise<TranscriptionCandidate> {
  return new Promise((resolve, reject) => {
    let settled = false;

    const cleanup = () => {
      resultSubscription.remove();
      errorSubscription.remove();
      endSubscription.remove();
    };

    const settleResolve = (value: TranscriptionCandidate) => {
      if (settled) return;
      settled = true;
      cleanup();
      resolve(value);
    };

    const settleReject = (error: Error) => {
      if (settled) return;
      settled = true;
      cleanup();
      reject(error);
    };

    const resultSubscription = ExpoSpeechRecognitionModule.addListener(
      "result",
      (event) => {
        const first = event.results?.[0];
        const transcript = first?.transcript?.trim() ?? "";
        const confidence =
          typeof first?.confidence === "number" ? first.confidence : 0;

        if (event.isFinal && transcript) {
          settleResolve({ transcript, confidence, locale });
        }
      }
    );

    const errorSubscription = ExpoSpeechRecognitionModule.addListener(
      "error",
      (event) => {
        settleReject(
          new Error(
            event.message ||
              `Speech recognition failed for ${locale}: ${event.error}`
          )
        );
      }
    );

    const endSubscription = ExpoSpeechRecognitionModule.addListener(
      "end",
      () => {
        if (!settled) {
          settleReject(
            new Error(`No transcript was returned for locale ${locale}.`)
          );
        }
      }
    );

    ExpoSpeechRecognitionModule.start({
      lang: locale,
      interimResults: false,
      maxAlternatives: 1,
      continuous: false,
      requiresOnDeviceRecognition: true,
      addsPunctuation: true,
      contextualStrings: CULINARY_HINTS,
      iosTaskHint: "dictation",
      audioSource: { uri },
    });
  });
}

export async function transcribeRecordedRecipe(
  uri: string,
  requestedLocale?: string,
  autoDetectLocales: string[] = ["en-US", "hi-IN", "es-ES", "fr-FR", "pa-IN"]
): Promise<TranscriptionCandidate> {
  await ensurePermissions();

  if (requestedLocale) {
    return transcribeOnce(uri, requestedLocale);
  }

  const candidates: TranscriptionCandidate[] = [];

  // MVP auto-detect strategy: try the supported on-device recognizers and
  // choose the strongest non-empty result. This keeps the MVP at zero cost.
  // We will benchmark this against real Hinglish/Hindi/English recipes before
  // deciding whether to replace it with on-device Whisper.
  for (const locale of autoDetectLocales) {
    try {
      const candidate = await transcribeOnce(uri, locale);
      if (candidate.transcript) candidates.push(candidate);
    } catch {
      // A locale can fail when its on-device model is not installed.
      // Skip it and continue with other supported locales.
    }
  }

  if (!candidates.length) {
    throw new Error(
      "MealMe could not transcribe this recording with the on-device language models available on this phone."
    );
  }

  candidates.sort((a, b) => b.confidence - a.confidence);
  return candidates[0];
}
