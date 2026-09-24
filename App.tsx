import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Alert,
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { StatusBar } from "expo-status-bar";
import {
  AudioModule,
  AudioQuality,
  IOSOutputFormat,
  RecordingPresets,
  setAudioModeAsync,
  useAudioRecorder,
  useAudioRecorderState,
} from "expo-audio";

type LanguageOption = {
  code: string;
  label: string;
  locale?: string;
};

const LANGUAGE_OPTIONS: LanguageOption[] = [
  { code: "auto", label: "Auto detect" },
  { code: "en", label: "English", locale: "en-US" },
  { code: "hi", label: "Hindi", locale: "hi-IN" },
  { code: "es", label: "Spanish", locale: "es-ES" },
  { code: "fr", label: "French", locale: "fr-FR" },
  { code: "pa", label: "Punjabi", locale: "pa-IN" },
];

type RecipeDraft = {
  title: string;
  ingredients: string[];
  method: string[];
  pairing: string;
};

type SeedRecipe = {
  id: string;
  title: string;
  culture: string;
  description: string;
  accent: string;
};

type RecipeBookName =
  | "Family Recipes"
  | "Trips"
  | "Drinks"
  | "Friends"
  | "Festivals";

type PhotoChoice = "none" | "upload" | "ai";

type SavedRecipe = {
  id: string;
  title: string;
  book: RecipeBookName;
  shelf: string;
  tags: string[];
  photoChoice: PhotoChoice;
  imageUri: string | null;
  transcript: string;
  recipe: RecipeDraft;
};

const SEED_RECIPES: SeedRecipe[] = [
  { id: "1", title: "Chana Masala", culture: "India", description: "Spiced chickpeas with tomato, onion and warming masala.", accent: "North Indian" },
  { id: "2", title: "Tortilla Española", culture: "Spain", description: "Classic potato and egg tortilla cooked slowly until tender.", accent: "Spanish" },
  { id: "3", title: "Miso Soup", culture: "Japan", description: "A light savory broth with miso, tofu and scallions.", accent: "Japanese" },
  { id: "4", title: "Shakshuka", culture: "North Africa / Middle East", description: "Eggs gently cooked in a spiced tomato and pepper sauce.", accent: "Regional" },
  { id: "5", title: "Jollof Rice", culture: "West Africa", description: "Tomato-pepper rice with bold seasoning and deep flavor.", accent: "West African" },
  { id: "6", title: "Pho Gà", culture: "Vietnam", description: "Fragrant chicken noodle soup with herbs and aromatics.", accent: "Vietnamese" },
  { id: "7", title: "Arepas", culture: "Venezuela / Colombia", description: "Cornmeal cakes served split and filled or topped.", accent: "Latin American" },
  { id: "8", title: "Greek Village Salad", culture: "Greece", description: "Tomato, cucumber, olives and feta with olive oil.", accent: "Greek" },
  { id: "9", title: "Feijoada", culture: "Brazil", description: "Slow-cooked black beans with a rich, comforting base.", accent: "Brazilian" },
  { id: "10", title: "Nimbu Pani", culture: "India", description: "Fresh lemon, sugar, salt and ice in a casual family-style drink.", accent: "Indian" },
];

const RECIPE_BOOKS: {
  name: RecipeBookName;
  color: string;
  subtitle: string;
}[] = [
  { name: "Family Recipes", color: "#7A3E3A", subtitle: "Recipes worth passing down." },
  { name: "Trips", color: "#3F7373", subtitle: "Flavours discovered away from home." },
  { name: "Drinks", color: "#7B8E4B", subtitle: "Sips, coolers, teas and favourites." },
  { name: "Friends", color: "#C56F61", subtitle: "Recipes shared by people you love." },
  { name: "Festivals", color: "#C98B2E", subtitle: "Food tied to celebrations and traditions." },
];

const MEALME_RECORDING_OPTIONS = {
  ...RecordingPresets.HIGH_QUALITY,
  sampleRate: 16000,
  numberOfChannels: 1,
  bitRate: 256000,
  ios: {
    ...RecordingPresets.HIGH_QUALITY.ios,
    extension: ".wav",
    outputFormat: IOSOutputFormat.LINEARPCM,
    audioQuality: AudioQuality.MAX,
    linearPCMBitDepth: 16,
    linearPCMIsBigEndian: false,
    linearPCMIsFloat: false,
  },
};

const EMPTY_RECIPE: RecipeDraft = {
  title: "",
  ingredients: [],
  method: [],
  pairing: "",
};

const formatDuration = (milliseconds = 0) => {
  const totalSeconds = Math.floor(milliseconds / 1000);
  const minutes = Math.floor(totalSeconds / 60).toString().padStart(2, "0");
  const seconds = (totalSeconds % 60).toString().padStart(2, "0");
  return `${minutes}:${seconds}`;
};

const RECIPE_ACTIONS = [
  "add",
  "mix",
  "stir",
  "cook",
  "boil",
  "fry",
  "bake",
  "heat",
  "pour",
  "blend",
  "whisk",
  "serve",
  "simmer",
  "roast",
  "chop",
  "slice",
  "cut",
];

const RECIPE_UNITS = [
  "cup",
  "cups",
  "tablespoon",
  "tablespoons",
  "tbsp",
  "teaspoon",
  "teaspoons",
  "tsp",
  "gram",
  "grams",
  "kg",
  "ml",
  "liter",
  "litre",
  "pinch",
  "handful",
  "piece",
  "pieces",
  "clove",
  "cloves",
];

const structureTranscriptLocally = (source: string): RecipeDraft => {
  const parts = source
    .trim()
    .split(/[.!?\n]+/)
    .map((part) => part.replace(/\s+/g, " ").trim())
    .filter(Boolean);

  const hasAction = (part: string) => {
    const lower = part.toLowerCase();
    return RECIPE_ACTIONS.some((action) => lower.includes(action));
  };

  const looksLikeIngredient = (part: string) => {
    const lower = part.toLowerCase();
    const hasUnit = RECIPE_UNITS.some((unit) => lower.includes(unit));
    const hasNumber = /\d/.test(part);
    return hasUnit || hasNumber;
  };

  const ingredients = parts
    .filter((part) => looksLikeIngredient(part) && !hasAction(part))
    .slice(0, 24);

  const method = parts
    .filter((part) => hasAction(part))
    .slice(0, 12);

  return {
    title: "Recipe preview",
    ingredients:
      ingredients.length > 0
        ? ingredients
        : ["Review the transcript and add ingredients before saving."],
    method: method.length > 0 ? method : parts.slice(0, 8),
    pairing:
      /tea|coffee|juice|lassi|smoothie|lemonade|drink/i.test(source)
        ? "Serve at your preferred temperature."
        : "Serve fresh; pairing can be personalized later.",
  };
};

export default function App() {
  const recorder = useAudioRecorder(MEALME_RECORDING_OPTIONS);
  const recorderState = useAudioRecorderState(recorder, 200);

  const [audioUri, setAudioUri] = useState<string | null>(null);
  const [transcript, setTranscript] = useState("");
  const [generatedFrom, setGeneratedFrom] = useState("");
  const [recipe, setRecipe] = useState<RecipeDraft>(EMPTY_RECIPE);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [selectedLanguage, setSelectedLanguage] = useState<LanguageOption>(
    LANGUAGE_OPTIONS[0]
  );
  const [detectedLanguage, setDetectedLanguage] = useState<LanguageOption | null>(
    null
  );
  const [isDetectingLanguage, setIsDetectingLanguage] = useState(false);
  const [languagePickerOpen, setLanguagePickerOpen] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [activeView, setActiveView] = useState<"capture" | "library">("capture");
  const [selectedSeedRecipe, setSelectedSeedRecipe] = useState<SeedRecipe | null>(null);
  const [transcriptionError, setTranscriptionError] = useState<string | null>(null);
  const [selectedBook, setSelectedBook] = useState<RecipeBookName | null>(null);
  const [savedRecipes, setSavedRecipes] = useState<SavedRecipe[]>([]);
  const [selectedSavedRecipe, setSelectedSavedRecipe] = useState<SavedRecipe | null>(null);
  const [saveModalOpen, setSaveModalOpen] = useState(false);
  const [saveRecipeName, setSaveRecipeName] = useState("");
  const [saveBook, setSaveBook] = useState<RecipeBookName>("Family Recipes");
  const [saveShelf, setSaveShelf] = useState("From Me");
  const [saveTags, setSaveTags] = useState("");
  const [photoChoice, setPhotoChoice] = useState<PhotoChoice>("none");
  const [saveImageUri, setSaveImageUri] = useState<string | null>(null);
  const [isGeneratingRecipeImage, setIsGeneratingRecipeImage] = useState(false);
  const [pendingSaveAfterAuth, setPendingSaveAfterAuth] = useState(false);
  const [librarySearch, setLibrarySearch] = useState("");

  const transcriptVersion = useRef(0);
  const webSpeechRecognitionRef = useRef<any>(null);
  const webSpeechSupportedRef = useRef(false);

  useEffect(() => {
    if (Platform.OS === "web") {
      const browser = globalThis as any;
      webSpeechSupportedRef.current = Boolean(
        browser.SpeechRecognition || browser.webkitSpeechRecognition
      );
    }

    (async () => {
      const permission = await AudioModule.requestRecordingPermissionsAsync();

      if (!permission.granted) {
        Alert.alert(
          "Microphone permission needed",
          "MealMe needs microphone access so you can capture recipes while someone is explaining them."
        );
        return;
      }

      await setAudioModeAsync({
        allowsRecording: true,
        playsInSilentMode: true,
      });
    })();
  }, []);

  const hasTranscript = transcript.trim().length > 0;
  const hasGeneratedRecipe = generatedFrom.length > 0;
  const transcriptChangedAfterGeneration =
    hasGeneratedRecipe && transcript !== generatedFrom;

  const primaryLabel = useMemo(() => {
    if (!hasGeneratedRecipe) return "Generate recipe";
    if (transcriptChangedAfterGeneration) return "Regenerate recipe";
    return "Recipe is up to date";
  }, [hasGeneratedRecipe, transcriptChangedAfterGeneration]);

  const languageDisplay = useMemo(() => {
    if (selectedLanguage.code !== "auto") return selectedLanguage.label;
    if (isDetectingLanguage) return "Detecting language…";
    if (detectedLanguage) return `${detectedLanguage.label} detected`;
    return "Auto detect";
  }, [selectedLanguage, detectedLanguage, isDetectingLanguage]);

  const chooseLanguage = (language: LanguageOption) => {
    setSelectedLanguage(language);
    setDetectedLanguage(null);
    setIsDetectingLanguage(false);
    setLanguagePickerOpen(false);
  };

  // This is the contract the STT layer will call in the next loop.
  // The transcript stays untouched; detected language is metadata only.
  const applyTranscriptionResult = (
    text: string,
    detectedCode?: string
  ) => {
    setTranscript(text);

    if (selectedLanguage.code === "auto") {
      const detected = LANGUAGE_OPTIONS.find(
        (language) => language.code === detectedCode
      );
      setDetectedLanguage(detected ?? null);
      setIsDetectingLanguage(false);
    }
  };

  const startWebSpeechRecognition = () => {
    if (Platform.OS !== "web") return true;

    const browser = globalThis as any;
    const SpeechRecognition =
      browser.SpeechRecognition || browser.webkitSpeechRecognition;

    if (!SpeechRecognition) {
      setTranscriptionError(
        "Live speech-to-text is not available in this browser. Try the latest Chrome, Edge, or Safari, or type the transcript manually."
      );
      return false;
    }

    try {
      const recognition = new SpeechRecognition();
      recognition.continuous = true;
      recognition.interimResults = true;

      const browserLocale =
        browser.navigator?.language && typeof browser.navigator.language === "string"
          ? browser.navigator.language
          : "en-US";
      const recognitionLocale =
        selectedLanguage.code === "auto"
          ? browserLocale
          : selectedLanguage.locale || browserLocale;

      recognition.lang = recognitionLocale;

      recognition.onstart = () => {
        setIsTranscribing(true);
        setTranscriptionError(null);

        if (selectedLanguage.code === "auto") {
          const languageCode = recognitionLocale.split("-")[0];
          const browserLanguage = LANGUAGE_OPTIONS.find(
            (language) => language.code === languageCode
          );
          setDetectedLanguage(browserLanguage ?? null);
        }
      };

      recognition.onresult = (event: any) => {
        let finalText = "";
        let interimText = "";

        for (let index = 0; index < event.results.length; index += 1) {
          const result = event.results[index];
          const text = result?.[0]?.transcript || "";

          if (result.isFinal) {
            finalText += `${text} `;
          } else {
            interimText += text;
          }
        }

        const liveTranscript = `${finalText}${interimText}`.trim();
        if (liveTranscript) {
          setTranscript(liveTranscript);
        }
      };

      recognition.onerror = (event: any) => {
        const code = event?.error || "unknown";
        const friendly =
          code === "not-allowed" || code === "service-not-allowed"
            ? "Microphone or speech-recognition permission was blocked. Allow microphone access for MealMe and try again."
            : code === "no-speech"
            ? "I couldn't hear speech clearly. Try again and speak a little closer to the microphone."
            : `Speech-to-text stopped (${code}). You can retry or edit the transcript manually.`;

        setTranscriptionError(friendly);
        setIsTranscribing(false);
      };

      recognition.onend = () => {
        setIsTranscribing(false);
      };

      webSpeechRecognitionRef.current = recognition;
      recognition.start();
      return true;
    } catch {
      setTranscriptionError(
        "MealMe couldn't start live speech-to-text. Refresh the page and allow microphone access, then try again."
      );
      setIsTranscribing(false);
      return false;
    }
  };

  const stopWebSpeechRecognition = () => {
    if (Platform.OS !== "web") return;

    try {
      webSpeechRecognitionRef.current?.stop?.();
    } catch {
      // Recognition may already have stopped. The transcript is still preserved.
    } finally {
      webSpeechRecognitionRef.current = null;
      setIsTranscribing(false);
    }
  };

  const startRecording = async () => {
    try {
      setAudioUri(null);
      setRecipe(EMPTY_RECIPE);
      setGeneratedFrom("");
      setTranscript("");
      setTranscriptionError(null);
      setDetectedLanguage(null);
      setIsDetectingLanguage(false);

      if (Platform.OS === "web") {
        const speechStarted = startWebSpeechRecognition();
        if (!speechStarted) {
          return;
        }
      }

      await recorder.prepareToRecordAsync();
      recorder.record();
    } catch {
      if (Platform.OS === "web") {
        stopWebSpeechRecognition();
      }
      Alert.alert("Couldn't start recording", "Please try again.");
    }
  };

  const stopRecording = async () => {
    try {
      if (Platform.OS === "web") {
        stopWebSpeechRecognition();
      }

      await recorder.stop();
      const uri = recorder.uri ?? null;
      setAudioUri(uri);

      if (!uri) {
        Alert.alert("Recording unavailable", "Please record the recipe again.");
        return;
      }

      setTranscriptionError(null);
      setIsDetectingLanguage(false);
      setIsTranscribing(false);
    } catch {
      Alert.alert("Couldn't stop recording", "Please try again.");
    }
  };

  const handleTranscriptChange = (value: string) => {
    transcriptVersion.current += 1;
    setTranscript(value);
  };

  const generateRecipe = () => {
    if (!hasTranscript || isTranscribing) return;
    if (hasGeneratedRecipe && !transcriptChangedAfterGeneration) return;

    setRecipe(structureTranscriptLocally(transcript));
    setGeneratedFrom(transcript);
  };

  const suggestBook = (): RecipeBookName => {
    const haystack = `${recipe.title} ${transcript}`.toLowerCase();

    if (/tea|coffee|lemonade|juice|drink|smoothie|lassi|pani|mocktail|cooler/.test(haystack)) {
      return "Drinks";
    }
    if (/diwali|holi|eid|christmas|thanksgiving|festival|celebration/.test(haystack)) {
      return "Festivals";
    }
    if (/trip|travel|vacation|mexico|restaurant|hotel|resort/.test(haystack)) {
      return "Trips";
    }
    if (/friend|neha|priya|colleague/.test(haystack)) {
      return "Friends";
    }
    return "Family Recipes";
  };

  const suggestShelf = () => {
    const haystack = transcript.toLowerCase();
    if (/grandma|grandmother|nani|dadi/.test(haystack)) return "From Grandma";
    if (/mom|mother|mummy|mama/.test(haystack)) return "From Mom";
    if (/dad|father|papa/.test(haystack)) return "From Dad";
    if (/friend|neha|priya|colleague/.test(haystack)) return "From a Friend";
    if (/mexico/.test(haystack)) return "Mexico";
    return "From Me";
  };

  const openSaveFlow = () => {
    setSaveRecipeName("");
    setSaveBook(suggestBook());
    setSaveShelf(suggestShelf());
    setSaveTags("");
    setPhotoChoice("none");
    setSaveImageUri(null);
    setIsGeneratingRecipeImage(false);
    setSaveModalOpen(true);
  };

  const uploadRecipePhoto = async () => {
    if (Platform.OS !== "web") {
      Alert.alert(
        "Photo upload",
        "The PWA upload flow is ready. Native photo-library access will be connected in the native build."
      );
      return;
    }

    const browser = globalThis as any;
    const documentRef = browser.document;

    if (!documentRef?.createElement) {
      Alert.alert("Upload unavailable", "Please try again in your browser.");
      return;
    }

    const input = documentRef.createElement("input");
    input.type = "file";
    input.accept = "image/*";

    input.onchange = () => {
      const file = input.files?.[0];
      if (!file) return;

      if (file.size > 8 * 1024 * 1024) {
        Alert.alert("Image too large", "Please choose an image under 8 MB.");
        return;
      }

      const reader = new browser.FileReader();
      reader.onload = () => {
        const result = typeof reader.result === "string" ? reader.result : null;
        if (!result) {
          Alert.alert("Upload failed", "MealMe couldn't read this image.");
          return;
        }

        setSaveImageUri(result);
        setPhotoChoice("upload");
      };
      reader.onerror = () => {
        Alert.alert("Upload failed", "MealMe couldn't read this image.");
      };
      reader.readAsDataURL(file);
    };

    input.click();
  };

  const generateRecipeImage = async () => {
    const title = saveRecipeName.trim();
    if (!title) {
      Alert.alert("Recipe name needed", "Give the recipe a name before generating its image.");
      return;
    }

    setIsGeneratingRecipeImage(true);

    try {
      const browserLocation =
        Platform.OS === "web" ? (globalThis as any).location : null;
      const imageApiUrl =
        browserLocation?.hostname === "localhost" ||
        browserLocation?.hostname === "127.0.0.1"
          ? "http://localhost:3000/api/generate-recipe-image"
          : "/api/generate-recipe-image";

      const response = await fetch(imageApiUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          recipeName: title,
          ingredients: recipe.ingredients,
        }),
      });

      const result = await response.json();

      if (!response.ok || !result?.imageDataUrl) {
        throw new Error(result?.error || "Image generation failed.");
      }

      setSaveImageUri(result.imageDataUrl);
      setPhotoChoice("ai");
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "MealMe couldn't generate the image.";
      Alert.alert(
        "Couldn't generate recipe image",
        `${message}\n\nIf you're testing locally, use the deployed PWA so the secure image-generation API is available.`
      );
    } finally {
      setIsGeneratingRecipeImage(false);
    }
  };

  const handleSavePress = () => {
    if (!isAuthenticated) {
      setPendingSaveAfterAuth(true);
      setAuthModalOpen(true);
      return;
    }
    openSaveFlow();
  };

  const saveRecipeToBook = () => {
    const shelf = saveShelf.trim() || "From Me";
    const tags = saveTags
      .split(",")
      .map((tag) => tag.trim())
      .filter(Boolean);

    const title = saveRecipeName.trim();
    if (!title) {
      Alert.alert("Recipe name needed", "Please name your recipe before saving.");
      return;
    }

    const saved: SavedRecipe = {
      id: `${Date.now()}`,
      title,
      book: saveBook,
      shelf,
      tags,
      photoChoice,
      imageUri: saveImageUri,
      transcript,
      recipe: { ...recipe, title },
    };

    setSavedRecipes((current) => [saved, ...current]);
    setSaveModalOpen(false);
    setSelectedBook(saveBook);
    setActiveView("library");
    Alert.alert("Recipe saved", `Saved to ${saveBook} → ${shelf}`);
  };

  const currentBookRecipes = useMemo(() => {
    if (!selectedBook) return [];
    const query = librarySearch.trim().toLowerCase();

    return savedRecipes.filter((item) => {
      if (item.book !== selectedBook) return false;
      if (!query) return true;
      return [
        item.title,
        item.shelf,
        ...item.tags,
      ].some((value) => value.toLowerCase().includes(query));
    });
  }, [savedRecipes, selectedBook, librarySearch]);

  const currentShelves = useMemo(
    () => Array.from(new Set(currentBookRecipes.map((item) => item.shelf))),
    [currentBookRecipes]
  );

  const rerecord = () => {
    setAudioUri(null);
    setTranscript("");
    setGeneratedFrom("");
    setRecipe(EMPTY_RECIPE);
    setTranscriptionError(null);
    setDetectedLanguage(null);
    setIsDetectingLanguage(false);
  };

  if (recorderState.isRecording) {
    return (
      <SafeAreaView style={styles.recordingScreen}>
        <StatusBar style="dark" />
        <View style={styles.recordingInner}>
          <Text style={styles.brand}>MealMe</Text>
          <View style={styles.recordingPulse}>
            <View style={styles.recordingDot} />
          </View>
          <Text style={styles.recordingTitle}>Listening…</Text>
          <Text style={styles.timer}>
            {formatDuration(recorderState.durationMillis)}
          </Text>
          <Text style={styles.recordingHint}>
            {Platform.OS === "web"
              ? "Speak naturally. MealMe is turning your voice into a live transcript."
              : "Capture the recipe naturally. MealMe will preserve the conversation before structuring it."}
          </Text>
          <View style={styles.recordingLanguagePill}>
            <Text style={styles.recordingLanguageText}>
              {selectedLanguage.code === "auto"
                ? "Language · Auto detect"
                : `Language · ${selectedLanguage.label}`}
            </Text>
          </View>
          <Pressable style={styles.stopButton} onPress={stopRecording}>
            <View style={styles.stopIcon} />
            <Text style={styles.stopButtonText}>Stop</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.screen}>
      <StatusBar style="dark" />
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.header}>
            <View>
              <Text style={styles.brand}>MealMe</Text>
              <Text style={styles.tagline}>Recipes worth remembering.</Text>
            </View>
            <Pressable
              style={styles.libraryChip}
              onPress={() =>
                setActiveView(activeView === "capture" ? "library" : "capture")
              }
            >
              <Text style={styles.libraryChipText}>
                {activeView === "capture" ? "Library" : "Record"}
              </Text>
            </Pressable>
          </View>

          {activeView === "capture" ? (
          <>
          <View style={styles.heroCard}>
            <Text style={styles.eyebrow}>CAPTURE A RECIPE</Text>
            <Text style={styles.heroTitle}>
              Hear something delicious? Save it while they’re telling you.
            </Text>
            <Text style={styles.heroBody}>
              Record naturally in any language. Review the transcript before
              MealMe turns it into a recipe.
            </Text>

            <Pressable style={styles.micButton} onPress={startRecording}>
              <Text style={styles.micIcon}>●</Text>
            </Pressable>
            <Text style={styles.tapLabel}>Tap to record</Text>

            <Pressable
              style={styles.languageSelector}
              onPress={() => setLanguagePickerOpen(true)}
            >
              <View>
                <Text style={styles.languageSelectorCaption}>LANGUAGE</Text>
                <Text style={styles.languageSelectorValue}>{languageDisplay}</Text>
              </View>
              <Text style={styles.languageChevron}>⌄</Text>
            </Pressable>

            {selectedLanguage.code === "auto" ? (
              <Text style={styles.languageHelper}>
                MealMe will identify the language after recording. You can choose
                one manually anytime.
              </Text>
            ) : (
              <Text style={styles.languageHelper}>
                Recording will use {selectedLanguage.label}. Tap above to change it.
              </Text>
            )}
          </View>

          </>

          ) : (
            <View>
              {!selectedBook ? (
                <>
                  <View style={styles.libraryHeaderBlock}>
                    <Text style={styles.eyebrow}>MY RECIPE BOOKS</Text>
                    <Text style={styles.libraryTitle}>Your recipes, organised like memories.</Text>
                    <Text style={styles.librarySubtitle}>
                      Choose a book. Inside, recipes are grouped on shelves by who or where they came from.
                    </Text>
                  </View>

                  <View style={styles.bookGrid}>
                    {RECIPE_BOOKS.map((book) => {
                      const count = savedRecipes.filter((item) => item.book === book.name).length;
                      return (
                        <Pressable
                          key={book.name}
                          style={[styles.bookCard, { backgroundColor: book.color }]}
                          onPress={() => {
                            setLibrarySearch("");
                            setSelectedBook(book.name);
                          }}
                        >
                          <Text style={styles.bookKicker}>RECIPE BOOK</Text>
                          <Text style={styles.bookTitle}>{book.name}</Text>
                          <Text style={styles.bookSubtitle}>{book.subtitle}</Text>
                          <View style={styles.bookFooter}>
                            <Text style={styles.bookCount}>
                              {count} {count === 1 ? "recipe" : "recipes"}
                            </Text>
                            <Text style={styles.bookArrow}>→</Text>
                          </View>
                        </Pressable>
                      );
                    })}
                  </View>
                </>
              ) : (
                <>
                  <Pressable
                    onPress={() => {
                      setSelectedBook(null);
                      setLibrarySearch("");
                    }}
                  >
                    <Text style={styles.backLink}>← My Recipe Books</Text>
                  </Pressable>

                  <Text style={styles.libraryTitle}>{selectedBook}</Text>
                  <Text style={styles.librarySubtitle}>
                    Shelves are based on the source you choose when saving a recipe.
                  </Text>

                  <TextInput
                    value={librarySearch}
                    onChangeText={setLibrarySearch}
                    placeholder="Search recipes, people or tags"
                    style={styles.librarySearch}
                  />

                  {currentShelves.length === 0 ? (
                    <View style={styles.emptyBookCard}>
                      <Text style={styles.emptyBookTitle}>This book is waiting for its first recipe.</Text>
                      <Text style={styles.emptyBookText}>
                        Record a recipe, generate it, then save it here.
                      </Text>
                      <Pressable
                        style={styles.emptyBookButton}
                        onPress={() => setActiveView("capture")}
                      >
                        <Text style={styles.emptyBookButtonText}>+ Add Recipe</Text>
                      </Pressable>
                    </View>
                  ) : (
                    currentShelves.map((shelf) => (
                      <View key={shelf} style={styles.shelfSection}>
                        <View style={styles.shelfHeader}>
                          <Text style={styles.shelfTitle}>{shelf}</Text>
                          <Text style={styles.shelfCount}>
                            {currentBookRecipes.filter((item) => item.shelf === shelf).length}
                          </Text>
                        </View>
                        <ScrollView
                          horizontal
                          showsHorizontalScrollIndicator={false}
                          contentContainerStyle={styles.shelfRow}
                        >
                          {currentBookRecipes
                            .filter((item) => item.shelf === shelf)
                            .map((item) => (
                              <Pressable
                                key={item.id}
                                style={styles.savedRecipeCard}
                                onPress={() => setSelectedSavedRecipe(item)}
                              >
                                {item.imageUri ? (
                                  <Image
                                    source={{ uri: item.imageUri }}
                                    style={styles.recipePhotoImage}
                                    resizeMode="cover"
                                  />
                                ) : (
                                  <View style={styles.recipePhoto}>
                                    <Text style={styles.recipePhotoIcon}>◌</Text>
                                    <Text style={styles.recipePhotoLabel}>No photo</Text>
                                  </View>
                                )}
                                <View style={styles.savedRecipeBody}>
                                  <Text style={styles.savedRecipeTitle}>{item.title}</Text>
                                  <Text style={styles.savedRecipeSource}>{item.shelf}</Text>
                                  {item.tags.length > 0 ? (
                                    <View style={styles.tagRow}>
                                      {item.tags.slice(0, 3).map((tag) => (
                                        <View key={tag} style={styles.tagPill}>
                                          <Text style={styles.tagPillText}>{tag}</Text>
                                        </View>
                                      ))}
                                    </View>
                                  ) : null}
                                </View>
                              </Pressable>
                            ))}
                        </ScrollView>
                      </View>
                    ))
                  )}
                </>
              )}
            </View>
          )}

          <Modal
            visible={languagePickerOpen}
            animationType="slide"
            transparent
            onRequestClose={() => setLanguagePickerOpen(false)}
          >
            <Pressable
              style={styles.modalBackdrop}
              onPress={() => setLanguagePickerOpen(false)}
            >
              <Pressable style={styles.languageSheet} onPress={() => {}}>
                <View style={styles.sheetHandle} />
                <Text style={styles.sheetTitle}>Recipe language</Text>
                <Text style={styles.sheetSubtitle}>
                  Leave Auto detect on, or choose the language before you record.
                </Text>

                {LANGUAGE_OPTIONS.map((language) => {
                  const active = selectedLanguage.code === language.code;
                  return (
                    <Pressable
                      key={language.code}
                      style={[
                        styles.languageOption,
                        active && styles.languageOptionActive,
                      ]}
                      onPress={() => chooseLanguage(language)}
                    >
                      <Text
                        style={[
                          styles.languageOptionText,
                          active && styles.languageOptionTextActive,
                        ]}
                      >
                        {language.label}
                      </Text>
                      {active ? <Text style={styles.languageCheck}>✓</Text> : null}
                    </Pressable>
                  );
                })}
              </Pressable>
            </Pressable>
          </Modal>

          <Modal
            visible={authModalOpen}
            animationType="slide"
            transparent
            onRequestClose={() => setAuthModalOpen(false)}
          >
            <Pressable
              style={styles.modalBackdrop}
              onPress={() => setAuthModalOpen(false)}
            >
              <Pressable style={styles.authSheet} onPress={() => {}}>
                <View style={styles.sheetHandle} />
                <Text style={styles.sheetTitle}>Save your recipe</Text>
                <Text style={styles.sheetSubtitle}>
                  Recording is always available without an account. Sign in only when
                  you want to keep recipes in your personal library.
                </Text>

                <Pressable
                  style={styles.appleButton}
                  onPress={() => {
                    setIsAuthenticated(true);
                    setAuthModalOpen(false);
                    if (pendingSaveAfterAuth) {
                      setPendingSaveAfterAuth(false);
                      setTimeout(openSaveFlow, 0);
                    }
                  }}
                >
                  <Text style={styles.appleButtonText}>  Continue with Apple</Text>
                </Pressable>

                <Pressable
                  style={styles.googleButton}
                  onPress={() => {
                    setIsAuthenticated(true);
                    setAuthModalOpen(false);
                    if (pendingSaveAfterAuth) {
                      setPendingSaveAfterAuth(false);
                      setTimeout(openSaveFlow, 0);
                    }
                  }}
                >
                  <Text style={styles.googleButtonText}>G  Continue with Google</Text>
                </Pressable>

                <Text style={styles.authFootnote}>
                  No email/password form in the MVP unless we decide we actually need it.
                </Text>
              </Pressable>
            </Pressable>
          </Modal>

          <Modal
            visible={saveModalOpen}
            animationType="slide"
            transparent
            onRequestClose={() => setSaveModalOpen(false)}
          >
            <Pressable
              style={styles.modalBackdrop}
              onPress={() => setSaveModalOpen(false)}
            >
              <Pressable style={styles.saveSheet} onPress={() => {}}>
                <View style={styles.sheetHandle} />
                <Text style={styles.sheetTitle}>Save Recipe</Text>
                <Text style={styles.sheetSubtitle}>
                  MealMe can suggest a book and shelf. You stay in control of both.
                </Text>

                <Text style={styles.fieldLabel}>RECIPE NAME · REQUIRED</Text>
                <TextInput
                  value={saveRecipeName}
                  onChangeText={setSaveRecipeName}
                  placeholder="Name this recipe"
                  style={styles.saveInput}
                />

                <Text style={styles.fieldLabel}>BOOK · AI SUGGESTED, EDITABLE</Text>
                <View style={styles.choiceWrap}>
                  {RECIPE_BOOKS.map((book) => (
                    <Pressable
                      key={book.name}
                      style={[
                        styles.choicePill,
                        saveBook === book.name && styles.choicePillActive,
                      ]}
                      onPress={() => setSaveBook(book.name)}
                    >
                      <Text
                        style={[
                          styles.choicePillText,
                          saveBook === book.name && styles.choicePillTextActive,
                        ]}
                      >
                        {book.name}
                      </Text>
                    </Pressable>
                  ))}
                </View>

                <Text style={styles.fieldLabel}>SHELF / SOURCE · AI SUGGESTED, EDITABLE</Text>
                <TextInput
                  value={saveShelf}
                  onChangeText={setSaveShelf}
                  placeholder="From Mom, From Priya, Mexico..."
                  style={styles.saveInput}
                />

                <Text style={styles.fieldLabel}>TAGS · OPTIONAL, ADDED ONLY BY YOU</Text>
                <TextInput
                  value={saveTags}
                  onChangeText={setSaveTags}
                  placeholder="Summer, Diwali, Breakfast"
                  style={styles.saveInput}
                />
                <Text style={styles.fieldHelper}>
                  MealMe never adds tags automatically. Separate multiple tags with commas.
                </Text>

                <Text style={styles.fieldLabel}>RECIPE PHOTO</Text>

                {saveImageUri ? (
                  <View style={styles.photoPreviewWrap}>
                    <Image
                      source={{ uri: saveImageUri }}
                      style={styles.photoPreview}
                      resizeMode="cover"
                    />
                    <Text style={styles.photoPreviewCaption}>
                      {photoChoice === "upload" ? "Uploaded photo" : "AI-generated from recipe name + ingredients"}
                    </Text>
                  </View>
                ) : null}

                <Pressable
                  style={[
                    styles.photoChoice,
                    photoChoice === "upload" && styles.photoChoiceActive,
                  ]}
                  onPress={uploadRecipePhoto}
                >
                  <Text style={styles.photoChoiceTitle}>1. Upload Photo</Text>
                  <Text style={styles.photoChoiceText}>
                    Choose an image file from your device. You can replace it anytime before saving.
                  </Text>
                </Pressable>

                <Pressable
                  style={[
                    styles.photoChoice,
                    photoChoice === "ai" && styles.photoChoiceActive,
                    isGeneratingRecipeImage && styles.photoChoiceDisabled,
                  ]}
                  disabled={isGeneratingRecipeImage}
                  onPress={generateRecipeImage}
                >
                  <Text style={styles.photoChoiceTitle}>
                    {isGeneratingRecipeImage ? "Generating image…" : "2. Generate AI Image"}
                  </Text>
                  <Text style={styles.photoChoiceText}>
                    MealMe uses the recipe name and ingredients to create a food image.
                  </Text>
                </Pressable>

                <Pressable style={styles.confirmSaveButton} onPress={saveRecipeToBook}>
                  <Text style={styles.confirmSaveButtonText}>Save to Recipe Book</Text>
                </Pressable>
              </Pressable>
            </Pressable>
          </Modal>

          <Modal
            visible={selectedSavedRecipe !== null}
            animationType="slide"
            transparent
            onRequestClose={() => setSelectedSavedRecipe(null)}
          >
            <Pressable
              style={styles.modalBackdrop}
              onPress={() => setSelectedSavedRecipe(null)}
            >
              <Pressable style={styles.recipeDetailSheet} onPress={() => {}}>
                <View style={styles.sheetHandle} />
                <Text style={styles.seedCulture}>
                  {selectedSavedRecipe?.book} · {selectedSavedRecipe?.shelf}
                </Text>
                <Text style={styles.recipeDetailTitle}>{selectedSavedRecipe?.title}</Text>
                {selectedSavedRecipe?.imageUri ? (
                  <Image
                    source={{ uri: selectedSavedRecipe.imageUri }}
                    style={styles.recipeDetailImage}
                    resizeMode="cover"
                  />
                ) : null}
                {selectedSavedRecipe?.tags.length ? (
                  <View style={styles.tagRow}>
                    {selectedSavedRecipe.tags.map((tag) => (
                      <View key={tag} style={styles.tagPill}>
                        <Text style={styles.tagPillText}>{tag}</Text>
                      </View>
                    ))}
                  </View>
                ) : null}
                <Text style={styles.recipeSectionLight}>Ingredients</Text>
                {selectedSavedRecipe?.recipe.ingredients.map((item, index) => (
                  <Text key={index} style={styles.recipeDetailBody}>• {item}</Text>
                ))}
                <Text style={styles.recipeSectionLight}>Method</Text>
                {selectedSavedRecipe?.recipe.method.map((item, index) => (
                  <Text key={index} style={styles.recipeDetailBody}>{index + 1}. {item}</Text>
                ))}
                <Pressable
                  style={styles.closeDetailButton}
                  onPress={() => setSelectedSavedRecipe(null)}
                >
                  <Text style={styles.closeDetailText}>Close</Text>
                </Pressable>
              </Pressable>
            </Pressable>
          </Modal>

          <Modal
            visible={selectedSeedRecipe !== null}
            animationType="slide"
            transparent
            onRequestClose={() => setSelectedSeedRecipe(null)}
          >
            <Pressable
              style={styles.modalBackdrop}
              onPress={() => setSelectedSeedRecipe(null)}
            >
              <Pressable style={styles.recipeDetailSheet} onPress={() => {}}>
                <View style={styles.sheetHandle} />
                <Text style={styles.seedCulture}>{selectedSeedRecipe?.culture}</Text>
                <Text style={styles.recipeDetailTitle}>{selectedSeedRecipe?.title}</Text>
                <Text style={styles.recipeDetailBody}>{selectedSeedRecipe?.description}</Text>
                <Text style={styles.recipeDetailMeta}>
                  Starter content · {selectedSeedRecipe?.accent}
                </Text>
                <Pressable
                  style={styles.closeDetailButton}
                  onPress={() => setSelectedSeedRecipe(null)}
                >
                  <Text style={styles.closeDetailText}>Close</Text>
                </Pressable>
              </Pressable>
            </Pressable>
          </Modal>

          {activeView === "capture" ? (
          <>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Transcript</Text>
            {audioUri ? (
              <Pressable onPress={rerecord}>
                <Text style={styles.secondaryAction}>Re-record</Text>
              </Pressable>
            ) : null}
          </View>

          {audioUri && Platform.OS === "web" && !transcriptionError ? (
            <View style={styles.previewModeCard}>
              <Text style={styles.previewModeTitle}>Speech-to-text captured</Text>
              <Text style={styles.previewModeText}>
                Review the transcript below before generating the recipe. You can edit any word MealMe heard incorrectly.
              </Text>
            </View>
          ) : null}

          {transcriptionError ? (
            <View style={styles.transcriptionErrorCard}>
              <Text style={styles.transcriptionErrorTitle}>Transcription needs help</Text>
              <Text style={styles.transcriptionErrorText}>
                {transcriptionError}
              </Text>
              <Text style={styles.transcriptionErrorHint}>
                Re-record, choose a language manually, or type the transcript below.
              </Text>
            </View>
          ) : null}

          <TextInput
            value={transcript}
            onChangeText={handleTranscriptChange}
            placeholder={
              isTranscribing
                ? "Transcribing your recipe…"
                : "Your transcript will appear here. You can also type or paste a recipe to test the flow."
            }
            editable={!isTranscribing}
            multiline
            textAlignVertical="top"
            style={styles.transcriptInput}
          />

          {transcriptChangedAfterGeneration ? (
            <Text style={styles.changedNote}>
              Transcript changed — regenerate to update the recipe.
            </Text>
          ) : null}

          <Pressable
            onPress={generateRecipe}
            disabled={
              !hasTranscript ||
              isTranscribing ||
              (hasGeneratedRecipe && !transcriptChangedAfterGeneration)
            }
            style={({ pressed }) => [
              styles.generateButton,
              (!hasTranscript ||
                isTranscribing ||
                (hasGeneratedRecipe && !transcriptChangedAfterGeneration)) &&
                styles.generateButtonDisabled,
              pressed && styles.generateButtonPressed,
            ]}
          >
            <Text style={styles.generateButtonText}>{primaryLabel}</Text>
          </Pressable>

          {hasGeneratedRecipe ? (
            <View style={styles.recipeCard}>
              <Text style={styles.recipeLabel}>RECIPE PREVIEW</Text>
              <Text style={styles.recipeTitle}>{recipe.title}</Text>

              <Text style={styles.recipeSectionTitle}>Ingredients</Text>
              {recipe.ingredients.map((item, index) => (
                <Text key={index} style={styles.recipeLine}>
                  • {item}
                </Text>
              ))}

              <Text style={styles.recipeSectionTitle}>Method</Text>
              {recipe.method.map((step, index) => (
                <Text key={index} style={styles.recipeLine}>
                  {index + 1}. {step}
                </Text>
              ))}

              <Text style={styles.recipeSectionTitle}>Pairing</Text>
              <Text style={styles.recipeLine}>{recipe.pairing}</Text>

              <Pressable
                style={styles.saveButton}
                onPress={handleSavePress}
              >
                <Text style={styles.saveButtonText}>Save to library</Text>
              </Pressable>

              {!isAuthenticated ? (
                <Text style={styles.guestSaveNote}>
                  No account needed to record. Sign in only when you save.
                </Text>
              ) : null}
            </View>
          ) : null}
          </>
          ) : null}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  screen: { flex: 1, backgroundColor: "#F8F2E8" },
  content: { padding: 22, paddingBottom: 48 },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 22,
  },
  brand: {
    fontSize: 28,
    fontWeight: "800",
    color: "#2C241F",
    letterSpacing: -0.8,
  },
  tagline: { marginTop: 2, fontSize: 13, color: "#7B6D63" },
  libraryChip: {
    borderWidth: 1,
    borderColor: "#D8CCBC",
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 8,
    backgroundColor: "#FFF9F0",
  },
  libraryChipText: { color: "#4E433B", fontWeight: "700" },
  libraryHeaderBlock: {
    marginBottom: 18,
  },
  libraryTitle: {
    marginTop: 8,
    fontSize: 29,
    lineHeight: 34,
    fontWeight: "900",
    color: "#2C241F",
    letterSpacing: -0.8,
  },
  librarySubtitle: {
    marginTop: 9,
    color: "#75675E",
    fontSize: 14,
    lineHeight: 21,
  },
  seedGrid: {
    gap: 12,
  },
  seedCard: {
    backgroundColor: "#FFF9F0",
    borderWidth: 1,
    borderColor: "#E8DDCE",
    borderRadius: 20,
    padding: 18,
  },
  seedCulture: {
    color: "#A65C3A",
    fontSize: 11,
    fontWeight: "900",
    letterSpacing: 0.8,
    textTransform: "uppercase",
  },
  seedTitle: {
    marginTop: 7,
    color: "#2C241F",
    fontSize: 21,
    fontWeight: "900",
  },
  seedDescription: {
    marginTop: 6,
    color: "#74675E",
    fontSize: 13,
    lineHeight: 19,
  },
  seedOpen: {
    marginTop: 12,
    color: "#A65C3A",
    fontWeight: "800",
    fontSize: 12,
  },
  bookGrid: {
    gap: 14,
  },
  bookCard: {
    borderRadius: 24,
    padding: 22,
    minHeight: 180,
    justifyContent: "space-between",
  },
  bookKicker: {
    color: "rgba(255,255,255,0.72)",
    fontSize: 10,
    fontWeight: "900",
    letterSpacing: 1.3,
  },
  bookTitle: {
    marginTop: 10,
    color: "#FFFFFF",
    fontSize: 26,
    fontWeight: "900",
  },
  bookSubtitle: {
    marginTop: 7,
    color: "rgba(255,255,255,0.82)",
    fontSize: 13,
    lineHeight: 19,
  },
  bookFooter: {
    marginTop: 22,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  bookCount: {
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: "800",
  },
  bookArrow: {
    color: "#FFFFFF",
    fontSize: 22,
    fontWeight: "700",
  },
  backLink: {
    color: "#A65C3A",
    fontWeight: "900",
    fontSize: 13,
    marginBottom: 12,
  },
  librarySearch: {
    marginTop: 18,
    marginBottom: 18,
    backgroundColor: "#FFF9F0",
    borderWidth: 1,
    borderColor: "#E1D5C5",
    borderRadius: 16,
    paddingHorizontal: 15,
    paddingVertical: 13,
    color: "#332A25",
  },
  emptyBookCard: {
    marginTop: 8,
    padding: 22,
    borderRadius: 22,
    borderWidth: 1,
    borderStyle: "dashed",
    borderColor: "#D8C8B7",
    backgroundColor: "#FFF9F0",
  },
  emptyBookTitle: {
    color: "#2C241F",
    fontWeight: "900",
    fontSize: 19,
  },
  emptyBookText: {
    marginTop: 7,
    color: "#75675E",
    fontSize: 13,
    lineHeight: 19,
  },
  emptyBookButton: {
    marginTop: 16,
    alignSelf: "flex-start",
    borderRadius: 999,
    backgroundColor: "#2C241F",
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  emptyBookButtonText: {
    color: "#FFF9F0",
    fontWeight: "900",
    fontSize: 12,
  },
  shelfSection: {
    marginTop: 22,
  },
  shelfHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 10,
  },
  shelfTitle: {
    color: "#2C241F",
    fontWeight: "900",
    fontSize: 20,
  },
  shelfCount: {
    color: "#8C7A6D",
    fontWeight: "800",
    fontSize: 12,
  },
  shelfRow: {
    paddingRight: 18,
    gap: 12,
  },
  savedRecipeCard: {
    width: 220,
    borderRadius: 20,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "#E6D9C9",
    backgroundColor: "#FFF9F0",
  },
  recipePhoto: {
    height: 130,
    backgroundColor: "#E9DDD0",
    alignItems: "center",
    justifyContent: "center",
  },
  recipePhotoImage: {
    width: "100%",
    height: 130,
    backgroundColor: "#E9DDD0",
  },
  recipePhotoIcon: {
    fontSize: 28,
    color: "#9C6C55",
  },
  recipePhotoLabel: {
    marginTop: 7,
    color: "#8A7568",
    fontSize: 11,
    fontWeight: "700",
  },
  savedRecipeBody: {
    padding: 14,
  },
  savedRecipeTitle: {
    color: "#2C241F",
    fontWeight: "900",
    fontSize: 17,
  },
  savedRecipeSource: {
    marginTop: 4,
    color: "#866F61",
    fontSize: 12,
    fontWeight: "700",
  },
  tagRow: {
    marginTop: 10,
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
  },
  tagPill: {
    borderRadius: 999,
    backgroundColor: "#F1E6D9",
    paddingHorizontal: 9,
    paddingVertical: 5,
  },
  tagPillText: {
    color: "#6F5548",
    fontSize: 10,
    fontWeight: "800",
  },
  saveSheet: {
    maxHeight: "92%",
    backgroundColor: "#FFF9F0",
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: 22,
    paddingTop: 10,
    paddingBottom: 34,
  },
  fieldLabel: {
    marginTop: 15,
    marginBottom: 7,
    color: "#8C6552",
    fontWeight: "900",
    fontSize: 10,
    letterSpacing: 0.8,
  },
  readOnlyField: {
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#E3D6C7",
    backgroundColor: "#F8F1E8",
    padding: 13,
  },
  readOnlyFieldText: {
    color: "#2C241F",
    fontWeight: "800",
  },
  choiceWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 7,
  },
  choicePill: {
    borderWidth: 1,
    borderColor: "#DCCDBB",
    borderRadius: 999,
    paddingHorizontal: 11,
    paddingVertical: 8,
    backgroundColor: "#FFFFFF",
  },
  choicePillActive: {
    borderColor: "#A65C3A",
    backgroundColor: "#F4E3D8",
  },
  choicePillText: {
    color: "#6F6157",
    fontWeight: "800",
    fontSize: 11,
  },
  choicePillTextActive: {
    color: "#8A442A",
  },
  saveInput: {
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#E3D6C7",
    backgroundColor: "#FFFFFF",
    paddingHorizontal: 13,
    paddingVertical: 12,
    color: "#2C241F",
  },
  fieldHelper: {
    marginTop: 6,
    color: "#918075",
    fontSize: 10,
    lineHeight: 15,
  },
  photoChoice: {
    borderRadius: 15,
    borderWidth: 1,
    borderColor: "#E3D6C7",
    backgroundColor: "#FFFFFF",
    padding: 13,
    marginBottom: 8,
  },
  photoChoiceActive: {
    borderColor: "#A65C3A",
    backgroundColor: "#F8EEE5",
  },
  photoChoiceDisabled: {
    opacity: 0.55,
  },
  photoPreviewWrap: {
    marginBottom: 10,
    borderRadius: 16,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "#E3D6C7",
    backgroundColor: "#FFFFFF",
  },
  photoPreview: {
    width: "100%",
    height: 210,
    backgroundColor: "#E9DDD0",
  },
  photoPreviewCaption: {
    paddingHorizontal: 12,
    paddingVertical: 9,
    color: "#806F64",
    fontSize: 10,
    fontWeight: "700",
  },
  photoChoiceTitle: {
    color: "#2C241F",
    fontWeight: "900",
    fontSize: 13,
  },
  photoChoiceText: {
    marginTop: 3,
    color: "#806F64",
    fontSize: 11,
  },
  confirmSaveButton: {
    marginTop: 18,
    backgroundColor: "#2C241F",
    borderRadius: 16,
    paddingVertical: 15,
    alignItems: "center",
  },
  confirmSaveButtonText: {
    color: "#FFF9F0",
    fontWeight: "900",
    fontSize: 14,
  },
  recipeDetailImage: {
    width: "100%",
    height: 230,
    borderRadius: 18,
    marginTop: 14,
    backgroundColor: "#E9DDD0",
  },
  recipeSectionLight: {
    marginTop: 18,
    marginBottom: 5,
    color: "#5B463B",
    fontWeight: "900",
    fontSize: 13,
  },
  heroCard: {
    backgroundColor: "#FFF9F0",
    borderRadius: 28,
    padding: 24,
    borderWidth: 1,
    borderColor: "#E8DDCE",
    alignItems: "center",
  },
  eyebrow: {
    fontSize: 11,
    fontWeight: "800",
    letterSpacing: 1.4,
    color: "#A65C3A",
    alignSelf: "flex-start",
  },
  heroTitle: {
    marginTop: 10,
    fontSize: 27,
    lineHeight: 33,
    fontWeight: "800",
    color: "#2C241F",
    letterSpacing: -0.7,
    alignSelf: "flex-start",
  },
  heroBody: {
    marginTop: 10,
    color: "#75675E",
    fontSize: 15,
    lineHeight: 22,
    alignSelf: "flex-start",
  },
  micButton: {
    marginTop: 28,
    width: 94,
    height: 94,
    borderRadius: 47,
    backgroundColor: "#2C241F",
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOpacity: 0.15,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 7 },
  },
  micIcon: { color: "#F8F2E8", fontSize: 37, marginTop: -4 },
  tapLabel: {
    marginTop: 12,
    color: "#2C241F",
    fontWeight: "800",
    fontSize: 15,
  },
  languageSelector: {
    marginTop: 18,
    width: "100%",
    borderWidth: 1,
    borderColor: "#DDD0C0",
    borderRadius: 16,
    paddingHorizontal: 15,
    paddingVertical: 12,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: "#FFFCF7",
  },
  languageSelectorCaption: {
    fontSize: 9,
    fontWeight: "900",
    letterSpacing: 1.1,
    color: "#A65C3A",
  },
  languageSelectorValue: {
    marginTop: 3,
    fontSize: 15,
    fontWeight: "800",
    color: "#2C241F",
  },
  languageChevron: { fontSize: 22, color: "#7B6D63", marginTop: -4 },
  languageHelper: {
    marginTop: 8,
    alignSelf: "flex-start",
    color: "#94857A",
    fontSize: 11,
    lineHeight: 16,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: "rgba(44, 36, 31, 0.35)",
    justifyContent: "flex-end",
  },
  languageSheet: {
    backgroundColor: "#FFF9F0",
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: 22,
    paddingTop: 10,
    paddingBottom: 34,
  },
  sheetHandle: {
    width: 42,
    height: 5,
    borderRadius: 3,
    backgroundColor: "#D9CCBC",
    alignSelf: "center",
    marginBottom: 18,
  },
  sheetTitle: { fontSize: 22, fontWeight: "900", color: "#2C241F" },
  authSheet: {
    backgroundColor: "#FFF9F0",
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: 22,
    paddingTop: 10,
    paddingBottom: 34,
  },
  appleButton: {
    marginTop: 8,
    backgroundColor: "#111111",
    borderRadius: 15,
    paddingVertical: 15,
    alignItems: "center",
  },
  appleButtonText: {
    color: "#FFFFFF",
    fontWeight: "800",
    fontSize: 15,
  },
  googleButton: {
    marginTop: 10,
    backgroundColor: "#FFFFFF",
    borderRadius: 15,
    borderWidth: 1,
    borderColor: "#DDD0C0",
    paddingVertical: 15,
    alignItems: "center",
  },
  googleButtonText: {
    color: "#2C241F",
    fontWeight: "800",
    fontSize: 15,
  },
  authFootnote: {
    marginTop: 13,
    textAlign: "center",
    color: "#8B7B70",
    fontSize: 11,
    lineHeight: 16,
  },
  recipeDetailSheet: {
    backgroundColor: "#FFF9F0",
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: 22,
    paddingTop: 10,
    paddingBottom: 34,
  },
  recipeDetailTitle: {
    marginTop: 8,
    color: "#2C241F",
    fontSize: 28,
    fontWeight: "900",
  },
  recipeDetailBody: {
    marginTop: 10,
    color: "#6F6157",
    fontSize: 15,
    lineHeight: 22,
  },
  recipeDetailMeta: {
    marginTop: 14,
    color: "#9A887A",
    fontSize: 12,
  },
  closeDetailButton: {
    marginTop: 22,
    backgroundColor: "#2C241F",
    borderRadius: 15,
    paddingVertical: 14,
    alignItems: "center",
  },
  closeDetailText: {
    color: "#FFF9F0",
    fontWeight: "900",
  },
  sheetSubtitle: {
    marginTop: 5,
    marginBottom: 16,
    color: "#807166",
    fontSize: 13,
    lineHeight: 19,
  },
  languageOption: {
    minHeight: 54,
    paddingHorizontal: 15,
    borderRadius: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 7,
    borderWidth: 1,
    borderColor: "#E8DDCE",
    backgroundColor: "#FFFCF7",
  },
  languageOptionActive: {
    borderColor: "#A65C3A",
    backgroundColor: "#F8EEE5",
  },
  languageOptionText: {
    fontSize: 15,
    fontWeight: "700",
    color: "#4E433B",
  },
  languageOptionTextActive: { color: "#A65C3A" },
  languageCheck: { color: "#A65C3A", fontWeight: "900", fontSize: 17 },
  sectionHeader: {
    marginTop: 28,
    marginBottom: 10,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  sectionTitle: { fontSize: 19, fontWeight: "800", color: "#2C241F" },
  secondaryAction: { fontSize: 14, color: "#A65C3A", fontWeight: "800" },
  previewModeCard: {
    marginBottom: 10,
    padding: 14,
    borderRadius: 16,
    backgroundColor: "#F4EEE5",
    borderWidth: 1,
    borderColor: "#DCCDBB",
  },
  previewModeTitle: {
    color: "#6D4A39",
    fontSize: 13,
    fontWeight: "900",
  },
  previewModeText: {
    marginTop: 5,
    color: "#74675E",
    fontSize: 12,
    lineHeight: 18,
  },
  transcriptionErrorCard: {
    marginBottom: 10,
    padding: 14,
    borderRadius: 16,
    backgroundColor: "#FFF1E8",
    borderWidth: 1,
    borderColor: "#E7C5B3",
  },
  transcriptionErrorTitle: {
    color: "#8A442A",
    fontSize: 13,
    fontWeight: "900",
  },
  transcriptionErrorText: {
    marginTop: 5,
    color: "#6F5143",
    fontSize: 12,
    lineHeight: 17,
  },
  transcriptionErrorHint: {
    marginTop: 6,
    color: "#8B7569",
    fontSize: 11,
    lineHeight: 16,
  },
  transcriptInput: {
    minHeight: 180,
    backgroundColor: "#FFF9F0",
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "#E1D5C5",
    padding: 17,
    color: "#332A25",
    fontSize: 16,
    lineHeight: 23,
  },
  changedNote: {
    marginTop: 8,
    color: "#A65C3A",
    fontWeight: "700",
    fontSize: 12,
  },
  generateButton: {
    marginTop: 14,
    backgroundColor: "#A65C3A",
    borderRadius: 16,
    paddingVertical: 15,
    alignItems: "center",
  },
  generateButtonDisabled: { opacity: 0.35 },
  generateButtonPressed: { transform: [{ scale: 0.99 }] },
  generateButtonText: { color: "#FFF9F0", fontWeight: "800", fontSize: 15 },
  recipeCard: {
    marginTop: 26,
    backgroundColor: "#2C241F",
    borderRadius: 26,
    padding: 22,
  },
  recipeLabel: {
    color: "#D9A17F",
    fontSize: 11,
    fontWeight: "900",
    letterSpacing: 1.3,
  },
  recipeTitle: {
    marginTop: 8,
    color: "#FFF9F0",
    fontSize: 25,
    fontWeight: "800",
    lineHeight: 31,
  },
  recipeSectionTitle: {
    color: "#E7D6C8",
    fontWeight: "800",
    marginTop: 20,
    marginBottom: 7,
  },
  recipeLine: { color: "#F4EAE1", lineHeight: 21, marginBottom: 5 },
  saveButton: {
    marginTop: 24,
    backgroundColor: "#F8F2E8",
    paddingVertical: 14,
    borderRadius: 15,
    alignItems: "center",
  },
  saveButtonText: { color: "#2C241F", fontWeight: "900" },
  guestSaveNote: {
    marginTop: 9,
    color: "#D8C6B8",
    fontSize: 11,
    lineHeight: 16,
    textAlign: "center",
  },
  recordingScreen: { flex: 1, backgroundColor: "#F8F2E8" },
  recordingInner: {
    flex: 1,
    paddingHorizontal: 32,
    paddingVertical: 26,
    alignItems: "center",
  },
  recordingPulse: {
    marginTop: "40%",
    width: 128,
    height: 128,
    borderRadius: 64,
    borderWidth: 1,
    borderColor: "#D8C8B7",
    backgroundColor: "#FFF9F0",
    alignItems: "center",
    justifyContent: "center",
  },
  recordingDot: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: "#A65C3A",
  },
  recordingTitle: {
    marginTop: 28,
    fontSize: 28,
    fontWeight: "800",
    color: "#2C241F",
  },
  timer: {
    marginTop: 6,
    fontSize: 19,
    fontVariant: ["tabular-nums"],
    color: "#7D6C60",
  },
  recordingHint: {
    marginTop: 18,
    maxWidth: 310,
    textAlign: "center",
    lineHeight: 22,
    color: "#807166",
  },
  recordingLanguagePill: {
    marginTop: 14,
    borderWidth: 1,
    borderColor: "#D8C8B7",
    backgroundColor: "#FFF9F0",
    borderRadius: 999,
    paddingHorizontal: 13,
    paddingVertical: 7,
  },
  recordingLanguageText: {
    fontSize: 12,
    color: "#6F6157",
    fontWeight: "700",
  },
  stopButton: {
    marginTop: "auto",
    marginBottom: 24,
    backgroundColor: "#2C241F",
    borderRadius: 18,
    width: "100%",
    paddingVertical: 17,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    gap: 9,
  },
  stopIcon: { width: 13, height: 13, borderRadius: 2, backgroundColor: "#F8F2E8" },
  stopButtonText: { color: "#F8F2E8", fontWeight: "900", fontSize: 16 },
});
