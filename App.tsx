import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Alert,
  Animated,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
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

type LanguageOption = { code: string; label: string };
type RecipeDraft = {
  title: string;
  ingredients: string[];
  method: string[];
  pairing: string;
};
type LibraryRecipe = RecipeDraft & {
  id: string;
  culture: string;
  description: string;
  source: string;
};

const COLORS = {
  canvas: "#F6EFE6",
  paper: "#FFF9F2",
  ink: "#221C18",
  muted: "#776A61",
  border: "#E4D7C8",
  terracotta: "#B65F3B",
  terracottaSoft: "#F1DED2",
  olive: "#68705A",
  espresso: "#31261F",
  gold: "#C7924C",
};

const LANGUAGES: LanguageOption[] = [
  { code: "auto", label: "Auto detect" },
  { code: "en", label: "English" },
  { code: "hi", label: "Hindi" },
  { code: "es", label: "Spanish" },
  { code: "fr", label: "French" },
  { code: "pa", label: "Punjabi" },
];

const SEED_RECIPES: LibraryRecipe[] = [
  { id: "seed-1", title: "Chana Masala", culture: "India", description: "Tomato, chickpeas and warming masala.", source: "Starter recipe", ingredients: ["Chickpeas", "Tomato", "Onion", "Masala"], method: ["Build the masala base.", "Add chickpeas and simmer until rich."], pairing: "Great with roti, rice or a simple cucumber salad." },
  { id: "seed-2", title: "Tortilla Española", culture: "Spain", description: "A soft potato and egg tortilla.", source: "Starter recipe", ingredients: ["Eggs", "Potatoes", "Onion", "Olive oil"], method: ["Cook potato slowly.", "Fold into eggs and cook until just set."], pairing: "Serve warm or room temperature with a crisp salad." },
  { id: "seed-3", title: "Miso Soup", culture: "Japan", description: "Light miso broth with tofu and scallions.", source: "Starter recipe", ingredients: ["Miso", "Tofu", "Scallions", "Broth"], method: ["Warm the broth.", "Dissolve miso gently and finish with tofu."], pairing: "A light side for rice bowls or noodles." },
  { id: "seed-4", title: "Shakshuka", culture: "North Africa", description: "Eggs cooked in spiced tomato and pepper sauce.", source: "Starter recipe", ingredients: ["Eggs", "Tomato", "Peppers", "Spices"], method: ["Cook the pepper-tomato base.", "Nestle in eggs and cover until set."], pairing: "Best with bread for scooping." },
  { id: "seed-5", title: "Jollof Rice", culture: "West Africa", description: "Bold tomato-pepper rice.", source: "Starter recipe", ingredients: ["Rice", "Tomato", "Pepper", "Spices"], method: ["Blend and cook the sauce.", "Steam rice in the seasoned base."], pairing: "Serve with grilled vegetables or protein." },
  { id: "seed-6", title: "Pho Gà", culture: "Vietnam", description: "Fragrant chicken noodle soup.", source: "Starter recipe", ingredients: ["Chicken", "Rice noodles", "Herbs", "Aromatics"], method: ["Build a clear aromatic broth.", "Assemble noodles, chicken and herbs."], pairing: "Finish with herbs, lime and chilli to taste." },
  { id: "seed-7", title: "Arepas", culture: "Venezuela / Colombia", description: "Golden cornmeal cakes.", source: "Starter recipe", ingredients: ["Cornmeal", "Water", "Salt"], method: ["Mix and rest the dough.", "Shape and cook until golden."], pairing: "Split and fill with cheese, beans or avocado." },
  { id: "seed-8", title: "Greek Village Salad", culture: "Greece", description: "Tomato, cucumber, olives and feta.", source: "Starter recipe", ingredients: ["Tomato", "Cucumber", "Olives", "Feta"], method: ["Cut vegetables generously.", "Dress simply and finish with feta."], pairing: "Perfect beside grilled food or warm bread." },
  { id: "seed-9", title: "Feijoada", culture: "Brazil", description: "Slow-cooked black beans with a rich base.", source: "Starter recipe", ingredients: ["Black beans", "Onion", "Garlic", "Seasoning"], method: ["Cook aromatics.", "Simmer beans until deeply flavoured."], pairing: "Serve with rice and bright, fresh sides." },
  { id: "seed-10", title: "Nimbu Pani", culture: "India", description: "Lemon, sugar, salt and ice.", source: "Starter recipe", ingredients: ["Lemon", "Sugar", "Salt", "Ice"], method: ["Mix lemon, sugar and salt with water.", "Pour over lots of ice."], pairing: "Best on a hot afternoon or alongside a spicy meal." },
];

const TEST_TRANSCRIPTS = [
  "Take four eggs, olive oil, all bagel seasoning, salt and pepper. Cook on slow to medium heat, flip when the edges release, add cheese and cook until it melts.",
  "नींबू पानी के लिए लेमन, सॉल्ट, पेपर और थोड़ा सा चीनी चाहिए. Mix everything well in water, add lots of ice and enjoy.",
];

const EMPTY_RECIPE: RecipeDraft = { title: "", ingredients: [], method: [], pairing: "" };

const RECORDING_OPTIONS = {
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

function seconds(ms = 0) {
  const total = Math.floor(ms / 1000);
  return `${String(Math.floor(total / 60)).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
}

function structureTranscript(text: string): RecipeDraft {
  const clean = text.trim();
  const lower = clean.toLowerCase();
  const isDrink = /lemonade|nimbu pani|drink|juice|tea|coffee|पानी/.test(lower);
  const isEgg = /egg|omelette|omelet/.test(lower);

  const title = isDrink ? (lower.includes("nimbu") || clean.includes("नींबू") ? "Nimbu Pani" : "Lemonade") : isEgg ? "Cheesy Pan Omelette" : clean.split(/[.!?\n]/)[0].slice(0, 46) || "Untitled recipe";

  const candidates = [
    ["egg", "Eggs"],
    ["olive oil", "Olive oil"],
    ["bagel seasoning", "Everything bagel seasoning"],
    ["salt", "Salt"],
    ["pepper", "Pepper"],
    ["cheese", "Cheese"],
    ["lemon", "Lemon"],
    ["नींबू", "Lemon"],
    ["sugar", "Sugar"],
    ["चीनी", "Sugar"],
    ["ice", "Ice"],
    ["बर्फ", "Ice"],
    ["water", "Water"],
    ["पानी", "Water"],
  ];

  const ingredients = candidates
    .filter(([needle]) => lower.includes(needle.toLowerCase()) || clean.includes(needle))
    .map(([, label]) => label);

  const unique = Array.from(new Set(ingredients));
  const method = clean
    .split(/[.!?\n]+/)
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, 6);

  return {
    title,
    ingredients: unique.length ? unique : ["Review transcript for ingredients"],
    method: method.length ? method : ["Follow the spoken method from the transcript."],
    pairing: isDrink ? "Serve chilled, when it fits the moment." : "Pairing suggestions will become smarter in the recipe-intelligence loop.",
  };
}

export default function App() {
  const { width } = useWindowDimensions();
  const isWide = width >= 820;
  const recorder = useAudioRecorder(RECORDING_OPTIONS);
  const recorderState = useAudioRecorderState(recorder, 150);
  const pulse = useRef(new Animated.Value(1)).current;

  const [view, setView] = useState<"capture" | "library">("capture");
  const [language, setLanguage] = useState(LANGUAGES[0]);
  const [audioUri, setAudioUri] = useState<string | null>(null);
  const [transcript, setTranscript] = useState("");
  const [generatedFrom, setGeneratedFrom] = useState("");
  const [recipe, setRecipe] = useState<RecipeDraft>(EMPTY_RECIPE);
  const [library, setLibrary] = useState<LibraryRecipe[]>(SEED_RECIPES);
  const [selected, setSelected] = useState<LibraryRecipe | null>(null);
  const [authOpen, setAuthOpen] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [pendingSave, setPendingSave] = useState(false);
  const [installPrompt, setInstallPrompt] = useState<any>(null);

  const hasTranscript = transcript.trim().length > 0;
  const hasRecipe = generatedFrom.length > 0;
  const needsRegenerate = hasRecipe && transcript !== generatedFrom;

  useEffect(() => {
    (async () => {
      try {
        const p = await AudioModule.requestRecordingPermissionsAsync();
        if (p.granted) {
          await setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true });
        }
      } catch {}
    })();

    if (Platform.OS === "web") {
      const nav = (globalThis as any).navigator;
      const doc = (globalThis as any).document;

      if (doc?.head) {
        const ensureLink = (rel: string, href: string) => {
          if (!doc.querySelector(`link[rel="${rel}"]`)) {
            const link = doc.createElement("link");
            link.rel = rel;
            link.href = href;
            doc.head.appendChild(link);
          }
        };
        ensureLink("manifest", "/manifest.json");
        ensureLink("icon", "/mealme-icon.svg");
        ensureLink("apple-touch-icon", "/mealme-icon.svg");

        if (!doc.querySelector('meta[name="theme-color"]')) {
          const meta = doc.createElement("meta");
          meta.name = "theme-color";
          meta.content = "#31261F";
          doc.head.appendChild(meta);
        }
        if (!doc.querySelector('meta[name="apple-mobile-web-app-capable"]')) {
          const meta = doc.createElement("meta");
          meta.name = "apple-mobile-web-app-capable";
          meta.content = "yes";
          doc.head.appendChild(meta);
        }
      }

      if (nav?.serviceWorker) {
        nav.serviceWorker.register("/sw.js").catch(() => {});
      }
      const handler = (event: any) => {
        event.preventDefault();
        setInstallPrompt(event);
      };
      (globalThis as any).addEventListener?.("beforeinstallprompt", handler);
      return () => (globalThis as any).removeEventListener?.("beforeinstallprompt", handler);
    }
  }, []);

  useEffect(() => {
    if (!recorderState.isRecording) {
      pulse.stopAnimation();
      pulse.setValue(1);
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1.12, duration: 650, useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 1, duration: 650, useNativeDriver: true }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [recorderState.isRecording, pulse]);

  const progress = useMemo(() => {
    if (hasRecipe && !needsRegenerate) return 3;
    if (hasTranscript) return 2;
    return 1;
  }, [hasRecipe, hasTranscript, needsRegenerate]);

  const startRecording = async () => {
    try {
      setAudioUri(null);
      setTranscript("");
      setGeneratedFrom("");
      setRecipe(EMPTY_RECIPE);
      await recorder.prepareToRecordAsync();
      recorder.record();
    } catch {
      Alert.alert("Recording unavailable", "Please check microphone permission and try again.");
    }
  };

  const stopRecording = async () => {
    try {
      await recorder.stop();
      setAudioUri(recorder.uri ?? "recorded");
    } catch {
      Alert.alert("Couldn't stop recording", "Please try again.");
    }
  };

  const generate = () => {
    if (!hasTranscript || (hasRecipe && !needsRegenerate)) return;
    setRecipe(structureTranscript(transcript));
    setGeneratedFrom(transcript);
  };

  const addCurrentRecipeToLibrary = () => {
    const item: LibraryRecipe = {
      id: `user-${Date.now()}`,
      culture: language.code === "auto" ? "Personal recipe" : language.label,
      description: "Captured from your conversation.",
      source: "Saved by you",
      ...recipe,
    };
    setLibrary((current) => [item, ...current]);
    setView("library");
    Alert.alert("Saved", `${recipe.title} is now in your MealMe library.`);
  };

  const saveRecipe = () => {
    if (!isAuthenticated) {
      setPendingSave(true);
      setAuthOpen(true);
      return;
    }
    addCurrentRecipeToLibrary();
  };

  const completeMockSignIn = () => {
    setIsAuthenticated(true);
    setAuthOpen(false);
    if (pendingSave) {
      setPendingSave(false);
      addCurrentRecipeToLibrary();
    }
  };

  const installPwa = async () => {
    if (!installPrompt) {
      Alert.alert("Install MealMe", "On iPhone, open this PWA in Safari, tap Share, then Add to Home Screen.");
      return;
    }
    await installPrompt.prompt();
    setInstallPrompt(null);
  };

  if (recorderState.isRecording) {
    return (
      <SafeAreaView style={styles.recordingPage}>
        <StatusBar style="light" />
        <View style={styles.recordingTop}>
          <Text style={styles.wordmarkLight}>MealMe</Text>
          <View style={styles.livePill}><View style={styles.liveDot} /><Text style={styles.liveText}>LIVE</Text></View>
        </View>

        <View style={styles.recordingCenter}>
          <Animated.View style={[styles.pulseRing, { transform: [{ scale: pulse }] }]}>
            <View style={styles.recordCore}><Text style={styles.recordCoreText}>REC</Text></View>
          </Animated.View>
          <Text style={styles.recordingTitle}>Keep talking naturally.</Text>
          <Text style={styles.recordingTimer}>{seconds(recorderState.durationMillis)}</Text>
          <Text style={styles.recordingCopy}>Don’t dictate. Explain the recipe the way you would to a friend.</Text>
          <View style={styles.languagePillDark}><Text style={styles.languagePillDarkText}>{language.label}</Text></View>
        </View>

        <Pressable style={({ pressed }) => [styles.stopButton, pressed && styles.pressed]} onPress={stopRecording}>
          <View style={styles.stopSquare} />
          <Text style={styles.stopText}>Stop recording</Text>
        </Pressable>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.page}>
      <StatusBar style="dark" />
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <ScrollView contentContainerStyle={[styles.shell, isWide && styles.shellWide]} keyboardShouldPersistTaps="handled">
          <View style={styles.header}>
            <View>
              <Text style={styles.wordmark}>MealMe</Text>
              <Text style={styles.submark}>Your recipes, in the way people actually tell them.</Text>
            </View>
            <View style={styles.headerActions}>
              {Platform.OS === "web" ? (
                <Pressable style={styles.installButton} onPress={installPwa}><Text style={styles.installText}>Install app</Text></Pressable>
              ) : null}
              <View style={styles.segmented}>
                <Pressable onPress={() => setView("capture")} style={[styles.segment, view === "capture" && styles.segmentActive]}>
                  <Text style={[styles.segmentText, view === "capture" && styles.segmentTextActive]}>Capture</Text>
                </Pressable>
                <Pressable onPress={() => setView("library")} style={[styles.segment, view === "library" && styles.segmentActive]}>
                  <Text style={[styles.segmentText, view === "library" && styles.segmentTextActive]}>Library</Text>
                </Pressable>
              </View>
            </View>
          </View>

          {view === "capture" ? (
            <>
              <View style={[styles.hero, isWide && styles.heroWide]}>
                <View style={styles.heroCopy}>
                  <View style={styles.kickerRow}>
                    <View style={styles.kickerDot} />
                    <Text style={styles.kicker}>VOICE → RECIPE MEMORY</Text>
                  </View>
                  <Text style={[styles.heroTitle, isWide && styles.heroTitleWide]}>The recipe you hear once shouldn’t disappear forever.</Text>
                  <Text style={styles.heroBody}>Record the conversation. Keep the original wording. Turn it into a recipe only after you’ve reviewed it.</Text>

                  <View style={styles.steps}>
                    {["Record", "Review", "Recipe"].map((label, index) => {
                      const active = progress >= index + 1;
                      return (
                        <View key={label} style={styles.stepItem}>
                          <View style={[styles.stepNumber, active && styles.stepNumberActive]}><Text style={[styles.stepNumberText, active && styles.stepNumberTextActive]}>{index + 1}</Text></View>
                          <Text style={[styles.stepLabel, active && styles.stepLabelActive]}>{label}</Text>
                          {index < 2 ? <View style={[styles.stepLine, progress > index + 1 && styles.stepLineActive]} /> : null}
                        </View>
                      );
                    })}
                  </View>
                </View>

                <View style={styles.capturePanel}>
                  <Text style={styles.captureCaption}>READY WHEN YOU ARE</Text>
                  <Animated.View style={{ transform: [{ scale: pulse }] }}>
                    <Pressable style={({ pressed }) => [styles.micButton, pressed && styles.micButtonPressed]} onPress={startRecording}>
                      <View style={styles.micInner}><Text style={styles.micText}>●</Text></View>
                    </Pressable>
                  </Animated.View>
                  <Text style={styles.tapToRecord}>Tap to start recording</Text>
                  <Text style={styles.captureHint}>In Expo Go UI mode, recording works; transcript entry is manual.</Text>
                </View>
              </View>

              <View style={styles.languageBlock}>
                <Text style={styles.sectionEyebrow}>LANGUAGE</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.languageRow}>
                  {LANGUAGES.map((item) => (
                    <Pressable key={item.code} onPress={() => setLanguage(item)} style={[styles.languageChip, language.code === item.code && styles.languageChipActive]}>
                      <Text style={[styles.languageChipText, language.code === item.code && styles.languageChipTextActive]}>{item.label}</Text>
                    </Pressable>
                  ))}
                </ScrollView>
              </View>

              <View style={[styles.workspace, isWide && styles.workspaceWide]}>
                <View style={styles.transcriptColumn}>
                  <View style={styles.sectionHeadingRow}>
                    <View>
                      <Text style={styles.sectionEyebrow}>ORIGINAL VOICE</Text>
                      <Text style={styles.sectionTitle}>Transcript</Text>
                    </View>
                    {audioUri ? <View style={styles.recordedBadge}><View style={styles.recordedDot} /><Text style={styles.recordedBadgeText}>Recording captured</Text></View> : null}
                  </View>

                  <TextInput
                    value={transcript}
                    onChangeText={setTranscript}
                    multiline
                    textAlignVertical="top"
                    placeholder="Your spoken recipe appears here. For this UI test, type or paste it here…"
                    placeholderTextColor="#A49388"
                    style={styles.transcriptInput}
                  />

                  <View style={styles.exampleRow}>
                    <Text style={styles.exampleLabel}>Try a sample:</Text>
                    {TEST_TRANSCRIPTS.map((sample, index) => (
                      <Pressable key={index} onPress={() => setTranscript(sample)} style={styles.exampleChip}>
                        <Text style={styles.exampleChipText}>{index === 0 ? "Omelette" : "Hinglish nimbu pani"}</Text>
                      </Pressable>
                    ))}
                  </View>

                  {needsRegenerate ? <Text style={styles.changedText}>Transcript changed. Regenerate to sync the recipe.</Text> : null}

                  <Pressable disabled={!hasTranscript || (hasRecipe && !needsRegenerate)} onPress={generate} style={({ pressed }) => [styles.primaryButton, (!hasTranscript || (hasRecipe && !needsRegenerate)) && styles.primaryButtonDisabled, pressed && styles.pressed]}>
                    <Text style={styles.primaryButtonText}>{!hasRecipe ? "Generate recipe" : needsRegenerate ? "Regenerate recipe" : "Recipe is up to date ✓"}</Text>
                  </Pressable>
                </View>

                <View style={[styles.recipePreview, !hasRecipe && styles.recipePreviewEmpty]}>
                  {!hasRecipe ? (
                    <View style={styles.emptyRecipe}>
                      <View style={styles.emptyIcon}><Text style={styles.emptyIconText}>✦</Text></View>
                      <Text style={styles.emptyTitle}>Your recipe takes shape here.</Text>
                      <Text style={styles.emptyCopy}>We’ll structure what was said — without quietly changing the original transcript.</Text>
                    </View>
                  ) : (
                    <>
                      <View style={styles.recipeTopline}>
                        <Text style={styles.recipeKicker}>RECIPE PREVIEW</Text>
                        <View style={styles.syncedPill}><Text style={styles.syncedText}>Synced</Text></View>
                      </View>
                      <Text style={styles.recipeTitle}>{recipe.title}</Text>

                      <Text style={styles.recipeSection}>Ingredients</Text>
                      <View style={styles.ingredientWrap}>
                        {recipe.ingredients.map((item) => <View key={item} style={styles.ingredientPill}><Text style={styles.ingredientText}>{item}</Text></View>)}
                      </View>

                      <Text style={styles.recipeSection}>Method</Text>
                      {recipe.method.map((step, index) => (
                        <View key={index} style={styles.methodRow}>
                          <View style={styles.methodNumber}><Text style={styles.methodNumberText}>{index + 1}</Text></View>
                          <Text style={styles.methodText}>{step}</Text>
                        </View>
                      ))}

                      <View style={styles.pairingCard}>
                        <Text style={styles.pairingLabel}>PAIR WITH</Text>
                        <Text style={styles.pairingText}>{recipe.pairing}</Text>
                      </View>

                      <Pressable onPress={saveRecipe} style={({ pressed }) => [styles.saveButton, pressed && styles.pressed]}>
                        <Text style={styles.saveButtonText}>Save to my library</Text>
                      </Pressable>
                    </>
                  )}
                </View>
              </View>
            </>
          ) : (
            <>
              <View style={styles.libraryIntro}>
                <Text style={styles.sectionEyebrow}>YOUR RECIPE MEMORY</Text>
                <Text style={styles.libraryTitle}>Recipes collected from people, places and moments.</Text>
                <Text style={styles.libraryBody}>The starter set shows how the library can feel. Your own captures will appear here after you save them.</Text>
              </View>

              <View style={[styles.libraryGrid, isWide && styles.libraryGridWide]}>
                {library.map((item, index) => (
                  <Pressable key={item.id} onPress={() => setSelected(item)} style={({ pressed }) => [styles.recipeTile, isWide && styles.recipeTileWide, pressed && styles.recipeTilePressed]}>
                    <View style={styles.tileTop}>
                      <Text style={styles.tileCulture}>{item.culture.toUpperCase()}</Text>
                      <Text style={styles.tileNumber}>{String(index + 1).padStart(2, "0")}</Text>
                    </View>
                    <Text style={styles.tileTitle}>{item.title}</Text>
                    <Text style={styles.tileDescription}>{item.description}</Text>
                    <View style={styles.tileFooter}><Text style={styles.tileSource}>{item.source}</Text><Text style={styles.tileArrow}>↗</Text></View>
                  </Pressable>
                ))}
              </View>
            </>
          )}
        </ScrollView>
      </KeyboardAvoidingView>

      <Modal visible={authOpen} transparent animationType="slide" onRequestClose={() => setAuthOpen(false)}>
        <Pressable style={styles.backdrop} onPress={() => setAuthOpen(false)}>
          <Pressable style={styles.sheet} onPress={() => {}}>
            <View style={styles.sheetHandle} />
            <Text style={styles.sheetEyebrow}>YOUR LIBRARY</Text>
            <Text style={styles.sheetTitle}>Sign in only when you want to save.</Text>
            <Text style={styles.sheetBody}>Capturing and generating stay guest-first. Sign-in is only the doorway to your personal recipe library.</Text>
            <Pressable style={styles.appleButton} onPress={completeMockSignIn}><Text style={styles.appleText}>  Continue with Apple</Text></Pressable>
            <Pressable style={styles.googleButton} onPress={completeMockSignIn}><Text style={styles.googleText}>G  Continue with Google</Text></Pressable>
            <Text style={styles.mockNote}>UI preview only — real authentication comes later.</Text>
          </Pressable>
        </Pressable>
      </Modal>

      <Modal visible={selected !== null} transparent animationType="slide" onRequestClose={() => setSelected(null)}>
        <Pressable style={styles.backdrop} onPress={() => setSelected(null)}>
          <Pressable style={styles.sheet} onPress={() => {}}>
            <View style={styles.sheetHandle} />
            <Text style={styles.sheetEyebrow}>{selected?.culture}</Text>
            <Text style={styles.detailTitle}>{selected?.title}</Text>
            <Text style={styles.detailBody}>{selected?.description}</Text>
            <Text style={styles.recipeSectionLight}>Ingredients</Text>
            <Text style={styles.detailBody}>{selected?.ingredients.join(" · ")}</Text>
            <Text style={styles.recipeSectionLight}>Method</Text>
            {selected?.method.map((step, index) => <Text key={index} style={styles.detailBody}>{index + 1}. {step}</Text>)}
            <Pressable style={styles.closeButton} onPress={() => setSelected(null)}><Text style={styles.closeText}>Done</Text></Pressable>
          </Pressable>
        </Pressable>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  page: { flex: 1, backgroundColor: COLORS.canvas },
  shell: { paddingHorizontal: 18, paddingTop: 16, paddingBottom: 54 },
  shellWide: { width: "100%", maxWidth: 1180, alignSelf: "center", paddingHorizontal: 28 },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 14, marginBottom: 20, flexWrap: "wrap" },
  wordmark: { fontSize: 29, fontWeight: "900", color: COLORS.ink, letterSpacing: -1.1 },
  submark: { marginTop: 2, color: COLORS.muted, fontSize: 12 },
  headerActions: { flexDirection: "row", alignItems: "center", gap: 9 },
  segmented: { flexDirection: "row", backgroundColor: "#EDE3D8", padding: 4, borderRadius: 999 },
  segment: { paddingHorizontal: 15, paddingVertical: 8, borderRadius: 999 },
  segmentActive: { backgroundColor: COLORS.paper },
  segmentText: { color: COLORS.muted, fontWeight: "700", fontSize: 12 },
  segmentTextActive: { color: COLORS.ink },
  installButton: { borderWidth: 1, borderColor: COLORS.border, backgroundColor: COLORS.paper, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 999 },
  installText: { color: COLORS.terracotta, fontSize: 12, fontWeight: "800" },

  hero: { backgroundColor: COLORS.espresso, borderRadius: 28, overflow: "hidden", marginBottom: 18 },
  heroWide: { flexDirection: "row" },
  heroCopy: { flex: 1.25, padding: 24 },
  kickerRow: { flexDirection: "row", alignItems: "center", gap: 7 },
  kickerDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: COLORS.gold },
  kicker: { color: "#D8B98D", fontSize: 10, fontWeight: "900", letterSpacing: 1.4 },
  heroTitle: { marginTop: 14, color: "#FFF9F2", fontSize: 34, lineHeight: 39, fontWeight: "900", letterSpacing: -1.2 },
  heroTitleWide: { fontSize: 45, lineHeight: 50, maxWidth: 650 },
  heroBody: { marginTop: 12, color: "#D9CEC6", fontSize: 15, lineHeight: 23, maxWidth: 620 },
  steps: { flexDirection: "row", alignItems: "center", marginTop: 24 },
  stepItem: { flexDirection: "row", alignItems: "center", flex: 1 },
  stepNumber: { width: 26, height: 26, borderRadius: 13, borderWidth: 1, borderColor: "#6D5C50", alignItems: "center", justifyContent: "center" },
  stepNumberActive: { backgroundColor: COLORS.terracotta, borderColor: COLORS.terracotta },
  stepNumberText: { color: "#A79A92", fontSize: 11, fontWeight: "800" },
  stepNumberTextActive: { color: "#FFF" },
  stepLabel: { marginLeft: 6, color: "#8F8178", fontSize: 11, fontWeight: "700" },
  stepLabelActive: { color: "#F7EEE7" },
  stepLine: { height: 1, backgroundColor: "#5A4B42", flex: 1, marginHorizontal: 8 },
  stepLineActive: { backgroundColor: COLORS.terracotta },
  capturePanel: { flex: 0.75, minHeight: 310, backgroundColor: "#3C3028", alignItems: "center", justifyContent: "center", padding: 24 },
  captureCaption: { color: "#B9A99E", fontSize: 9, letterSpacing: 1.5, fontWeight: "900" },
  micButton: { width: 116, height: 116, borderRadius: 58, backgroundColor: "#F6E8DC", alignItems: "center", justifyContent: "center", marginTop: 20, borderWidth: 8, borderColor: "#5A4437" },
  micButtonPressed: { transform: [{ scale: 0.96 }] },
  micInner: { width: 70, height: 70, borderRadius: 35, backgroundColor: COLORS.terracotta, alignItems: "center", justifyContent: "center" },
  micText: { color: "#FFF", fontSize: 36, lineHeight: 38 },
  tapToRecord: { marginTop: 14, color: "#FFF9F2", fontSize: 15, fontWeight: "900" },
  captureHint: { marginTop: 6, textAlign: "center", color: "#AFA097", fontSize: 11, lineHeight: 16, maxWidth: 260 },

  languageBlock: { backgroundColor: COLORS.paper, borderRadius: 20, borderWidth: 1, borderColor: COLORS.border, padding: 16, marginBottom: 18 },
  sectionEyebrow: { color: COLORS.terracotta, fontSize: 10, fontWeight: "900", letterSpacing: 1.3 },
  languageRow: { gap: 8, paddingTop: 11, paddingRight: 12 },
  languageChip: { paddingHorizontal: 14, paddingVertical: 9, borderRadius: 999, backgroundColor: "#F1E8DE", borderWidth: 1, borderColor: "transparent" },
  languageChipActive: { backgroundColor: COLORS.terracottaSoft, borderColor: "#D9A68F" },
  languageChipText: { color: COLORS.muted, fontSize: 12, fontWeight: "700" },
  languageChipTextActive: { color: "#8C4024" },

  workspace: { gap: 16 },
  workspaceWide: { flexDirection: "row", alignItems: "stretch" },
  transcriptColumn: { flex: 1, backgroundColor: COLORS.paper, borderRadius: 24, borderWidth: 1, borderColor: COLORS.border, padding: 18 },
  sectionHeadingRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 10 },
  sectionTitle: { color: COLORS.ink, fontSize: 24, fontWeight: "900", marginTop: 3, letterSpacing: -0.5 },
  recordedBadge: { flexDirection: "row", alignItems: "center", gap: 6, backgroundColor: "#EDF1E8", paddingHorizontal: 9, paddingVertical: 6, borderRadius: 999 },
  recordedDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: COLORS.olive },
  recordedBadgeText: { color: COLORS.olive, fontSize: 10, fontWeight: "800" },
  transcriptInput: { marginTop: 14, minHeight: 210, backgroundColor: "#FBF5EE", borderWidth: 1, borderColor: COLORS.border, borderRadius: 17, padding: 15, color: COLORS.ink, fontSize: 15, lineHeight: 23 },
  exampleRow: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 7, marginTop: 11 },
  exampleLabel: { color: COLORS.muted, fontSize: 11 },
  exampleChip: { backgroundColor: "#F0E6DB", borderRadius: 999, paddingHorizontal: 10, paddingVertical: 7 },
  exampleChipText: { color: COLORS.espresso, fontSize: 10, fontWeight: "800" },
  changedText: { color: COLORS.terracotta, marginTop: 10, fontSize: 11, fontWeight: "800" },
  primaryButton: { marginTop: 14, backgroundColor: COLORS.terracotta, borderRadius: 14, paddingVertical: 14, alignItems: "center" },
  primaryButtonDisabled: { opacity: 0.35 },
  primaryButtonText: { color: "#FFF", fontWeight: "900", fontSize: 14 },

  recipePreview: { flex: 1, backgroundColor: COLORS.espresso, borderRadius: 24, padding: 20, minHeight: 420 },
  recipePreviewEmpty: { alignItems: "center", justifyContent: "center" },
  emptyRecipe: { alignItems: "center", maxWidth: 300 },
  emptyIcon: { width: 58, height: 58, borderRadius: 29, backgroundColor: "#493A31", alignItems: "center", justifyContent: "center" },
  emptyIconText: { color: "#D8B98D", fontSize: 25 },
  emptyTitle: { marginTop: 14, color: "#FFF8F2", fontSize: 22, fontWeight: "900", textAlign: "center" },
  emptyCopy: { marginTop: 8, color: "#BCAE A4".replace(" ", ""), textAlign: "center", lineHeight: 20, fontSize: 12 },
  recipeTopline: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  recipeKicker: { color: "#D8B98D", fontSize: 10, fontWeight: "900", letterSpacing: 1.3 },
  syncedPill: { backgroundColor: "#44503E", borderRadius: 999, paddingHorizontal: 9, paddingVertical: 6 },
  syncedText: { color: "#DCE8D4", fontSize: 9, fontWeight: "800" },
  recipeTitle: { marginTop: 12, color: "#FFF8F2", fontSize: 28, lineHeight: 33, fontWeight: "900", letterSpacing: -0.7 },
  recipeSection: { marginTop: 20, marginBottom: 9, color: "#D9CFC7", fontSize: 11, fontWeight: "900", letterSpacing: 0.7, textTransform: "uppercase" },
  ingredientWrap: { flexDirection: "row", flexWrap: "wrap", gap: 7 },
  ingredientPill: { backgroundColor: "#493B32", paddingHorizontal: 10, paddingVertical: 7, borderRadius: 999 },
  ingredientText: { color: "#F3E7DF", fontSize: 11, fontWeight: "700" },
  methodRow: { flexDirection: "row", gap: 10, marginBottom: 11 },
  methodNumber: { width: 24, height: 24, borderRadius: 12, backgroundColor: COLORS.terracotta, alignItems: "center", justifyContent: "center", marginTop: 1 },
  methodNumberText: { color: "#FFF", fontSize: 10, fontWeight: "900" },
  methodText: { color: "#F0E5DE", flex: 1, fontSize: 12, lineHeight: 19 },
  pairingCard: { marginTop: 16, backgroundColor: "#40352E", borderLeftWidth: 3, borderLeftColor: COLORS.gold, borderRadius: 12, padding: 13 },
  pairingLabel: { color: "#D8B98D", fontSize: 9, fontWeight: "900", letterSpacing: 1.1 },
  pairingText: { marginTop: 5, color: "#EFE3DC", fontSize: 12, lineHeight: 18 },
  saveButton: { marginTop: 18, backgroundColor: "#FFF4EA", borderRadius: 14, paddingVertical: 14, alignItems: "center" },
  saveButtonText: { color: COLORS.espresso, fontWeight: "900" },

  libraryIntro: { backgroundColor: COLORS.paper, borderRadius: 24, borderWidth: 1, borderColor: COLORS.border, padding: 22, marginBottom: 16 },
  libraryTitle: { marginTop: 8, color: COLORS.ink, fontSize: 31, lineHeight: 36, fontWeight: "900", letterSpacing: -0.8, maxWidth: 720 },
  libraryBody: { marginTop: 9, color: COLORS.muted, lineHeight: 21, fontSize: 13, maxWidth: 680 },
  libraryGrid: { gap: 12 },
  libraryGridWide: { flexDirection: "row", flexWrap: "wrap" },
  recipeTile: { backgroundColor: COLORS.paper, borderWidth: 1, borderColor: COLORS.border, borderRadius: 20, padding: 17 },
  recipeTileWide: { width: "32.4%" },
  recipeTilePressed: { transform: [{ translateY: 2 }], opacity: 0.92 },
  tileTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  tileCulture: { color: COLORS.terracotta, fontSize: 9, fontWeight: "900", letterSpacing: 1.1, flex: 1 },
  tileNumber: { color: "#C7B6A8", fontSize: 11, fontWeight: "900" },
  tileTitle: { marginTop: 18, color: COLORS.ink, fontSize: 21, fontWeight: "900" },
  tileDescription: { marginTop: 7, color: COLORS.muted, fontSize: 12, lineHeight: 18, minHeight: 36 },
  tileFooter: { marginTop: 18, flexDirection: "row", justifyContent: "space-between", alignItems: "center", borderTopWidth: 1, borderTopColor: "#EEE3D9", paddingTop: 12 },
  tileSource: { color: "#9A897E", fontSize: 10, fontWeight: "700" },
  tileArrow: { color: COLORS.terracotta, fontSize: 18 },

  recordingPage: { flex: 1, backgroundColor: COLORS.espresso, padding: 22 },
  recordingTop: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  wordmarkLight: { color: "#FFF8F2", fontSize: 28, fontWeight: "900" },
  livePill: { flexDirection: "row", alignItems: "center", gap: 6, backgroundColor: "#4A3930", borderRadius: 999, paddingHorizontal: 10, paddingVertical: 7 },
  liveDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: COLORS.terracotta },
  liveText: { color: "#E8D9D0", fontSize: 9, fontWeight: "900", letterSpacing: 1.1 },
  recordingCenter: { flex: 1, alignItems: "center", justifyContent: "center", paddingHorizontal: 18 },
  pulseRing: { width: 158, height: 158, borderRadius: 79, borderWidth: 1, borderColor: "#6A5244", alignItems: "center", justifyContent: "center", backgroundColor: "#3A2E27" },
  recordCore: { width: 94, height: 94, borderRadius: 47, backgroundColor: COLORS.terracotta, alignItems: "center", justifyContent: "center" },
  recordCoreText: { color: "#FFF", fontWeight: "900", letterSpacing: 1.5 },
  recordingTitle: { marginTop: 30, color: "#FFF8F2", fontSize: 29, fontWeight: "900", textAlign: "center" },
  recordingTimer: { marginTop: 7, color: "#D7B890", fontSize: 22, fontVariant: ["tabular-nums"] },
  recordingCopy: { marginTop: 16, color: "#BDAFA6", fontSize: 13, lineHeight: 20, textAlign: "center", maxWidth: 340 },
  languagePillDark: { marginTop: 14, backgroundColor: "#4A3930", borderRadius: 999, paddingHorizontal: 12, paddingVertical: 7 },
  languagePillDarkText: { color: "#DCCFC7", fontSize: 11, fontWeight: "800" },
  stopButton: { marginBottom: 16, backgroundColor: "#FFF3E9", borderRadius: 17, paddingVertical: 16, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 9 },
  stopSquare: { width: 12, height: 12, borderRadius: 2, backgroundColor: COLORS.terracotta },
  stopText: { color: COLORS.espresso, fontWeight: "900", fontSize: 15 },

  backdrop: { flex: 1, backgroundColor: "rgba(34,28,24,0.45)", justifyContent: "flex-end" },
  sheet: { backgroundColor: COLORS.paper, borderTopLeftRadius: 28, borderTopRightRadius: 28, paddingHorizontal: 22, paddingTop: 10, paddingBottom: 32, maxHeight: "82%" },
  sheetHandle: { width: 42, height: 5, borderRadius: 3, backgroundColor: "#D8CABC", alignSelf: "center", marginBottom: 18 },
  sheetEyebrow: { color: COLORS.terracotta, fontSize: 10, fontWeight: "900", letterSpacing: 1.2 },
  sheetTitle: { marginTop: 7, color: COLORS.ink, fontSize: 25, lineHeight: 30, fontWeight: "900" },
  sheetBody: { marginTop: 8, marginBottom: 16, color: COLORS.muted, fontSize: 13, lineHeight: 20 },
  appleButton: { backgroundColor: "#111", borderRadius: 14, paddingVertical: 15, alignItems: "center" },
  appleText: { color: "#FFF", fontWeight: "900" },
  googleButton: { marginTop: 10, backgroundColor: "#FFF", borderWidth: 1, borderColor: COLORS.border, borderRadius: 14, paddingVertical: 15, alignItems: "center" },
  googleText: { color: COLORS.ink, fontWeight: "900" },
  mockNote: { marginTop: 12, color: "#99887D", fontSize: 10, textAlign: "center" },
  detailTitle: { marginTop: 7, color: COLORS.ink, fontSize: 30, fontWeight: "900" },
  detailBody: { marginTop: 8, color: COLORS.muted, fontSize: 13, lineHeight: 20 },
  recipeSectionLight: { marginTop: 18, color: COLORS.terracotta, fontSize: 10, fontWeight: "900", letterSpacing: 1, textTransform: "uppercase" },
  closeButton: { marginTop: 22, backgroundColor: COLORS.espresso, borderRadius: 14, paddingVertical: 14, alignItems: "center" },
  closeText: { color: "#FFF", fontWeight: "900" },

  pressed: { opacity: 0.86, transform: [{ scale: 0.99 }] },
});
