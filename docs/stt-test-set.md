# Loop 2 — Multilingual speech-to-text test set

We are locking the STT layer before recipe intelligence.

## Product rules

- Preserve casual recipe language such as “salt to taste”, “cook until done”, “take your judgment there”, “थोड़ा सा”, etc.
- The transcript is authoritative and editable before recipe generation.
- V1 supports both:
  - **Auto detect**
  - **Manual language selection**
- If the user leaves Auto detect selected, MealMe should identify the language after recording and reflect the detected language in the selector.
- Zero-cost MVP constraint: no paid STT API for now.

## Real test samples

### Hindi — lemonade
पहले तो एक गिलास लेना है, उसमें एक नींबू का रस निचोड़ के डाल देना है, एक चम्मच शुगर, कोई भी चलेगी, ब्राउन, व्हाइट, शक्कर, anything, और शुगर सिरप भी चलेगा, उसमें थोड़ा सा सॉल्ट डालना, पेपर डालना, उसको अच्छे से मिक्स करना, फिर एक सुंदर सा गिलास लेना, उसमें बर्फ डालना बहुत सारी और ये लिक्विड को मिक्स कर देना, आपका मस्त घर का लेमनेड रेडी है.

Expected behavior:
- Preserve Hindi + embedded English words.
- Preserve “थोड़ा सा”, “कोई भी चलेगी”, “मस्त”.
- Do not normalize or invent quantities that were not spoken.

### English — omelette
Take four eggs, take a pan, put some olive oil in it and all bagel seasoning. Then put the cracked eggs in it, put salt and pepper, keep it on a slow to medium heat. Let the downside of the eggs cook properly on the pan until it is... there are some sort of stiffness on the top before it gets ready to flip. Once you feel like the edges are separated from the pan, and take your judgment there and take a silicone spatula, try to remove, you know, this, assemble it from the pan, and once you feel like it is ready to move, do a nice flip, cook for another 5-7 minutes, put the cheese slice on it, cook it until it melts. Once the cheese is melted, have some more seasoning of your choice. You can have Tajin seasoning, you can have pizza toppings, whatever, pizza seasoning as well. And then once you feel like it is as per your liking, turn off the gas, fold that omelette into half, and then serve it the way you like.

Expected behavior:
- Preserve “take your judgment there”, “once you feel like”, “as per your liking”.
- Preserve 4 eggs and 5–7 minutes exactly.
- Preserve product/ingredient terms such as Tajin and everything bagel seasoning where recognized.
- Do not rewrite awkward spoken grammar in the transcript.

### Hinglish — nimbu pani
नींबू पानी के लिए लेमन चाहिए होता है, सॉल्ट, पेपर चाहिए होता है और थोड़ा सा चीनी चाहिए होती है, सबको मिक्स कर दो अच्छे से पानी में और बर्फ के साथ you just, you know, put that in a nice tall glass and the mixture in it, put the mixture in it and enjoy it with a straw.

Expected behavior:
- Preserve code-switching rather than forcing all-Hindi or all-English.
- Keep the casual filler where spoken.
- Auto detect may label this as Hindi/Hinglish; internal handling should not require a single-language transcript.

## STT acceptance criteria

For the MVP benchmark, compare:
1. Ingredient-name accuracy
2. Quantity accuracy
3. Hindi/English code-switch accuracy
4. Preservation of casual wording
5. Culinary vocabulary
6. Latency
7. Offline/on-device availability
8. Zero monetary cost

## Current zero-cost direction

First candidate: Apple Speech framework / native on-device speech recognition on iOS where supported.
Fallback candidate for harder multilingual/code-switching tests: on-device Whisper via whisper.cpp/whisper.rn.

We will not commit to either until we run these samples.
