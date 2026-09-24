import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Alert,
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
  RecordingPresets,
  setAudioModeAsync,
  useAudioRecorder,
  useAudioRecorderState,
} from "expo-audio";

type Language = { code: string; label: string };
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
  { code: "auto", label: "Auto" },
  { code: "en", label: "English" },
  { code: "hi", label: "Hindi" },
  { code: "pa", label: "Punjabi" },
  { code: "es", label: "Spanish" },
  { code: "fr", label: "French" },
];

const SAMPLE_OMELETTE =
  "Take four eggs, olive oil, all bagel seasoning, salt and pepper. Cook on slow to medium heat. Flip when the edges release, add cheese and cook until it melts.";

const SAMPLE_NIMBU =
  "नींबू पानी के लिए लेमन चाहिए, सॉल्ट, पेपर और थोड़ा सा चीनी. Mix everything well in water, add lots of ice and enjoy.";

const STARTERS: Recipe[] = [
  { id:"1",title:"Chana Masala",culture:"India",description:"Tomato, chickpeas and warming masala.",ingredients:["Chickpeas","Tomato","Onion","Masala"],method:["Cook onion and tomato with masala.","Add chickpeas and simmer until rich."],pairing:"Roti, rice or cucumber salad.",source:"Starter recipe" },
  { id:"2",title:"Tortilla Española",culture:"Spain",description:"Soft potato and egg tortilla.",ingredients:["Eggs","Potato","Onion","Olive oil"],method:["Cook potatoes slowly.","Fold into eggs and cook until just set."],pairing:"A crisp salad.",source:"Starter recipe" },
  { id:"3",title:"Miso Soup",culture:"Japan",description:"Light broth with miso, tofu and scallions.",ingredients:["Miso","Tofu","Scallions","Broth"],method:["Warm the broth.","Dissolve miso gently and add tofu."],pairing:"Rice bowls or noodles.",source:"Starter recipe" },
  { id:"4",title:"Shakshuka",culture:"North Africa",description:"Eggs in spiced tomato-pepper sauce.",ingredients:["Eggs","Tomato","Pepper","Spices"],method:["Cook the tomato-pepper base.","Add eggs and cover until set."],pairing:"Warm bread.",source:"Starter recipe" },
  { id:"5",title:"Jollof Rice",culture:"West Africa",description:"Bold tomato-pepper rice.",ingredients:["Rice","Tomato","Pepper","Spices"],method:["Cook the sauce.","Steam rice in the seasoned base."],pairing:"Grilled vegetables or protein.",source:"Starter recipe" },
  { id:"6",title:"Pho Gà",culture:"Vietnam",description:"Fragrant chicken noodle soup.",ingredients:["Chicken","Rice noodles","Herbs","Aromatics"],method:["Build the aromatic broth.","Assemble noodles, chicken and herbs."],pairing:"Lime, herbs and chilli.",source:"Starter recipe" },
  { id:"7",title:"Arepas",culture:"Venezuela / Colombia",description:"Golden cornmeal cakes.",ingredients:["Cornmeal","Water","Salt"],method:["Mix and rest the dough.","Shape and cook until golden."],pairing:"Cheese, beans or avocado.",source:"Starter recipe" },
  { id:"8",title:"Greek Village Salad",culture:"Greece",description:"Tomato, cucumber, olives and feta.",ingredients:["Tomato","Cucumber","Olives","Feta"],method:["Cut vegetables generously.","Dress simply and finish with feta."],pairing:"Warm bread.",source:"Starter recipe" },
  { id:"9",title:"Feijoada",culture:"Brazil",description:"Slow-cooked black beans.",ingredients:["Black beans","Onion","Garlic","Seasoning"],method:["Cook aromatics.","Simmer beans until deeply flavoured."],pairing:"Rice and fresh sides.",source:"Starter recipe" },
  { id:"10",title:"Nimbu Pani",culture:"India",description:"Lemon, sugar, salt and ice.",ingredients:["Lemon","Sugar","Salt","Ice"],method:["Mix lemon, sugar and salt with water.","Pour over lots of ice."],pairing:"A hot afternoon or spicy meal.",source:"Starter recipe" },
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
  const simTimer = useRef<ReturnType<typeof setInterval>|null>(null);

  const hasTranscript = transcript.trim().length>0;
  const needsRegenerate = !!draft && transcript!==generatedFrom;

  useEffect(()=>()=>{ if(simTimer.current) clearInterval(simTimer.current); },[]);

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
            <View style={styles.recordCore}><Text style={styles.recordMic}>●</Text></View>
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
                <Text style={styles.heroKicker}>VOICE → RECIPE</Text>
                <Text style={styles.heroTitle}>Save the recipe before the moment disappears.</Text>
                <Text style={styles.heroCopy}>Record the way someone actually explains it. Review the transcript. Then turn it into a recipe.</Text>
                <Pressable onPress={beginRecording} style={styles.micButton}>
                  <View style={styles.micInner}><Text style={styles.micDot}>●</Text></View>
                </Pressable>
                <Text style={styles.tapText}>Tap to record</Text>
              </View>

              <Text style={styles.sectionLabel}>Language</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
                {LANGUAGES.map(l=>(
                  <Pressable key={l.code} onPress={()=>setLanguage(l)} style={[styles.chip,language.code===l.code&&styles.chipActive]}>
                    <Text style={[styles.chipText,language.code===l.code&&styles.chipTextActive]}>{l.label}</Text>
                  </Pressable>
                ))}
              </ScrollView>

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
                    <View style={styles.libraryTop}><Text style={styles.culture}>{r.culture.toUpperCase()}</Text><Text style={styles.number}>{String(index+1).padStart(2,"0")}</Text></View>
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

      <Modal visible={authOpen} transparent animationType="slide" onRequestClose={()=>setAuthOpen(false)}>
        <Pressable style={styles.overlay} onPress={()=>setAuthOpen(false)}>
          <Pressable style={styles.authSheet} onPress={()=>{}}>
            <View style={styles.sheetHandle}/>
            <Text style={styles.miniKicker}>SAVE YOUR RECIPE</Text>
            <Text style={styles.authTitle}>Sign in to create your library.</Text>
            <Text style={styles.authCopy}>Recording and generating stay guest-first. We only ask for an account when you save.</Text>
            <Pressable onPress={finishMockLogin} style={styles.apple}><Text style={styles.appleText}>  Continue with Apple</Text></Pressable>
            <Pressable onPress={finishMockLogin} style={styles.google}><Text style={styles.googleText}>G  Continue with Google</Text></Pressable>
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

  hero:{backgroundColor:C.dark,borderRadius:28,padding:22,alignItems:"center",marginBottom:18},
  heroKicker:{color:C.gold,fontSize:10,fontWeight:"900",letterSpacing:1.4,alignSelf:"flex-start"},
  heroTitle:{marginTop:10,color:"#FFF8F1",fontSize:34,lineHeight:39,fontWeight:"900",letterSpacing:-1.2,alignSelf:"flex-start"},
  heroCopy:{marginTop:10,color:"#CFC3BA",fontSize:14,lineHeight:21,alignSelf:"flex-start"},
  micButton:{marginTop:26,width:112,height:112,borderRadius:56,backgroundColor:"#4B3D34",alignItems:"center",justifyContent:"center"},
  micInner:{width:78,height:78,borderRadius:39,backgroundColor:C.rust,alignItems:"center",justifyContent:"center"},
  micDot:{color:"#FFF",fontSize:36,lineHeight:38},
  tapText:{marginTop:10,color:"#F7EEE8",fontSize:13,fontWeight:"800"},

  sectionLabel:{fontSize:11,fontWeight:"900",color:C.ink,marginBottom:8},
  chipRow:{gap:8,paddingBottom:16},
  chip:{paddingHorizontal:14,paddingVertical:9,borderRadius:999,backgroundColor:C.card,borderWidth:1,borderColor:C.border},
  chipActive:{backgroundColor:C.rustSoft,borderColor:"#D79D83"},
  chipText:{fontSize:11,fontWeight:"800",color:C.sub},
  chipTextActive:{color:"#914326"},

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
  libraryTop:{flexDirection:"row",justifyContent:"space-between"},
  culture:{fontSize:9,fontWeight:"900",letterSpacing:1,color:C.rust,flex:1},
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
  recordMic:{color:"#FFF",fontSize:40},
  recordTitle:{fontSize:30,fontWeight:"900",color:"#FFF8F1",marginTop:28},
  recordTime:{fontSize:21,color:C.gold,marginTop:6,fontVariant:["tabular-nums"]},
  recordHint:{maxWidth:330,textAlign:"center",fontSize:12,lineHeight:18,color:"#B9AAA1",marginTop:13},
  stopButton:{backgroundColor:"#FFF3EA",borderRadius:16,paddingVertical:16,alignItems:"center",justifyContent:"center",flexDirection:"row",gap:8,marginBottom:10},
  stopIcon:{width:12,height:12,borderRadius:2,backgroundColor:C.rust},
  stopText:{fontSize:14,fontWeight:"900",color:C.dark},

  overlay:{flex:1,backgroundColor:"rgba(38,31,26,.45)",justifyContent:"flex-end"},
  authSheet:{backgroundColor:C.card,borderTopLeftRadius:28,borderTopRightRadius:28,padding:20,paddingBottom:32},
  sheetHandle:{width:42,height:5,borderRadius:3,backgroundColor:"#D8CABC",alignSelf:"center",marginBottom:18},
  authTitle:{fontSize:27,lineHeight:32,fontWeight:"900",color:C.ink,marginTop:7},
  authCopy:{fontSize:12,lineHeight:19,color:C.sub,marginTop:7,marginBottom:16},
  apple:{backgroundColor:"#111",borderRadius:14,paddingVertical:15,alignItems:"center"},
  appleText:{color:"#FFF",fontWeight:"900"},
  google:{marginTop:9,borderWidth:1,borderColor:C.border,backgroundColor:"#FFF",borderRadius:14,paddingVertical:15,alignItems:"center"},
  googleText:{color:C.ink,fontWeight:"900"},
  mock:{marginTop:10,textAlign:"center",fontSize:9,color:"#998A80"},
});
