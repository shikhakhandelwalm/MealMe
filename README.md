# MealMe · multilingual capture prototype

Use Node 22.13+ on your Mac. Run npm install. In one terminal set OPENAI_API_KEY
in the shell using a secret manager and run npm run ai. Never put the key in
Expo public variables, Git, or the browser. API calls may incur charges.

In another terminal run npm run web and open http://localhost:8081.
If the port changes set APP_ORIGIN to the exact origin on the server.
The local server also works on the iOS simulator. A physical phone needs
EXPO_PUBLIC_MEALME_API_URL pointing at a reachable protected HTTPS service.
This loopback server has no user authentication or quota controls. Do not
expose it publicly. Add authentication, rate limits and spending controls first.

Record with permission, stop, then tap Transcribe with OpenAI. Review the
transcript before Generate recipe. Alternatively paste text directly.
Audio and confirmed text go to OpenAI in separate requests. The local
server does not save them. Recipe books are in memory only.

Run node --test server.test.mjs for mocked API checks.
For a live check record "Do chamach suji daalo, sorry teen, aur halka golden
hone tak roast karo." Verify the transcript retains the correction, ingredients
list 3 chamach, method preserves light golden and no invented time is added.
Edit three to four, regenerate and verify the change before saving.
