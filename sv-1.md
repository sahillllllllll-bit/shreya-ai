# Shreya AI - Project Guide

## 1. Project Overview

### Project kya karta hai?

- Shreya AI ek Chrome voice-controlled browser assistant hai.
- Voice ya keyboard shortcut se user website open kar sakta hai, search kar sakta hai, aur current tab ko control kar sakta hai.
- Assistant internet par Gemini API use karke recording ka intent samajhta hai aur ek browser function choose karta hai.

### Main purpose kya hai?

- Natural Hinglish/Hindi/English voice commands ko browser actions mein convert karna.
- Hands-free mode, wake word aur automatic silence detection dena.
- Microphone aur tab control ko ek centralized Chrome extension flow mein manage karna.

### Technologies aur reasons

- **WXT:** Chrome extension entrypoints, manifest aur build process handle karta hai.
- **React 19:** Popup UI aur user controls banata hai.
- **Tailwind CSS:** Popup ko fast aur consistent styling deta hai.
- **JavaScript Modules:** Frontend aur backend ke functions ko reusable modules mein organize karta hai.
- **Chrome APIs:** Tabs, storage, alarms, offscreen document, runtime messaging aur badge status manage karta hai.
- **Web APIs:** `MediaRecorder`, `getUserMedia`, `AudioContext` aur local Speech Recognition recording/wake detection ke liye use hote hain.
- **Node.js + Express:** Gemini ke saamne local API server aur validation layer deta hai.
- **Google Gen AI SDK:** Backend se Gemini ko audio/text aur available function definitions bhejta hai.

---

## 2. Folder Structure

```text
shreya/
|-- backend/
|   |-- config/
|   |   `-- tools.js             # Gemini ke browser function definitions
|   |-- services/
|   |   `-- geminiService.js     # Gemini prompt aur audio/text processing
|   |-- .env                     # Local backend settings; secret values commit/share nahi karna
|   |-- package.json             # Backend dependencies aur scripts
|   |-- package-lock.json        # Exact backend dependency versions
|   `-- server.js                # Express API server aur request validation
|-- frontend/
|   |-- assets/
|   |   `-- react.svg            # Starter/sample asset
|   |-- entrypoints/
|   |   |-- aiPrompt.content.js  # ChatGPT, Gemini aur Claude prompt automation
|   |   |-- background.js        # Central Chrome extension message controller
|   |   |-- content.js           # Basic starter content script; actual PTT code alag file mein hai
|   |   |-- offscreen/
|   |   |   |-- index.html       # Offscreen document shell
|   |   |   `-- main.js          # Recording, wake mode aur silence detection
|   |   |-- permission/
|   |   |   |-- index.html       # Microphone permission page
|   |   |   `-- main.js          # Permission request logic
|   |   |-- popup/
|   |   |   |-- App.jsx          # Main popup UI aur commands
|   |   |   |-- App.css          # Extra popup stylesheet
|   |   |   |-- index.html       # Popup HTML entry
|   |   |   |-- main.jsx         # React mount entry
|   |   |   `-- style.css        # Tailwind aur base popup styles
|   |   `-- pushToTalk.content.js # Website pages par keyboard PTT aur visual indicator
|   |-- hooks/
|   |   |-- useAudioRecorder.js  # Reusable manual recording hook; popup mein directly use nahi hota
|   |   `-- useSpeechRecognition.js # Reusable browser speech recognition hook; main flow mein directly use nahi hota
|   |-- config/
|   |   `-- aiProviders.js       # ChatGPT, Gemini aur Claude URLs, selectors aur page patterns
|   |-- public/
|   |   `-- icon/*.png           # Extension icons
|   |-- services/
|   |   |-- aiPromptService.js   # AI website tab selection aur prompt execution service
|   |   |-- audioDeviceService.js # Microphone discovery, preference aur stream opening
|   |   |-- browserService.js     # Browser tab aur navigation actions
|   |   |-- domDetectorService.js # Dynamic DOM detection, input ranking aur MutationObserver waiting
|   |   |-- domInputService.js   # Reusable safe input reading, typing aur verification service
|   |   |-- geminiService.js      # Extension-to-backend API call
|   |   |-- offscreenService.js   # Offscreen document creation aur queued messaging
|   |   |-- sessionService.js     # 45-day wake session persistence
|   |   |-- silenceDetection.js   # RMS-based silence/no-speech detection
|   |   |-- statusService.js      # Badge aur content-script status updates
|   |   `-- wakeWordService.js    # Local wake-word detection aur wake model setup
|   |-- utils/
|   |   `-- audioUtils.js         # Audio Blob ko Base64 mein convert karta hai
|   |-- package.json             # Frontend dependencies aur WXT scripts
|   |-- package-lock.json        # Exact frontend dependency versions
|   |-- tsconfig.json            # WXT-generated TypeScript configuration ko extend karta hai
|   |-- wxt.config.js            # Manifest, permissions, icons aur command shortcuts
|   `-- README.md                # Basic WXT starter README
|-- shared/
|   `-- assistantConfig.mjs      # Assistant name, wake aliases, tagline aur versions
`-- sv-1.md                      # Project revision documentation
```

Ignored folders: `node_modules/`, `frontend/.output/`, aur `frontend/.wxt/` generated/dependency folders hain.

---

## 3. File-by-File Explanation

### Root aur shared

**`shared/assistantConfig.mjs`**

- Assistant ka naam aur wake word centralized rakhta hai.
- `ultron` default name hai; aliases mein `alt ron`, `shriya`, `jarves`, `fri day` jaise configured options hain.
- `wxt.config.js` aur frontend modules isi config ko UI, wake word aur manifest naming ke liye use karte hain.

### Backend

**`backend/server.js`**

- Express server start karta hai aur local health/API routes expose karta hai.
- `/api/command` ek audio ya text input accept karta hai, exactly one required hota hai.
- Audio format, size aur text length validate karke `processCommand()` ko call karta hai.
- Gemini errors ko 429 ya generic 500 response mein convert karta hai.

**`backend/services/geminiService.js`**

- Gemini client ko environment configuration se initialize karta hai.
- System prompt mein Hindi/English/Hinglish intent, safety aur dynamic website rules deta hai.
- System prompt AI prompt automation ke liye provider, prompt, submit aur `auto/new/current` conversation mode bhi decide karta hai.
- `sendAIPrompt` se user ne type-only ya send request ki hai, usko intent se identify karta hai.
- Audio ko inline data ya text ko Gemini part ke form mein bhejta hai.
- Gemini se exactly ek function call return karwata hai; no-call ya multiple-call ko rejection deta hai.
- Function aur arguments ko backend response ke through extension ko deta hai.

**`backend/config/tools.js`**

- Gemini ke available browser function declarations define karta hai.
- `openWebsite`, `searchGoogle`, `searchYouTube`, `openNewTab`, tab switching/closing aur history actions cover karta hai.
- `sendAIPrompt` function ChatGPT, Gemini ya Claude ke liye provider, prompt, submit aur conversation parameters leta hai.
- Har function ke parameter names aur types Gemini ko clear instruction dete hain.
- Output ko `background.js` ke `executeAIFunction()` case handling se execute kiya jata hai.

**`backend/package.json`**

- Backend dependencies: Express, `@google/genai` aur dotenv.
- `npm run dev` Nodemon se start karta hai aur `npm start` direct Node server start karta hai.
- Backend ES modules use karta hai, isliye `"type": "module"` hai.

**`backend/.env`**

- Local server port, Gemini API key aur Gemini model variables rakhta hai.
- Real API key ko source control mein commit ya share nahi karna chahiye.
- Security ke liye key ko rotate/change aur environment-specific secret management use karna best practice hai.

### Frontend configuration

**`frontend/config/aiProviders.js`**

- ChatGPT, Gemini aur Claude ke supported HTTPS hosts, URL patterns aur base URLs centralized rakhta hai.
- Har provider ke input, Send aur busy-state selectors define karta hai.
- Existing conversation URL detection aur provider identification functions provide karta hai.

**`frontend/wxt.config.js`**

- WXT config React module aur Tailwind plugin setup karta hai.
- Manifest name, tagline, version, icons aur permissions set karta hai.
- `offscreen`, `storage` aur `alarms` permissions declare karta hai.
- `Alt+Shift+S` ko extension popup open shortcut banata hai.
- Assistant display config ko shared file se import karta hai.

**`frontend/package.json`**

- React, Lucide aur Tailwind runtime/UI dependencies rakhta hai.
- WXT scripts development, Chrome build, Firefox build aur ZIP packaging ke liye hain.
- `compile` script TypeScript no-emit check aur `postinstall` WXT prepare run karta hai.

**`frontend/tsconfig.json`**

- WXT ke generated TypeScript settings ko extend karta hai.
- React JSX syntax ko `react-jsx` mode mein set karta hai.
- JavaScript project ke saath WXT typing/build setup maintain karta hai.

**`frontend/README.md`**

- Default WXT + React starter text hai.
- Project-specific setup instructions same guide mein documented hain.

### Popup

**`frontend/entrypoints/popup/App.jsx`**

- Main extension popup React UI render karta hai.
- Wake mode toggle, manual microphone button, microphone selector aur status card provide karta hai.
- `chrome.runtime.sendMessage()` se background actions trigger karta hai.
- Status messages aur popup closure ke recording-session state ko manage karta hai.
- Shared assistant config se name, tagline aur version display karta hai.

**`frontend/entrypoints/popup/main.jsx`**

- `App.jsx` ko browser DOM ke `#root` element mein mount karta hai.
- ReactDOM aur `style.css` ko initialize karta hai.

**`frontend/entrypoints/popup/index.html`**

- Popup ka HTML shell aur root element deta hai.
- `main.jsx` ko module script ke through load karta hai.

**`frontend/entrypoints/popup/style.css`**

- Tailwind CSS ko import karta hai.
- Starter base font, body, button aur light/dark theme styles rakhta hai.
- Popup component ke WXT/Tailwind layout ko support karta hai.

**`frontend/entrypoints/popup/App.css`**

- Starter React template styles contain karta hai.
- Main `App.jsx` is file ko directly import nahi karta; popup default styling mostly Tailwind/style.css se aati hai.

### Main entrypoints

**`frontend/entrypoints/background.js`**

- Extension ka central message router aur action executor hai.
- Startup/install par saved wake session restore aur alarm expiry handle karta hai.
- Popup/offscreen sender identity aur valid internal URLs validate karta hai.
- Microphone preference, status, PTT, wake session aur Gemini voice commands route karta hai.
- Browser function call ko `browserService.js` actions mein execute karta hai.
- `sendAIPrompt` function call ko `aiPromptService.js` ke through supported AI website automation par route karta hai.

**`frontend/entrypoints/aiPrompt.content.js`**

- ChatGPT, Gemini aur Claude AI websites par injected content script hai.
- Page readiness ping aur `AI_PROMPT_EXECUTE` request receive karta hai.
- Existing draft, busy AI, page change aur attachment-like draft ke safety checks run karta hai.
- Dynamic prompt editor aur associated Send button detect karke prompt insert/send karta hai.

**`frontend/entrypoints/offscreen/main.js`**

- Real recording aur microphone stream ko manage karta hai.
- `MediaRecorder` se WebM/Opus audio chunks collect karta hai.
- Wake mode, silence detection, short-recording validation aur Gemini submission handle karta hai.
- Status ko background aur popup/content scripts tak publish karta hai.
- Microphone change failure par previous saved preference restore karne ki कोशिश karta hai.

**`frontend/entrypoints/permission/main.js`**

- `getUserMedia()` se microphone permission request karta hai.
- Permission milne ke baad stream ko turant stop karta hai.
- Permission success/denial ko button aur status text par dikhaata hai.

**`frontend/entrypoints/pushToTalk.content.js`**

- Google, YouTube, ChatGPT, GitHub, LeetCode, Gemini aur Claude pages par keyboard PTT inject karta hai.
- `Alt+Q` aur `F8` hold karne par recording start/stop karta hai.
- Shadow DOM mein fixed status indicator dikhata hai.
- Blur, pagehide aur tab visibility loss par active recording cancel karta hai.

**`frontend/entrypoints/content.js`**

- `https://example.com/*` ke liye basic WXT starter content script hai.
- Currently project ka actual PTT feature `pushToTalk.content.js` handle karta hai.

**`frontend/entrypoints/offscreen/index.html` aur `permission/index.html`**

- Offscreen document aur microphone permission page ke HTML shells hain.
- Permission page visible UI deta hai; offscreen page mainly hidden JavaScript entrypoint hai.

### Services

**`frontend/services/aiPromptService.js`**

- `auto`, `new` aur `current` conversation modes handle karta hai.
- Active tab mein AI website reuse karta hai ya required website ka new tab banaata hai.
- Existing `current` conversation ko exactly identify karta hai aur multiple matches par ambiguous execution rokta hai.
- Tab, content-script readiness aur final URL ko verify karke prompt execution command bhejta hai.

**`frontend/services/audioDeviceService.js`**

- Browser ke available audio input devices enumerate karta hai.
- Saved microphone ko storage se read/write karta hai.
- Saved preference missing ho to built-in/internal microphone ko identify karta hai.
- Echo cancellation, noise suppression aur auto gain ke saath selected mic stream open karta hai.

**`frontend/services/browserService.js`**

- Website URLs ko validate aur new active tab mein open karta hai.
- Google/YouTube search URLs banata aur open karta hai.
- Blank tab, close, refresh, back/forward aur previous/next tab actions implement karta hai.
- All tab actions Chrome `tabs` API se execute hoti hain.

**`frontend/services/domDetectorService.js`**

- Visible, editable aur enabled inputs ko filter karke dynamic DOM candidates detect karta hai.
- Provider-specific selectors, labels, composer structure, rich-text role aur nearby Send button se prompt input score karta hai.
- `rankPromptEditors()` aur `findPromptEditor()` highest-confidence unique editor select karte hain.
- Dynamic Send button ko editor ke nearby scope, aria labels, test IDs aur provider selectors se verify karta hai.
- AI busy state, recognizable attachment draft aur MutationObserver-based DOM waiting implement karta hai.
- `waitForDOM()` DOM changes par mutation observer, 60ms debounce aur fallback 400ms polling ke saath condition wait karta hai.

**`frontend/services/domInputService.js`**

- Input aur contenteditable editor ke liye reusable text read/write helpers deta hai.
- Native input/textarea ke liye framework-compatible value setter aur rich text editor ke liye `insertText` behaviour use karta hai.
- Existing draft milne, input changed hone ya text insertion verify na hone par safe error deta hai.

**`frontend/services/geminiService.js`**

- Recorded Base64 audio ko local backend `/api/command` par POST karta hai.
- 25-second timeout aur JSON response handling rakhta hai.
- Backend se `functionCall` return karake `background.js` ko deta hai.

**`frontend/services/offscreenService.js`**

- Offscreen document ki existence check aur creation handle karta hai.
- PTT/wake/microphone actions ko serialized queue mein relay karta hai.
- Document already exist ho to duplicate creation se bachata hai.
- Offscreen response ko standardized success/error mein return karta hai.

**`frontend/services/sessionService.js`**

- Wake mode ko 45-day expiry ke saath local storage mein save karta hai.
- Chrome alarm par expiry schedule aur onStartup/onInstalled par restore handle karta hai.
- Invalid/expired session ko clear aur offscreen wake mode disable karta hai.
- Session operations ko queue se serialize karta hai.

**`frontend/services/silenceDetection.js`**

- `AudioContext` aur `AnalyserNode` se microphone intensity read karta hai.
- RMS threshold se speech/silence identify karta hai.
- 1-second continuous silence par auto-submit aur 5-second no-speech par cancellation trigger karta hai.
- Detection cleanup par source/analyser disconnect aur AudioContext close karta hai.

**`frontend/services/statusService.js`**

- Phase ke according extension badge text/color/title set karta hai.
- Existing content scripts ko `SHREYA_STATUS` message broadcast karta hai.
- Supported phases: idle, standby, starting, recording, processing, done aur error.

**`frontend/services/wakeWordService.js`**

- Browser ke local Speech Recognition APIs ko use karta hai.
- Wake model availability aur optional download flow manage karta hai.
- Wake aliases ko normalize aur transcript mein search karta hai.
- Detection start/pause aur recognition restart handle karta hai.

### Hooks aur utilities

**`frontend/hooks/useAudioRecorder.js`**

- Reusable manual `MediaRecorder` React hook hai.
- Stream, recorder, timer, 10-second limit aur cleanup manage karta hai.
- Main popup currently is hook ko use nahi karta; offscreen implementation active recording flow hai.

**`frontend/hooks/useSpeechRecognition.js`**

- Reusable browser Speech Recognition hook hai.
- Transcript, listening state aur recognition errors expose karta hai.
- Main wake flow is hook ko use nahi karta; `wakeWordService.js` local wake detection handle karta hai.

**`frontend/utils/audioUtils.js`**

- Recorded `Blob` ko FileReader ke through Base64 string mein convert karta hai.
- Base64 data `geminiService.js` ke API body mein send hota hai.

### HTML/CSS/assets/config

**`frontend/public/`**

- 16, 32, 48, 96 aur 128 pixel extension icons rakhta hai.
- WXT manifest se icons ko load karta hai.

**`frontend/assets/react.svg`**

- WXT/React starter artwork hai.
- Main voice-assistant feature ke liye required asset nahi hai.

**`frontend/package-lock.json` aur `backend/package-lock.json`**

- Dependency versions aur lock graph ko exact rakhti hain.
- Clean install ke liye `npm ci` ke saath use hoti hain.

---

## 4. Feature-Wise Working

### Manual voice recording

- Popup ka microphone button `PTT_START` action background ko bhejata hai.
- Popup close hone par active session ko cancel karne ke liye port connection bhi open rehta hai.
- Background `relayPTT()` se offscreen document ensure/create karta hai.
- Offscreen selected microphone stream open karke `MediaRecorder` start karta hai.
- Stop par audio Blob banega, Base64 banega, background se backend ko bheja jayega.

### Keyboard shortcuts

- `Alt+Shift+S` WXT manifest command se extension popup open karta hai.
- Supported websites par `pushToTalk.content.js` `Alt+Q`/`F8` hold par PTT start karta hai.
- Key release par `PTT_STOP` aur blur/pagehide/visibility loss par `PTT_CANCEL` bhejta hai.
- `event.repeat` aur already-active session ko ignore karke duplicate recording rokti hai.

### Wake-word detection

- `Ultron` aur configured aliases ko `wakeWordService.js` normalize karta hai.
- Browser ki local Speech Recognition API `processLocally: true` ke saath English model use karti hai.
- Popup wake toggle pehle model availability/download prepare karta hai.
- Detector phrase milne par actual microphone recording start karta hai.
- Recognition no-speech/aborted/end states ko controlled restart ya error handling se manage karta hai.

### Automatic silence detection

- Wake-activated recording mein offscreen `startSilenceDetection()` start karta hai.
- `AnalyserNode` har 100ms par microphone RMS calculate karta hai.
- Speech ke baad 1-second continuous silence par recording auto-stop aur submit hota hai.
- Wake activation ke baad 5-second tak koi speech nahi mila to recording cancel hoti hai.

### Persistent hands-free session

- Enable hone par session service local storage mein 45-day expiry save karta hai.
- Chrome alarm expiry timestamp par schedule hota hai.
- Browser start, extension install/update par saved valid session restore hota hai.
- Alarm ya in-page expiry check hands-free mode disable karta hai.
- Microphone permission/model failure par saved session clear ho sakta hai.

### Microphone selection and prioritization

- Popup saved preference aur all audio-input devices load karta hai.
- Saved preference missing ho to built-in mic labels se laptop mic candidate identify hota hai.
- Selected mic ko `chrome.storage.local` mein save aur exact device ID se open kiya jata hai.
- Wake mode active ho to switching ke waqt wake mode temporarily off/re-enable ho sakta hai.
- Switch fail ho to previous ID aur expiry restore karne ki कोशिश hoti hai.

### Gemini audio processing

- Offscreen recording ko WebM/Opus Blob aur Base64 mein convert karta hai.
- Frontend local Express endpoint par audio aur MIME type POST karta hai.
- Backend audio ko Gemini ke `inlineData` part mein bhejta hai.
- Gemini system prompt aur function declarations ke through exactly ek function call choose karta hai.
- Frontend selected function ko extension's browser APIs se execute karta hai.

### Function calling

- Gemini ko `openWebsite`, `searchGoogle`, `searchYouTube`, `openNewTab`, tab navigation aur history functions milte hain.
- Backend response only function name aur arguments return karta hai.
- `executeAIFunction()` name ke against switch case run karta hai.
- Invalid query, URL ya unsupported function par readable error aata hai.

### Dynamic website navigation

- `openWebsite` complete HTTPS/HTTP URL ko new active tab mein open karta hai.
- Embedded username/password aur unsupported protocols reject hoti hain.
- Unknown/ambiguous website ke case mein Gemini `searchGoogle` par ja sakta hai.
- Sensitive login/banking URLs direct guess nahi ki jati; search fallback ka instruction hai.

### AI Prompt Automation

- User natural Hindi, English ya Hinglish mein ChatGPT, Gemini ya Claude ko prompt automation ke liye bol sakta hai.
- Gemini `sendAIPrompt` function choose karta hai aur provider, prompt, `submit` aur conversation mode arguments return karta hai.
- `auto` active AI tab reuse karta hai ya new AI conversation open karta hai.
- `new` naya chat open karta hai; `current` sirf single existing conversation ko continue karta hai.
- `submit: false` prompt ko type karke insert karta hai, jabki `submit: true` associated Send button par click karta hai.

**AI automation working flow**

1. Background `sendAIPrompt` call ko `aiPromptService.js` ko bhejata hai.
2. Service target tab select, tab ko active aur content script ko ready verify karta hai.
3. `aiPrompt.content.js` provider aur exact target URL verify karta hai.
4. DOM engine unique prompt editor aur final submit safety checks karta hai.
5. Reusable input service prompt type aur insertion verify karta hai.
6. Submit true ho to dynamic Send button milne ke baad exactly one click hota hai.
7. Editor clear hone se successful submission verify hoti hai; verify na ho to result uncertain status deta hai.

### Dynamic DOM Detection Engine

- Website-specific selectors ke saath generic visibility/editability checks combine kiye jaate hain.
- Navigation, sidebar aur dialog-like inputs ko candidates se exclude kiya jaata hai.
- Search, password, OTP, email aur username jaise unrelated fields ko reject kiya jaata hai.
- Prompt editor ko provider selector, prompt label, composer structure, textbox role aur nearby Send evidence se score milta hai.
- Minimum score aur ambiguity threshold laga kar wrong input pe guess karna roka jaata hai.

### Intelligent input ranking

- Known provider selector ko +65, prompt label ko +45 aur composer structure ko +35 weight deta hai.
- Rich-text/textarea, textbox role, editor width aur focused state bhi score improve karte hain.
- Nearby Send button evidence bhi candidate ko additional confidence deta hai.
- Highest score aur second candidate ke score-gap checks ke baad single editor select hota hai.

### Dynamic Send button detection

- Editor ke nearby form/composer scope mein Send button search hota hai.
- Semantic labels, `data-testid`, provider selectors aur visibility checks use hote hain.
- Stop, cancel, delete, attach, upload aur microphone jaise unrelated actions reject hote hain.
- Scope mein exactly one editor aur exactly one nearby enabled Send button required hota hai.
- Click se pehle editor, prompt text, busy state, URL aur button identity dobara verify hoti hai.

### MutationObserver-based waiting

- Prompt editor aur Send button ke availability ke liye `MutationObserver` DOM mutations observe karta hai.
- Multiple rapid mutations ko 60ms debounce se combine kiya jaata hai.
- 400ms fallback interval aur configurable timeout missed DOM changes ko handle karte hain.
- Element milte hi observer disconnect hota hai; timeout ya final error par waiting cleanly close hoti hai.

### Reusable DOM input service

- `writeText()` native inputs aur contenteditable editors ke liye common safe typing API provide karta hai.
- Input pehle focus aur existing text verify hota hai.
- Native input ke liye prototype setter aur `input` event, rich text ke liye selection/caret aur `insertText` use hota hai.
- 200ms framework-update wait ke baad inserted text dobara read aur normalize karke verify hota hai.

### Draft protection and safety checks

- Automation AI busy ho to edit ya submit nahi karta.
- Prompt editor mein existing text milne par existing draft ko overwrite nahi karta.
- Recognizable attachment drafts ko images, attachment containers aur remove/delete attachment labels se detect karta hai.
- Page URL, expected conversation, visible tab aur document visibility ko har important step par verify karta hai.
- User tab switch kare, conversation change ho ya editor replace ho to execution cancel ya connection error deta hai.
- Submit action exactly once hota hai; automatic retry nahi hota aur uncertain result ko verify karne ko kehta hai.

### Browser tab management

- `openNewTab` blank tab banata hai.
- `closeCurrentTab` active tab remove karta hai.
- `switchPreviousTab` last-accessed other tab aur `switchNextTab` right-side tab select karta hai.
- `refreshPage`, `goBack` aur `goForward` active tab par run hoti hain.

### Recording indicators

- Offscreen har phase ko `SHREYA_STATUS` se background ko bhejta hai.
- `statusService.js` extension badge text/color aur title update karta hai.
- Popup direct status message aur button color/animation dikhata hai.
- Supported website content script closed Shadow DOM mein top-right status pill dikhata hai.
- Done/error indicator 2.5 seconds baad hide hota hai.

### Centralized assistant configuration

- `ASSISTANT_CONFIG` se assistant name, display name, wake word, aliases, tagline aur versions aate hain.
- WXT manifest aur popup text same config use karte hain.
- Wake name aur UI name change karne ke liye `assistantConfig.mjs` primary file hai.

### End-to-End data flow

1. User popup, keyboard ya wake word se recording trigger karta hai.
2. Background message receive karke offscreen document ko relay karta hai.
3. Offscreen microphone stream aur `MediaRecorder` se WebM audio banata hai.
4. Audio Base64 mein convert hota aur frontend service backend API par POST hota hai.
5. Express validation ke baad audio/text Gemini service ko milta hai.
6. Gemini function call return karta hai.
7. Backend call ko extension ko bhejta hai.
8. Background browser function execute karke status return karta hai.
9. Popup aur content script ko status update milta hai.

---

## 5. Complete Architecture

```mermaid
flowchart TD
    User[User] --> Popup[React Popup]
    User --> Keyboard[Keyboard / PTT Content Script]
    User --> Wake[Wake Word]

    Popup -->|chrome.runtime messages| Background[Background Service Worker]
    Keyboard -->|PTT_START / STOP / CANCEL| Background
    Wake --> Offscreen[Offscreen Audio Document]

    Background -->|Ensure / relay| Offscreen
    Background --> Session[Session Service]
    Background --> MicPref[Microphone Preference Storage]
    Background --> Status[Status / Badge Service]

    Offscreen --> Mic[Selected Microphone]
    Offscreen --> Recorder[MediaRecorder WebM Opus]
    Offscreen --> WakeService[Local Wake Word Service]
    Offscreen --> Silence[Silence Detection]
    Offscreen -->|Base64 audio| FrontendGemini[Frontend Gemini Service]

    FrontendGemini -->|POST /api/command| Backend[Express Backend]
    Backend --> GeminiService[Gemini Service]
    GeminiService --> Gemini[Gemini API]
    Gemini -->|Function call| GeminiService
    GeminiService --> Backend
    Backend --> FrontendGemini
    FrontendGemini --> Background

    Background --> Browser[Chrome Tabs API]
    Browser --> OpenTabs[Open / Search / Close / Switch / Refresh]
    Browser --> CurrentPage[Current Tab / History]
    Background --> AIPrompt[AI Prompt Service]
    AIPrompt --> AITab[ChatGPT / Gemini / Claude Tab]
    AITab --> AIContent[AI Prompt Content Script]
    AIContent --> DOMDetector[Dynamic DOM Detector]
    DOMDetector --> DOMInput[Reusable DOM Input Service]
    DOMInput --> PromptEditor[Prompt Editor / Send Button]

    Status --> Popup
    Status --> Content[Supported-Website Content Script]
    Session --> ChromeStorage[chrome.storage.local]
    Session --> Alarm[Chrome Alarm]
```

---

## 6. Project Setup

### 1. Requirements

- Node.js aur npm install hona chahiye.
- Google Chrome browser.
- Gemini API access aur valid API key.
- Internet connection wake model setup ya Gemini requests ke liye.

### 2. Backend dependencies aur start

```powershell
cd backend
npm install
```

- `backend/.env` mein required environment variables configure karein.
- API key ko guide/documentation mein paste ya expose mat karein.
- Development mode:

```powershell
npm run dev
```

- Normal mode:

```powershell
npm start
```

- Backend health check browser mein local health route par verify kar sakte hain.

### 3. Frontend dependencies aur development

```powershell
cd frontend
npm install
npm run dev
```

- WXT development/build output generate karta hai.
- Popup, offscreen aur permission entrypoints local WXT build ke through package hote hain.

### 4. Extension build

```powershell
cd frontend
npm run build
```

- Chrome build output WXT ke `.output/chrome-mv3/` folder mein hota hai.
- TypeScript check:

```powershell
npm run compile
```

- ZIP package:

```powershell
npm run zip
```

### 5. Chrome mein load

1. Chrome mein `chrome://extensions` open karein.
2. **Developer mode** enable karein.
3. **Load unpacked** par click karein.
4. `frontend/.output/chrome-mv3/` folder select karein.
5. Extension pin karein aur popup open karein.
6. **Enable Microphone Permission** se microphone access grant karein.
7. Hands-free toggle ya popup microphone se command test karein.

### 6. Interview revision notes

- Project ka main pattern: **Popup/UI -> Background Worker -> Offscreen Audio -> Backend -> Gemini -> Function Call -> Chrome API**.
- Wake mode state local storage aur Chrome alarm ke through persist hoti hai.
- Microphone aur recording hardware code offscreen document mein chalta hai.
- Gemini final browser action decide karta hai; actual sensitive browser execution extension ke whitelist-style function switch mein hota hai.
- Dynamic navigation arbitrary URL aur search query support karti hai, lekin URL validation aur unsafe credentials reject hoti hain.
