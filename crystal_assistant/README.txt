CRYSTAL — MAGICAL AI FAIRY ASSISTANT v0.2
========================================

WHAT'S NEW
- A custom illustrated fairy avatar (not an emoji), with delicate wings, flowing hair, a soft glow and animated idle movement.
- Character states: flying greeting, listening, thinking, celebrating and resting.
- Real AI chat through OpenAI's Responses API when an API key is configured.
- Warm, storyteller-style spoken replies through the OpenAI Realtime API over WebRTC. A short-lived client token is created on the server; your main API key never enters browser code.
- Voice input using browser speech recognition (Chrome/Edge support varies by platform).
- Chat history, tasks, meetings and ideas remain stored locally in this browser.

REQUIREMENTS
- Node.js 20 or newer.
- An OpenAI API key with API billing/credits enabled. ChatGPT subscriptions and API billing are separate.

SETUP
1. Extract this project folder.
2. Copy .env.example to .env.
3. Open .env and replace your_api_key_here with your own OpenAI API key.
4. Open a terminal in this folder and run:

   npm start

5. Visit http://localhost:4173 in Chrome or Edge.
6. Keep the terminal window running while using Crystal.

SECURITY
- The API key is read only by server.mjs and is never sent to the browser.
- Do not commit or share your .env file.
- This is a local-development server. Before putting Crystal on the public internet, add user authentication, per-user database storage, CSRF/origin protections, stronger rate limits, usage limits, secure deployment secrets and privacy controls.
- Chat requests include the current locally stored task/meeting/idea summary as context. The app asks the model not to claim it has changed anything.

WHAT IS NOT CONNECTED YET
- Gmail/Outlook sending and inbox access.
- Google Calendar/Outlook Calendar sync and push notifications.
- Background reminders when the app is closed.
- Cloud accounts, cross-device sync and multi-user profiles.
- Direct AI tool actions that create/edit tasks and meetings from chat. Those need a permissioned action layer and confirmation UI.

VOICE NOTES
- OpenAI Realtime generates spoken replies over WebRTC when configured. Crystal uses the `marin` voice with gentle storyteller-style instructions and a slightly slower delivery. Voice quality and delivery can vary.
- Voice input uses the browser's speech-recognition implementation and may require microphone permission. Browser support differs.
- Realtime voice sessions incur separate API usage charges. The voice is AI-generated; Crystal tells the user this in the interface.

MODEL
- Default chat model: gpt-6.2-sol. You can change OPENAI_MODEL in .env to another model available to your API account.
- Voice model: gpt-realtime-2.1-mini (Realtime API).
- Text chat uses the OpenAI Responses API.
