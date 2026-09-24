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
  View,
} from "react-native";
import { StatusBar } from "expo-status-bar";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import {
  AudioModule,
  RecordingPresets,
  setAudioModeAsync,
  useAudioRecorder,
  useAudioRecorderState,
} from "expo-audio";

type Language = { code: string; label: string; native: string; hint: string };
type Recipe = {
  id: string;
  title: string;
  culture: string;
  description: string;
  ingredients: string[];
  method: string[];
  pairing: string;
  source: string;
};

const C = {
  bg: "#F7F1E8",
  card: "#FFFDFC",
  ink: "#261F1A",
  sub: "#756A61",
  border: "#E8DED2",
  rust: "#B95F3B",
  rustSoft: "#F5E4DA",
  dark: "#2E2621",
  olive: "#7A8164",
  gold: "#D5A65A",
};

const LANGUAGES: Language[] = [
  { code: "auto", label: "Auto detect", native: "Recommended", hint: "MealMe chooses after recording" },
  { code: "en", label: "English", native: "English", hint: "English (US/Canada)" },
  { code: "hi", label: "Hindi", native: "हिन्दी", hint: "Hindi / Hinglish" },
  { code: "pa", label: "Punjabi", native: "ਪੰਜਾਬੀ", hint: "Punjabi" },
  { code: "es", label: "Spanish", native: "Español", hint: "Spanish" },
  { code: "fr", label: "French", native: "Français", hint: "French" },
];

const SAMPLE_OMELETTE =
  "Take four eggs, olive oil, all bagel seasoning, salt and pepper. Cook on slow to medium heat. Flip when the edges release, add cheese and cook until it melts.";

const SAMPLE_NIMBU =
  "नींबू पानी के लिए लेमन चाहिए, सॉल्ट, पेपर और थोड़ा सा चीनी. Mix everything well in water, add lots of ice and enjoy.";

const STARTERS: Recipe[] = [
  {
    id:"1", title:"Chana Masala", culture:"India",
    description:"A homestyle chickpea curry with onion, tomato, ginger, garlic and warming spices.",
    ingredients:["2 cups cooked chickpeas","1 medium onion, finely chopped","2 tomatoes, chopped","1 tsp grated ginger","2 garlic cloves, minced","1 tsp cumin seeds","1 tsp coriander powder","½ tsp turmeric","½ tsp garam masala","½ tsp chilli powder, or to taste","1 tbsp oil","Salt to taste","½ cup water","Fresh coriander and lemon to finish"],
    method:["Heat oil and crackle the cumin seeds.","Add onion and cook until soft and lightly golden.","Add ginger and garlic; cook until fragrant.","Add tomatoes, turmeric, coriander powder, chilli powder and salt. Cook until the tomatoes break down and the oil begins to separate.","Add chickpeas and water. Simmer 12–15 minutes, lightly crushing a few chickpeas to thicken the gravy.","Finish with garam masala, coriander and a squeeze of lemon."],
    pairing:"Serve with roti, naan or steamed rice, plus sliced onion or cucumber on the side.",
    source:"Starter recipe"
  },
  {
    id:"2", title:"Tortilla Española", culture:"Spain",
    description:"A classic Spanish potato-and-egg tortilla with a tender centre and deeply savoury flavour.",
    ingredients:["5 large eggs","3 medium potatoes, thinly sliced","1 small onion, thinly sliced","¾ cup olive oil for gentle frying","1 tsp salt, plus more to taste","Black pepper, optional"],
    method:["Heat olive oil over medium-low heat and add the sliced potatoes and onion.","Cook gently for 15–20 minutes until the potatoes are tender but not browned.","Drain the potatoes and onion, reserving a little oil.","Beat eggs with salt, then fold in the warm potato mixture. Rest 5 minutes.","Heat 1 tbsp reserved oil in a non-stick pan and pour in the mixture. Cook over medium-low heat until the edges set.","Invert onto a plate, slide back into the pan and cook the second side until just set in the middle."],
    pairing:"Serve warm or at room temperature with a simple tomato salad, olives or crusty bread.",
    source:"Starter recipe"
  },
  {
    id:"3", title:"Miso Soup", culture:"Japan",
    description:"A light, savoury soup with miso, tofu, wakame and scallions.",
    ingredients:["4 cups dashi or light vegetable broth","3 tbsp miso paste","150 g soft or silken tofu, cubed","1 tbsp dried wakame","2 scallions, thinly sliced"],
    method:["Warm the dashi or broth in a saucepan without bringing it to a hard boil.","Soak wakame in a little water until softened, then drain.","Add tofu and wakame to the warm broth and heat gently.","Place miso in a small bowl, whisk in a ladle of hot broth until smooth, then stir the mixture back into the pot.","Keep the soup below a boil after adding miso.","Serve immediately with sliced scallions."],
    pairing:"Serve alongside rice, grilled vegetables, noodles or a simple Japanese breakfast.",
    source:"Starter recipe"
  },
  {
    id:"4", title:"Shakshuka", culture:"North Africa / Middle East",
    description:"Eggs gently poached in a warmly spiced tomato and pepper sauce.",
    ingredients:["4 eggs","1 tbsp olive oil","1 small onion, diced","1 red bell pepper, diced","2 garlic cloves, minced","1 can crushed tomatoes (398 ml)","1 tsp cumin","1 tsp paprika","¼ tsp chilli flakes, optional","Salt and pepper to taste","Fresh parsley or cilantro"],
    method:["Heat olive oil and sauté onion and bell pepper until soft.","Add garlic, cumin, paprika and chilli flakes; cook for 30 seconds.","Pour in crushed tomatoes, season with salt and pepper, and simmer 8–10 minutes until slightly thickened.","Make four small wells in the sauce and crack an egg into each one.","Cover and cook over low heat until the whites are set but yolks remain soft, about 5–7 minutes.","Finish with fresh herbs."],
    pairing:"Serve with warm pita, sourdough or flatbread for scooping up the sauce.",
    source:"Starter recipe"
  },
  {
    id:"5", title:"Jollof Rice", culture:"West Africa",
    description:"A deeply flavoured one-pot rice dish cooked in a rich tomato-pepper base.",
    ingredients:["2 cups long-grain parboiled rice","1 red bell pepper","2 tomatoes","1 small onion","2 tbsp tomato paste","2 cups stock","1 tsp dried thyme","1 tsp curry powder","1 bay leaf","½ tsp smoked paprika","2 tbsp oil","Salt and pepper to taste"],
    method:["Blend bell pepper, tomatoes and half the onion until smooth.","Heat oil and sauté the remaining onion until soft.","Add tomato paste and cook 2–3 minutes, then add the blended pepper mixture.","Season with thyme, curry powder, paprika, bay leaf, salt and pepper. Cook until reduced and slightly glossy.","Stir in washed rice and stock, cover tightly and cook on low heat until the rice is tender and the liquid is absorbed.","Rest 10 minutes, then fluff gently."],
    pairing:"Serve with grilled chicken, plantain, vegetables, salad or your favourite protein.",
    source:"Starter recipe"
  },
  {
    id:"6", title:"Pho Gà", culture:"Vietnam",
    description:"A fragrant chicken noodle soup with aromatic broth, rice noodles and fresh herbs.",
    ingredients:["1 small whole chicken or 4 bone-in chicken thighs","2 litres water","1 onion, halved","1 thumb-size piece ginger, halved","2 star anise","1 small cinnamon stick","1 tbsp fish sauce","250 g flat rice noodles","Bean sprouts","Thai basil or cilantro","Lime wedges","Fresh chilli, optional"],
    method:["Char the onion and ginger in a dry pan until lightly blackened at the edges.","Add chicken, water, onion, ginger, star anise and cinnamon to a pot. Simmer gently until the chicken is cooked and tender.","Remove the chicken, cool slightly and shred the meat.","Strain the broth, return it to the pot and season with fish sauce and salt as needed.","Prepare rice noodles according to package directions.","Divide noodles and chicken among bowls, ladle over hot broth and finish with sprouts, herbs, lime and chilli."],
    pairing:"Best served immediately with extra herbs, lime and chilli at the table.",
    source:"Starter recipe"
  },
  {
    id:"7", title:"Arepas", culture:"Venezuela / Colombia",
    description:"Golden cornmeal cakes with a crisp outside and soft centre, ready for your favourite fillings.",
    ingredients:["2 cups pre-cooked white cornmeal (masarepa)","2½ cups warm water","1 tsp salt","1 tsp oil, plus more for the pan"],
    method:["Mix warm water and salt in a bowl.","Gradually stir in the cornmeal and let the dough rest for 5 minutes.","Divide into 8 portions and shape into thick discs about 1.5 cm thick.","Heat a lightly oiled skillet over medium heat.","Cook arepas 5–7 minutes per side until golden and firm.","For a drier centre, finish in a 190°C oven for 8–10 minutes, then split and fill."],
    pairing:"Fill with cheese, black beans, avocado, shredded chicken or scrambled eggs.",
    source:"Starter recipe"
  },
  {
    id:"8", title:"Greek Village Salad", culture:"Greece",
    description:"A rustic salad of ripe tomato, cucumber, olives, feta and oregano.",
    ingredients:["3 ripe tomatoes, cut into wedges","1 cucumber, thickly sliced","½ red onion, thinly sliced","½ cup Kalamata olives","150 g feta","2 tbsp extra-virgin olive oil","1 tsp dried oregano","1 tsp red wine vinegar, optional","Salt to taste"],
    method:["Add tomatoes, cucumber, onion and olives to a serving bowl.","Season lightly with salt and toss gently.","Place the feta in a large piece on top or break it into generous chunks.","Drizzle with olive oil and optional vinegar.","Finish with dried oregano and serve immediately."],
    pairing:"Serve with grilled foods, warm pita, roasted potatoes or as a light lunch with bread.",
    source:"Starter recipe"
  },
  {
    id:"9", title:"Feijoada", culture:"Brazil",
    description:"A comforting black-bean stew with onion, garlic and slow-cooked savoury depth.",
    ingredients:["2 cups cooked black beans with some cooking liquid","1 tbsp oil","1 medium onion, chopped","3 garlic cloves, minced","1 bay leaf","½ tsp smoked paprika","1 cup vegetable stock or water","Salt and black pepper to taste","Orange wedges and parsley to serve"],
    method:["Heat oil and cook onion until soft and golden.","Add garlic, bay leaf and smoked paprika; cook until fragrant.","Stir in black beans and stock.","Simmer gently for 20–25 minutes, mashing a small portion of the beans to thicken the stew.","Season with salt and pepper and remove the bay leaf.","Finish with parsley and serve with orange wedges."],
    pairing:"Serve with rice, sautéed greens and orange wedges.",
    source:"Starter recipe"
  },
  {
    id:"10", title:"Nimbu Pani", culture:"India",
    description:"A bright, salty-sweet Indian lemonade made with fresh lemon and plenty of ice.",
    ingredients:["Juice of 1 large lemon","1–2 tbsp sugar or sugar syrup, to taste","A pinch of salt","A pinch of black salt, optional","A pinch of black pepper","1 cup cold water or sparkling water","Plenty of ice","Mint leaves, optional"],
    method:["Add lemon juice, sugar, salt, black salt and pepper to a glass or small jug.","Stir well until the sugar dissolves.","Add cold water and taste, adjusting sweetness, salt or lemon as needed.","Fill a tall glass generously with ice.","Pour the nimbu pani over the ice and finish with mint if you like."],
    pairing:"Best served very cold on a hot afternoon or alongside spicy food.",
    source:"Starter recipe"
  },
];

function makeRecipe(text: string): Omit<Recipe, "id" | "culture" | "source"> {
  const clean = text.trim();
  const lower = clean.toLowerCase();
  const nimbu = lower.includes("nimbu") || clean.includes("नींबू");
  const egg = lower.includes("egg") || lower.includes("omelette") || lower.includes("omelet");
  const title = nimbu ? "Nimbu Pani" : egg ? "Cheesy Pan Omelette" : (clean.split(/[.!?\n]/)[0] || "My Recipe").slice(0, 44);
  const ingredients:string[] = [];
  const checks:[string,string][] = [
    ["egg","Eggs"],["olive oil","Olive oil"],["bagel","Everything bagel seasoning"],
    ["salt","Salt"],["pepper","Pepper"],["cheese","Cheese"],["lemon","Lemon"],
    ["नींबू","Lemon"],["sugar","Sugar"],["चीनी","Sugar"],["ice","Ice"],["बर्फ","Ice"],
    ["water","Water"],["पानी","Water"]
  ];
  checks.forEach(([needle,label]) => {
    if (lower.includes(needle.toLowerCase()) || clean.includes(needle)) ingredients.push(label);
  });
  const method = clean.split(/[.!?\n]+/).map(s=>s.trim()).filter(Boolean).slice(0,6);
  return {
    title,
    description:"Captured from your conversation.",
    ingredients:Array.from(new Set(ingredients)).length ? Array.from(new Set(ingredients)) : ["Review transcript for ingredients"],
    method:method.length ? method : ["Follow the spoken method."],
    pairing:nimbu ? "Serve chilled." : "Pairing suggestions come next.",
  };
}

export default function App() {
  const recorder = useAudioRecorder(RecordingPresets.HIGH_QUALITY);
  const recorderState = useAudioRecorderState(recorder, 150);

  const [tab,setTab] = useState<"capture"|"library">("capture");
  const [language,setLanguage] = useState(LANGUAGES[0]);
  const [transcript,setTranscript] = useState("");
  const [generatedFrom,setGeneratedFrom] = useState("");
  const [draft,setDraft] = useState<Omit<Recipe,"id"|"culture"|"source">|null>(null);
  const [library,setLibrary] = useState<Recipe[]>(STARTERS);
  const [selected,setSelected] = useState<Recipe|null>(null);
  const [authOpen,setAuthOpen] = useState(false);
  const [signedIn,setSignedIn] = useState(false);
  const [pendingSave,setPendingSave] = useState(false);
  const [recorded,setRecorded] = useState(false);
  const [simRecording,setSimRecording] = useState(false);
  const [simSeconds,setSimSeconds] = useState(0);
  const [languageOpen,setLanguageOpen] = useState(false);
  const simTimer = useRef<ReturnType<typeof setInterval>|null>(null);
  const heroFloat = useRef(new Animated.Value(0)).current;

  const hasTranscript = transcript.trim().length>0;
  const needsRegenerate = !!draft && transcript!==generatedFrom;

  useEffect(()=>()=>{ if(simTimer.current) clearInterval(simTimer.current); },[]);

  useEffect(()=>{
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(heroFloat,{toValue:1,duration:1800,useNativeDriver:true}),
        Animated.timing(heroFloat,{toValue:0,duration:1800,useNativeDriver:true}),
      ])
    );
    loop.start();
    return ()=>loop.stop();
  },[heroFloat]);

  const beginRecording = async () => {
    setRecorded(false);
    setTranscript("");
    setDraft(null);
    setGeneratedFrom("");
    try {
      const permission = await AudioModule.requestRecordingPermissionsAsync();
      if (!permission.granted) {
        throw new Error("Microphone permission was not granted.");
      }
      await setAudioModeAsync({ allowsRecording:true, playsInSilentMode:true });
      await recorder.prepareToRecordAsync();
      recorder.record();
    } catch {
      // UI-test fallback: still let the user complete the entire product flow.
      setSimSeconds(0);
      setSimRecording(true);
      simTimer.current=setInterval(()=>setSimSeconds(v=>v+1),1000);
    }
  };

  const endRecording = async () => {
    if(simRecording){
      if(simTimer.current) clearInterval(simTimer.current);
      simTimer.current=null;
      setSimRecording(false);
      setRecorded(true);
      return;
    }
    try {
      await recorder.stop();
      setRecorded(true);
    } catch {
      setRecorded(true);
    }
  };

  const recording = recorderState.isRecording || simRecording;
  const elapsed = simRecording ? simSeconds : Math.floor((recorderState.durationMillis||0)/1000);
  const timeLabel = `${String(Math.floor(elapsed/60)).padStart(2,"0")}:${String(elapsed%60).padStart(2,"0")}`;

  const generate = () => {
    if(!hasTranscript) return;
    const next=makeRecipe(transcript);
    setDraft(next);
    setGeneratedFrom(transcript);
  };

  const addToLibrary = () => {
    if(!draft) return;
    const item:Recipe={
      ...draft,
      id:`user-${Date.now()}`,
      culture:language.code==="auto"?"Personal":language.label,
      source:"Saved by you",
    };
    setLibrary(current=>[item,...current]);
    setSelected(item);
    setTab("library");
  };

  const save = () => {
    if(!draft) return;
    if(!signedIn){
      setPendingSave(true);
      setAuthOpen(true);
      return;
    }
    addToLibrary();
  };

  const finishMockLogin = () => {
    setSignedIn(true);
    setAuthOpen(false);
    if(pendingSave){
      setPendingSave(false);
      setTimeout(addToLibrary,50);
    }
  };

  if(recording){
    return (
      <SafeAreaView style={styles.recordScreen}>
        <StatusBar style="light"/>
        <View style={styles.recordHeader}>
          <Text style={styles.logoLight}>MealMe</Text>
          <View style={styles.liveBadge}><View style={styles.liveDot}/><Text style={styles.liveLabel}>RECORDING</Text></View>
        </View>
        <View style={styles.recordBody}>
          <View style={styles.recordOrbit}>
            <View style={styles.recordCore}><Ionicons name="mic" size={42} color="#FFFFFF"/></View>
          </View>
          <Text style={styles.recordTitle}>Tell it naturally.</Text>
          <Text style={styles.recordTime}>{timeLabel}</Text>
          <Text style={styles.recordHint}>No need to dictate. Explain the recipe exactly the way you would to someone in your kitchen.</Text>
        </View>
        <Pressable onPress={endRecording} style={styles.stopButton}><View style={styles.stopIcon}/><Text style={styles.stopText}>Stop recording</Text></Pressable>
      </SafeAreaView>
    );
  }

  if(selected){
    return (
      <SafeAreaView style={styles.page}>
        <StatusBar style="dark"/>
        <ScrollView contentContainerStyle={styles.detailPage}>
          <Pressable onPress={()=>setSelected(null)} style={styles.backButton}><Text style={styles.backText}>← Library</Text></Pressable>
          <Text style={styles.detailKicker}>{selected.culture.toUpperCase()}</Text>
          <Text style={styles.detailTitle}>{selected.title}</Text>
          <Text style={styles.detailDescription}>{selected.description}</Text>

          <View style={styles.detailCard}>
            <Text style={styles.detailSection}>Ingredients</Text>
            {selected.ingredients.map((x,i)=><Text key={i} style={styles.detailLine}>• {x}</Text>)}
          </View>
          <View style={styles.detailCard}>
            <Text style={styles.detailSection}>Method</Text>
            {selected.method.map((x,i)=>(
              <View key={i} style={styles.stepRow}>
                <View style={styles.stepBadge}><Text style={styles.stepBadgeText}>{i+1}</Text></View>
                <Text style={styles.stepText}>{x}</Text>
              </View>
            ))}
          </View>
          <View style={styles.pairCard}><Text style={styles.pairLabel}>PAIR WITH</Text><Text style={styles.pairText}>{selected.pairing}</Text></View>
          <Text style={styles.sourceText}>{selected.source}</Text>
        </ScrollView>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.page}>
      <StatusBar style="dark"/>
      <KeyboardAvoidingView style={{flex:1}} behavior={Platform.OS==="ios"?"padding":undefined}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <View style={styles.topbar}>
            <View>
              <Text style={styles.logo}>MealMe</Text>
              <Text style={styles.tagline}>Recipes worth remembering.</Text>
            </View>
            <View style={styles.tabs}>
              <Pressable onPress={()=>setTab("capture")} style={[styles.tab,tab==="capture"&&styles.tabActive]}><Text style={[styles.tabText,tab==="capture"&&styles.tabTextActive]}>Capture</Text></Pressable>
              <Pressable onPress={()=>setTab("library")} style={[styles.tab,tab==="library"&&styles.tabActive]}><Text style={[styles.tabText,tab==="library"&&styles.tabTextActive]}>Library</Text></Pressable>
            </View>
          </View>

          {tab==="capture" ? (
            <>
              <View style={styles.hero}>
                <View style={styles.heroTopRow}>
                  <View style={styles.heroBadge}>
                    <Ionicons name="sparkles-outline" size={14} color={C.gold} />
                    <Text style={styles.heroKicker}>RECIPE MEMORY</Text>
                  </View>
                  <View style={styles.heroMiniBadge}>
                    <Ionicons name="lock-closed-outline" size={12} color="#E8DCD2" />
                    <Text style={styles.heroMiniBadgeText}>Yours first</Text>
                  </View>
                </View>

                <Text style={styles.heroTitle}>Keep the recipe exactly how it was told.</Text>
                <Text style={styles.heroCopy}>A friend explains a curry. Mom tells you her chai. Someone shares a drink on vacation. Capture the moment before it disappears.</Text>

                <View style={styles.memoryStrip}>
                  <Animated.View style={[styles.memoryCard,styles.memoryCardOne,{transform:[{translateY:heroFloat.interpolate({inputRange:[0,1],outputRange:[0,-5]})}]}]}>
                    <Ionicons name="home-outline" size={17} color="#7D4A33" />
                    <Text style={styles.memoryCardTitle}>From Mom</Text>
                    <Text style={styles.memoryCardSub}>Sunday chai</Text>
                  </Animated.View>
                  <Animated.View style={[styles.memoryCard,styles.memoryCardTwo,{transform:[{translateY:heroFloat.interpolate({inputRange:[0,1],outputRange:[-3,3]})}]}]}>
                    <Ionicons name="airplane-outline" size={17} color="#4E624B" />
                    <Text style={styles.memoryCardTitle}>Mexico</Text>
                    <Text style={styles.memoryCardSub}>Lime salsa</Text>
                  </Animated.View>
                  <Animated.View style={[styles.memoryCard,styles.memoryCardThree,{transform:[{translateY:heroFloat.interpolate({inputRange:[0,1],outputRange:[2,-4]})}]}]}>
                    <Ionicons name="people-outline" size={17} color="#6A4D73" />
                    <Text style={styles.memoryCardTitle}>Friend's kitchen</Text>
                    <Text style={styles.memoryCardSub}>That pasta</Text>
                  </Animated.View>
                </View>

                <Pressable onPress={beginRecording} style={({pressed})=>[styles.recordCta,pressed&&styles.recordCtaPressed]}>
                  <View style={styles.recordCtaIcon}>
                    <Ionicons name="mic" size={25} color="#FFFFFF" />
                  </View>
                  <View style={styles.recordCtaCopy}>
                    <Text style={styles.recordCtaTitle}>Start recording</Text>
                    <Text style={styles.recordCtaSub}>Tap, talk, keep it forever</Text>
                  </View>
                  <Ionicons name="arrow-forward" size={20} color="#FFF4EC" />
                </Pressable>

                <View style={styles.flowRow}>
                  <View style={styles.flowItem}><Text style={styles.flowNum}>1</Text><Text style={styles.flowLabel}>Speak</Text></View>
                  <View style={styles.flowLine}/>
                  <View style={styles.flowItem}><Text style={styles.flowNum}>2</Text><Text style={styles.flowLabel}>Review</Text></View>
                  <View style={styles.flowLine}/>
                  <View style={styles.flowItem}><Text style={styles.flowNum}>3</Text><Text style={styles.flowLabel}>Save</Text></View>
                </View>
              </View>

              <View style={styles.languageSection}>
                <Text style={styles.sectionLabel}>Recipe language</Text>
                <Pressable onPress={()=>setLanguageOpen(true)} style={({pressed})=>[styles.languageSelect,pressed&&styles.languageSelectPressed]}>
                  <View style={styles.languageIcon}>
                    <Ionicons name="language-outline" size={21} color={C.rust}/>
                  </View>
                  <View style={styles.languageSelectCopy}>
                    <Text style={styles.languageSelectLabel}>{language.label}</Text>
                    <Text style={styles.languageSelectHint}>{language.hint}</Text>
                  </View>
                  <View style={styles.languageNativeWrap}>
                    <Text style={styles.languageNative}>{language.native}</Text>
                    <Ionicons name="chevron-down" size={18} color={C.sub}/>
                  </View>
                </Pressable>
              </View>

              {recorded ? (
                <View style={styles.recordedBanner}>
                  <View style={styles.recordedDot}/><Text style={styles.recordedText}>Recording captured</Text>
                </View>
              ):null}

              <View style={styles.card}>
                <View style={styles.cardHeader}>
                  <View>
                    <Text style={styles.miniKicker}>ORIGINAL VOICE</Text>
                    <Text style={styles.cardTitle}>Transcript</Text>
                  </View>
                  <Text style={styles.optional}>editable</Text>
                </View>
                <TextInput
                  value={transcript}
                  onChangeText={setTranscript}
                  multiline
                  textAlignVertical="top"
                  placeholder={recorded ? "Speech-to-text is off in this UI build. Type or paste the recording transcript here." : "Record first, or paste a sample transcript to test the flow."}
                  placeholderTextColor="#A39890"
                  style={styles.input}
                />
                <View style={styles.sampleRow}>
                  <Pressable onPress={()=>setTranscript(SAMPLE_OMELETTE)} style={styles.sampleButton}><Text style={styles.sampleText}>Use omelette sample</Text></Pressable>
                  <Pressable onPress={()=>setTranscript(SAMPLE_NIMBU)} style={styles.sampleButton}><Text style={styles.sampleText}>Use nimbu pani sample</Text></Pressable>
                </View>
                {needsRegenerate?<Text style={styles.warning}>Transcript changed — regenerate to sync the recipe.</Text>:null}
                <Pressable disabled={!hasTranscript || (!!draft&&!needsRegenerate)} onPress={generate} style={[styles.generateButton,(!hasTranscript || (!!draft&&!needsRegenerate))&&styles.disabled]}>
                  <Text style={styles.generateText}>{!draft?"Generate recipe":needsRegenerate?"Regenerate recipe":"Recipe is up to date ✓"}</Text>
                </Pressable>
              </View>

              {draft ? (
                <View style={styles.recipeCard}>
                  <Text style={styles.recipeKicker}>RECIPE PREVIEW</Text>
                  <Text style={styles.recipeTitle}>{draft.title}</Text>
                  <Text style={styles.recipeSection}>Ingredients</Text>
                  <View style={styles.ingredientWrap}>{draft.ingredients.map((x,i)=><View key={i} style={styles.ingredientPill}><Text style={styles.ingredientText}>{x}</Text></View>)}</View>
                  <Text style={styles.recipeSection}>Method</Text>
                  {draft.method.map((x,i)=><Text key={i} style={styles.recipeLine}>{i+1}. {x}</Text>)}
                  <View style={styles.darkPair}><Text style={styles.darkPairLabel}>PAIR WITH</Text><Text style={styles.darkPairText}>{draft.pairing}</Text></View>
                  <Pressable onPress={save} style={styles.saveButton}><Text style={styles.saveText}>Save to library</Text></Pressable>
                  <Text style={styles.saveHint}>{signedIn?"Signed in · ready to save":"Sign-in appears only when you save"}</Text>
                </View>
              ):null}
            </>
          ) : (
            <>
              <View style={styles.libraryHero}>
                <Text style={styles.heroKicker}>YOUR RECIPE MEMORY</Text>
                <Text style={styles.libraryTitle}>Your kitchen, collected.</Text>
                <Text style={styles.libraryCopy}>Tap any recipe to open it. Recipes you save during testing appear at the top.</Text>
              </View>
              <View style={styles.libraryList}>
                {library.map((r,index)=>(
                  <Pressable key={r.id} onPress={()=>setSelected(r)} style={({pressed})=>[styles.libraryCard,pressed&&styles.libraryCardPressed]}>
                    <View style={styles.libraryTop}>
                      <View style={styles.culturePill}>
                        <Ionicons name={index%3===0?"restaurant-outline":index%3===1?"leaf-outline":"heart-outline"} size={12} color={C.rust}/>
                        <Text style={styles.culture}>{r.culture.toUpperCase()}</Text>
                      </View>
                      <Text style={styles.number}>{String(index+1).padStart(2,"0")}</Text>
                    </View>
                    <Text style={styles.libraryCardTitle}>{r.title}</Text>
                    <Text style={styles.libraryCardCopy}>{r.description}</Text>
                    <View style={styles.openRow}><Text style={styles.source}>{r.source}</Text><Text style={styles.openText}>Open →</Text></View>
                  </Pressable>
                ))}
              </View>
            </>
          )}
        </ScrollView>
      </KeyboardAvoidingView>

      <Modal visible={languageOpen} transparent animationType="slide" onRequestClose={()=>setLanguageOpen(false)}>
        <Pressable style={styles.overlay} onPress={()=>setLanguageOpen(false)}>
          <Pressable style={styles.languageSheet} onPress={()=>{}}>
            <View style={styles.sheetHandle}/>
            <Text style={styles.miniKicker}>RECIPE LANGUAGE</Text>
            <Text style={styles.languageSheetTitle}>What language are they speaking?</Text>
            <Text style={styles.languageSheetCopy}>Choose one, or leave Auto detect on and let MealMe decide after recording.</Text>
            <View style={styles.languageList}>
              {LANGUAGES.map(item=>{
                const active=item.code===language.code;
                return (
                  <Pressable
                    key={item.code}
                    onPress={()=>{setLanguage(item);setLanguageOpen(false);}}
                    style={({pressed})=>[styles.languageOption,active&&styles.languageOptionActive,pressed&&styles.languageOptionPressed]}
                  >
                    <View style={[styles.languageOptionIcon,active&&styles.languageOptionIconActive]}>
                      <Ionicons name={item.code==="auto"?"sparkles-outline":"chatbubble-ellipses-outline"} size={17} color={active?"#FFFFFF":C.rust}/>
                    </View>
                    <View style={{flex:1}}>
                      <Text style={[styles.languageOptionLabel,active&&styles.languageOptionLabelActive]}>{item.label}</Text>
                      <Text style={styles.languageOptionHint}>{item.hint}</Text>
                    </View>
                    <Text style={styles.languageOptionNative}>{item.native}</Text>
                    {active?<Ionicons name="checkmark-circle" size={22} color={C.rust}/>:<Ionicons name="chevron-forward" size={17} color="#B5A69C"/>}
                  </Pressable>
                );
              })}
            </View>
          </Pressable>
        </Pressable>
      </Modal>

      <Modal visible={authOpen} transparent animationType="slide" onRequestClose={()=>setAuthOpen(false)}>
        <Pressable style={styles.overlay} onPress={()=>setAuthOpen(false)}>
          <Pressable style={styles.authSheet} onPress={()=>{}}>
            <View style={styles.sheetHandle}/>
            <Text style={styles.miniKicker}>SAVE YOUR RECIPE</Text>
            <Text style={styles.authTitle}>Sign in to create your library.</Text>
            <Text style={styles.authCopy}>Recording and generating stay guest-first. We only ask for an account when you save.</Text>
            <Pressable onPress={finishMockLogin} style={styles.apple}>
              <Ionicons name="logo-apple" size={21} color="#FFFFFF" />
              <Text style={styles.appleText}>Continue with Apple</Text>
            </Pressable>
            <Pressable onPress={finishMockLogin} style={styles.google}>
              <MaterialCommunityIcons name="gmail" size={21} color="#EA4335" />
              <Text style={styles.googleText}>Continue with Google</Text>
            </Pressable>
            <Text style={styles.mock}>UI test only — real OAuth comes later.</Text>
          </Pressable>
        </Pressable>
      </Modal>
    </SafeAreaView>
  );
}

const styles=StyleSheet.create({
  page:{flex:1,backgroundColor:C.bg},
  content:{padding:18,paddingBottom:56},
  topbar:{flexDirection:"row",alignItems:"center",justifyContent:"space-between",marginBottom:18,gap:12},
  logo:{fontSize:30,fontWeight:"900",color:C.ink,letterSpacing:-1},
  logoLight:{fontSize:29,fontWeight:"900",color:"#FFF8F1"},
  tagline:{fontSize:12,color:C.sub,marginTop:1},
  tabs:{flexDirection:"row",backgroundColor:"#ECE3D9",borderRadius:999,padding:4},
  tab:{paddingHorizontal:13,paddingVertical:8,borderRadius:999},
  tabActive:{backgroundColor:C.card},
  tabText:{fontSize:11,fontWeight:"800",color:C.sub},
  tabTextActive:{color:C.ink},

  hero:{backgroundColor:C.dark,borderRadius:30,padding:20,marginBottom:18,overflow:"hidden"},
  heroTopRow:{flexDirection:"row",alignItems:"center",justifyContent:"space-between"},
  heroBadge:{flexDirection:"row",alignItems:"center",gap:7,backgroundColor:"#40352E",borderRadius:999,paddingHorizontal:10,paddingVertical:7},
  heroKicker:{color:C.gold,fontSize:9,fontWeight:"900",letterSpacing:1.25},
  heroMiniBadge:{flexDirection:"row",alignItems:"center",gap:5},
  heroMiniBadgeText:{color:"#E8DCD2",fontSize:9,fontWeight:"800"},
  heroTitle:{marginTop:16,color:"#FFF8F1",fontSize:35,lineHeight:39,fontWeight:"900",letterSpacing:-1.3},
  heroCopy:{marginTop:10,color:"#CFC3BA",fontSize:13,lineHeight:20},
  memoryStrip:{flexDirection:"row",gap:8,marginTop:18},
  memoryCard:{flex:1,minHeight:86,borderRadius:15,padding:10,justifyContent:"flex-end"},
  memoryCardOne:{backgroundColor:"#F3DCCB",transform:[{rotate:"-1deg"}]},
  memoryCardTwo:{backgroundColor:"#DDE4D2",transform:[{rotate:"1deg"}]},
  memoryCardThree:{backgroundColor:"#E8D9E9",transform:[{rotate:"-1deg"}]},
  memoryCardTitle:{marginTop:7,color:C.ink,fontSize:10,fontWeight:"900"},
  memoryCardSub:{marginTop:2,color:"#6F6259",fontSize:9},
  recordCta:{marginTop:19,backgroundColor:C.rust,borderRadius:19,padding:12,flexDirection:"row",alignItems:"center",gap:11},
  recordCtaPressed:{opacity:.86,transform:[{scale:.99}]},
  recordCtaIcon:{width:46,height:46,borderRadius:23,backgroundColor:"#9E4E31",alignItems:"center",justifyContent:"center"},
  recordCtaCopy:{flex:1},
  recordCtaTitle:{color:"#FFFFFF",fontSize:15,fontWeight:"900"},
  recordCtaSub:{marginTop:2,color:"#F9D9CB",fontSize:10},
  flowRow:{flexDirection:"row",alignItems:"center",marginTop:17,paddingHorizontal:4},
  flowItem:{flexDirection:"row",alignItems:"center",gap:5},
  flowNum:{width:20,height:20,borderRadius:10,backgroundColor:"#4A3B32",textAlign:"center",textAlignVertical:"center",color:C.gold,fontSize:9,fontWeight:"900",lineHeight:20},
  flowLabel:{color:"#C8BBB2",fontSize:9,fontWeight:"800"},
  flowLine:{height:1,backgroundColor:"#55453B",flex:1,marginHorizontal:7},

  sectionLabel:{fontSize:11,fontWeight:"900",color:C.ink,marginBottom:8},
  languageSection:{marginBottom:16},
  languageSelect:{backgroundColor:C.card,borderWidth:1,borderColor:C.border,borderRadius:18,padding:12,flexDirection:"row",alignItems:"center",gap:10,shadowColor:"#000",shadowOpacity:.04,shadowRadius:8,shadowOffset:{width:0,height:3}},
  languageSelectPressed:{opacity:.86,transform:[{scale:.995}]},
  languageIcon:{width:42,height:42,borderRadius:14,backgroundColor:C.rustSoft,alignItems:"center",justifyContent:"center"},
  languageSelectCopy:{flex:1},
  languageSelectLabel:{color:C.ink,fontSize:14,fontWeight:"900"},
  languageSelectHint:{marginTop:2,color:C.sub,fontSize:10},
  languageNativeWrap:{alignItems:"flex-end",gap:3},
  languageNative:{color:"#8B7B70",fontSize:10,fontWeight:"700"},

  recordedBanner:{flexDirection:"row",alignItems:"center",gap:7,backgroundColor:"#EDF2E9",borderRadius:12,padding:10,marginBottom:10},
  recordedDot:{width:7,height:7,borderRadius:4,backgroundColor:C.olive},
  recordedText:{fontSize:11,fontWeight:"800",color:C.olive},

  card:{backgroundColor:C.card,borderRadius:22,padding:16,borderWidth:1,borderColor:C.border,marginBottom:16},
  cardHeader:{flexDirection:"row",justifyContent:"space-between",alignItems:"center"},
  miniKicker:{fontSize:9,fontWeight:"900",letterSpacing:1.2,color:C.rust},
  cardTitle:{fontSize:23,fontWeight:"900",color:C.ink,marginTop:2},
  optional:{fontSize:10,color:"#A29388"},
  input:{minHeight:170,marginTop:12,borderRadius:16,borderWidth:1,borderColor:C.border,backgroundColor:"#FBF6F0",padding:14,fontSize:14,lineHeight:21,color:C.ink},
  sampleRow:{flexDirection:"row",flexWrap:"wrap",gap:7,marginTop:10},
  sampleButton:{backgroundColor:"#F0E7DE",borderRadius:999,paddingHorizontal:10,paddingVertical:7},
  sampleText:{fontSize:10,fontWeight:"800",color:C.dark},
  warning:{marginTop:9,fontSize:10,fontWeight:"800",color:C.rust},
  generateButton:{marginTop:12,backgroundColor:C.rust,borderRadius:14,paddingVertical:14,alignItems:"center"},
  disabled:{opacity:.35},
  generateText:{color:"#FFF",fontWeight:"900",fontSize:13},

  recipeCard:{backgroundColor:C.dark,borderRadius:24,padding:18,marginBottom:18},
  recipeKicker:{fontSize:9,fontWeight:"900",letterSpacing:1.2,color:C.gold},
  recipeTitle:{fontSize:28,fontWeight:"900",color:"#FFF8F1",marginTop:8},
  recipeSection:{fontSize:10,fontWeight:"900",letterSpacing:.8,color:"#D8CDC5",marginTop:18,marginBottom:8,textTransform:"uppercase"},
  ingredientWrap:{flexDirection:"row",flexWrap:"wrap",gap:7},
  ingredientPill:{backgroundColor:"#493B32",borderRadius:999,paddingHorizontal:10,paddingVertical:7},
  ingredientText:{color:"#F1E7E0",fontSize:10,fontWeight:"800"},
  recipeLine:{color:"#EEE3DC",fontSize:12,lineHeight:19,marginBottom:6},
  darkPair:{marginTop:14,backgroundColor:"#40352E",borderRadius:12,padding:12,borderLeftWidth:3,borderLeftColor:C.gold},
  darkPairLabel:{fontSize:9,fontWeight:"900",letterSpacing:1,color:C.gold},
  darkPairText:{marginTop:4,color:"#EEE3DC",fontSize:11,lineHeight:17},
  saveButton:{marginTop:16,backgroundColor:"#FFF4EA",borderRadius:14,paddingVertical:14,alignItems:"center"},
  saveText:{fontWeight:"900",color:C.dark},
  saveHint:{marginTop:8,textAlign:"center",color:"#B7A79D",fontSize:9},

  libraryHero:{backgroundColor:C.card,borderWidth:1,borderColor:C.border,borderRadius:24,padding:20,marginBottom:14},
  libraryTitle:{fontSize:31,fontWeight:"900",color:C.ink,marginTop:7,letterSpacing:-.8},
  libraryCopy:{marginTop:8,color:C.sub,fontSize:12,lineHeight:18},
  libraryList:{gap:11},
  libraryCard:{backgroundColor:C.card,borderWidth:1,borderColor:C.border,borderRadius:20,padding:16},
  libraryCardPressed:{opacity:.8,transform:[{scale:.99}]},
  libraryTop:{flexDirection:"row",justifyContent:"space-between",alignItems:"center"},
  culturePill:{flexDirection:"row",alignItems:"center",gap:5,backgroundColor:C.rustSoft,borderRadius:999,paddingHorizontal:8,paddingVertical:5},
  culture:{fontSize:8,fontWeight:"900",letterSpacing:.8,color:C.rust},
  number:{fontSize:10,fontWeight:"900",color:"#C0B1A6"},
  libraryCardTitle:{fontSize:21,fontWeight:"900",color:C.ink,marginTop:13},
  libraryCardCopy:{fontSize:12,lineHeight:18,color:C.sub,marginTop:5},
  openRow:{flexDirection:"row",justifyContent:"space-between",alignItems:"center",borderTopWidth:1,borderTopColor:"#EFE5DC",paddingTop:11,marginTop:13},
  source:{fontSize:9,fontWeight:"700",color:"#9A8A80"},
  openText:{fontSize:11,fontWeight:"900",color:C.rust},

  detailPage:{padding:18,paddingBottom:48},
  backButton:{alignSelf:"flex-start",backgroundColor:C.card,borderRadius:999,borderWidth:1,borderColor:C.border,paddingHorizontal:12,paddingVertical:8,marginBottom:24},
  backText:{fontSize:11,fontWeight:"900",color:C.ink},
  detailKicker:{fontSize:10,fontWeight:"900",letterSpacing:1.2,color:C.rust},
  detailTitle:{fontSize:38,lineHeight:43,fontWeight:"900",color:C.ink,letterSpacing:-1.2,marginTop:7},
  detailDescription:{fontSize:14,lineHeight:21,color:C.sub,marginTop:8,marginBottom:18},
  detailCard:{backgroundColor:C.card,borderWidth:1,borderColor:C.border,borderRadius:20,padding:16,marginBottom:12},
  detailSection:{fontSize:11,fontWeight:"900",color:C.ink,marginBottom:10},
  detailLine:{fontSize:13,lineHeight:21,color:C.sub,marginBottom:4},
  stepRow:{flexDirection:"row",gap:10,marginBottom:10},
  stepBadge:{width:24,height:24,borderRadius:12,backgroundColor:C.rust,alignItems:"center",justifyContent:"center"},
  stepBadgeText:{color:"#FFF",fontSize:10,fontWeight:"900"},
  stepText:{flex:1,fontSize:13,lineHeight:20,color:C.sub},
  pairCard:{backgroundColor:C.dark,borderRadius:18,padding:15,marginBottom:12},
  pairLabel:{fontSize:9,fontWeight:"900",letterSpacing:1,color:C.gold},
  pairText:{marginTop:5,color:"#FFF3EB",fontSize:12,lineHeight:18},
  sourceText:{fontSize:10,color:"#998A80"},

  recordScreen:{flex:1,backgroundColor:C.dark,padding:20},
  recordHeader:{flexDirection:"row",justifyContent:"space-between",alignItems:"center"},
  liveBadge:{flexDirection:"row",alignItems:"center",gap:6,backgroundColor:"#4A3B32",borderRadius:999,paddingHorizontal:10,paddingVertical:7},
  liveDot:{width:7,height:7,borderRadius:4,backgroundColor:C.rust},
  liveLabel:{fontSize:9,fontWeight:"900",letterSpacing:1,color:"#E8DAD1"},
  recordBody:{flex:1,alignItems:"center",justifyContent:"center"},
  recordOrbit:{width:158,height:158,borderRadius:79,borderWidth:1,borderColor:"#6B5547",alignItems:"center",justifyContent:"center"},
  recordCore:{width:100,height:100,borderRadius:50,backgroundColor:C.rust,alignItems:"center",justifyContent:"center"},
  recordTitle:{fontSize:30,fontWeight:"900",color:"#FFF8F1",marginTop:28},
  recordTime:{fontSize:21,color:C.gold,marginTop:6,fontVariant:["tabular-nums"]},
  recordHint:{maxWidth:330,textAlign:"center",fontSize:12,lineHeight:18,color:"#B9AAA1",marginTop:13},
  stopButton:{backgroundColor:"#FFF3EA",borderRadius:16,paddingVertical:16,alignItems:"center",justifyContent:"center",flexDirection:"row",gap:8,marginBottom:10},
  stopIcon:{width:12,height:12,borderRadius:2,backgroundColor:C.rust},
  stopText:{fontSize:14,fontWeight:"900",color:C.dark},

  overlay:{flex:1,backgroundColor:"rgba(38,31,26,.45)",justifyContent:"flex-end"},
  languageSheet:{backgroundColor:C.card,borderTopLeftRadius:30,borderTopRightRadius:30,padding:20,paddingBottom:30,maxHeight:"86%"},
  languageSheetTitle:{fontSize:27,lineHeight:31,fontWeight:"900",color:C.ink,marginTop:7},
  languageSheetCopy:{fontSize:12,lineHeight:18,color:C.sub,marginTop:7,marginBottom:14},
  languageList:{gap:8},
  languageOption:{borderWidth:1,borderColor:C.border,borderRadius:16,padding:11,flexDirection:"row",alignItems:"center",gap:10,backgroundColor:"#FFFCF8"},
  languageOptionActive:{backgroundColor:"#FFF7F2",borderColor:"#D9A58C"},
  languageOptionPressed:{opacity:.8},
  languageOptionIcon:{width:36,height:36,borderRadius:12,backgroundColor:C.rustSoft,alignItems:"center",justifyContent:"center"},
  languageOptionIconActive:{backgroundColor:C.rust},
  languageOptionLabel:{fontSize:13,fontWeight:"900",color:C.ink},
  languageOptionLabelActive:{color:"#8F4024"},
  languageOptionHint:{marginTop:2,fontSize:9,color:C.sub},
  languageOptionNative:{fontSize:10,fontWeight:"800",color:"#8D7E74",maxWidth:90,textAlign:"right"},
  authSheet:{backgroundColor:C.card,borderTopLeftRadius:28,borderTopRightRadius:28,padding:20,paddingBottom:32},
  sheetHandle:{width:42,height:5,borderRadius:3,backgroundColor:"#D8CABC",alignSelf:"center",marginBottom:18},
  authTitle:{fontSize:27,lineHeight:32,fontWeight:"900",color:C.ink,marginTop:7},
  authCopy:{fontSize:12,lineHeight:19,color:C.sub,marginTop:7,marginBottom:16},
  apple:{backgroundColor:"#111",borderRadius:14,paddingVertical:15,alignItems:"center",justifyContent:"center",flexDirection:"row",gap:9},
  appleText:{color:"#FFF",fontWeight:"900"},
  google:{marginTop:9,borderWidth:1,borderColor:C.border,backgroundColor:"#FFF",borderRadius:14,paddingVertical:15,alignItems:"center",justifyContent:"center",flexDirection:"row",gap:9},
  googleText:{color:C.ink,fontWeight:"900"},
  mock:{marginTop:10,textAlign:"center",fontSize:9,color:"#998A80"},
});
