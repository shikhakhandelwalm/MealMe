import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Alert,
  KeyboardAvoidingView,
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
  RecordingPresets,
  setAudioModeAsync,
  useAudioRecorder,
  useAudioRecorderState,
} from "expo-audio";

type RecipeDraft = {
  title: string;
  ingredients: string[];
  method: string[];
  pairing: string;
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

export default function App() {
  const recorder = useAudioRecorder(RecordingPresets.HIGH_QUALITY);
  const recorderState = useAudioRecorderState(recorder, 200);

  const [audioUri, setAudioUri] = useState<string | null>(null);
  const [transcript, setTranscript] = useState("");
  const [generatedFrom, setGeneratedFrom] = useState("");
  const [recipe, setRecipe] = useState<RecipeDraft>(EMPTY_RECIPE);
  const [isTranscribing, setIsTranscribing] = useState(false);

  const transcriptVersion = useRef(0);

  useEffect(() => {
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

  const startRecording = async () => {
    try {
      setAudioUri(null);
      setRecipe(EMPTY_RECIPE);
      setGeneratedFrom("");
      setTranscript("");

      await recorder.prepareToRecordAsync();
      recorder.record();
    } catch {
      Alert.alert("Couldn't start recording", "Please try again.");
    }
  };

  const stopRecording = async () => {
    try {
      await recorder.stop();
      const uri = recorder.uri ?? null;
      setAudioUri(uri);

      if (!uri) {
        Alert.alert("Recording unavailable", "Please record the recipe again.");
        return;
      }

      // Loop 1 deliberately stops here:
      // audio capture is real; STT is isolated behind this temporary placeholder.
      // In the next loop we will connect a multilingual transcription provider.
      setIsTranscribing(true);
      setTimeout(() => {
        setTranscript(
          "Your recorded recipe transcript will appear here after the speech-to-text service is connected. For this first loop, type or paste a recipe here to test editing and regeneration."
        );
        setIsTranscribing(false);
      }, 600);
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

    const clean = transcript.trim();

    // Temporary deterministic structuring so we can validate UI/state logic
    // before introducing an LLM. It will be replaced in a later loop.
    const sentences = clean
      .split(/[.!?\n]+/)
      .map((line) => line.trim())
      .filter(Boolean);

    setRecipe({
      title: sentences[0]?.slice(0, 56) || "Untitled recipe",
      ingredients: [
        "Ingredient extraction comes in the recipe-intelligence loop.",
      ],
      method:
        sentences.length > 1
          ? sentences.slice(1, 6)
          : ["Method generation comes in the recipe-intelligence loop."],
      pairing: "Pairing guidance will be added after the core capture flow is locked.",
    });

    setGeneratedFrom(transcript);
  };

  const rerecord = () => {
    setAudioUri(null);
    setTranscript("");
    setGeneratedFrom("");
    setRecipe(EMPTY_RECIPE);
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
            Capture the recipe naturally. MealMe will preserve the conversation
            before structuring it.
          </Text>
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
            <View style={styles.libraryChip}>
              <Text style={styles.libraryChipText}>Library</Text>
            </View>
          </View>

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
            <Text style={styles.languageLabel}>Language · Auto detect</Text>
          </View>

          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Transcript</Text>
            {audioUri ? (
              <Pressable onPress={rerecord}>
                <Text style={styles.secondaryAction}>Re-record</Text>
              </Pressable>
            ) : null}
          </View>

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
                onPress={() =>
                  Alert.alert(
                    "Next loop",
                    "Saving to the personal recipe library is the next locked behavior."
                  )
                }
              >
                <Text style={styles.saveButtonText}>Save to library</Text>
              </Pressable>
            </View>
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
  languageLabel: { marginTop: 5, color: "#94857A", fontSize: 12 },
  sectionHeader: {
    marginTop: 28,
    marginBottom: 10,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  sectionTitle: { fontSize: 19, fontWeight: "800", color: "#2C241F" },
  secondaryAction: { fontSize: 14, color: "#A65C3A", fontWeight: "800" },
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
