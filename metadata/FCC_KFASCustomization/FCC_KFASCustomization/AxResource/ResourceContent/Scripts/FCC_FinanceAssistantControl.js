// Agent assistants: a movable, animated chat window in the D365 client that talks to an agent
// in Copilot Studio as the signed-in user. Every agent uses this script; what differs per agent
// is its profile. The Finance profile is below. Other agents add theirs to
// FCC_FinanceAssistant.profiles from their own script (see FCC_HrAssistantProfile.js).
//
// Each widget is added to document.body so that it stays while the user moves between pages.
// Agent replies are untrusted text: they are only ever written with textContent.
(function (window, document) {
    'use strict';

    var NS = window.FCC_FinanceAssistant = window.FCC_FinanceAssistant || {};
    if (NS.mount) {
        register();
        return;
    }
    // A profile script may run before or after this one.
    var profiles = NS.profiles = NS.profiles || {};

    var AGENT_HOST_SUFFIX = '.environment.api.powerplatform.com';
    var GUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    var TURN_TIMEOUT_MS = 120000;
    var DRAG_THRESHOLD_PX = 5;
    var LAUNCHER_GAP_PX = 12;
    // The smallest window the user can choose, and the height below which the picture shrinks.
    var MIN_PANEL_WIDTH_PX = 320;
    var MIN_PANEL_HEIGHT_PX = 420;
    var SHORT_PANEL_PX = 560;
    var FRAMES = {
        neutral: 'Neutral', open: 'EyesOpen', half: 'HalfBlink', full: 'FullBlink',
        left: 'HeadLeft', right: 'HeadRight', thinking: 'Thinking', laugh: 'Laugh'
    };

    // BEGIN GENERATED TEXT (scripts/build-assistant-text.py)
    var TEXT = {
        "languages": {
            "ar": "\u0627\u0644\u0639\u0631\u0628\u064a\u0629",
            "hi": "\u0939\u093f\u0928\u094d\u0926\u0940",
            "te": "\u0c24\u0c46\u0c32\u0c41\u0c17\u0c41",
            "ml": "\u0d2e\u0d32\u0d2f\u0d3e\u0d33\u0d02",
            "en": "English"
        },
        "ui": {
            "en": {
                "dragToMove": "{title} (drag to move)",
                "openAria": "Open {title}. Use the arrow keys to move this button.",
                "resizeTip": "Drag to resize (double-click for the standard size)",
                "resizeAria": "Resize the window. Use the arrow keys; left and up make it larger.",
                "moveAria": "Drag or use the arrow keys to move the window",
                "newChat": "New chat",
                "close": "Close",
                "language": "Language",
                "chooseLanguage": "Choose your language",
                "yourQuestion": "Your question",
                "send": "Send",
                "speak": "Speak",
                "stop": "Stop",
                "dictationLanguage": "Dictation language",
                "listening": "Listening. Your browser's speech service processes the audio. Check the text, then select Send.",
                "ready": "Ready",
                "connecting": "Connecting\u2026",
                "thinking": "Thinking\u2026",
                "signInNeeded": "Sign-in needed",
                "notConnected": "Not connected",
                "signInPrompt": "Sign in with your D365 account ({name}) to start.",
                "signIn": "Sign in",
                "tryAgain": "Try again",
                "working": "The assistant is working",
                "errAccount": "That is a different account. Sign in as {name}, the account you use for D365.",
                "errLoad": "The assistant files could not be loaded. Close this window and open it again.",
                "errTimeout": "The agent did not answer in time. A new chat has been started; please ask again.",
                "errRefused": "Access was refused. Ask your administrator to share the {agent} with you.",
                "errPopup": "The browser blocked the sign-in window. Allow pop-ups for this site and try again.",
                "errCancelled": "Sign-in was cancelled.",
                "errGeneric": "Something went wrong and the request was not completed. Please try again.",
                "noReply": "The agent sent no reply. Please rephrase and try again.",
                "dictStopped": "Dictation stopped. Please try again.",
                "dictNotAllowed": "The microphone is blocked. Allow it for this site in the browser, then try again.",
                "dictServiceNotAllowed": "The browser does not allow dictation here. Check its speech and microphone settings.",
                "dictNoMic": "No microphone was found.",
                "dictNetwork": "The browser could not reach its speech service.",
                "dictLanguage": "This browser cannot take dictation in that language.",
                "dictNoSpeech": "No speech was heard.",
                "download": "Download {name}",
                "fileDamaged": "{name} is damaged and cannot be saved",
                "fileNoDownload": "The agent sent a file ({name}) that cannot be downloaded here. Open the {agent} in Teams to get it.",
                "linkBroken": "{text} (this file link does not work here)",
                "cardUnsupported": "Part of this reply needs a form, sign-in, or connection that cannot be completed here. Open the {agent} in Copilot Studio or Teams to complete it, then ask again. (Item type: {type})",
                "typeUnknown": "unknown",
                "openLink": "Open"
            },
            "ar": {
                "dragToMove": "{title} (\u0627\u0633\u062d\u0628 \u0644\u0644\u062a\u062d\u0631\u064a\u0643)",
                "openAria": "\u0627\u0641\u062a\u062d {title}. \u0627\u0633\u062a\u062e\u062f\u0645 \u0645\u0641\u0627\u062a\u064a\u062d \u0627\u0644\u0623\u0633\u0647\u0645 \u0644\u062a\u062d\u0631\u064a\u0643 \u0647\u0630\u0627 \u0627\u0644\u0632\u0631.",
                "resizeTip": "\u0627\u0633\u062d\u0628 \u0644\u062a\u063a\u064a\u064a\u0631 \u0627\u0644\u062d\u062c\u0645 (\u0627\u0646\u0642\u0631 \u0645\u0631\u062a\u064a\u0646 \u0644\u0644\u062d\u062c\u0645 \u0627\u0644\u0642\u064a\u0627\u0633\u064a)",
                "resizeAria": "\u063a\u064a\u0651\u0631 \u062d\u062c\u0645 \u0627\u0644\u0646\u0627\u0641\u0630\u0629. \u0627\u0633\u062a\u062e\u062f\u0645 \u0645\u0641\u0627\u062a\u064a\u062d \u0627\u0644\u0623\u0633\u0647\u0645\u061b \u0627\u0644\u064a\u0633\u0627\u0631 \u0648\u0627\u0644\u0623\u0639\u0644\u0649 \u064a\u0643\u0628\u0651\u0631\u0627\u0646\u0647\u0627.",
                "moveAria": "\u0627\u0633\u062d\u0628 \u0623\u0648 \u0627\u0633\u062a\u062e\u062f\u0645 \u0645\u0641\u0627\u062a\u064a\u062d \u0627\u0644\u0623\u0633\u0647\u0645 \u0644\u062a\u062d\u0631\u064a\u0643 \u0627\u0644\u0646\u0627\u0641\u0630\u0629",
                "newChat": "\u0645\u062d\u0627\u062f\u062b\u0629 \u062c\u062f\u064a\u062f\u0629",
                "close": "\u0625\u063a\u0644\u0627\u0642",
                "language": "\u0627\u0644\u0644\u063a\u0629",
                "chooseLanguage": "\u0627\u062e\u062a\u0631 \u0644\u063a\u062a\u0643",
                "yourQuestion": "\u0633\u0624\u0627\u0644\u0643",
                "send": "\u0625\u0631\u0633\u0627\u0644",
                "speak": "\u062a\u062d\u062f\u0651\u062b",
                "stop": "\u0625\u064a\u0642\u0627\u0641",
                "dictationLanguage": "\u0644\u063a\u0629 \u0627\u0644\u0625\u0645\u0644\u0627\u0621 \u0627\u0644\u0635\u0648\u062a\u064a",
                "listening": "\u062c\u0627\u0631\u064d \u0627\u0644\u0627\u0633\u062a\u0645\u0627\u0639. \u062e\u062f\u0645\u0629 \u0627\u0644\u0643\u0644\u0627\u0645 \u0641\u064a \u0645\u062a\u0635\u0641\u062d\u0643 \u062a\u0639\u0627\u0644\u062c \u0627\u0644\u0635\u0648\u062a. \u0631\u0627\u062c\u0639 \u0627\u0644\u0646\u0635 \u062b\u0645 \u0627\u062e\u062a\u0631 \u0625\u0631\u0633\u0627\u0644.",
                "ready": "\u062c\u0627\u0647\u0632",
                "connecting": "\u062c\u0627\u0631\u064d \u0627\u0644\u0627\u062a\u0635\u0627\u0644\u2026",
                "thinking": "\u062c\u0627\u0631\u064d \u0627\u0644\u062a\u0641\u0643\u064a\u0631\u2026",
                "signInNeeded": "\u064a\u0644\u0632\u0645 \u062a\u0633\u062c\u064a\u0644 \u0627\u0644\u062f\u062e\u0648\u0644",
                "notConnected": "\u063a\u064a\u0631 \u0645\u062a\u0635\u0644",
                "signInPrompt": "\u0633\u062c\u0651\u0644 \u0627\u0644\u062f\u062e\u0648\u0644 \u0628\u062d\u0633\u0627\u0628 D365 \u0627\u0644\u062e\u0627\u0635 \u0628\u0643 ({name}) \u0644\u0644\u0628\u062f\u0621.",
                "signIn": "\u062a\u0633\u062c\u064a\u0644 \u0627\u0644\u062f\u062e\u0648\u0644",
                "tryAgain": "\u062d\u0627\u0648\u0644 \u0645\u0631\u0629 \u0623\u062e\u0631\u0649",
                "working": "\u0627\u0644\u0645\u0633\u0627\u0639\u062f \u064a\u0639\u0645\u0644 \u0639\u0644\u0649 \u0637\u0644\u0628\u0643",
                "errAccount": "\u0647\u0630\u0627 \u062d\u0633\u0627\u0628 \u0645\u062e\u062a\u0644\u0641. \u0633\u062c\u0651\u0644 \u0627\u0644\u062f\u062e\u0648\u0644 \u0628\u0627\u0644\u062d\u0633\u0627\u0628 {name}\u060c \u0648\u0647\u0648 \u0627\u0644\u062d\u0633\u0627\u0628 \u0627\u0644\u0630\u064a \u062a\u0633\u062a\u062e\u062f\u0645\u0647 \u0641\u064a D365.",
                "errLoad": "\u062a\u0639\u0630\u0651\u0631 \u062a\u062d\u0645\u064a\u0644 \u0645\u0644\u0641\u0627\u062a \u0627\u0644\u0645\u0633\u0627\u0639\u062f. \u0623\u063a\u0644\u0642 \u0647\u0630\u0647 \u0627\u0644\u0646\u0627\u0641\u0630\u0629 \u062b\u0645 \u0627\u0641\u062a\u062d\u0647\u0627 \u0645\u0646 \u062c\u062f\u064a\u062f.",
                "errTimeout": "\u0644\u0645 \u064a\u0631\u062f \u0627\u0644\u0648\u0643\u064a\u0644 \u0641\u064a \u0627\u0644\u0648\u0642\u062a \u0627\u0644\u0645\u0646\u0627\u0633\u0628. \u0628\u062f\u0623\u062a \u0645\u062d\u0627\u062f\u062b\u0629 \u062c\u062f\u064a\u062f\u0629\u061b \u064a\u0631\u062c\u0649 \u0637\u0631\u062d \u0633\u0624\u0627\u0644\u0643 \u0645\u0631\u0629 \u0623\u062e\u0631\u0649.",
                "errRefused": "\u062a\u0645 \u0631\u0641\u0636 \u0627\u0644\u0648\u0635\u0648\u0644. \u0627\u0637\u0644\u0628 \u0645\u0646 \u0627\u0644\u0645\u0633\u0624\u0648\u0644 \u0645\u0634\u0627\u0631\u0643\u0629 {agent} \u0645\u0639\u0643.",
                "errPopup": "\u0645\u0646\u0639 \u0627\u0644\u0645\u062a\u0635\u0641\u062d \u0646\u0627\u0641\u0630\u0629 \u062a\u0633\u062c\u064a\u0644 \u0627\u0644\u062f\u062e\u0648\u0644. \u0627\u0633\u0645\u062d \u0628\u0627\u0644\u0646\u0648\u0627\u0641\u0630 \u0627\u0644\u0645\u0646\u0628\u062b\u0642\u0629 \u0644\u0647\u0630\u0627 \u0627\u0644\u0645\u0648\u0642\u0639 \u062b\u0645 \u062d\u0627\u0648\u0644 \u0645\u0631\u0629 \u0623\u062e\u0631\u0649.",
                "errCancelled": "\u062a\u0645 \u0625\u0644\u063a\u0627\u0621 \u062a\u0633\u062c\u064a\u0644 \u0627\u0644\u062f\u062e\u0648\u0644.",
                "errGeneric": "\u062d\u062f\u062b \u062e\u0637\u0623 \u0648\u0644\u0645 \u064a\u0643\u062a\u0645\u0644 \u0627\u0644\u0637\u0644\u0628. \u064a\u0631\u062c\u0649 \u0627\u0644\u0645\u062d\u0627\u0648\u0644\u0629 \u0645\u0631\u0629 \u0623\u062e\u0631\u0649.",
                "noReply": "\u0644\u0645 \u064a\u0631\u0633\u0644 \u0627\u0644\u0648\u0643\u064a\u0644 \u0631\u062f\u064b\u0627. \u064a\u0631\u062c\u0649 \u0625\u0639\u0627\u062f\u0629 \u0635\u064a\u0627\u063a\u0629 \u0627\u0644\u0633\u0624\u0627\u0644 \u0648\u0627\u0644\u0645\u062d\u0627\u0648\u0644\u0629 \u0645\u0631\u0629 \u0623\u062e\u0631\u0649.",
                "dictStopped": "\u062a\u0648\u0642\u0641 \u0627\u0644\u0625\u0645\u0644\u0627\u0621 \u0627\u0644\u0635\u0648\u062a\u064a. \u064a\u0631\u062c\u0649 \u0627\u0644\u0645\u062d\u0627\u0648\u0644\u0629 \u0645\u0631\u0629 \u0623\u062e\u0631\u0649.",
                "dictNotAllowed": "\u0627\u0644\u0645\u064a\u0643\u0631\u0648\u0641\u0648\u0646 \u0645\u062d\u0638\u0648\u0631. \u0627\u0633\u0645\u062d \u0628\u0647 \u0644\u0647\u0630\u0627 \u0627\u0644\u0645\u0648\u0642\u0639 \u0641\u064a \u0627\u0644\u0645\u062a\u0635\u0641\u062d \u062b\u0645 \u062d\u0627\u0648\u0644 \u0645\u0631\u0629 \u0623\u062e\u0631\u0649.",
                "dictServiceNotAllowed": "\u0644\u0627 \u064a\u0633\u0645\u062d \u0627\u0644\u0645\u062a\u0635\u0641\u062d \u0628\u0627\u0644\u0625\u0645\u0644\u0627\u0621 \u0627\u0644\u0635\u0648\u062a\u064a \u0647\u0646\u0627. \u062a\u062d\u0642\u0642 \u0645\u0646 \u0625\u0639\u062f\u0627\u062f\u0627\u062a \u0627\u0644\u0643\u0644\u0627\u0645 \u0648\u0627\u0644\u0645\u064a\u0643\u0631\u0648\u0641\u0648\u0646 \u0641\u064a\u0647.",
                "dictNoMic": "\u0644\u0645 \u064a\u062a\u0645 \u0627\u0644\u0639\u062b\u0648\u0631 \u0639\u0644\u0649 \u0645\u064a\u0643\u0631\u0648\u0641\u0648\u0646.",
                "dictNetwork": "\u062a\u0639\u0630\u0651\u0631 \u0639\u0644\u0649 \u0627\u0644\u0645\u062a\u0635\u0641\u062d \u0627\u0644\u0648\u0635\u0648\u0644 \u0625\u0644\u0649 \u062e\u062f\u0645\u0629 \u0627\u0644\u0643\u0644\u0627\u0645.",
                "dictLanguage": "\u0644\u0627 \u064a\u062f\u0639\u0645 \u0647\u0630\u0627 \u0627\u0644\u0645\u062a\u0635\u0641\u062d \u0627\u0644\u0625\u0645\u0644\u0627\u0621 \u0627\u0644\u0635\u0648\u062a\u064a \u0628\u0647\u0630\u0647 \u0627\u0644\u0644\u063a\u0629.",
                "dictNoSpeech": "\u0644\u0645 \u064a\u062a\u0645 \u0633\u0645\u0627\u0639 \u0623\u064a \u0643\u0644\u0627\u0645.",
                "download": "\u062a\u0646\u0632\u064a\u0644 {name}",
                "fileDamaged": "\u0627\u0644\u0645\u0644\u0641 {name} \u062a\u0627\u0644\u0641 \u0648\u0644\u0627 \u064a\u0645\u0643\u0646 \u062d\u0641\u0638\u0647",
                "fileNoDownload": "\u0623\u0631\u0633\u0644 \u0627\u0644\u0648\u0643\u064a\u0644 \u0645\u0644\u0641\u064b\u0627 ({name}) \u0644\u0627 \u064a\u0645\u0643\u0646 \u062a\u0646\u0632\u064a\u0644\u0647 \u0647\u0646\u0627. \u0627\u0641\u062a\u062d {agent} \u0641\u064a Teams \u0644\u0644\u062d\u0635\u0648\u0644 \u0639\u0644\u064a\u0647.",
                "linkBroken": "{text} (\u0631\u0627\u0628\u0637 \u0627\u0644\u0645\u0644\u0641 \u0647\u0630\u0627 \u0644\u0627 \u064a\u0639\u0645\u0644 \u0647\u0646\u0627)",
                "cardUnsupported": "\u062c\u0632\u0621 \u0645\u0646 \u0647\u0630\u0627 \u0627\u0644\u0631\u062f \u064a\u062d\u062a\u0627\u062c \u0625\u0644\u0649 \u0646\u0645\u0648\u0630\u062c \u0623\u0648 \u062a\u0633\u062c\u064a\u0644 \u062f\u062e\u0648\u0644 \u0623\u0648 \u0627\u062a\u0635\u0627\u0644 \u0644\u0627 \u064a\u0645\u0643\u0646 \u0625\u0643\u0645\u0627\u0644\u0647 \u0647\u0646\u0627. \u0627\u0641\u062a\u062d {agent} \u0641\u064a Copilot Studio \u0623\u0648 Teams \u0644\u0625\u0643\u0645\u0627\u0644\u0647\u060c \u062b\u0645 \u0627\u0633\u0623\u0644 \u0645\u0631\u0629 \u0623\u062e\u0631\u0649. (\u0646\u0648\u0639 \u0627\u0644\u0639\u0646\u0635\u0631: {type})",
                "typeUnknown": "\u063a\u064a\u0631 \u0645\u0639\u0631\u0648\u0641",
                "openLink": "\u0641\u062a\u062d"
            },
            "hi": {
                "dragToMove": "{title} (\u0916\u093f\u0938\u0915\u093e\u0928\u0947 \u0915\u0947 \u0932\u093f\u090f \u0916\u0940\u0902\u091a\u0947\u0902)",
                "openAria": "{title} \u0916\u094b\u0932\u0947\u0902\u0964 \u0907\u0938 \u092c\u091f\u0928 \u0915\u094b \u0916\u093f\u0938\u0915\u093e\u0928\u0947 \u0915\u0947 \u0932\u093f\u090f \u0924\u0940\u0930 \u0915\u0941\u0902\u091c\u093f\u092f\u093e\u0901 \u0907\u0938\u094d\u0924\u0947\u092e\u093e\u0932 \u0915\u0930\u0947\u0902\u0964",
                "resizeTip": "\u0906\u0915\u093e\u0930 \u092c\u0926\u0932\u0928\u0947 \u0915\u0947 \u0932\u093f\u090f \u0916\u0940\u0902\u091a\u0947\u0902 (\u0938\u093e\u092e\u093e\u0928\u094d\u092f \u0906\u0915\u093e\u0930 \u0915\u0947 \u0932\u093f\u090f \u0921\u092c\u0932-\u0915\u094d\u0932\u093f\u0915 \u0915\u0930\u0947\u0902)",
                "resizeAria": "\u0935\u093f\u0902\u0921\u094b \u0915\u093e \u0906\u0915\u093e\u0930 \u092c\u0926\u0932\u0947\u0902\u0964 \u0924\u0940\u0930 \u0915\u0941\u0902\u091c\u093f\u092f\u093e\u0901 \u0907\u0938\u094d\u0924\u0947\u092e\u093e\u0932 \u0915\u0930\u0947\u0902; \u092c\u093e\u090f\u0901 \u0914\u0930 \u090a\u092a\u0930 \u0938\u0947 \u092f\u0939 \u092c\u0921\u093c\u0940 \u0939\u094b\u0924\u0940 \u0939\u0948\u0964",
                "moveAria": "\u0935\u093f\u0902\u0921\u094b \u0916\u093f\u0938\u0915\u093e\u0928\u0947 \u0915\u0947 \u0932\u093f\u090f \u0916\u0940\u0902\u091a\u0947\u0902 \u092f\u093e \u0924\u0940\u0930 \u0915\u0941\u0902\u091c\u093f\u092f\u093e\u0901 \u0907\u0938\u094d\u0924\u0947\u092e\u093e\u0932 \u0915\u0930\u0947\u0902",
                "newChat": "\u0928\u0908 \u091a\u0948\u091f",
                "close": "\u092c\u0902\u0926 \u0915\u0930\u0947\u0902",
                "language": "\u092d\u093e\u0937\u093e",
                "chooseLanguage": "\u0905\u092a\u0928\u0940 \u092d\u093e\u0937\u093e \u091a\u0941\u0928\u0947\u0902",
                "yourQuestion": "\u0906\u092a\u0915\u093e \u092a\u094d\u0930\u0936\u094d\u0928",
                "send": "\u092d\u0947\u091c\u0947\u0902",
                "speak": "\u092c\u094b\u0932\u0947\u0902",
                "stop": "\u0930\u094b\u0915\u0947\u0902",
                "dictationLanguage": "\u092c\u094b\u0932\u0915\u0930 \u0932\u093f\u0916\u0928\u0947 \u0915\u0940 \u092d\u093e\u0937\u093e",
                "listening": "\u0938\u0941\u0928 \u0930\u0939\u093e \u0939\u0948\u0964 \u0906\u092a\u0915\u0947 \u092c\u094d\u0930\u093e\u0909\u091c\u093c\u0930 \u0915\u0940 \u0938\u094d\u092a\u0940\u091a \u0938\u0947\u0935\u093e \u0911\u0921\u093f\u092f\u094b \u0915\u094b \u092a\u094d\u0930\u094b\u0938\u0947\u0938 \u0915\u0930\u0924\u0940 \u0939\u0948\u0964 \u091f\u0947\u0915\u094d\u0938\u094d\u091f \u091c\u093e\u0901\u091a\u0947\u0902, \u092b\u093f\u0930 \u092d\u0947\u091c\u0947\u0902 \u091a\u0941\u0928\u0947\u0902\u0964",
                "ready": "\u0924\u0948\u092f\u093e\u0930",
                "connecting": "\u0915\u0928\u0947\u0915\u094d\u091f \u0939\u094b \u0930\u0939\u093e \u0939\u0948\u2026",
                "thinking": "\u0938\u094b\u091a \u0930\u0939\u093e \u0939\u0948\u2026",
                "signInNeeded": "\u0938\u093e\u0907\u0928-\u0907\u0928 \u0906\u0935\u0936\u094d\u092f\u0915 \u0939\u0948",
                "notConnected": "\u0915\u0928\u0947\u0915\u094d\u091f \u0928\u0939\u0940\u0902 \u0939\u0948",
                "signInPrompt": "\u0936\u0941\u0930\u0942 \u0915\u0930\u0928\u0947 \u0915\u0947 \u0932\u093f\u090f \u0905\u092a\u0928\u0947 D365 \u0916\u093e\u0924\u0947 ({name}) \u0938\u0947 \u0938\u093e\u0907\u0928 \u0907\u0928 \u0915\u0930\u0947\u0902\u0964",
                "signIn": "\u0938\u093e\u0907\u0928 \u0907\u0928 \u0915\u0930\u0947\u0902",
                "tryAgain": "\u092b\u093f\u0930 \u0915\u094b\u0936\u093f\u0936 \u0915\u0930\u0947\u0902",
                "working": "\u0938\u0939\u093e\u092f\u0915 \u0915\u093e\u092e \u0915\u0930 \u0930\u0939\u093e \u0939\u0948",
                "errAccount": "\u092f\u0939 \u0926\u0942\u0938\u0930\u093e \u0916\u093e\u0924\u093e \u0939\u0948\u0964 {name} \u0938\u0947 \u0938\u093e\u0907\u0928 \u0907\u0928 \u0915\u0930\u0947\u0902, \u091c\u094b \u0906\u092a\u0915\u093e D365 \u0935\u093e\u0932\u093e \u0916\u093e\u0924\u093e \u0939\u0948\u0964",
                "errLoad": "\u0938\u0939\u093e\u092f\u0915 \u0915\u0940 \u092b\u093c\u093e\u0907\u0932\u0947\u0902 \u0932\u094b\u0921 \u0928\u0939\u0940\u0902 \u0939\u094b \u0938\u0915\u0940\u0902\u0964 \u092f\u0939 \u0935\u093f\u0902\u0921\u094b \u092c\u0902\u0926 \u0915\u0930\u0915\u0947 \u092b\u093f\u0930 \u0938\u0947 \u0916\u094b\u0932\u0947\u0902\u0964",
                "errTimeout": "\u090f\u091c\u0947\u0902\u091f \u0928\u0947 \u0938\u092e\u092f \u092a\u0930 \u091c\u0935\u093e\u092c \u0928\u0939\u0940\u0902 \u0926\u093f\u092f\u093e\u0964 \u0928\u0908 \u091a\u0948\u091f \u0936\u0941\u0930\u0942 \u0915\u0930 \u0926\u0940 \u0917\u0908 \u0939\u0948; \u0915\u0943\u092a\u092f\u093e \u092b\u093f\u0930 \u0938\u0947 \u092a\u0942\u091b\u0947\u0902\u0964",
                "errRefused": "\u090f\u0915\u094d\u0938\u0947\u0938 \u0905\u0938\u094d\u0935\u0940\u0915\u093e\u0930 \u0915\u093f\u092f\u093e \u0917\u092f\u093e\u0964 \u0905\u092a\u0928\u0947 \u090f\u0921\u092e\u093f\u0928\u093f\u0938\u094d\u091f\u094d\u0930\u0947\u091f\u0930 \u0938\u0947 \u0915\u0939\u0947\u0902 \u0915\u093f {agent} \u0906\u092a\u0915\u0947 \u0938\u093e\u0925 \u0938\u093e\u091d\u093e \u0915\u0930\u0947\u0902\u0964",
                "errPopup": "\u092c\u094d\u0930\u093e\u0909\u091c\u093c\u0930 \u0928\u0947 \u0938\u093e\u0907\u0928-\u0907\u0928 \u0935\u093f\u0902\u0921\u094b \u0930\u094b\u0915 \u0926\u0940\u0964 \u0907\u0938 \u0938\u093e\u0907\u091f \u0915\u0947 \u0932\u093f\u090f \u092a\u0949\u092a-\u0905\u092a \u0915\u0940 \u0905\u0928\u0941\u092e\u0924\u093f \u0926\u0947\u0902 \u0914\u0930 \u092b\u093f\u0930 \u0915\u094b\u0936\u093f\u0936 \u0915\u0930\u0947\u0902\u0964",
                "errCancelled": "\u0938\u093e\u0907\u0928-\u0907\u0928 \u0930\u0926\u094d\u0926 \u0915\u093f\u092f\u093e \u0917\u092f\u093e\u0964",
                "errGeneric": "\u0915\u0941\u091b \u0917\u0932\u0924 \u0939\u094b \u0917\u092f\u093e \u0914\u0930 \u0905\u0928\u0941\u0930\u094b\u0927 \u092a\u0942\u0930\u093e \u0928\u0939\u0940\u0902 \u0939\u0941\u0906\u0964 \u0915\u0943\u092a\u092f\u093e \u092b\u093f\u0930 \u0915\u094b\u0936\u093f\u0936 \u0915\u0930\u0947\u0902\u0964",
                "noReply": "\u090f\u091c\u0947\u0902\u091f \u0928\u0947 \u0915\u094b\u0908 \u091c\u0935\u093e\u092c \u0928\u0939\u0940\u0902 \u092d\u0947\u091c\u093e\u0964 \u0915\u0943\u092a\u092f\u093e \u092a\u094d\u0930\u0936\u094d\u0928 \u0926\u0942\u0938\u0930\u0947 \u0936\u092c\u094d\u0926\u094b\u0902 \u092e\u0947\u0902 \u092a\u0942\u091b\u0947\u0902 \u0914\u0930 \u092b\u093f\u0930 \u0915\u094b\u0936\u093f\u0936 \u0915\u0930\u0947\u0902\u0964",
                "dictStopped": "\u092c\u094b\u0932\u0915\u0930 \u0932\u093f\u0916\u0928\u093e \u0930\u0941\u0915 \u0917\u092f\u093e\u0964 \u0915\u0943\u092a\u092f\u093e \u092b\u093f\u0930 \u0915\u094b\u0936\u093f\u0936 \u0915\u0930\u0947\u0902\u0964",
                "dictNotAllowed": "\u092e\u093e\u0907\u0915\u094d\u0930\u094b\u092b\u093c\u094b\u0928 \u0905\u0935\u0930\u0941\u0926\u094d\u0927 \u0939\u0948\u0964 \u092c\u094d\u0930\u093e\u0909\u091c\u093c\u0930 \u092e\u0947\u0902 \u0907\u0938 \u0938\u093e\u0907\u091f \u0915\u0947 \u0932\u093f\u090f \u0909\u0938\u0947 \u0905\u0928\u0941\u092e\u0924\u093f \u0926\u0947\u0902, \u092b\u093f\u0930 \u0915\u094b\u0936\u093f\u0936 \u0915\u0930\u0947\u0902\u0964",
                "dictServiceNotAllowed": "\u092c\u094d\u0930\u093e\u0909\u091c\u093c\u0930 \u092f\u0939\u093e\u0901 \u092c\u094b\u0932\u0915\u0930 \u0932\u093f\u0916\u0928\u0947 \u0915\u0940 \u0905\u0928\u0941\u092e\u0924\u093f \u0928\u0939\u0940\u0902 \u0926\u0947\u0924\u093e\u0964 \u0909\u0938\u0915\u0940 \u0938\u094d\u092a\u0940\u091a \u0914\u0930 \u092e\u093e\u0907\u0915\u094d\u0930\u094b\u092b\u093c\u094b\u0928 \u0938\u0947\u091f\u093f\u0902\u0917 \u091c\u093e\u0901\u091a\u0947\u0902\u0964",
                "dictNoMic": "\u0915\u094b\u0908 \u092e\u093e\u0907\u0915\u094d\u0930\u094b\u092b\u093c\u094b\u0928 \u0928\u0939\u0940\u0902 \u092e\u093f\u0932\u093e\u0964",
                "dictNetwork": "\u092c\u094d\u0930\u093e\u0909\u091c\u093c\u0930 \u0905\u092a\u0928\u0940 \u0938\u094d\u092a\u0940\u091a \u0938\u0947\u0935\u093e \u0924\u0915 \u0928\u0939\u0940\u0902 \u092a\u0939\u0941\u0901\u091a \u0938\u0915\u093e\u0964",
                "dictLanguage": "\u092f\u0939 \u092c\u094d\u0930\u093e\u0909\u091c\u093c\u0930 \u0907\u0938 \u092d\u093e\u0937\u093e \u092e\u0947\u0902 \u092c\u094b\u0932\u0915\u0930 \u0932\u093f\u0916\u0928\u0947 \u0915\u0940 \u0938\u0941\u0935\u093f\u0927\u093e \u0928\u0939\u0940\u0902 \u0926\u0947\u0924\u093e\u0964",
                "dictNoSpeech": "\u0915\u094b\u0908 \u0906\u0935\u093e\u091c\u093c \u0928\u0939\u0940\u0902 \u0938\u0941\u0928\u093e\u0908 \u0926\u0940\u0964",
                "download": "{name} \u0921\u093e\u0909\u0928\u0932\u094b\u0921 \u0915\u0930\u0947\u0902",
                "fileDamaged": "{name} \u0916\u0930\u093e\u092c \u0939\u0948 \u0914\u0930 \u0938\u0939\u0947\u091c\u0940 \u0928\u0939\u0940\u0902 \u091c\u093e \u0938\u0915\u0924\u0940",
                "fileNoDownload": "\u090f\u091c\u0947\u0902\u091f \u0928\u0947 \u090f\u0915 \u092b\u093c\u093e\u0907\u0932 ({name}) \u092d\u0947\u091c\u0940 \u091c\u094b \u092f\u0939\u093e\u0901 \u0921\u093e\u0909\u0928\u0932\u094b\u0921 \u0928\u0939\u0940\u0902 \u0939\u094b \u0938\u0915\u0924\u0940\u0964 \u0909\u0938\u0947 \u092a\u093e\u0928\u0947 \u0915\u0947 \u0932\u093f\u090f Teams \u092e\u0947\u0902 {agent} \u0916\u094b\u0932\u0947\u0902\u0964",
                "linkBroken": "{text} (\u092f\u0939 \u092b\u093c\u093e\u0907\u0932 \u0932\u093f\u0902\u0915 \u092f\u0939\u093e\u0901 \u0915\u093e\u092e \u0928\u0939\u0940\u0902 \u0915\u0930\u0924\u093e)",
                "cardUnsupported": "\u0907\u0938 \u091c\u0935\u093e\u092c \u0915\u0947 \u090f\u0915 \u0939\u093f\u0938\u094d\u0938\u0947 \u0915\u0947 \u0932\u093f\u090f \u092b\u093c\u0949\u0930\u094d\u092e, \u0938\u093e\u0907\u0928-\u0907\u0928 \u092f\u093e \u0915\u0928\u0947\u0915\u094d\u0936\u0928 \u091a\u093e\u0939\u093f\u090f \u091c\u094b \u092f\u0939\u093e\u0901 \u092a\u0942\u0930\u093e \u0928\u0939\u0940\u0902 \u0939\u094b \u0938\u0915\u0924\u093e\u0964 \u0909\u0938\u0947 \u092a\u0942\u0930\u093e \u0915\u0930\u0928\u0947 \u0915\u0947 \u0932\u093f\u090f Copilot Studio \u092f\u093e Teams \u092e\u0947\u0902 {agent} \u0916\u094b\u0932\u0947\u0902, \u092b\u093f\u0930 \u0926\u094b\u092c\u093e\u0930\u093e \u092a\u0942\u091b\u0947\u0902\u0964 (\u0906\u0907\u091f\u092e \u0915\u093e \u092a\u094d\u0930\u0915\u093e\u0930: {type})",
                "typeUnknown": "\u0905\u091c\u094d\u091e\u093e\u0924",
                "openLink": "\u0916\u094b\u0932\u0947\u0902"
            },
            "te": {
                "dragToMove": "{title} (\u0c15\u0c26\u0c3f\u0c32\u0c3f\u0c02\u0c1a\u0c21\u0c3e\u0c28\u0c3f\u0c15\u0c3f \u0c32\u0c3e\u0c17\u0c02\u0c21\u0c3f)",
                "openAria": "{title} \u0c24\u0c46\u0c30\u0c35\u0c02\u0c21\u0c3f. \u0c08 \u0c2c\u0c1f\u0c28\u0c4d\u200c\u0c28\u0c41 \u0c15\u0c26\u0c3f\u0c32\u0c3f\u0c02\u0c1a\u0c21\u0c3e\u0c28\u0c3f\u0c15\u0c3f \u0c2c\u0c3e\u0c23\u0c02 \u0c15\u0c40\u0c32\u0c28\u0c41 \u0c09\u0c2a\u0c2f\u0c4b\u0c17\u0c3f\u0c02\u0c1a\u0c02\u0c21\u0c3f.",
                "resizeTip": "\u0c2a\u0c30\u0c3f\u0c2e\u0c3e\u0c23\u0c02 \u0c2e\u0c3e\u0c30\u0c4d\u0c1a\u0c21\u0c3e\u0c28\u0c3f\u0c15\u0c3f \u0c32\u0c3e\u0c17\u0c02\u0c21\u0c3f (\u0c38\u0c3e\u0c27\u0c3e\u0c30\u0c23 \u0c2a\u0c30\u0c3f\u0c2e\u0c3e\u0c23\u0c02 \u0c15\u0c4b\u0c38\u0c02 \u0c21\u0c2c\u0c41\u0c32\u0c4d \u0c15\u0c4d\u0c32\u0c3f\u0c15\u0c4d \u0c1a\u0c47\u0c2f\u0c02\u0c21\u0c3f)",
                "resizeAria": "\u0c35\u0c3f\u0c02\u0c21\u0c4b \u0c2a\u0c30\u0c3f\u0c2e\u0c3e\u0c23\u0c02 \u0c2e\u0c3e\u0c30\u0c4d\u0c1a\u0c02\u0c21\u0c3f. \u0c2c\u0c3e\u0c23\u0c02 \u0c15\u0c40\u0c32\u0c28\u0c41 \u0c09\u0c2a\u0c2f\u0c4b\u0c17\u0c3f\u0c02\u0c1a\u0c02\u0c21\u0c3f; \u0c0e\u0c21\u0c2e \u0c2e\u0c30\u0c3f\u0c2f\u0c41 \u0c2a\u0c48\u0c15\u0c3f \u0c2a\u0c46\u0c26\u0c4d\u0c26\u0c35\u0c3f \u0c1a\u0c47\u0c38\u0c4d\u0c24\u0c3e\u0c2f\u0c3f.",
                "moveAria": "\u0c35\u0c3f\u0c02\u0c21\u0c4b\u0c28\u0c41 \u0c15\u0c26\u0c3f\u0c32\u0c3f\u0c02\u0c1a\u0c21\u0c3e\u0c28\u0c3f\u0c15\u0c3f \u0c32\u0c3e\u0c17\u0c02\u0c21\u0c3f \u0c32\u0c47\u0c26\u0c3e \u0c2c\u0c3e\u0c23\u0c02 \u0c15\u0c40\u0c32\u0c28\u0c41 \u0c09\u0c2a\u0c2f\u0c4b\u0c17\u0c3f\u0c02\u0c1a\u0c02\u0c21\u0c3f",
                "newChat": "\u0c15\u0c4a\u0c24\u0c4d\u0c24 \u0c1a\u0c3e\u0c1f\u0c4d",
                "close": "\u0c2e\u0c42\u0c38\u0c3f\u0c35\u0c47\u0c2f\u0c3f",
                "language": "\u0c2d\u0c3e\u0c37",
                "chooseLanguage": "\u0c2e\u0c40 \u0c2d\u0c3e\u0c37\u0c28\u0c41 \u0c0e\u0c02\u0c1a\u0c41\u0c15\u0c4b\u0c02\u0c21\u0c3f",
                "yourQuestion": "\u0c2e\u0c40 \u0c2a\u0c4d\u0c30\u0c36\u0c4d\u0c28",
                "send": "\u0c2a\u0c02\u0c2a\u0c41",
                "speak": "\u0c2e\u0c3e\u0c1f\u0c4d\u0c32\u0c3e\u0c21\u0c02\u0c21\u0c3f",
                "stop": "\u0c06\u0c2a\u0c41",
                "dictationLanguage": "\u0c2e\u0c3e\u0c1f\u0c32 \u0c26\u0c4d\u0c35\u0c3e\u0c30\u0c3e \u0c1f\u0c48\u0c2a\u0c4d \u0c1a\u0c47\u0c38\u0c47 \u0c2d\u0c3e\u0c37",
                "listening": "\u0c35\u0c3f\u0c02\u0c1f\u0c4b\u0c02\u0c26\u0c3f. \u0c2e\u0c40 \u0c2c\u0c4d\u0c30\u0c4c\u0c1c\u0c30\u0c4d \u0c38\u0c4d\u0c2a\u0c40\u0c1a\u0c4d \u0c38\u0c47\u0c35 \u0c06\u0c21\u0c3f\u0c2f\u0c4b\u0c28\u0c41 \u0c2a\u0c4d\u0c30\u0c3e\u0c38\u0c46\u0c38\u0c4d \u0c1a\u0c47\u0c38\u0c4d\u0c24\u0c41\u0c02\u0c26\u0c3f. \u0c1f\u0c46\u0c15\u0c4d\u0c38\u0c4d\u0c1f\u0c4d \u0c1a\u0c42\u0c38\u0c3f, \u0c2a\u0c02\u0c2a\u0c41 \u0c0e\u0c02\u0c1a\u0c41\u0c15\u0c4b\u0c02\u0c21\u0c3f.",
                "ready": "\u0c38\u0c3f\u0c26\u0c4d\u0c27\u0c02",
                "connecting": "\u0c15\u0c28\u0c46\u0c15\u0c4d\u0c1f\u0c4d \u0c05\u0c35\u0c41\u0c24\u0c4b\u0c02\u0c26\u0c3f\u2026",
                "thinking": "\u0c06\u0c32\u0c4b\u0c1a\u0c3f\u0c38\u0c4d\u0c24\u0c4b\u0c02\u0c26\u0c3f\u2026",
                "signInNeeded": "\u0c38\u0c48\u0c28\u0c4d \u0c07\u0c28\u0c4d \u0c05\u0c35\u0c38\u0c30\u0c02",
                "notConnected": "\u0c15\u0c28\u0c46\u0c15\u0c4d\u0c1f\u0c4d \u0c15\u0c3e\u0c32\u0c47\u0c26\u0c41",
                "signInPrompt": "\u0c2a\u0c4d\u0c30\u0c3e\u0c30\u0c02\u0c2d\u0c3f\u0c02\u0c1a\u0c21\u0c3e\u0c28\u0c3f\u0c15\u0c3f \u0c2e\u0c40 D365 \u0c16\u0c3e\u0c24\u0c3e ({name}) \u0c24\u0c4b \u0c38\u0c48\u0c28\u0c4d \u0c07\u0c28\u0c4d \u0c1a\u0c47\u0c2f\u0c02\u0c21\u0c3f.",
                "signIn": "\u0c38\u0c48\u0c28\u0c4d \u0c07\u0c28\u0c4d",
                "tryAgain": "\u0c2e\u0c33\u0c4d\u0c32\u0c40 \u0c2a\u0c4d\u0c30\u0c2f\u0c24\u0c4d\u0c28\u0c3f\u0c02\u0c1a\u0c02\u0c21\u0c3f",
                "working": "\u0c05\u0c38\u0c3f\u0c38\u0c4d\u0c1f\u0c46\u0c02\u0c1f\u0c4d \u0c2a\u0c28\u0c3f \u0c1a\u0c47\u0c38\u0c4d\u0c24\u0c4b\u0c02\u0c26\u0c3f",
                "errAccount": "\u0c07\u0c26\u0c3f \u0c35\u0c47\u0c30\u0c47 \u0c16\u0c3e\u0c24\u0c3e. \u0c2e\u0c40\u0c30\u0c41 D365 \u0c15\u0c4b\u0c38\u0c02 \u0c35\u0c3e\u0c21\u0c47 \u0c16\u0c3e\u0c24\u0c3e {name} \u0c24\u0c4b \u0c38\u0c48\u0c28\u0c4d \u0c07\u0c28\u0c4d \u0c1a\u0c47\u0c2f\u0c02\u0c21\u0c3f.",
                "errLoad": "\u0c05\u0c38\u0c3f\u0c38\u0c4d\u0c1f\u0c46\u0c02\u0c1f\u0c4d \u0c2b\u0c48\u0c33\u0c4d\u0c32\u0c41 \u0c32\u0c4b\u0c21\u0c4d \u0c15\u0c3e\u0c32\u0c47\u0c26\u0c41. \u0c08 \u0c35\u0c3f\u0c02\u0c21\u0c4b\u0c28\u0c41 \u0c2e\u0c42\u0c38\u0c3f \u0c2e\u0c33\u0c4d\u0c32\u0c40 \u0c24\u0c46\u0c30\u0c35\u0c02\u0c21\u0c3f.",
                "errTimeout": "\u0c0f\u0c1c\u0c46\u0c02\u0c1f\u0c4d \u0c38\u0c2e\u0c2f\u0c3e\u0c28\u0c3f\u0c15\u0c3f \u0c38\u0c2e\u0c3e\u0c27\u0c3e\u0c28\u0c02 \u0c07\u0c35\u0c4d\u0c35\u0c32\u0c47\u0c26\u0c41. \u0c15\u0c4a\u0c24\u0c4d\u0c24 \u0c1a\u0c3e\u0c1f\u0c4d \u0c2a\u0c4d\u0c30\u0c3e\u0c30\u0c02\u0c2d\u0c2e\u0c48\u0c02\u0c26\u0c3f; \u0c26\u0c2f\u0c1a\u0c47\u0c38\u0c3f \u0c2e\u0c33\u0c4d\u0c32\u0c40 \u0c05\u0c21\u0c17\u0c02\u0c21\u0c3f.",
                "errRefused": "\u0c2f\u0c3e\u0c15\u0c4d\u0c38\u0c46\u0c38\u0c4d \u0c24\u0c3f\u0c30\u0c38\u0c4d\u0c15\u0c30\u0c3f\u0c02\u0c1a\u0c2c\u0c21\u0c3f\u0c02\u0c26\u0c3f. {agent} \u0c28\u0c41 \u0c2e\u0c40\u0c24\u0c4b \u0c37\u0c47\u0c30\u0c4d \u0c1a\u0c47\u0c2f\u0c2e\u0c28\u0c3f \u0c2e\u0c40 \u0c05\u0c21\u0c4d\u0c2e\u0c3f\u0c28\u0c3f\u0c38\u0c4d\u0c1f\u0c4d\u0c30\u0c47\u0c1f\u0c30\u0c4d\u200c\u0c28\u0c41 \u0c05\u0c21\u0c17\u0c02\u0c21\u0c3f.",
                "errPopup": "\u0c2c\u0c4d\u0c30\u0c4c\u0c1c\u0c30\u0c4d \u0c38\u0c48\u0c28\u0c4d-\u0c07\u0c28\u0c4d \u0c35\u0c3f\u0c02\u0c21\u0c4b\u0c28\u0c41 \u0c28\u0c3f\u0c30\u0c4b\u0c27\u0c3f\u0c02\u0c1a\u0c3f\u0c02\u0c26\u0c3f. \u0c08 \u0c38\u0c48\u0c1f\u0c4d\u200c\u0c15\u0c41 \u0c2a\u0c3e\u0c2a\u0c4d-\u0c05\u0c2a\u0c4d\u200c\u0c32\u0c28\u0c41 \u0c05\u0c28\u0c41\u0c2e\u0c24\u0c3f\u0c02\u0c1a\u0c3f \u0c2e\u0c33\u0c4d\u0c32\u0c40 \u0c2a\u0c4d\u0c30\u0c2f\u0c24\u0c4d\u0c28\u0c3f\u0c02\u0c1a\u0c02\u0c21\u0c3f.",
                "errCancelled": "\u0c38\u0c48\u0c28\u0c4d-\u0c07\u0c28\u0c4d \u0c30\u0c26\u0c4d\u0c26\u0c41 \u0c1a\u0c47\u0c2f\u0c2c\u0c21\u0c3f\u0c02\u0c26\u0c3f.",
                "errGeneric": "\u0c0f\u0c26\u0c4b \u0c24\u0c2a\u0c4d\u0c2a\u0c41 \u0c1c\u0c30\u0c3f\u0c17\u0c3f\u0c02\u0c26\u0c3f, \u0c05\u0c2d\u0c4d\u0c2f\u0c30\u0c4d\u0c25\u0c28 \u0c2a\u0c42\u0c30\u0c4d\u0c24\u0c3f \u0c15\u0c3e\u0c32\u0c47\u0c26\u0c41. \u0c26\u0c2f\u0c1a\u0c47\u0c38\u0c3f \u0c2e\u0c33\u0c4d\u0c32\u0c40 \u0c2a\u0c4d\u0c30\u0c2f\u0c24\u0c4d\u0c28\u0c3f\u0c02\u0c1a\u0c02\u0c21\u0c3f.",
                "noReply": "\u0c0f\u0c1c\u0c46\u0c02\u0c1f\u0c4d \u0c0f \u0c38\u0c2e\u0c3e\u0c27\u0c3e\u0c28\u0c2e\u0c42 \u0c2a\u0c02\u0c2a\u0c32\u0c47\u0c26\u0c41. \u0c26\u0c2f\u0c1a\u0c47\u0c38\u0c3f \u0c2a\u0c4d\u0c30\u0c36\u0c4d\u0c28\u0c28\u0c41 \u0c35\u0c47\u0c30\u0c47 \u0c35\u0c3f\u0c27\u0c02\u0c17\u0c3e \u0c05\u0c21\u0c3f\u0c17\u0c3f \u0c2e\u0c33\u0c4d\u0c32\u0c40 \u0c2a\u0c4d\u0c30\u0c2f\u0c24\u0c4d\u0c28\u0c3f\u0c02\u0c1a\u0c02\u0c21\u0c3f.",
                "dictStopped": "\u0c2e\u0c3e\u0c1f\u0c32 \u0c1f\u0c48\u0c2a\u0c3f\u0c02\u0c17\u0c4d \u0c06\u0c17\u0c3f\u0c02\u0c26\u0c3f. \u0c26\u0c2f\u0c1a\u0c47\u0c38\u0c3f \u0c2e\u0c33\u0c4d\u0c32\u0c40 \u0c2a\u0c4d\u0c30\u0c2f\u0c24\u0c4d\u0c28\u0c3f\u0c02\u0c1a\u0c02\u0c21\u0c3f.",
                "dictNotAllowed": "\u0c2e\u0c48\u0c15\u0c4d\u0c30\u0c4b\u0c2b\u0c4b\u0c28\u0c4d \u0c28\u0c3f\u0c30\u0c4b\u0c27\u0c3f\u0c02\u0c1a\u0c2c\u0c21\u0c3f\u0c02\u0c26\u0c3f. \u0c2c\u0c4d\u0c30\u0c4c\u0c1c\u0c30\u0c4d\u200c\u0c32\u0c4b \u0c08 \u0c38\u0c48\u0c1f\u0c4d\u200c\u0c15\u0c41 \u0c05\u0c28\u0c41\u0c2e\u0c24\u0c3f\u0c02\u0c1a\u0c3f \u0c2e\u0c33\u0c4d\u0c32\u0c40 \u0c2a\u0c4d\u0c30\u0c2f\u0c24\u0c4d\u0c28\u0c3f\u0c02\u0c1a\u0c02\u0c21\u0c3f.",
                "dictServiceNotAllowed": "\u0c2c\u0c4d\u0c30\u0c4c\u0c1c\u0c30\u0c4d \u0c07\u0c15\u0c4d\u0c15\u0c21 \u0c2e\u0c3e\u0c1f\u0c32 \u0c1f\u0c48\u0c2a\u0c3f\u0c02\u0c17\u0c4d\u200c\u0c28\u0c41 \u0c05\u0c28\u0c41\u0c2e\u0c24\u0c3f\u0c02\u0c1a\u0c26\u0c41. \u0c26\u0c3e\u0c28\u0c3f \u0c38\u0c4d\u0c2a\u0c40\u0c1a\u0c4d \u0c2e\u0c30\u0c3f\u0c2f\u0c41 \u0c2e\u0c48\u0c15\u0c4d\u0c30\u0c4b\u0c2b\u0c4b\u0c28\u0c4d \u0c38\u0c46\u0c1f\u0c4d\u0c1f\u0c3f\u0c02\u0c17\u0c4d\u200c\u0c32\u0c28\u0c41 \u0c24\u0c28\u0c3f\u0c16\u0c40 \u0c1a\u0c47\u0c2f\u0c02\u0c21\u0c3f.",
                "dictNoMic": "\u0c2e\u0c48\u0c15\u0c4d\u0c30\u0c4b\u0c2b\u0c4b\u0c28\u0c4d \u0c15\u0c28\u0c3f\u0c2a\u0c3f\u0c02\u0c1a\u0c32\u0c47\u0c26\u0c41.",
                "dictNetwork": "\u0c2c\u0c4d\u0c30\u0c4c\u0c1c\u0c30\u0c4d \u0c24\u0c28 \u0c38\u0c4d\u0c2a\u0c40\u0c1a\u0c4d \u0c38\u0c47\u0c35\u0c28\u0c41 \u0c1a\u0c47\u0c30\u0c41\u0c15\u0c4b\u0c32\u0c47\u0c15\u0c2a\u0c4b\u0c2f\u0c3f\u0c02\u0c26\u0c3f.",
                "dictLanguage": "\u0c08 \u0c2c\u0c4d\u0c30\u0c4c\u0c1c\u0c30\u0c4d \u0c06 \u0c2d\u0c3e\u0c37\u0c32\u0c4b \u0c2e\u0c3e\u0c1f\u0c32 \u0c1f\u0c48\u0c2a\u0c3f\u0c02\u0c17\u0c4d\u200c\u0c28\u0c41 \u0c05\u0c02\u0c26\u0c3f\u0c02\u0c1a\u0c26\u0c41.",
                "dictNoSpeech": "\u0c0f \u0c2e\u0c3e\u0c1f\u0c3e \u0c35\u0c3f\u0c28\u0c3f\u0c2a\u0c3f\u0c02\u0c1a\u0c32\u0c47\u0c26\u0c41.",
                "download": "{name} \u0c21\u0c4c\u0c28\u0c4d\u200c\u0c32\u0c4b\u0c21\u0c4d \u0c1a\u0c47\u0c2f\u0c02\u0c21\u0c3f",
                "fileDamaged": "{name} \u0c2a\u0c3e\u0c21\u0c48\u0c02\u0c26\u0c3f, \u0c38\u0c47\u0c35\u0c4d \u0c1a\u0c47\u0c2f\u0c32\u0c47\u0c2e\u0c41",
                "fileNoDownload": "\u0c0f\u0c1c\u0c46\u0c02\u0c1f\u0c4d \u0c12\u0c15 \u0c2b\u0c48\u0c32\u0c4d ({name}) \u0c2a\u0c02\u0c2a\u0c3f\u0c02\u0c26\u0c3f, \u0c26\u0c3e\u0c28\u0c3f\u0c28\u0c3f \u0c07\u0c15\u0c4d\u0c15\u0c21 \u0c21\u0c4c\u0c28\u0c4d\u200c\u0c32\u0c4b\u0c21\u0c4d \u0c1a\u0c47\u0c2f\u0c32\u0c47\u0c2e\u0c41. \u0c26\u0c3e\u0c28\u0c4d\u0c28\u0c3f \u0c2a\u0c4a\u0c02\u0c26\u0c21\u0c3e\u0c28\u0c3f\u0c15\u0c3f Teams\u0c32\u0c4b {agent} \u0c24\u0c46\u0c30\u0c35\u0c02\u0c21\u0c3f.",
                "linkBroken": "{text} (\u0c08 \u0c2b\u0c48\u0c32\u0c4d \u0c32\u0c3f\u0c02\u0c15\u0c4d \u0c07\u0c15\u0c4d\u0c15\u0c21 \u0c2a\u0c28\u0c3f \u0c1a\u0c47\u0c2f\u0c26\u0c41)",
                "cardUnsupported": "\u0c08 \u0c38\u0c2e\u0c3e\u0c27\u0c3e\u0c28\u0c02\u0c32\u0c4b \u0c12\u0c15 \u0c2d\u0c3e\u0c17\u0c3e\u0c28\u0c3f\u0c15\u0c3f \u0c2b\u0c3e\u0c30\u0c02, \u0c38\u0c48\u0c28\u0c4d-\u0c07\u0c28\u0c4d \u0c32\u0c47\u0c26\u0c3e \u0c15\u0c28\u0c46\u0c15\u0c4d\u0c37\u0c28\u0c4d \u0c05\u0c35\u0c38\u0c30\u0c02, \u0c05\u0c26\u0c3f \u0c07\u0c15\u0c4d\u0c15\u0c21 \u0c2a\u0c42\u0c30\u0c4d\u0c24\u0c3f \u0c15\u0c3e\u0c26\u0c41. \u0c2a\u0c42\u0c30\u0c4d\u0c24\u0c3f \u0c1a\u0c47\u0c2f\u0c21\u0c3e\u0c28\u0c3f\u0c15\u0c3f Copilot Studio \u0c32\u0c47\u0c26\u0c3e Teams\u0c32\u0c4b {agent} \u0c24\u0c46\u0c30\u0c3f\u0c1a\u0c3f, \u0c2e\u0c33\u0c4d\u0c32\u0c40 \u0c05\u0c21\u0c17\u0c02\u0c21\u0c3f. (\u0c10\u0c1f\u0c2e\u0c4d \u0c30\u0c15\u0c02: {type})",
                "typeUnknown": "\u0c24\u0c46\u0c32\u0c3f\u0c2f\u0c26\u0c41",
                "openLink": "\u0c24\u0c46\u0c30\u0c41\u0c35\u0c41"
            },
            "ml": {
                "dragToMove": "{title} (\u0d28\u0d40\u0d15\u0d4d\u0d15\u0d3e\u0d7b \u0d35\u0d32\u0d3f\u0d1a\u0d4d\u0d1a\u0d3f\u0d1f\u0d41\u0d15)",
                "openAria": "{title} \u0d24\u0d41\u0d31\u0d15\u0d4d\u0d15\u0d41\u0d15. \u0d08 \u0d2c\u0d1f\u0d4d\u0d1f\u0d7a \u0d28\u0d40\u0d15\u0d4d\u0d15\u0d3e\u0d7b \u0d06\u0d30\u0d4b \u0d15\u0d40\u0d15\u0d7e \u0d09\u0d2a\u0d2f\u0d4b\u0d17\u0d3f\u0d15\u0d4d\u0d15\u0d41\u0d15.",
                "resizeTip": "\u0d35\u0d32\u0d41\u0d2a\u0d4d\u0d2a\u0d02 \u0d2e\u0d3e\u0d31\u0d4d\u0d31\u0d3e\u0d7b \u0d35\u0d32\u0d3f\u0d15\u0d4d\u0d15\u0d41\u0d15 (\u0d38\u0d3e\u0d27\u0d3e\u0d30\u0d23 \u0d35\u0d32\u0d41\u0d2a\u0d4d\u0d2a\u0d24\u0d4d\u0d24\u0d3f\u0d28\u0d4d \u0d21\u0d2c\u0d3f\u0d7e \u0d15\u0d4d\u0d32\u0d3f\u0d15\u0d4d\u0d15\u0d4d \u0d1a\u0d46\u0d2f\u0d4d\u0d2f\u0d41\u0d15)",
                "resizeAria": "\u0d35\u0d3f\u0d7b\u0d21\u0d4b\u0d2f\u0d41\u0d1f\u0d46 \u0d35\u0d32\u0d41\u0d2a\u0d4d\u0d2a\u0d02 \u0d2e\u0d3e\u0d31\u0d4d\u0d31\u0d41\u0d15. \u0d06\u0d30\u0d4b \u0d15\u0d40\u0d15\u0d7e \u0d09\u0d2a\u0d2f\u0d4b\u0d17\u0d3f\u0d15\u0d4d\u0d15\u0d41\u0d15; \u0d07\u0d1f\u0d24\u0d41\u0d02 \u0d2e\u0d41\u0d15\u0d33\u0d3f\u0d32\u0d41\u0d02 \u0d35\u0d32\u0d41\u0d24\u0d3e\u0d15\u0d4d\u0d15\u0d41\u0d02.",
                "moveAria": "\u0d35\u0d3f\u0d7b\u0d21\u0d4b \u0d28\u0d40\u0d15\u0d4d\u0d15\u0d3e\u0d7b \u0d35\u0d32\u0d3f\u0d15\u0d4d\u0d15\u0d41\u0d15 \u0d05\u0d32\u0d4d\u0d32\u0d46\u0d19\u0d4d\u0d15\u0d3f\u0d7d \u0d06\u0d30\u0d4b \u0d15\u0d40\u0d15\u0d7e \u0d09\u0d2a\u0d2f\u0d4b\u0d17\u0d3f\u0d15\u0d4d\u0d15\u0d41\u0d15",
                "newChat": "\u0d2a\u0d41\u0d24\u0d3f\u0d2f \u0d1a\u0d3e\u0d31\u0d4d\u0d31\u0d4d",
                "close": "\u0d05\u0d1f\u0d2f\u0d4d\u0d15\u0d4d\u0d15\u0d41\u0d15",
                "language": "\u0d2d\u0d3e\u0d37",
                "chooseLanguage": "\u0d28\u0d3f\u0d19\u0d4d\u0d19\u0d33\u0d41\u0d1f\u0d46 \u0d2d\u0d3e\u0d37 \u0d24\u0d3f\u0d30\u0d1e\u0d4d\u0d1e\u0d46\u0d1f\u0d41\u0d15\u0d4d\u0d15\u0d41\u0d15",
                "yourQuestion": "\u0d28\u0d3f\u0d19\u0d4d\u0d19\u0d33\u0d41\u0d1f\u0d46 \u0d1a\u0d4b\u0d26\u0d4d\u0d2f\u0d02",
                "send": "\u0d05\u0d2f\u0d2f\u0d4d\u0d15\u0d4d\u0d15\u0d41\u0d15",
                "speak": "\u0d38\u0d02\u0d38\u0d3e\u0d30\u0d3f\u0d15\u0d4d\u0d15\u0d41\u0d15",
                "stop": "\u0d28\u0d3f\u0d7c\u0d24\u0d4d\u0d24\u0d41\u0d15",
                "dictationLanguage": "\u0d38\u0d02\u0d38\u0d3e\u0d30\u0d3f\u0d1a\u0d4d\u0d1a\u0d4d \u0d1f\u0d48\u0d2a\u0d4d\u0d2a\u0d4d \u0d1a\u0d46\u0d2f\u0d4d\u0d2f\u0d3e\u0d28\u0d41\u0d33\u0d4d\u0d33 \u0d2d\u0d3e\u0d37",
                "listening": "\u0d15\u0d47\u0d7e\u0d15\u0d4d\u0d15\u0d41\u0d28\u0d4d\u0d28\u0d41. \u0d28\u0d3f\u0d19\u0d4d\u0d19\u0d33\u0d41\u0d1f\u0d46 \u0d2c\u0d4d\u0d30\u0d57\u0d38\u0d31\u0d3f\u0d28\u0d4d\u0d31\u0d46 \u0d38\u0d4d\u0d2a\u0d40\u0d1a\u0d4d\u0d1a\u0d4d \u0d38\u0d47\u0d35\u0d28\u0d02 \u0d13\u0d21\u0d3f\u0d2f\u0d4b \u0d2a\u0d4d\u0d30\u0d4b\u0d38\u0d38\u0d4d \u0d1a\u0d46\u0d2f\u0d4d\u0d2f\u0d41\u0d28\u0d4d\u0d28\u0d41. \u0d1f\u0d46\u0d15\u0d4d\u0d38\u0d4d\u0d31\u0d4d\u0d31\u0d4d \u0d2a\u0d30\u0d3f\u0d36\u0d4b\u0d27\u0d3f\u0d1a\u0d4d\u0d1a \u0d36\u0d47\u0d37\u0d02 \u0d05\u0d2f\u0d2f\u0d4d\u0d15\u0d4d\u0d15\u0d41\u0d15 \u0d24\u0d3f\u0d30\u0d1e\u0d4d\u0d1e\u0d46\u0d1f\u0d41\u0d15\u0d4d\u0d15\u0d41\u0d15.",
                "ready": "\u0d24\u0d2f\u0d4d\u0d2f\u0d3e\u0d7c",
                "connecting": "\u0d15\u0d23\u0d15\u0d4d\u0d1f\u0d4d \u0d1a\u0d46\u0d2f\u0d4d\u0d2f\u0d41\u0d28\u0d4d\u0d28\u0d41\u2026",
                "thinking": "\u0d06\u0d32\u0d4b\u0d1a\u0d3f\u0d15\u0d4d\u0d15\u0d41\u0d28\u0d4d\u0d28\u0d41\u2026",
                "signInNeeded": "\u0d38\u0d48\u0d7b \u0d07\u0d7b \u0d06\u0d35\u0d36\u0d4d\u0d2f\u0d2e\u0d3e\u0d23\u0d4d",
                "notConnected": "\u0d15\u0d23\u0d15\u0d4d\u0d1f\u0d4d \u0d1a\u0d46\u0d2f\u0d4d\u0d24\u0d3f\u0d1f\u0d4d\u0d1f\u0d3f\u0d32\u0d4d\u0d32",
                "signInPrompt": "\u0d24\u0d41\u0d1f\u0d19\u0d4d\u0d19\u0d3e\u0d7b \u0d28\u0d3f\u0d19\u0d4d\u0d19\u0d33\u0d41\u0d1f\u0d46 D365 \u0d05\u0d15\u0d4d\u0d15\u0d57\u0d23\u0d4d\u0d1f\u0d4d ({name}) \u0d09\u0d2a\u0d2f\u0d4b\u0d17\u0d3f\u0d1a\u0d4d\u0d1a\u0d4d \u0d38\u0d48\u0d7b \u0d07\u0d7b \u0d1a\u0d46\u0d2f\u0d4d\u0d2f\u0d41\u0d15.",
                "signIn": "\u0d38\u0d48\u0d7b \u0d07\u0d7b",
                "tryAgain": "\u0d35\u0d40\u0d23\u0d4d\u0d1f\u0d41\u0d02 \u0d36\u0d4d\u0d30\u0d2e\u0d3f\u0d15\u0d4d\u0d15\u0d41\u0d15",
                "working": "\u0d05\u0d38\u0d3f\u0d38\u0d4d\u0d31\u0d4d\u0d31\u0d28\u0d4d\u0d31\u0d4d \u0d2a\u0d4d\u0d30\u0d35\u0d7c\u0d24\u0d4d\u0d24\u0d3f\u0d15\u0d4d\u0d15\u0d41\u0d28\u0d4d\u0d28\u0d41",
                "errAccount": "\u0d07\u0d24\u0d4d \u0d2e\u0d31\u0d4d\u0d31\u0d4a\u0d30\u0d41 \u0d05\u0d15\u0d4d\u0d15\u0d57\u0d23\u0d4d\u0d1f\u0d3e\u0d23\u0d4d. \u0d28\u0d3f\u0d19\u0d4d\u0d19\u0d7e D365-\u0d28\u0d4d \u0d09\u0d2a\u0d2f\u0d4b\u0d17\u0d3f\u0d15\u0d4d\u0d15\u0d41\u0d28\u0d4d\u0d28 {name} \u0d09\u0d2a\u0d2f\u0d4b\u0d17\u0d3f\u0d1a\u0d4d\u0d1a\u0d4d \u0d38\u0d48\u0d7b \u0d07\u0d7b \u0d1a\u0d46\u0d2f\u0d4d\u0d2f\u0d41\u0d15.",
                "errLoad": "\u0d05\u0d38\u0d3f\u0d38\u0d4d\u0d31\u0d4d\u0d31\u0d28\u0d4d\u0d31\u0d4d \u0d2b\u0d2f\u0d32\u0d41\u0d15\u0d7e \u0d32\u0d4b\u0d21\u0d4d \u0d1a\u0d46\u0d2f\u0d4d\u0d2f\u0d3e\u0d28\u0d3e\u0d2f\u0d3f\u0d32\u0d4d\u0d32. \u0d08 \u0d35\u0d3f\u0d7b\u0d21\u0d4b \u0d05\u0d1f\u0d1a\u0d4d\u0d1a\u0d4d \u0d35\u0d40\u0d23\u0d4d\u0d1f\u0d41\u0d02 \u0d24\u0d41\u0d31\u0d15\u0d4d\u0d15\u0d41\u0d15.",
                "errTimeout": "\u0d0f\u0d1c\u0d28\u0d4d\u0d31\u0d4d \u0d38\u0d2e\u0d2f\u0d24\u0d4d\u0d24\u0d3f\u0d28\u0d4d \u0d2e\u0d31\u0d41\u0d2a\u0d1f\u0d3f \u0d28\u0d7d\u0d15\u0d3f\u0d2f\u0d3f\u0d32\u0d4d\u0d32. \u0d2a\u0d41\u0d24\u0d3f\u0d2f \u0d1a\u0d3e\u0d31\u0d4d\u0d31\u0d4d \u0d24\u0d41\u0d1f\u0d19\u0d4d\u0d19\u0d3f\u0d2f\u0d3f\u0d1f\u0d4d\u0d1f\u0d41\u0d23\u0d4d\u0d1f\u0d4d; \u0d26\u0d2f\u0d35\u0d3e\u0d2f\u0d3f \u0d35\u0d40\u0d23\u0d4d\u0d1f\u0d41\u0d02 \u0d1a\u0d4b\u0d26\u0d3f\u0d15\u0d4d\u0d15\u0d41\u0d15.",
                "errRefused": "\u0d06\u0d15\u0d4d\u0d38\u0d38\u0d4d \u0d28\u0d3f\u0d30\u0d38\u0d3f\u0d1a\u0d4d\u0d1a\u0d41. {agent} \u0d28\u0d3f\u0d19\u0d4d\u0d19\u0d33\u0d41\u0d2e\u0d3e\u0d2f\u0d3f \u0d2a\u0d19\u0d4d\u0d15\u0d3f\u0d1f\u0d3e\u0d7b \u0d05\u0d21\u0d4d\u0d2e\u0d3f\u0d28\u0d3f\u0d38\u0d4d\u0d1f\u0d4d\u0d30\u0d47\u0d31\u0d4d\u0d31\u0d31\u0d4b\u0d1f\u0d4d \u0d06\u0d35\u0d36\u0d4d\u0d2f\u0d2a\u0d4d\u0d2a\u0d46\u0d1f\u0d41\u0d15.",
                "errPopup": "\u0d2c\u0d4d\u0d30\u0d57\u0d38\u0d7c \u0d38\u0d48\u0d7b-\u0d07\u0d7b \u0d35\u0d3f\u0d7b\u0d21\u0d4b \u0d24\u0d1f\u0d1e\u0d4d\u0d1e\u0d41. \u0d08 \u0d38\u0d48\u0d31\u0d4d\u0d31\u0d3f\u0d28\u0d4d \u0d2a\u0d4b\u0d2a\u0d4d\u0d2a\u0d4d-\u0d05\u0d2a\u0d4d\u0d2a\u0d41\u0d15\u0d7e \u0d05\u0d28\u0d41\u0d35\u0d26\u0d3f\u0d1a\u0d4d\u0d1a\u0d4d \u0d35\u0d40\u0d23\u0d4d\u0d1f\u0d41\u0d02 \u0d36\u0d4d\u0d30\u0d2e\u0d3f\u0d15\u0d4d\u0d15\u0d41\u0d15.",
                "errCancelled": "\u0d38\u0d48\u0d7b-\u0d07\u0d7b \u0d31\u0d26\u0d4d\u0d26\u0d3e\u0d15\u0d4d\u0d15\u0d3f.",
                "errGeneric": "\u0d0e\u0d28\u0d4d\u0d24\u0d4b \u0d15\u0d41\u0d34\u0d2a\u0d4d\u0d2a\u0d02 \u0d38\u0d02\u0d2d\u0d35\u0d3f\u0d1a\u0d4d\u0d1a\u0d41, \u0d05\u0d2d\u0d4d\u0d2f\u0d7c\u0d24\u0d4d\u0d25\u0d28 \u0d2a\u0d42\u0d7c\u0d24\u0d4d\u0d24\u0d3f\u0d2f\u0d3e\u0d2f\u0d3f\u0d32\u0d4d\u0d32. \u0d26\u0d2f\u0d35\u0d3e\u0d2f\u0d3f \u0d35\u0d40\u0d23\u0d4d\u0d1f\u0d41\u0d02 \u0d36\u0d4d\u0d30\u0d2e\u0d3f\u0d15\u0d4d\u0d15\u0d41\u0d15.",
                "noReply": "\u0d0f\u0d1c\u0d28\u0d4d\u0d31\u0d4d \u0d2e\u0d31\u0d41\u0d2a\u0d1f\u0d3f\u0d2f\u0d4a\u0d28\u0d4d\u0d28\u0d41\u0d02 \u0d05\u0d2f\u0d1a\u0d4d\u0d1a\u0d3f\u0d32\u0d4d\u0d32. \u0d26\u0d2f\u0d35\u0d3e\u0d2f\u0d3f \u0d1a\u0d4b\u0d26\u0d4d\u0d2f\u0d02 \u0d2e\u0d31\u0d4d\u0d31\u0d4a\u0d30\u0d41 \u0d30\u0d40\u0d24\u0d3f\u0d2f\u0d3f\u0d7d \u0d1a\u0d4b\u0d26\u0d3f\u0d1a\u0d4d\u0d1a\u0d4d \u0d35\u0d40\u0d23\u0d4d\u0d1f\u0d41\u0d02 \u0d36\u0d4d\u0d30\u0d2e\u0d3f\u0d15\u0d4d\u0d15\u0d41\u0d15.",
                "dictStopped": "\u0d38\u0d02\u0d38\u0d3e\u0d30\u0d3f\u0d1a\u0d4d\u0d1a\u0d4d \u0d1f\u0d48\u0d2a\u0d4d\u0d2a\u0d4d \u0d1a\u0d46\u0d2f\u0d4d\u0d2f\u0d7d \u0d28\u0d3f\u0d28\u0d4d\u0d28\u0d41. \u0d26\u0d2f\u0d35\u0d3e\u0d2f\u0d3f \u0d35\u0d40\u0d23\u0d4d\u0d1f\u0d41\u0d02 \u0d36\u0d4d\u0d30\u0d2e\u0d3f\u0d15\u0d4d\u0d15\u0d41\u0d15.",
                "dictNotAllowed": "\u0d2e\u0d48\u0d15\u0d4d\u0d30\u0d4b\u0d2b\u0d4b\u0d7a \u0d24\u0d1f\u0d1e\u0d4d\u0d1e\u0d3f\u0d30\u0d3f\u0d15\u0d4d\u0d15\u0d41\u0d28\u0d4d\u0d28\u0d41. \u0d2c\u0d4d\u0d30\u0d57\u0d38\u0d31\u0d3f\u0d7d \u0d08 \u0d38\u0d48\u0d31\u0d4d\u0d31\u0d3f\u0d28\u0d4d \u0d05\u0d28\u0d41\u0d35\u0d26\u0d3f\u0d1a\u0d4d\u0d1a \u0d36\u0d47\u0d37\u0d02 \u0d35\u0d40\u0d23\u0d4d\u0d1f\u0d41\u0d02 \u0d36\u0d4d\u0d30\u0d2e\u0d3f\u0d15\u0d4d\u0d15\u0d41\u0d15.",
                "dictServiceNotAllowed": "\u0d07\u0d35\u0d3f\u0d1f\u0d46 \u0d38\u0d02\u0d38\u0d3e\u0d30\u0d3f\u0d1a\u0d4d\u0d1a\u0d4d \u0d1f\u0d48\u0d2a\u0d4d\u0d2a\u0d4d \u0d1a\u0d46\u0d2f\u0d4d\u0d2f\u0d3e\u0d7b \u0d2c\u0d4d\u0d30\u0d57\u0d38\u0d7c \u0d05\u0d28\u0d41\u0d35\u0d26\u0d3f\u0d15\u0d4d\u0d15\u0d41\u0d28\u0d4d\u0d28\u0d3f\u0d32\u0d4d\u0d32. \u0d05\u0d24\u0d3f\u0d28\u0d4d\u0d31\u0d46 \u0d38\u0d4d\u0d2a\u0d40\u0d1a\u0d4d\u0d1a\u0d4d, \u0d2e\u0d48\u0d15\u0d4d\u0d30\u0d4b\u0d2b\u0d4b\u0d7a \u0d15\u0d4d\u0d30\u0d2e\u0d40\u0d15\u0d30\u0d23\u0d19\u0d4d\u0d19\u0d7e \u0d2a\u0d30\u0d3f\u0d36\u0d4b\u0d27\u0d3f\u0d15\u0d4d\u0d15\u0d41\u0d15.",
                "dictNoMic": "\u0d2e\u0d48\u0d15\u0d4d\u0d30\u0d4b\u0d2b\u0d4b\u0d7a \u0d15\u0d23\u0d4d\u0d1f\u0d46\u0d24\u0d4d\u0d24\u0d3f\u0d2f\u0d3f\u0d32\u0d4d\u0d32.",
                "dictNetwork": "\u0d2c\u0d4d\u0d30\u0d57\u0d38\u0d31\u0d3f\u0d28\u0d4d \u0d05\u0d24\u0d3f\u0d28\u0d4d\u0d31\u0d46 \u0d38\u0d4d\u0d2a\u0d40\u0d1a\u0d4d\u0d1a\u0d4d \u0d38\u0d47\u0d35\u0d28\u0d24\u0d4d\u0d24\u0d3f\u0d7d \u0d0e\u0d24\u0d4d\u0d24\u0d3e\u0d28\u0d3e\u0d2f\u0d3f\u0d32\u0d4d\u0d32.",
                "dictLanguage": "\u0d08 \u0d2c\u0d4d\u0d30\u0d57\u0d38\u0d7c \u0d06 \u0d2d\u0d3e\u0d37\u0d2f\u0d3f\u0d7d \u0d38\u0d02\u0d38\u0d3e\u0d30\u0d3f\u0d1a\u0d4d\u0d1a\u0d4d \u0d1f\u0d48\u0d2a\u0d4d\u0d2a\u0d4d \u0d1a\u0d46\u0d2f\u0d4d\u0d2f\u0d3e\u0d7b \u0d2a\u0d3f\u0d28\u0d4d\u0d24\u0d41\u0d23\u0d2f\u0d4d\u0d15\u0d4d\u0d15\u0d41\u0d28\u0d4d\u0d28\u0d3f\u0d32\u0d4d\u0d32.",
                "dictNoSpeech": "\u0d36\u0d2c\u0d4d\u0d26\u0d2e\u0d4a\u0d28\u0d4d\u0d28\u0d41\u0d02 \u0d15\u0d47\u0d1f\u0d4d\u0d1f\u0d3f\u0d32\u0d4d\u0d32.",
                "download": "{name} \u0d21\u0d57\u0d7a\u0d32\u0d4b\u0d21\u0d4d \u0d1a\u0d46\u0d2f\u0d4d\u0d2f\u0d41\u0d15",
                "fileDamaged": "{name} \u0d15\u0d47\u0d1f\u0d3e\u0d2f\u0d24\u0d3f\u0d28\u0d3e\u0d7d \u0d38\u0d47\u0d35\u0d4d \u0d1a\u0d46\u0d2f\u0d4d\u0d2f\u0d3e\u0d28\u0d3e\u0d15\u0d3f\u0d32\u0d4d\u0d32",
                "fileNoDownload": "\u0d0f\u0d1c\u0d28\u0d4d\u0d31\u0d4d \u0d12\u0d30\u0d41 \u0d2b\u0d2f\u0d7d ({name}) \u0d05\u0d2f\u0d1a\u0d4d\u0d1a\u0d41, \u0d05\u0d24\u0d4d \u0d07\u0d35\u0d3f\u0d1f\u0d46 \u0d21\u0d57\u0d7a\u0d32\u0d4b\u0d21\u0d4d \u0d1a\u0d46\u0d2f\u0d4d\u0d2f\u0d3e\u0d28\u0d3e\u0d15\u0d3f\u0d32\u0d4d\u0d32. \u0d05\u0d24\u0d4d \u0d32\u0d2d\u0d3f\u0d15\u0d4d\u0d15\u0d3e\u0d7b Teams-\u0d7d {agent} \u0d24\u0d41\u0d31\u0d15\u0d4d\u0d15\u0d41\u0d15.",
                "linkBroken": "{text} (\u0d08 \u0d2b\u0d2f\u0d7d \u0d32\u0d3f\u0d19\u0d4d\u0d15\u0d4d \u0d07\u0d35\u0d3f\u0d1f\u0d46 \u0d2a\u0d4d\u0d30\u0d35\u0d7c\u0d24\u0d4d\u0d24\u0d3f\u0d15\u0d4d\u0d15\u0d3f\u0d32\u0d4d\u0d32)",
                "cardUnsupported": "\u0d08 \u0d2e\u0d31\u0d41\u0d2a\u0d1f\u0d3f\u0d2f\u0d41\u0d1f\u0d46 \u0d12\u0d30\u0d41 \u0d2d\u0d3e\u0d17\u0d24\u0d4d\u0d24\u0d3f\u0d28\u0d4d \u0d07\u0d35\u0d3f\u0d1f\u0d46 \u0d2a\u0d42\u0d7c\u0d24\u0d4d\u0d24\u0d3f\u0d2f\u0d3e\u0d15\u0d4d\u0d15\u0d3e\u0d28\u0d3e\u0d15\u0d3e\u0d24\u0d4d\u0d24 \u0d2b\u0d4b\u0d02, \u0d38\u0d48\u0d7b-\u0d07\u0d7b \u0d05\u0d32\u0d4d\u0d32\u0d46\u0d19\u0d4d\u0d15\u0d3f\u0d7d \u0d15\u0d23\u0d15\u0d4d\u0d37\u0d7b \u0d06\u0d35\u0d36\u0d4d\u0d2f\u0d2e\u0d3e\u0d23\u0d4d. \u0d05\u0d24\u0d4d \u0d2a\u0d42\u0d7c\u0d24\u0d4d\u0d24\u0d3f\u0d2f\u0d3e\u0d15\u0d4d\u0d15\u0d3e\u0d7b Copilot Studio-\u0d2f\u0d3f\u0d32\u0d4b Teams-\u0d32\u0d4b {agent} \u0d24\u0d41\u0d31\u0d28\u0d4d\u0d28\u0d4d, \u0d35\u0d40\u0d23\u0d4d\u0d1f\u0d41\u0d02 \u0d1a\u0d4b\u0d26\u0d3f\u0d15\u0d4d\u0d15\u0d41\u0d15. (\u0d07\u0d28\u0d24\u0d4d\u0d24\u0d3f\u0d28\u0d4d\u0d31\u0d46 \u0d24\u0d30\u0d02: {type})",
                "typeUnknown": "\u0d05\u0d31\u0d3f\u0d2f\u0d3f\u0d32\u0d4d\u0d32",
                "openLink": "\u0d24\u0d41\u0d31\u0d15\u0d4d\u0d15\u0d41\u0d15"
            }
        },
        "profiles": {
            "hr": {
                "en": {
                    "greeting": "Hello! I am the **HR Assistant**. I can help with HR questions, such as leave, pay statements, team information, and HR requests, as far as your HR roles allow. I cannot change HR records; a request that you confirm is recorded in D365 for a person to decide.",
                    "placeholder": "Ask an HR question\u2026",
                    "footer": "Confidential HR data. Check answers in D365 before relying on them.",
                    "actions": [
                        {
                            "label": "Check my leave balance",
                            "text": "Check my leave balance in company {company} as of {date}."
                        },
                        {
                            "label": "Apply for leave",
                            "text": "I want to apply for leave in company {company} from "
                        },
                        {
                            "label": "Show my payslips",
                            "text": "Show my payslips in company {company}."
                        },
                        {
                            "label": "My benefits",
                            "text": "Show my benefits in company {company}."
                        },
                        {
                            "label": "My reimbursement status",
                            "text": "Show the status of my reimbursement requests in company {company}."
                        },
                        {
                            "label": "Team leave calendar",
                            "text": "Show my team leave calendar in company {company} starting {date}."
                        },
                        {
                            "label": "Team skills",
                            "text": "Show the skills of my team in company {company}."
                        },
                        {
                            "label": "Team performance summary",
                            "text": "Give me a performance summary of my team in company {company} as of {date}."
                        },
                        {
                            "label": "My approval queue",
                            "text": "Show the requests waiting for my approval in company {company}."
                        },
                        {
                            "label": "Team skill assessment",
                            "text": "Assess the skills of my team in company {company} from the recorded skills and training."
                        },
                        {
                            "label": "Attrition analysis",
                            "text": "Run an attrition analysis for company {company} for the period from "
                        },
                        {
                            "label": "Workforce planning",
                            "text": "Help me with workforce planning for company {company} as of {date}."
                        },
                        {
                            "label": "Open employee relations requests",
                            "text": "Show the open employee relations requests in company {company}."
                        },
                        {
                            "label": "Talent and succession risk",
                            "text": "Review talent and succession risk for company {company} as of {date}."
                        },
                        {
                            "label": "Open requisitions",
                            "text": "Show the open requisitions in company {company}."
                        },
                        {
                            "label": "Hiring pipeline",
                            "text": "Show the hiring pipeline for company {company} as of {date}."
                        },
                        {
                            "label": "Candidate qualifications",
                            "text": "Show candidate qualifications in company {company} for "
                        },
                        {
                            "label": "Request an interview slot",
                            "text": "Request an interview slot in company {company} for "
                        },
                        {
                            "label": "Headcount dashboard",
                            "text": "Show the headcount dashboard for company {company} as of {date}."
                        },
                        {
                            "label": "Workforce health",
                            "text": "Summarize workforce health for company {company} as of {date}."
                        },
                        {
                            "label": "Executive briefing",
                            "text": "Prepare an executive HR briefing for company {company} as of {date}."
                        },
                        {
                            "label": "Diversity metrics",
                            "text": "Show the diversity metrics for company {company} as of {date}."
                        },
                        {
                            "label": "Generate Excel report",
                            "text": "Generate an Excel report for company {company} about "
                        },
                        {
                            "label": "Generate PDF report",
                            "text": "Generate a PDF report for company {company} about "
                        },
                        {
                            "label": "Export CSV",
                            "text": "Export a CSV file for company {company} of "
                        },
                        {
                            "label": "Download workforce summary",
                            "text": "Generate a downloadable workforce summary for company {company} as of {date}."
                        }
                    ]
                },
                "ar": {
                    "greeting": "\u0645\u0631\u062d\u0628\u064b\u0627! \u0623\u0646\u0627 **HR Assistant**. \u0623\u0633\u0627\u0639\u062f\u0643 \u0641\u064a \u0623\u0633\u0626\u0644\u0629 \u0627\u0644\u0645\u0648\u0627\u0631\u062f \u0627\u0644\u0628\u0634\u0631\u064a\u0629\u060c \u0645\u062b\u0644 \u0627\u0644\u0625\u062c\u0627\u0632\u0627\u062a \u0648\u0643\u0634\u0648\u0641 \u0627\u0644\u0631\u0648\u0627\u062a\u0628 \u0648\u0645\u0639\u0644\u0648\u0645\u0627\u062a \u0627\u0644\u0641\u0631\u064a\u0642 \u0648\u0637\u0644\u0628\u0627\u062a HR\u060c \u062d\u0633\u0628 \u0635\u0644\u0627\u062d\u064a\u0627\u062a\u0643. \u0644\u0627 \u0623\u063a\u064a\u0651\u0631 \u0633\u062c\u0644\u0627\u062a HR\u061b \u0648\u0627\u0644\u0637\u0644\u0628 \u0627\u0644\u0630\u064a \u062a\u0624\u0643\u062f\u0647 \u064a\u064f\u0633\u062c\u064e\u0651\u0644 \u0641\u064a D365 \u0644\u064a\u0642\u0631\u0651\u0631 \u0641\u064a\u0647 \u0634\u062e\u0635 \u0645\u0633\u0624\u0648\u0644.",
                    "placeholder": "\u0627\u0633\u0623\u0644 \u0633\u0624\u0627\u0644\u0627\u064b \u0639\u0646 \u0627\u0644\u0645\u0648\u0627\u0631\u062f \u0627\u0644\u0628\u0634\u0631\u064a\u0629\u2026",
                    "footer": "\u0628\u064a\u0627\u0646\u0627\u062a HR \u0633\u0631\u064a\u0629. \u062a\u062d\u0642\u0651\u0642 \u0645\u0646 \u0627\u0644\u0625\u062c\u0627\u0628\u0627\u062a \u0641\u064a D365 \u0642\u0628\u0644 \u0627\u0644\u0627\u0639\u062a\u0645\u0627\u062f \u0639\u0644\u064a\u0647\u0627.",
                    "actions": [
                        {
                            "label": "\u0631\u0635\u064a\u062f \u0625\u062c\u0627\u0632\u0627\u062a\u064a",
                            "text": "\u0627\u0639\u0631\u0636 \u0631\u0635\u064a\u062f \u0625\u062c\u0627\u0632\u0627\u062a\u064a \u0641\u064a \u0627\u0644\u0634\u0631\u0643\u0629 {company} \u062d\u062a\u0649 \u062a\u0627\u0631\u064a\u062e {date}."
                        },
                        {
                            "label": "\u0637\u0644\u0628 \u0625\u062c\u0627\u0632\u0629",
                            "text": "\u0623\u0631\u064a\u062f \u062a\u0642\u062f\u064a\u0645 \u0637\u0644\u0628 \u0625\u062c\u0627\u0632\u0629 \u0641\u064a \u0627\u0644\u0634\u0631\u0643\u0629 {company} \u0645\u0646 \u062a\u0627\u0631\u064a\u062e "
                        },
                        {
                            "label": "\u0643\u0634\u0648\u0641 \u0631\u0627\u062a\u0628\u064a",
                            "text": "\u0627\u0639\u0631\u0636 \u0643\u0634\u0648\u0641 \u0631\u0627\u062a\u0628\u064a \u0641\u064a \u0627\u0644\u0634\u0631\u0643\u0629 {company}."
                        },
                        {
                            "label": "\u0645\u0632\u0627\u064a\u0627\u064a",
                            "text": "\u0627\u0639\u0631\u0636 \u0645\u0632\u0627\u064a\u0627\u064a \u0641\u064a \u0627\u0644\u0634\u0631\u0643\u0629 {company}."
                        },
                        {
                            "label": "\u062d\u0627\u0644\u0629 \u0637\u0644\u0628\u0627\u062a \u0627\u0644\u062a\u0639\u0648\u064a\u0636",
                            "text": "\u0627\u0639\u0631\u0636 \u062d\u0627\u0644\u0629 \u0637\u0644\u0628\u0627\u062a \u062a\u0639\u0648\u064a\u0636 \u0627\u0644\u0645\u0635\u0627\u0631\u064a\u0641 \u0627\u0644\u062e\u0627\u0635\u0629 \u0628\u064a \u0641\u064a \u0627\u0644\u0634\u0631\u0643\u0629 {company}."
                        },
                        {
                            "label": "\u062a\u0642\u0648\u064a\u0645 \u0625\u062c\u0627\u0632\u0627\u062a \u0627\u0644\u0641\u0631\u064a\u0642",
                            "text": "\u0627\u0639\u0631\u0636 \u062a\u0642\u0648\u064a\u0645 \u0625\u062c\u0627\u0632\u0627\u062a \u0641\u0631\u064a\u0642\u064a \u0641\u064a \u0627\u0644\u0634\u0631\u0643\u0629 {company} \u0627\u0628\u062a\u062f\u0627\u0621\u064b \u0645\u0646 {date}."
                        },
                        {
                            "label": "\u0645\u0647\u0627\u0631\u0627\u062a \u0627\u0644\u0641\u0631\u064a\u0642",
                            "text": "\u0627\u0639\u0631\u0636 \u0645\u0647\u0627\u0631\u0627\u062a \u0641\u0631\u064a\u0642\u064a \u0641\u064a \u0627\u0644\u0634\u0631\u0643\u0629 {company}."
                        },
                        {
                            "label": "\u0645\u0644\u062e\u0635 \u0623\u062f\u0627\u0621 \u0627\u0644\u0641\u0631\u064a\u0642",
                            "text": "\u0623\u0639\u0637\u0646\u064a \u0645\u0644\u062e\u0635 \u0623\u062f\u0627\u0621 \u0641\u0631\u064a\u0642\u064a \u0641\u064a \u0627\u0644\u0634\u0631\u0643\u0629 {company} \u062d\u062a\u0649 \u062a\u0627\u0631\u064a\u062e {date}."
                        },
                        {
                            "label": "\u0637\u0644\u0628\u0627\u062a \u0628\u0627\u0646\u062a\u0638\u0627\u0631 \u0645\u0648\u0627\u0641\u0642\u062a\u064a",
                            "text": "\u0627\u0639\u0631\u0636 \u0627\u0644\u0637\u0644\u0628\u0627\u062a \u0627\u0644\u062a\u064a \u062a\u0646\u062a\u0638\u0631 \u0645\u0648\u0627\u0641\u0642\u062a\u064a \u0641\u064a \u0627\u0644\u0634\u0631\u0643\u0629 {company}."
                        },
                        {
                            "label": "\u062a\u0642\u064a\u064a\u0645 \u0645\u0647\u0627\u0631\u0627\u062a \u0627\u0644\u0641\u0631\u064a\u0642",
                            "text": "\u0642\u064a\u0651\u0645 \u0645\u0647\u0627\u0631\u0627\u062a \u0641\u0631\u064a\u0642\u064a \u0641\u064a \u0627\u0644\u0634\u0631\u0643\u0629 {company} \u0645\u0646 \u0627\u0644\u0645\u0647\u0627\u0631\u0627\u062a \u0648\u0627\u0644\u062a\u062f\u0631\u064a\u0628 \u0627\u0644\u0645\u0633\u062c\u0651\u0644."
                        },
                        {
                            "label": "\u062a\u062d\u0644\u064a\u0644 \u062f\u0648\u0631\u0627\u0646 \u0627\u0644\u0645\u0648\u0638\u0641\u064a\u0646",
                            "text": "\u0623\u062c\u0631\u0650 \u062a\u062d\u0644\u064a\u0644 \u062f\u0648\u0631\u0627\u0646 \u0627\u0644\u0645\u0648\u0638\u0641\u064a\u0646 \u0644\u0644\u0634\u0631\u0643\u0629 {company} \u0644\u0644\u0641\u062a\u0631\u0629 \u0645\u0646 "
                        },
                        {
                            "label": "\u062a\u062e\u0637\u064a\u0637 \u0627\u0644\u0642\u0648\u0649 \u0627\u0644\u0639\u0627\u0645\u0644\u0629",
                            "text": "\u0633\u0627\u0639\u062f\u0646\u064a \u0641\u064a \u062a\u062e\u0637\u064a\u0637 \u0627\u0644\u0642\u0648\u0649 \u0627\u0644\u0639\u0627\u0645\u0644\u0629 \u0644\u0644\u0634\u0631\u0643\u0629 {company} \u062d\u062a\u0649 \u062a\u0627\u0631\u064a\u062e {date}."
                        },
                        {
                            "label": "\u0637\u0644\u0628\u0627\u062a \u0639\u0644\u0627\u0642\u0627\u062a \u0627\u0644\u0645\u0648\u0638\u0641\u064a\u0646",
                            "text": "\u0627\u0639\u0631\u0636 \u0637\u0644\u0628\u0627\u062a \u0639\u0644\u0627\u0642\u0627\u062a \u0627\u0644\u0645\u0648\u0638\u0641\u064a\u0646 \u0627\u0644\u0645\u0641\u062a\u0648\u062d\u0629 \u0641\u064a \u0627\u0644\u0634\u0631\u0643\u0629 {company}."
                        },
                        {
                            "label": "\u0645\u062e\u0627\u0637\u0631 \u0627\u0644\u0645\u0648\u0627\u0647\u0628 \u0648\u0627\u0644\u062a\u0639\u0627\u0642\u0628",
                            "text": "\u0631\u0627\u062c\u0639 \u0645\u062e\u0627\u0637\u0631 \u0627\u0644\u0645\u0648\u0627\u0647\u0628 \u0648\u0627\u0644\u062a\u0639\u0627\u0642\u0628 \u0644\u0644\u0634\u0631\u0643\u0629 {company} \u062d\u062a\u0649 \u062a\u0627\u0631\u064a\u062e {date}."
                        },
                        {
                            "label": "\u0627\u0644\u0648\u0638\u0627\u0626\u0641 \u0627\u0644\u0634\u0627\u063a\u0631\u0629",
                            "text": "\u0627\u0639\u0631\u0636 \u0637\u0644\u0628\u0627\u062a \u0627\u0644\u062a\u0648\u0638\u064a\u0641 \u0627\u0644\u0645\u0641\u062a\u0648\u062d\u0629 \u0641\u064a \u0627\u0644\u0634\u0631\u0643\u0629 {company}."
                        },
                        {
                            "label": "\u0645\u0633\u0627\u0631 \u0627\u0644\u062a\u0648\u0638\u064a\u0641",
                            "text": "\u0627\u0639\u0631\u0636 \u0645\u0633\u0627\u0631 \u0627\u0644\u062a\u0648\u0638\u064a\u0641 \u0644\u0644\u0634\u0631\u0643\u0629 {company} \u062d\u062a\u0649 \u062a\u0627\u0631\u064a\u062e {date}."
                        },
                        {
                            "label": "\u0645\u0624\u0647\u0644\u0627\u062a \u0627\u0644\u0645\u0631\u0634\u062d\u064a\u0646",
                            "text": "\u0627\u0639\u0631\u0636 \u0645\u0624\u0647\u0644\u0627\u062a \u0627\u0644\u0645\u0631\u0634\u062d\u064a\u0646 \u0641\u064a \u0627\u0644\u0634\u0631\u0643\u0629 {company} \u0644\u0640 "
                        },
                        {
                            "label": "\u0637\u0644\u0628 \u0645\u0648\u0639\u062f \u0645\u0642\u0627\u0628\u0644\u0629",
                            "text": "\u0627\u0637\u0644\u0628 \u0645\u0648\u0639\u062f \u0645\u0642\u0627\u0628\u0644\u0629 \u0641\u064a \u0627\u0644\u0634\u0631\u0643\u0629 {company} \u0644\u0640 "
                        },
                        {
                            "label": "\u0644\u0648\u062d\u0629 \u0623\u0639\u062f\u0627\u062f \u0627\u0644\u0645\u0648\u0638\u0641\u064a\u0646",
                            "text": "\u0627\u0639\u0631\u0636 \u0644\u0648\u062d\u0629 \u0623\u0639\u062f\u0627\u062f \u0627\u0644\u0645\u0648\u0638\u0641\u064a\u0646 \u0644\u0644\u0634\u0631\u0643\u0629 {company} \u062d\u062a\u0649 \u062a\u0627\u0631\u064a\u062e {date}."
                        },
                        {
                            "label": "\u0635\u062d\u0629 \u0627\u0644\u0642\u0648\u0649 \u0627\u0644\u0639\u0627\u0645\u0644\u0629",
                            "text": "\u0644\u062e\u0651\u0635 \u0648\u0636\u0639 \u0627\u0644\u0642\u0648\u0649 \u0627\u0644\u0639\u0627\u0645\u0644\u0629 \u0641\u064a \u0627\u0644\u0634\u0631\u0643\u0629 {company} \u062d\u062a\u0649 \u062a\u0627\u0631\u064a\u062e {date}."
                        },
                        {
                            "label": "\u0645\u0648\u062c\u0632 \u062a\u0646\u0641\u064a\u0630\u064a",
                            "text": "\u0623\u0639\u062f\u0651 \u0645\u0648\u062c\u0632\u064b\u0627 \u062a\u0646\u0641\u064a\u0630\u064a\u064b\u0627 \u0639\u0646 HR \u0644\u0644\u0634\u0631\u0643\u0629 {company} \u062d\u062a\u0649 \u062a\u0627\u0631\u064a\u062e {date}."
                        },
                        {
                            "label": "\u0645\u0624\u0634\u0631\u0627\u062a \u0627\u0644\u062a\u0646\u0648\u0639",
                            "text": "\u0627\u0639\u0631\u0636 \u0645\u0624\u0634\u0631\u0627\u062a \u0627\u0644\u062a\u0646\u0648\u0639 \u0644\u0644\u0634\u0631\u0643\u0629 {company} \u062d\u062a\u0649 \u062a\u0627\u0631\u064a\u062e {date}."
                        },
                        {
                            "label": "\u062a\u0642\u0631\u064a\u0631 Excel",
                            "text": "\u0623\u0646\u0634\u0626 \u062a\u0642\u0631\u064a\u0631 Excel \u0644\u0644\u0634\u0631\u0643\u0629 {company} \u0639\u0646 "
                        },
                        {
                            "label": "\u062a\u0642\u0631\u064a\u0631 PDF",
                            "text": "\u0623\u0646\u0634\u0626 \u062a\u0642\u0631\u064a\u0631 PDF \u0644\u0644\u0634\u0631\u0643\u0629 {company} \u0639\u0646 "
                        },
                        {
                            "label": "\u062a\u0635\u062f\u064a\u0631 CSV",
                            "text": "\u0635\u062f\u0651\u0631 \u0645\u0644\u0641 CSV \u0644\u0644\u0634\u0631\u0643\u0629 {company} \u0644\u0640 "
                        },
                        {
                            "label": "\u062a\u0646\u0632\u064a\u0644 \u0645\u0644\u062e\u0635 \u0627\u0644\u0642\u0648\u0649 \u0627\u0644\u0639\u0627\u0645\u0644\u0629",
                            "text": "\u0623\u0646\u0634\u0626 \u0645\u0644\u062e\u0635\u064b\u0627 \u0642\u0627\u0628\u0644\u0627\u064b \u0644\u0644\u062a\u0646\u0632\u064a\u0644 \u0644\u0644\u0642\u0648\u0649 \u0627\u0644\u0639\u0627\u0645\u0644\u0629 \u0644\u0644\u0634\u0631\u0643\u0629 {company} \u062d\u062a\u0649 \u062a\u0627\u0631\u064a\u062e {date}."
                        }
                    ]
                },
                "hi": {
                    "greeting": "\u0928\u092e\u0938\u094d\u0924\u0947! \u092e\u0948\u0902 **HR Assistant** \u0939\u0942\u0901\u0964 \u0906\u092a\u0915\u0940 HR roles \u0915\u0947 \u0905\u0928\u0941\u0938\u093e\u0930 \u092e\u0948\u0902 leave, pay statements, team \u0915\u0940 \u091c\u093e\u0928\u0915\u093e\u0930\u0940 \u0914\u0930 HR requests \u091c\u0948\u0938\u0947 \u0938\u0935\u093e\u0932\u094b\u0902 \u092e\u0947\u0902 \u092e\u0926\u0926 \u0915\u0930\u0924\u093e \u0939\u0942\u0901\u0964 \u092e\u0948\u0902 HR records \u0928\u0939\u0940\u0902 \u092c\u0926\u0932\u0924\u093e; \u091c\u093f\u0938 request \u0915\u0940 \u0906\u092a \u092a\u0941\u0937\u094d\u091f\u093f \u0915\u0930\u0924\u0947 \u0939\u0948\u0902, \u0935\u0939 D365 \u092e\u0947\u0902 \u0926\u0930\u094d\u091c \u0939\u094b\u0924\u0940 \u0939\u0948 \u0924\u093e\u0915\u093f \u0915\u094b\u0908 \u0935\u094d\u092f\u0915\u094d\u0924\u093f \u0928\u093f\u0930\u094d\u0923\u092f \u0932\u0947\u0964",
                    "placeholder": "HR \u0938\u0947 \u091c\u0941\u0921\u093c\u093e \u0938\u0935\u093e\u0932 \u092a\u0942\u091b\u0947\u0902\u2026",
                    "footer": "\u0917\u094b\u092a\u0928\u0940\u092f HR \u0921\u0947\u091f\u093e\u0964 \u092d\u0930\u094b\u0938\u093e \u0915\u0930\u0928\u0947 \u0938\u0947 \u092a\u0939\u0932\u0947 D365 \u092e\u0947\u0902 \u091c\u093e\u0901\u091a\u0947\u0902\u0964",
                    "actions": [
                        {
                            "label": "\u092e\u0947\u0930\u093e leave balance",
                            "text": "\u0915\u0902\u092a\u0928\u0940 {company} \u092e\u0947\u0902 {date} \u0924\u0915 \u092e\u0947\u0930\u093e leave balance \u0926\u093f\u0916\u093e\u0907\u090f\u0964"
                        },
                        {
                            "label": "Leave \u0915\u0947 \u0932\u093f\u090f \u0906\u0935\u0947\u0926\u0928",
                            "text": "\u092e\u0948\u0902 \u0915\u0902\u092a\u0928\u0940 {company} \u092e\u0947\u0902 leave \u0915\u0947 \u0932\u093f\u090f \u0906\u0935\u0947\u0926\u0928 \u0915\u0930\u0928\u093e \u091a\u093e\u0939\u0924\u093e \u0939\u0942\u0901, \u0924\u093e\u0930\u0940\u0916 \u0938\u0947 "
                        },
                        {
                            "label": "\u092e\u0947\u0930\u0940 payslips",
                            "text": "\u0915\u0902\u092a\u0928\u0940 {company} \u092e\u0947\u0902 \u092e\u0947\u0930\u0940 payslips \u0926\u093f\u0916\u093e\u0907\u090f\u0964"
                        },
                        {
                            "label": "\u092e\u0947\u0930\u0947 benefits",
                            "text": "\u0915\u0902\u092a\u0928\u0940 {company} \u092e\u0947\u0902 \u092e\u0947\u0930\u0947 benefits \u0926\u093f\u0916\u093e\u0907\u090f\u0964"
                        },
                        {
                            "label": "\u092e\u0947\u0930\u0947 reimbursement \u0915\u0940 \u0938\u094d\u0925\u093f\u0924\u093f",
                            "text": "\u0915\u0902\u092a\u0928\u0940 {company} \u092e\u0947\u0902 \u092e\u0947\u0930\u0940 reimbursement requests \u0915\u0940 \u0938\u094d\u0925\u093f\u0924\u093f \u0926\u093f\u0916\u093e\u0907\u090f\u0964"
                        },
                        {
                            "label": "Team leave calendar",
                            "text": "\u0915\u0902\u092a\u0928\u0940 {company} \u092e\u0947\u0902 {date} \u0938\u0947 \u092e\u0947\u0930\u0940 team \u0915\u093e leave calendar \u0926\u093f\u0916\u093e\u0907\u090f\u0964"
                        },
                        {
                            "label": "Team \u0915\u0940 skills",
                            "text": "\u0915\u0902\u092a\u0928\u0940 {company} \u092e\u0947\u0902 \u092e\u0947\u0930\u0940 team \u0915\u0940 skills \u0926\u093f\u0916\u093e\u0907\u090f\u0964"
                        },
                        {
                            "label": "Team performance \u0938\u093e\u0930\u093e\u0902\u0936",
                            "text": "\u0915\u0902\u092a\u0928\u0940 {company} \u092e\u0947\u0902 {date} \u0924\u0915 \u092e\u0947\u0930\u0940 team \u0915\u093e performance \u0938\u093e\u0930\u093e\u0902\u0936 \u0926\u0940\u091c\u093f\u090f\u0964"
                        },
                        {
                            "label": "\u092e\u0947\u0930\u0940 approval queue",
                            "text": "\u0915\u0902\u092a\u0928\u0940 {company} \u092e\u0947\u0902 \u092e\u0947\u0930\u0940 approval \u0915\u0947 \u0932\u093f\u090f \u0930\u0941\u0915\u0940 requests \u0926\u093f\u0916\u093e\u0907\u090f\u0964"
                        },
                        {
                            "label": "Team skill assessment",
                            "text": "\u0915\u0902\u092a\u0928\u0940 {company} \u092e\u0947\u0902 \u0926\u0930\u094d\u091c skills \u0914\u0930 training \u0915\u0947 \u0906\u0927\u093e\u0930 \u092a\u0930 \u092e\u0947\u0930\u0940 team \u0915\u0940 skills \u0915\u093e \u0906\u0915\u0932\u0928 \u0915\u0940\u091c\u093f\u090f\u0964"
                        },
                        {
                            "label": "Attrition analysis",
                            "text": "\u0915\u0902\u092a\u0928\u0940 {company} \u0915\u0947 \u0932\u093f\u090f \u0907\u0938 \u0905\u0935\u0927\u093f \u0915\u093e attrition analysis \u0915\u0940\u091c\u093f\u090f, \u0924\u093e\u0930\u0940\u0916 \u0938\u0947 "
                        },
                        {
                            "label": "Workforce planning",
                            "text": "\u0915\u0902\u092a\u0928\u0940 {company} \u0915\u0947 \u0932\u093f\u090f {date} \u0924\u0915 workforce planning \u092e\u0947\u0902 \u092e\u0926\u0926 \u0915\u0940\u091c\u093f\u090f\u0964"
                        },
                        {
                            "label": "\u0916\u0941\u0932\u0940 employee relations requests",
                            "text": "\u0915\u0902\u092a\u0928\u0940 {company} \u092e\u0947\u0902 \u0916\u0941\u0932\u0940 employee relations requests \u0926\u093f\u0916\u093e\u0907\u090f\u0964"
                        },
                        {
                            "label": "Talent \u0914\u0930 succession risk",
                            "text": "\u0915\u0902\u092a\u0928\u0940 {company} \u0915\u0947 \u0932\u093f\u090f {date} \u0924\u0915 talent \u0914\u0930 succession risk \u0915\u0940 \u0938\u092e\u0940\u0915\u094d\u0937\u093e \u0915\u0940\u091c\u093f\u090f\u0964"
                        },
                        {
                            "label": "\u0916\u0941\u0932\u0940 requisitions",
                            "text": "\u0915\u0902\u092a\u0928\u0940 {company} \u092e\u0947\u0902 \u0916\u0941\u0932\u0940 requisitions \u0926\u093f\u0916\u093e\u0907\u090f\u0964"
                        },
                        {
                            "label": "Hiring pipeline",
                            "text": "\u0915\u0902\u092a\u0928\u0940 {company} \u0915\u0940 {date} \u0924\u0915 hiring pipeline \u0926\u093f\u0916\u093e\u0907\u090f\u0964"
                        },
                        {
                            "label": "Candidate \u0915\u0940 \u092f\u094b\u0917\u094d\u092f\u0924\u093e\u090f\u0901",
                            "text": "\u0915\u0902\u092a\u0928\u0940 {company} \u092e\u0947\u0902 candidate \u0915\u0940 \u092f\u094b\u0917\u094d\u092f\u0924\u093e\u090f\u0901 \u0926\u093f\u0916\u093e\u0907\u090f, \u0907\u0938\u0915\u0947 \u0932\u093f\u090f "
                        },
                        {
                            "label": "Interview slot \u0915\u093e \u0905\u0928\u0941\u0930\u094b\u0927",
                            "text": "\u0915\u0902\u092a\u0928\u0940 {company} \u092e\u0947\u0902 interview slot \u0915\u093e \u0905\u0928\u0941\u0930\u094b\u0927 \u0915\u0940\u091c\u093f\u090f, \u0907\u0938\u0915\u0947 \u0932\u093f\u090f "
                        },
                        {
                            "label": "Headcount dashboard",
                            "text": "\u0915\u0902\u092a\u0928\u0940 {company} \u0915\u093e {date} \u0924\u0915 headcount dashboard \u0926\u093f\u0916\u093e\u0907\u090f\u0964"
                        },
                        {
                            "label": "Workforce health",
                            "text": "\u0915\u0902\u092a\u0928\u0940 {company} \u0915\u0940 {date} \u0924\u0915 workforce health \u0915\u093e \u0938\u093e\u0930\u093e\u0902\u0936 \u0926\u0940\u091c\u093f\u090f\u0964"
                        },
                        {
                            "label": "Executive briefing",
                            "text": "\u0915\u0902\u092a\u0928\u0940 {company} \u0915\u0947 \u0932\u093f\u090f {date} \u0924\u0915 executive HR briefing \u0924\u0948\u092f\u093e\u0930 \u0915\u0940\u091c\u093f\u090f\u0964"
                        },
                        {
                            "label": "Diversity metrics",
                            "text": "\u0915\u0902\u092a\u0928\u0940 {company} \u0915\u0947 {date} \u0924\u0915 diversity metrics \u0926\u093f\u0916\u093e\u0907\u090f\u0964"
                        },
                        {
                            "label": "Excel report \u092c\u0928\u093e\u090f\u0901",
                            "text": "\u0915\u0902\u092a\u0928\u0940 {company} \u0915\u0947 \u0932\u093f\u090f Excel report \u092c\u0928\u093e\u0907\u090f, \u0935\u093f\u0937\u092f "
                        },
                        {
                            "label": "PDF report \u092c\u0928\u093e\u090f\u0901",
                            "text": "\u0915\u0902\u092a\u0928\u0940 {company} \u0915\u0947 \u0932\u093f\u090f PDF report \u092c\u0928\u093e\u0907\u090f, \u0935\u093f\u0937\u092f "
                        },
                        {
                            "label": "CSV export",
                            "text": "\u0915\u0902\u092a\u0928\u0940 {company} \u0915\u0947 \u0932\u093f\u090f CSV file export \u0915\u0940\u091c\u093f\u090f, \u0921\u0947\u091f\u093e "
                        },
                        {
                            "label": "Workforce summary download",
                            "text": "\u0915\u0902\u092a\u0928\u0940 {company} \u0915\u0947 \u0932\u093f\u090f {date} \u0924\u0915 download \u0915\u0930\u0928\u0947 \u092f\u094b\u0917\u094d\u092f workforce summary \u092c\u0928\u093e\u0907\u090f\u0964"
                        }
                    ]
                },
                "te": {
                    "greeting": "\u0c28\u0c2e\u0c38\u0c4d\u0c15\u0c3e\u0c30\u0c02! \u0c28\u0c47\u0c28\u0c41 **HR Assistant**. \u0c2e\u0c40 HR roles \u0c05\u0c28\u0c41\u0c2e\u0c24\u0c3f\u0c02\u0c1a\u0c3f\u0c28\u0c02\u0c24 \u0c35\u0c30\u0c15\u0c41 leave, pay statements, team \u0c38\u0c2e\u0c3e\u0c1a\u0c3e\u0c30\u0c02, HR requests \u0c35\u0c02\u0c1f\u0c3f \u0c2a\u0c4d\u0c30\u0c36\u0c4d\u0c28\u0c32\u0c4d\u0c32\u0c4b \u0c38\u0c39\u0c3e\u0c2f\u0c02 \u0c1a\u0c47\u0c38\u0c4d\u0c24\u0c3e\u0c28\u0c41. HR records \u0c28\u0c41 \u0c28\u0c47\u0c28\u0c41 \u0c2e\u0c3e\u0c30\u0c4d\u0c1a\u0c28\u0c41; \u0c2e\u0c40\u0c30\u0c41 \u0c28\u0c3f\u0c30\u0c4d\u0c27\u0c3e\u0c30\u0c3f\u0c02\u0c1a\u0c3f\u0c28 request \u0c28\u0c3f\u0c30\u0c4d\u0c23\u0c2f\u0c02 \u0c15\u0c4b\u0c38\u0c02 D365 \u0c32\u0c4b \u0c28\u0c2e\u0c4b\u0c26\u0c41 \u0c05\u0c35\u0c41\u0c24\u0c41\u0c02\u0c26\u0c3f.",
                    "placeholder": "HR \u0c2a\u0c4d\u0c30\u0c36\u0c4d\u0c28 \u0c05\u0c21\u0c17\u0c02\u0c21\u0c3f\u2026",
                    "footer": "\u0c17\u0c4b\u0c2a\u0c4d\u0c2f\u0c2e\u0c48\u0c28 HR \u0c21\u0c47\u0c1f\u0c3e. \u0c06\u0c27\u0c3e\u0c30\u0c2a\u0c21\u0c47 \u0c2e\u0c41\u0c02\u0c26\u0c41 D365 \u0c32\u0c4b \u0c38\u0c30\u0c3f\u0c1a\u0c42\u0c21\u0c02\u0c21\u0c3f.",
                    "actions": [
                        {
                            "label": "\u0c28\u0c3e leave balance",
                            "text": "\u0c15\u0c02\u0c2a\u0c46\u0c28\u0c40 {company} \u0c32\u0c4b {date} \u0c28\u0c3e\u0c1f\u0c3f\u0c15\u0c3f \u0c28\u0c3e leave balance \u0c1a\u0c42\u0c2a\u0c3f\u0c02\u0c1a\u0c02\u0c21\u0c3f."
                        },
                        {
                            "label": "Leave \u0c15\u0c4b\u0c38\u0c02 \u0c26\u0c30\u0c16\u0c3e\u0c38\u0c4d\u0c24\u0c41",
                            "text": "\u0c15\u0c02\u0c2a\u0c46\u0c28\u0c40 {company} \u0c32\u0c4b leave \u0c15\u0c4b\u0c38\u0c02 \u0c26\u0c30\u0c16\u0c3e\u0c38\u0c4d\u0c24\u0c41 \u0c1a\u0c47\u0c2f\u0c3e\u0c32\u0c28\u0c41\u0c15\u0c41\u0c02\u0c1f\u0c41\u0c28\u0c4d\u0c28\u0c3e\u0c28\u0c41, \u0c24\u0c47\u0c26\u0c40 \u0c28\u0c41\u0c02\u0c21\u0c3f "
                        },
                        {
                            "label": "\u0c28\u0c3e payslips",
                            "text": "\u0c15\u0c02\u0c2a\u0c46\u0c28\u0c40 {company} \u0c32\u0c4b \u0c28\u0c3e payslips \u0c1a\u0c42\u0c2a\u0c3f\u0c02\u0c1a\u0c02\u0c21\u0c3f."
                        },
                        {
                            "label": "\u0c28\u0c3e benefits",
                            "text": "\u0c15\u0c02\u0c2a\u0c46\u0c28\u0c40 {company} \u0c32\u0c4b \u0c28\u0c3e benefits \u0c1a\u0c42\u0c2a\u0c3f\u0c02\u0c1a\u0c02\u0c21\u0c3f."
                        },
                        {
                            "label": "\u0c28\u0c3e reimbursement \u0c38\u0c4d\u0c25\u0c3f\u0c24\u0c3f",
                            "text": "\u0c15\u0c02\u0c2a\u0c46\u0c28\u0c40 {company} \u0c32\u0c4b \u0c28\u0c3e reimbursement requests \u0c38\u0c4d\u0c25\u0c3f\u0c24\u0c3f \u0c1a\u0c42\u0c2a\u0c3f\u0c02\u0c1a\u0c02\u0c21\u0c3f."
                        },
                        {
                            "label": "Team leave calendar",
                            "text": "\u0c15\u0c02\u0c2a\u0c46\u0c28\u0c40 {company} \u0c32\u0c4b {date} \u0c28\u0c41\u0c02\u0c21\u0c3f \u0c28\u0c3e team leave calendar \u0c1a\u0c42\u0c2a\u0c3f\u0c02\u0c1a\u0c02\u0c21\u0c3f."
                        },
                        {
                            "label": "Team skills",
                            "text": "\u0c15\u0c02\u0c2a\u0c46\u0c28\u0c40 {company} \u0c32\u0c4b \u0c28\u0c3e team skills \u0c1a\u0c42\u0c2a\u0c3f\u0c02\u0c1a\u0c02\u0c21\u0c3f."
                        },
                        {
                            "label": "Team performance \u0c38\u0c3e\u0c30\u0c3e\u0c02\u0c36\u0c02",
                            "text": "\u0c15\u0c02\u0c2a\u0c46\u0c28\u0c40 {company} \u0c32\u0c4b {date} \u0c28\u0c3e\u0c1f\u0c3f\u0c15\u0c3f \u0c28\u0c3e team performance \u0c38\u0c3e\u0c30\u0c3e\u0c02\u0c36\u0c02 \u0c07\u0c35\u0c4d\u0c35\u0c02\u0c21\u0c3f."
                        },
                        {
                            "label": "\u0c28\u0c3e approval queue",
                            "text": "\u0c15\u0c02\u0c2a\u0c46\u0c28\u0c40 {company} \u0c32\u0c4b \u0c28\u0c3e approval \u0c15\u0c4b\u0c38\u0c02 \u0c0e\u0c26\u0c41\u0c30\u0c41\u0c1a\u0c42\u0c38\u0c4d\u0c24\u0c41\u0c28\u0c4d\u0c28 requests \u0c1a\u0c42\u0c2a\u0c3f\u0c02\u0c1a\u0c02\u0c21\u0c3f."
                        },
                        {
                            "label": "Team skill assessment",
                            "text": "\u0c15\u0c02\u0c2a\u0c46\u0c28\u0c40 {company} \u0c32\u0c4b \u0c28\u0c2e\u0c4b\u0c26\u0c48\u0c28 skills, training \u0c06\u0c27\u0c3e\u0c30\u0c02\u0c17\u0c3e \u0c28\u0c3e team skills \u0c05\u0c02\u0c1a\u0c28\u0c3e \u0c35\u0c47\u0c2f\u0c02\u0c21\u0c3f."
                        },
                        {
                            "label": "Attrition analysis",
                            "text": "\u0c15\u0c02\u0c2a\u0c46\u0c28\u0c40 {company} \u0c15\u0c3f \u0c08 \u0c15\u0c3e\u0c32\u0c3e\u0c28\u0c3f\u0c15\u0c3f attrition analysis \u0c1a\u0c47\u0c2f\u0c02\u0c21\u0c3f, \u0c24\u0c47\u0c26\u0c40 \u0c28\u0c41\u0c02\u0c21\u0c3f "
                        },
                        {
                            "label": "Workforce planning",
                            "text": "\u0c15\u0c02\u0c2a\u0c46\u0c28\u0c40 {company} \u0c15\u0c3f {date} \u0c28\u0c3e\u0c1f\u0c3f\u0c15\u0c3f workforce planning \u0c32\u0c4b \u0c38\u0c39\u0c3e\u0c2f\u0c02 \u0c1a\u0c47\u0c2f\u0c02\u0c21\u0c3f."
                        },
                        {
                            "label": "Open employee relations requests",
                            "text": "\u0c15\u0c02\u0c2a\u0c46\u0c28\u0c40 {company} \u0c32\u0c4b open employee relations requests \u0c1a\u0c42\u0c2a\u0c3f\u0c02\u0c1a\u0c02\u0c21\u0c3f."
                        },
                        {
                            "label": "Talent, succession risk",
                            "text": "\u0c15\u0c02\u0c2a\u0c46\u0c28\u0c40 {company} \u0c15\u0c3f {date} \u0c28\u0c3e\u0c1f\u0c3f\u0c15\u0c3f talent, succession risk \u0c38\u0c2e\u0c40\u0c15\u0c4d\u0c37\u0c3f\u0c02\u0c1a\u0c02\u0c21\u0c3f."
                        },
                        {
                            "label": "Open requisitions",
                            "text": "\u0c15\u0c02\u0c2a\u0c46\u0c28\u0c40 {company} \u0c32\u0c4b open requisitions \u0c1a\u0c42\u0c2a\u0c3f\u0c02\u0c1a\u0c02\u0c21\u0c3f."
                        },
                        {
                            "label": "Hiring pipeline",
                            "text": "\u0c15\u0c02\u0c2a\u0c46\u0c28\u0c40 {company} \u0c2f\u0c4a\u0c15\u0c4d\u0c15 {date} \u0c28\u0c3e\u0c1f\u0c3f hiring pipeline \u0c1a\u0c42\u0c2a\u0c3f\u0c02\u0c1a\u0c02\u0c21\u0c3f."
                        },
                        {
                            "label": "Candidate \u0c05\u0c30\u0c4d\u0c39\u0c24\u0c32\u0c41",
                            "text": "\u0c15\u0c02\u0c2a\u0c46\u0c28\u0c40 {company} \u0c32\u0c4b candidate \u0c05\u0c30\u0c4d\u0c39\u0c24\u0c32\u0c41 \u0c1a\u0c42\u0c2a\u0c3f\u0c02\u0c1a\u0c02\u0c21\u0c3f, \u0c26\u0c40\u0c28\u0c3f \u0c15\u0c4b\u0c38\u0c02 "
                        },
                        {
                            "label": "Interview slot \u0c05\u0c2d\u0c4d\u0c2f\u0c30\u0c4d\u0c25\u0c28",
                            "text": "\u0c15\u0c02\u0c2a\u0c46\u0c28\u0c40 {company} \u0c32\u0c4b interview slot \u0c05\u0c2d\u0c4d\u0c2f\u0c30\u0c4d\u0c25\u0c3f\u0c02\u0c1a\u0c02\u0c21\u0c3f, \u0c26\u0c40\u0c28\u0c3f \u0c15\u0c4b\u0c38\u0c02 "
                        },
                        {
                            "label": "Headcount dashboard",
                            "text": "\u0c15\u0c02\u0c2a\u0c46\u0c28\u0c40 {company} \u0c2f\u0c4a\u0c15\u0c4d\u0c15 {date} \u0c28\u0c3e\u0c1f\u0c3f headcount dashboard \u0c1a\u0c42\u0c2a\u0c3f\u0c02\u0c1a\u0c02\u0c21\u0c3f."
                        },
                        {
                            "label": "Workforce health",
                            "text": "\u0c15\u0c02\u0c2a\u0c46\u0c28\u0c40 {company} \u0c2f\u0c4a\u0c15\u0c4d\u0c15 {date} \u0c28\u0c3e\u0c1f\u0c3f workforce health \u0c38\u0c3e\u0c30\u0c3e\u0c02\u0c36\u0c02 \u0c07\u0c35\u0c4d\u0c35\u0c02\u0c21\u0c3f."
                        },
                        {
                            "label": "Executive briefing",
                            "text": "\u0c15\u0c02\u0c2a\u0c46\u0c28\u0c40 {company} \u0c15\u0c3f {date} \u0c28\u0c3e\u0c1f\u0c3f\u0c15\u0c3f executive HR briefing \u0c38\u0c3f\u0c26\u0c4d\u0c27\u0c02 \u0c1a\u0c47\u0c2f\u0c02\u0c21\u0c3f."
                        },
                        {
                            "label": "Diversity metrics",
                            "text": "\u0c15\u0c02\u0c2a\u0c46\u0c28\u0c40 {company} \u0c2f\u0c4a\u0c15\u0c4d\u0c15 {date} \u0c28\u0c3e\u0c1f\u0c3f diversity metrics \u0c1a\u0c42\u0c2a\u0c3f\u0c02\u0c1a\u0c02\u0c21\u0c3f."
                        },
                        {
                            "label": "Excel report \u0c24\u0c2f\u0c3e\u0c30\u0c41 \u0c1a\u0c47\u0c2f\u0c02\u0c21\u0c3f",
                            "text": "\u0c15\u0c02\u0c2a\u0c46\u0c28\u0c40 {company} \u0c15\u0c3f Excel report \u0c24\u0c2f\u0c3e\u0c30\u0c41 \u0c1a\u0c47\u0c2f\u0c02\u0c21\u0c3f, \u0c35\u0c3f\u0c37\u0c2f\u0c02 "
                        },
                        {
                            "label": "PDF report \u0c24\u0c2f\u0c3e\u0c30\u0c41 \u0c1a\u0c47\u0c2f\u0c02\u0c21\u0c3f",
                            "text": "\u0c15\u0c02\u0c2a\u0c46\u0c28\u0c40 {company} \u0c15\u0c3f PDF report \u0c24\u0c2f\u0c3e\u0c30\u0c41 \u0c1a\u0c47\u0c2f\u0c02\u0c21\u0c3f, \u0c35\u0c3f\u0c37\u0c2f\u0c02 "
                        },
                        {
                            "label": "CSV export",
                            "text": "\u0c15\u0c02\u0c2a\u0c46\u0c28\u0c40 {company} \u0c15\u0c3f CSV file export \u0c1a\u0c47\u0c2f\u0c02\u0c21\u0c3f, \u0c21\u0c47\u0c1f\u0c3e "
                        },
                        {
                            "label": "Workforce summary download",
                            "text": "\u0c15\u0c02\u0c2a\u0c46\u0c28\u0c40 {company} \u0c15\u0c3f {date} \u0c28\u0c3e\u0c1f\u0c3f\u0c15\u0c3f download \u0c1a\u0c47\u0c2f\u0c17\u0c32 workforce summary \u0c24\u0c2f\u0c3e\u0c30\u0c41 \u0c1a\u0c47\u0c2f\u0c02\u0c21\u0c3f."
                        }
                    ]
                },
                "ml": {
                    "greeting": "\u0d28\u0d2e\u0d38\u0d4d\u0d15\u0d3e\u0d30\u0d02! \u0d1e\u0d3e\u0d7b **HR Assistant** \u0d06\u0d23\u0d4d. \u0d28\u0d3f\u0d19\u0d4d\u0d19\u0d33\u0d41\u0d1f\u0d46 HR roles \u0d05\u0d28\u0d41\u0d35\u0d26\u0d3f\u0d15\u0d4d\u0d15\u0d41\u0d28\u0d4d\u0d28\u0d24\u0d4d\u0d30 leave, pay statements, team \u0d35\u0d3f\u0d35\u0d30\u0d19\u0d4d\u0d19\u0d7e, HR requests \u0d24\u0d41\u0d1f\u0d19\u0d4d\u0d19\u0d3f\u0d2f \u0d1a\u0d4b\u0d26\u0d4d\u0d2f\u0d19\u0d4d\u0d19\u0d33\u0d3f\u0d7d \u0d38\u0d39\u0d3e\u0d2f\u0d3f\u0d15\u0d4d\u0d15\u0d3e\u0d02. HR records \u0d1e\u0d3e\u0d7b \u0d2e\u0d3e\u0d31\u0d4d\u0d31\u0d3f\u0d32\u0d4d\u0d32; \u0d28\u0d3f\u0d19\u0d4d\u0d19\u0d7e \u0d38\u0d4d\u0d25\u0d3f\u0d30\u0d40\u0d15\u0d30\u0d3f\u0d15\u0d4d\u0d15\u0d41\u0d28\u0d4d\u0d28 request \u0d12\u0d30\u0d3e\u0d7e \u0d24\u0d40\u0d30\u0d41\u0d2e\u0d3e\u0d28\u0d3f\u0d15\u0d4d\u0d15\u0d3e\u0d28\u0d3e\u0d2f\u0d3f D365-\u0d7d \u0d30\u0d47\u0d16\u0d2a\u0d4d\u0d2a\u0d46\u0d1f\u0d41\u0d24\u0d4d\u0d24\u0d41\u0d02.",
                    "placeholder": "HR \u0d38\u0d02\u0d2c\u0d28\u0d4d\u0d27\u0d3f\u0d1a\u0d4d\u0d1a\u0d4d \u0d1a\u0d4b\u0d26\u0d3f\u0d15\u0d4d\u0d15\u0d42\u2026",
                    "footer": "\u0d30\u0d39\u0d38\u0d4d\u0d2f HR \u0d35\u0d3f\u0d35\u0d30\u0d19\u0d4d\u0d19\u0d7e. \u0d06\u0d36\u0d4d\u0d30\u0d2f\u0d3f\u0d15\u0d4d\u0d15\u0d41\u0d28\u0d4d\u0d28\u0d24\u0d3f\u0d28\u0d4d \u0d2e\u0d41\u0d2e\u0d4d\u0d2a\u0d4d D365-\u0d7d \u0d2a\u0d30\u0d3f\u0d36\u0d4b\u0d27\u0d3f\u0d15\u0d4d\u0d15\u0d41\u0d15.",
                    "actions": [
                        {
                            "label": "\u0d0e\u0d28\u0d4d\u0d31\u0d46 leave balance",
                            "text": "\u0d15\u0d2e\u0d4d\u0d2a\u0d28\u0d3f {company}-\u0d7d {date} \u0d35\u0d30\u0d46\u0d2f\u0d41\u0d33\u0d4d\u0d33 \u0d0e\u0d28\u0d4d\u0d31\u0d46 leave balance \u0d15\u0d3e\u0d23\u0d3f\u0d15\u0d4d\u0d15\u0d42."
                        },
                        {
                            "label": "Leave \u0d05\u0d2a\u0d47\u0d15\u0d4d\u0d37\u0d3f\u0d15\u0d4d\u0d15\u0d41\u0d15",
                            "text": "\u0d15\u0d2e\u0d4d\u0d2a\u0d28\u0d3f {company}-\u0d7d leave-\u0d28\u0d4d \u0d05\u0d2a\u0d47\u0d15\u0d4d\u0d37\u0d3f\u0d15\u0d4d\u0d15\u0d23\u0d02, \u0d24\u0d40\u0d2f\u0d24\u0d3f \u0d2e\u0d41\u0d24\u0d7d "
                        },
                        {
                            "label": "\u0d0e\u0d28\u0d4d\u0d31\u0d46 payslips",
                            "text": "\u0d15\u0d2e\u0d4d\u0d2a\u0d28\u0d3f {company}-\u0d32\u0d46 \u0d0e\u0d28\u0d4d\u0d31\u0d46 payslips \u0d15\u0d3e\u0d23\u0d3f\u0d15\u0d4d\u0d15\u0d42."
                        },
                        {
                            "label": "\u0d0e\u0d28\u0d4d\u0d31\u0d46 benefits",
                            "text": "\u0d15\u0d2e\u0d4d\u0d2a\u0d28\u0d3f {company}-\u0d32\u0d46 \u0d0e\u0d28\u0d4d\u0d31\u0d46 benefits \u0d15\u0d3e\u0d23\u0d3f\u0d15\u0d4d\u0d15\u0d42."
                        },
                        {
                            "label": "Reimbursement \u0d38\u0d4d\u0d25\u0d3f\u0d24\u0d3f",
                            "text": "\u0d15\u0d2e\u0d4d\u0d2a\u0d28\u0d3f {company}-\u0d32\u0d46 \u0d0e\u0d28\u0d4d\u0d31\u0d46 reimbursement requests-\u0d28\u0d4d\u0d31\u0d46 \u0d38\u0d4d\u0d25\u0d3f\u0d24\u0d3f \u0d15\u0d3e\u0d23\u0d3f\u0d15\u0d4d\u0d15\u0d42."
                        },
                        {
                            "label": "Team leave calendar",
                            "text": "\u0d15\u0d2e\u0d4d\u0d2a\u0d28\u0d3f {company}-\u0d7d {date} \u0d2e\u0d41\u0d24\u0d7d \u0d0e\u0d28\u0d4d\u0d31\u0d46 team leave calendar \u0d15\u0d3e\u0d23\u0d3f\u0d15\u0d4d\u0d15\u0d42."
                        },
                        {
                            "label": "Team skills",
                            "text": "\u0d15\u0d2e\u0d4d\u0d2a\u0d28\u0d3f {company}-\u0d32\u0d46 \u0d0e\u0d28\u0d4d\u0d31\u0d46 team-\u0d28\u0d4d\u0d31\u0d46 skills \u0d15\u0d3e\u0d23\u0d3f\u0d15\u0d4d\u0d15\u0d42."
                        },
                        {
                            "label": "Team performance \u0d1a\u0d41\u0d30\u0d41\u0d15\u0d4d\u0d15\u0d02",
                            "text": "\u0d15\u0d2e\u0d4d\u0d2a\u0d28\u0d3f {company}-\u0d7d {date} \u0d35\u0d30\u0d46\u0d2f\u0d41\u0d33\u0d4d\u0d33 \u0d0e\u0d28\u0d4d\u0d31\u0d46 team performance \u0d1a\u0d41\u0d30\u0d41\u0d15\u0d4d\u0d15\u0d02 \u0d24\u0d30\u0d42."
                        },
                        {
                            "label": "\u0d0e\u0d28\u0d4d\u0d31\u0d46 approval queue",
                            "text": "\u0d15\u0d2e\u0d4d\u0d2a\u0d28\u0d3f {company}-\u0d7d \u0d0e\u0d28\u0d4d\u0d31\u0d46 approval \u0d15\u0d3e\u0d24\u0d4d\u0d24\u0d3f\u0d30\u0d3f\u0d15\u0d4d\u0d15\u0d41\u0d28\u0d4d\u0d28 requests \u0d15\u0d3e\u0d23\u0d3f\u0d15\u0d4d\u0d15\u0d42."
                        },
                        {
                            "label": "Team skill assessment",
                            "text": "\u0d15\u0d2e\u0d4d\u0d2a\u0d28\u0d3f {company}-\u0d7d \u0d30\u0d47\u0d16\u0d2a\u0d4d\u0d2a\u0d46\u0d1f\u0d41\u0d24\u0d4d\u0d24\u0d3f\u0d2f skills, training \u0d05\u0d1f\u0d3f\u0d38\u0d4d\u0d25\u0d3e\u0d28\u0d2e\u0d3e\u0d15\u0d4d\u0d15\u0d3f \u0d0e\u0d28\u0d4d\u0d31\u0d46 team-\u0d28\u0d4d\u0d31\u0d46 skills \u0d35\u0d3f\u0d32\u0d2f\u0d3f\u0d30\u0d41\u0d24\u0d4d\u0d24\u0d42."
                        },
                        {
                            "label": "Attrition analysis",
                            "text": "\u0d15\u0d2e\u0d4d\u0d2a\u0d28\u0d3f {company}-\u0d28\u0d4d \u0d08 \u0d15\u0d3e\u0d32\u0d2f\u0d33\u0d35\u0d3f\u0d32\u0d46 attrition analysis \u0d1a\u0d46\u0d2f\u0d4d\u0d2f\u0d42, \u0d24\u0d40\u0d2f\u0d24\u0d3f \u0d2e\u0d41\u0d24\u0d7d "
                        },
                        {
                            "label": "Workforce planning",
                            "text": "\u0d15\u0d2e\u0d4d\u0d2a\u0d28\u0d3f {company}-\u0d28\u0d4d {date} \u0d35\u0d30\u0d46\u0d2f\u0d41\u0d33\u0d4d\u0d33 workforce planning-\u0d7d \u0d38\u0d39\u0d3e\u0d2f\u0d3f\u0d15\u0d4d\u0d15\u0d42."
                        },
                        {
                            "label": "Open employee relations requests",
                            "text": "\u0d15\u0d2e\u0d4d\u0d2a\u0d28\u0d3f {company}-\u0d32\u0d46 open employee relations requests \u0d15\u0d3e\u0d23\u0d3f\u0d15\u0d4d\u0d15\u0d42."
                        },
                        {
                            "label": "Talent, succession risk",
                            "text": "\u0d15\u0d2e\u0d4d\u0d2a\u0d28\u0d3f {company}-\u0d28\u0d4d\u0d31\u0d46 {date} \u0d35\u0d30\u0d46\u0d2f\u0d41\u0d33\u0d4d\u0d33 talent, succession risk \u0d2a\u0d30\u0d3f\u0d36\u0d4b\u0d27\u0d3f\u0d15\u0d4d\u0d15\u0d42."
                        },
                        {
                            "label": "Open requisitions",
                            "text": "\u0d15\u0d2e\u0d4d\u0d2a\u0d28\u0d3f {company}-\u0d32\u0d46 open requisitions \u0d15\u0d3e\u0d23\u0d3f\u0d15\u0d4d\u0d15\u0d42."
                        },
                        {
                            "label": "Hiring pipeline",
                            "text": "\u0d15\u0d2e\u0d4d\u0d2a\u0d28\u0d3f {company}-\u0d28\u0d4d\u0d31\u0d46 {date} \u0d35\u0d30\u0d46\u0d2f\u0d41\u0d33\u0d4d\u0d33 hiring pipeline \u0d15\u0d3e\u0d23\u0d3f\u0d15\u0d4d\u0d15\u0d42."
                        },
                        {
                            "label": "Candidate \u0d2f\u0d4b\u0d17\u0d4d\u0d2f\u0d24\u0d15\u0d7e",
                            "text": "\u0d15\u0d2e\u0d4d\u0d2a\u0d28\u0d3f {company}-\u0d32\u0d46 candidate \u0d2f\u0d4b\u0d17\u0d4d\u0d2f\u0d24\u0d15\u0d7e \u0d15\u0d3e\u0d23\u0d3f\u0d15\u0d4d\u0d15\u0d42, \u0d07\u0d24\u0d3f\u0d28\u0d3e\u0d2f\u0d3f "
                        },
                        {
                            "label": "Interview slot \u0d05\u0d2d\u0d4d\u0d2f\u0d7c\u0d24\u0d4d\u0d25\u0d28",
                            "text": "\u0d15\u0d2e\u0d4d\u0d2a\u0d28\u0d3f {company}-\u0d7d interview slot \u0d05\u0d2d\u0d4d\u0d2f\u0d7c\u0d24\u0d4d\u0d25\u0d3f\u0d15\u0d4d\u0d15\u0d42, \u0d07\u0d24\u0d3f\u0d28\u0d3e\u0d2f\u0d3f "
                        },
                        {
                            "label": "Headcount dashboard",
                            "text": "\u0d15\u0d2e\u0d4d\u0d2a\u0d28\u0d3f {company}-\u0d28\u0d4d\u0d31\u0d46 {date} \u0d35\u0d30\u0d46\u0d2f\u0d41\u0d33\u0d4d\u0d33 headcount dashboard \u0d15\u0d3e\u0d23\u0d3f\u0d15\u0d4d\u0d15\u0d42."
                        },
                        {
                            "label": "Workforce health",
                            "text": "\u0d15\u0d2e\u0d4d\u0d2a\u0d28\u0d3f {company}-\u0d28\u0d4d\u0d31\u0d46 {date} \u0d35\u0d30\u0d46\u0d2f\u0d41\u0d33\u0d4d\u0d33 workforce health \u0d1a\u0d41\u0d30\u0d41\u0d15\u0d4d\u0d15\u0d3f \u0d2a\u0d31\u0d2f\u0d42."
                        },
                        {
                            "label": "Executive briefing",
                            "text": "\u0d15\u0d2e\u0d4d\u0d2a\u0d28\u0d3f {company}-\u0d28\u0d4d {date} \u0d35\u0d30\u0d46\u0d2f\u0d41\u0d33\u0d4d\u0d33 executive HR briefing \u0d24\u0d2f\u0d4d\u0d2f\u0d3e\u0d31\u0d3e\u0d15\u0d4d\u0d15\u0d42."
                        },
                        {
                            "label": "Diversity metrics",
                            "text": "\u0d15\u0d2e\u0d4d\u0d2a\u0d28\u0d3f {company}-\u0d28\u0d4d\u0d31\u0d46 {date} \u0d35\u0d30\u0d46\u0d2f\u0d41\u0d33\u0d4d\u0d33 diversity metrics \u0d15\u0d3e\u0d23\u0d3f\u0d15\u0d4d\u0d15\u0d42."
                        },
                        {
                            "label": "Excel report \u0d09\u0d23\u0d4d\u0d1f\u0d3e\u0d15\u0d4d\u0d15\u0d41\u0d15",
                            "text": "\u0d15\u0d2e\u0d4d\u0d2a\u0d28\u0d3f {company}-\u0d28\u0d4d Excel report \u0d09\u0d23\u0d4d\u0d1f\u0d3e\u0d15\u0d4d\u0d15\u0d42, \u0d35\u0d3f\u0d37\u0d2f\u0d02 "
                        },
                        {
                            "label": "PDF report \u0d09\u0d23\u0d4d\u0d1f\u0d3e\u0d15\u0d4d\u0d15\u0d41\u0d15",
                            "text": "\u0d15\u0d2e\u0d4d\u0d2a\u0d28\u0d3f {company}-\u0d28\u0d4d PDF report \u0d09\u0d23\u0d4d\u0d1f\u0d3e\u0d15\u0d4d\u0d15\u0d42, \u0d35\u0d3f\u0d37\u0d2f\u0d02 "
                        },
                        {
                            "label": "CSV export",
                            "text": "\u0d15\u0d2e\u0d4d\u0d2a\u0d28\u0d3f {company}-\u0d28\u0d4d CSV file export \u0d1a\u0d46\u0d2f\u0d4d\u0d2f\u0d42, \u0d35\u0d3f\u0d35\u0d30\u0d02 "
                        },
                        {
                            "label": "Workforce summary download",
                            "text": "\u0d15\u0d2e\u0d4d\u0d2a\u0d28\u0d3f {company}-\u0d28\u0d4d {date} \u0d35\u0d30\u0d46\u0d2f\u0d41\u0d33\u0d4d\u0d33 download \u0d1a\u0d46\u0d2f\u0d4d\u0d2f\u0d3e\u0d35\u0d41\u0d28\u0d4d\u0d28 workforce summary \u0d09\u0d23\u0d4d\u0d1f\u0d3e\u0d15\u0d4d\u0d15\u0d42."
                        }
                    ]
                }
            },
            "finance": {
                "en": {
                    "greeting": "Hello! I can answer questions about **open vendor invoices**: overdue invoices, vendor balances, and aging. I cannot change anything in D365.",
                    "placeholder": "Ask about open vendor invoices\u2026",
                    "footer": "Read-only. Check figures in D365 before relying on them.",
                    "actions": [
                        {
                            "label": "Overdue invoices",
                            "text": "Show overdue vendor invoices for company {company} in {currency} as of {date}."
                        },
                        {
                            "label": "Top balances",
                            "text": "Show the top 5 vendor balances for company {company} in {currency} as of {date}."
                        },
                        {
                            "label": "Aging",
                            "text": "Show open vendor invoice aging for company {company} in {currency} as of {date}, with day limits "
                        }
                    ]
                },
                "ar": {
                    "greeting": "\u0645\u0631\u062d\u0628\u064b\u0627! \u064a\u0645\u0643\u0646\u0646\u064a \u0627\u0644\u0625\u062c\u0627\u0628\u0629 \u0639\u0646 \u0623\u0633\u0626\u0644\u0629 \u062d\u0648\u0644 **\u0641\u0648\u0627\u062a\u064a\u0631 \u0627\u0644\u0645\u0648\u0631\u062f\u064a\u0646 \u0627\u0644\u0645\u0641\u062a\u0648\u062d\u0629**: \u0627\u0644\u0641\u0648\u0627\u062a\u064a\u0631 \u0627\u0644\u0645\u062a\u0623\u062e\u0631\u0629 \u0648\u0623\u0631\u0635\u062f\u0629 \u0627\u0644\u0645\u0648\u0631\u062f\u064a\u0646 \u0648\u0623\u0639\u0645\u0627\u0631 \u0627\u0644\u0641\u0648\u0627\u062a\u064a\u0631. \u0644\u0627 \u064a\u0645\u0643\u0646\u0646\u064a \u062a\u063a\u064a\u064a\u0631 \u0623\u064a \u0634\u064a\u0621 \u0641\u064a D365.",
                    "placeholder": "\u0627\u0633\u0623\u0644 \u0639\u0646 \u0641\u0648\u0627\u062a\u064a\u0631 \u0627\u0644\u0645\u0648\u0631\u062f\u064a\u0646 \u0627\u0644\u0645\u0641\u062a\u0648\u062d\u0629\u2026",
                    "footer": "\u0644\u0644\u0642\u0631\u0627\u0621\u0629 \u0641\u0642\u0637. \u0631\u0627\u062c\u0639 \u0627\u0644\u0623\u0631\u0642\u0627\u0645 \u0641\u064a D365 \u0642\u0628\u0644 \u0627\u0644\u0627\u0639\u062a\u0645\u0627\u062f \u0639\u0644\u064a\u0647\u0627.",
                    "actions": [
                        {
                            "label": "\u0627\u0644\u0641\u0648\u0627\u062a\u064a\u0631 \u0627\u0644\u0645\u062a\u0623\u062e\u0631\u0629",
                            "text": "\u0627\u0639\u0631\u0636 \u0641\u0648\u0627\u062a\u064a\u0631 \u0627\u0644\u0645\u0648\u0631\u062f\u064a\u0646 \u0627\u0644\u0645\u062a\u0623\u062e\u0631\u0629 \u0644\u0644\u0634\u0631\u0643\u0629 {company} \u0628\u0639\u0645\u0644\u0629 {currency} \u062d\u062a\u0649 \u062a\u0627\u0631\u064a\u062e {date}."
                        },
                        {
                            "label": "\u0623\u0639\u0644\u0649 \u0627\u0644\u0623\u0631\u0635\u062f\u0629",
                            "text": "\u0627\u0639\u0631\u0636 \u0623\u0639\u0644\u0649 5 \u0623\u0631\u0635\u062f\u0629 \u0644\u0644\u0645\u0648\u0631\u062f\u064a\u0646 \u0644\u0644\u0634\u0631\u0643\u0629 {company} \u0628\u0639\u0645\u0644\u0629 {currency} \u062d\u062a\u0649 \u062a\u0627\u0631\u064a\u062e {date}."
                        },
                        {
                            "label": "\u0623\u0639\u0645\u0627\u0631 \u0627\u0644\u0641\u0648\u0627\u062a\u064a\u0631",
                            "text": "\u0627\u0639\u0631\u0636 \u0623\u0639\u0645\u0627\u0631 \u0641\u0648\u0627\u062a\u064a\u0631 \u0627\u0644\u0645\u0648\u0631\u062f\u064a\u0646 \u0627\u0644\u0645\u0641\u062a\u0648\u062d\u0629 \u0644\u0644\u0634\u0631\u0643\u0629 {company} \u0628\u0639\u0645\u0644\u0629 {currency} \u062d\u062a\u0649 \u062a\u0627\u0631\u064a\u062e {date}\u060c \u0628\u062d\u062f\u0648\u062f \u0627\u0644\u0623\u064a\u0627\u0645 "
                        }
                    ]
                },
                "hi": {
                    "greeting": "\u0928\u092e\u0938\u094d\u0924\u0947! \u092e\u0948\u0902 **\u0916\u0941\u0932\u0947 \u0935\u093f\u0915\u094d\u0930\u0947\u0924\u093e \u091a\u093e\u0932\u093e\u0928** \u0915\u0947 \u092c\u093e\u0930\u0947 \u092e\u0947\u0902 \u0938\u0935\u093e\u0932\u094b\u0902 \u0915\u0947 \u091c\u0935\u093e\u092c \u0926\u0947 \u0938\u0915\u0924\u093e \u0939\u0942\u0901: \u0905\u0924\u093f\u0926\u0947\u092f \u091a\u093e\u0932\u093e\u0928, \u0935\u093f\u0915\u094d\u0930\u0947\u0924\u093e \u0936\u0947\u0937 \u0930\u093e\u0936\u093f \u0914\u0930 \u090f\u091c\u093f\u0902\u0917\u0964 \u092e\u0948\u0902 D365 \u092e\u0947\u0902 \u0915\u0941\u091b \u092d\u0940 \u0928\u0939\u0940\u0902 \u092c\u0926\u0932 \u0938\u0915\u0924\u093e\u0964",
                    "placeholder": "\u0916\u0941\u0932\u0947 \u0935\u093f\u0915\u094d\u0930\u0947\u0924\u093e \u091a\u093e\u0932\u093e\u0928 \u0915\u0947 \u092c\u093e\u0930\u0947 \u092e\u0947\u0902 \u092a\u0942\u091b\u0947\u0902\u2026",
                    "footer": "\u0915\u0947\u0935\u0932 \u092a\u0922\u093c\u0928\u0947 \u0915\u0947 \u0932\u093f\u090f\u0964 \u092d\u0930\u094b\u0938\u093e \u0915\u0930\u0928\u0947 \u0938\u0947 \u092a\u0939\u0932\u0947 \u0906\u0901\u0915\u0921\u093c\u0947 D365 \u092e\u0947\u0902 \u091c\u093e\u0901\u091a \u0932\u0947\u0902\u0964",
                    "actions": [
                        {
                            "label": "\u0905\u0924\u093f\u0926\u0947\u092f \u091a\u093e\u0932\u093e\u0928",
                            "text": "\u0915\u0902\u092a\u0928\u0940 {company} \u0915\u0947 \u0932\u093f\u090f {currency} \u092e\u0947\u0902 {date} \u0924\u0915 \u0915\u0947 \u0905\u0924\u093f\u0926\u0947\u092f \u0935\u093f\u0915\u094d\u0930\u0947\u0924\u093e \u091a\u093e\u0932\u093e\u0928 \u0926\u093f\u0916\u093e\u090f\u0901\u0964"
                        },
                        {
                            "label": "\u0936\u0940\u0930\u094d\u0937 \u0936\u0947\u0937 \u0930\u093e\u0936\u093f",
                            "text": "\u0915\u0902\u092a\u0928\u0940 {company} \u0915\u0947 \u0932\u093f\u090f {currency} \u092e\u0947\u0902 {date} \u0924\u0915 \u0915\u0947 \u0936\u0940\u0930\u094d\u0937 5 \u0935\u093f\u0915\u094d\u0930\u0947\u0924\u093e \u0936\u0947\u0937 \u0926\u093f\u0916\u093e\u090f\u0901\u0964"
                        },
                        {
                            "label": "\u090f\u091c\u093f\u0902\u0917",
                            "text": "\u0915\u0902\u092a\u0928\u0940 {company} \u0915\u0947 \u0932\u093f\u090f {currency} \u092e\u0947\u0902 {date} \u0924\u0915 \u0915\u0947 \u0916\u0941\u0932\u0947 \u0935\u093f\u0915\u094d\u0930\u0947\u0924\u093e \u091a\u093e\u0932\u093e\u0928 \u0915\u0940 \u090f\u091c\u093f\u0902\u0917 \u0926\u093f\u0916\u093e\u090f\u0901, \u0926\u093f\u0928 \u0915\u0940 \u0938\u0940\u092e\u093e\u090f\u0901: "
                        }
                    ]
                },
                "te": {
                    "greeting": "\u0c28\u0c2e\u0c38\u0c4d\u0c15\u0c3e\u0c30\u0c02! **\u0c13\u0c2a\u0c46\u0c28\u0c4d \u0c35\u0c46\u0c02\u0c21\u0c30\u0c4d \u0c07\u0c28\u0c4d\u0c35\u0c3e\u0c2f\u0c3f\u0c38\u0c4d\u200c\u0c32** \u0c17\u0c41\u0c30\u0c3f\u0c02\u0c1a\u0c3f \u0c28\u0c47\u0c28\u0c41 \u0c38\u0c2e\u0c3e\u0c27\u0c3e\u0c28\u0c3e\u0c32\u0c41 \u0c07\u0c35\u0c4d\u0c35\u0c17\u0c32\u0c28\u0c41: \u0c17\u0c21\u0c41\u0c35\u0c41 \u0c26\u0c3e\u0c1f\u0c3f\u0c28 \u0c07\u0c28\u0c4d\u0c35\u0c3e\u0c2f\u0c3f\u0c38\u0c4d\u200c\u0c32\u0c41, \u0c35\u0c46\u0c02\u0c21\u0c30\u0c4d \u0c2c\u0c4d\u0c2f\u0c3e\u0c32\u0c46\u0c28\u0c4d\u0c38\u0c4d\u200c\u0c32\u0c41, \u0c0f\u0c1c\u0c3f\u0c02\u0c17\u0c4d. \u0c28\u0c47\u0c28\u0c41 D365\u0c32\u0c4b \u0c0f\u0c26\u0c40 \u0c2e\u0c3e\u0c30\u0c4d\u0c1a\u0c32\u0c47\u0c28\u0c41.",
                    "placeholder": "\u0c13\u0c2a\u0c46\u0c28\u0c4d \u0c35\u0c46\u0c02\u0c21\u0c30\u0c4d \u0c07\u0c28\u0c4d\u0c35\u0c3e\u0c2f\u0c3f\u0c38\u0c4d\u200c\u0c32 \u0c17\u0c41\u0c30\u0c3f\u0c02\u0c1a\u0c3f \u0c05\u0c21\u0c17\u0c02\u0c21\u0c3f\u2026",
                    "footer": "\u0c1a\u0c26\u0c35\u0c21\u0c3e\u0c28\u0c3f\u0c15\u0c3f \u0c2e\u0c3e\u0c24\u0c4d\u0c30\u0c2e\u0c47. \u0c06\u0c27\u0c3e\u0c30\u0c2a\u0c21\u0c47 \u0c2e\u0c41\u0c02\u0c26\u0c41 \u0c17\u0c23\u0c3e\u0c02\u0c15\u0c3e\u0c32\u0c28\u0c41 D365\u0c32\u0c4b \u0c38\u0c30\u0c3f\u0c1a\u0c42\u0c21\u0c02\u0c21\u0c3f.",
                    "actions": [
                        {
                            "label": "\u0c17\u0c21\u0c41\u0c35\u0c41 \u0c26\u0c3e\u0c1f\u0c3f\u0c28 \u0c07\u0c28\u0c4d\u0c35\u0c3e\u0c2f\u0c3f\u0c38\u0c4d\u200c\u0c32\u0c41",
                            "text": "\u0c15\u0c02\u0c2a\u0c46\u0c28\u0c40 {company} \u0c15\u0c4b\u0c38\u0c02 {currency} \u0c32\u0c4b {date} \u0c28\u0c3e\u0c1f\u0c3f\u0c15\u0c3f \u0c17\u0c21\u0c41\u0c35\u0c41 \u0c26\u0c3e\u0c1f\u0c3f\u0c28 \u0c35\u0c46\u0c02\u0c21\u0c30\u0c4d \u0c07\u0c28\u0c4d\u0c35\u0c3e\u0c2f\u0c3f\u0c38\u0c4d\u200c\u0c32\u0c28\u0c41 \u0c1a\u0c42\u0c2a\u0c3f\u0c02\u0c1a\u0c02\u0c21\u0c3f."
                        },
                        {
                            "label": "\u0c1f\u0c3e\u0c2a\u0c4d \u0c2c\u0c4d\u0c2f\u0c3e\u0c32\u0c46\u0c28\u0c4d\u0c38\u0c4d\u200c\u0c32\u0c41",
                            "text": "\u0c15\u0c02\u0c2a\u0c46\u0c28\u0c40 {company} \u0c15\u0c4b\u0c38\u0c02 {currency} \u0c32\u0c4b {date} \u0c28\u0c3e\u0c1f\u0c3f\u0c15\u0c3f \u0c1f\u0c3e\u0c2a\u0c4d 5 \u0c35\u0c46\u0c02\u0c21\u0c30\u0c4d \u0c2c\u0c4d\u0c2f\u0c3e\u0c32\u0c46\u0c28\u0c4d\u0c38\u0c4d\u200c\u0c32\u0c28\u0c41 \u0c1a\u0c42\u0c2a\u0c3f\u0c02\u0c1a\u0c02\u0c21\u0c3f."
                        },
                        {
                            "label": "\u0c0f\u0c1c\u0c3f\u0c02\u0c17\u0c4d",
                            "text": "\u0c15\u0c02\u0c2a\u0c46\u0c28\u0c40 {company} \u0c15\u0c4b\u0c38\u0c02 {currency} \u0c32\u0c4b {date} \u0c28\u0c3e\u0c1f\u0c3f\u0c15\u0c3f \u0c13\u0c2a\u0c46\u0c28\u0c4d \u0c35\u0c46\u0c02\u0c21\u0c30\u0c4d \u0c07\u0c28\u0c4d\u0c35\u0c3e\u0c2f\u0c3f\u0c38\u0c4d \u0c0f\u0c1c\u0c3f\u0c02\u0c17\u0c4d\u200c\u0c28\u0c41 \u0c1a\u0c42\u0c2a\u0c3f\u0c02\u0c1a\u0c02\u0c21\u0c3f, \u0c30\u0c4b\u0c1c\u0c41\u0c32 \u0c2a\u0c30\u0c3f\u0c2e\u0c3f\u0c24\u0c41\u0c32\u0c41: "
                        }
                    ]
                },
                "ml": {
                    "greeting": "\u0d28\u0d2e\u0d38\u0d4d\u0d15\u0d3e\u0d30\u0d02! **\u0d24\u0d41\u0d31\u0d28\u0d4d\u0d28 \u0d35\u0d46\u0d23\u0d4d\u0d1f\u0d7c \u0d07\u0d7b\u0d35\u0d4b\u0d2f\u0d4d\u0d38\u0d41\u0d15\u0d33\u0d46** \u0d15\u0d41\u0d31\u0d3f\u0d1a\u0d4d\u0d1a\u0d41\u0d33\u0d4d\u0d33 \u0d1a\u0d4b\u0d26\u0d4d\u0d2f\u0d19\u0d4d\u0d19\u0d7e\u0d15\u0d4d\u0d15\u0d4d \u0d0e\u0d28\u0d3f\u0d15\u0d4d\u0d15\u0d4d \u0d2e\u0d31\u0d41\u0d2a\u0d1f\u0d3f \u0d28\u0d7d\u0d15\u0d3e\u0d02: \u0d15\u0d3e\u0d32\u0d3e\u0d35\u0d27\u0d3f \u0d15\u0d34\u0d3f\u0d1e\u0d4d\u0d1e \u0d07\u0d7b\u0d35\u0d4b\u0d2f\u0d4d\u0d38\u0d41\u0d15\u0d7e, \u0d35\u0d46\u0d23\u0d4d\u0d1f\u0d7c \u0d2c\u0d3e\u0d32\u0d7b\u0d38\u0d41\u0d15\u0d7e, \u0d0f\u0d1c\u0d3f\u0d19\u0d4d. D365-\u0d7d \u0d0e\u0d28\u0d3f\u0d15\u0d4d\u0d15\u0d4d \u0d12\u0d28\u0d4d\u0d28\u0d41\u0d02 \u0d2e\u0d3e\u0d31\u0d4d\u0d31\u0d3e\u0d28\u0d3e\u0d15\u0d3f\u0d32\u0d4d\u0d32.",
                    "placeholder": "\u0d24\u0d41\u0d31\u0d28\u0d4d\u0d28 \u0d35\u0d46\u0d23\u0d4d\u0d1f\u0d7c \u0d07\u0d7b\u0d35\u0d4b\u0d2f\u0d4d\u0d38\u0d41\u0d15\u0d33\u0d46 \u0d15\u0d41\u0d31\u0d3f\u0d1a\u0d4d\u0d1a\u0d4d \u0d1a\u0d4b\u0d26\u0d3f\u0d15\u0d4d\u0d15\u0d41\u0d15\u2026",
                    "footer": "\u0d35\u0d3e\u0d2f\u0d3f\u0d15\u0d4d\u0d15\u0d3e\u0d7b \u0d2e\u0d3e\u0d24\u0d4d\u0d30\u0d02. \u0d06\u0d36\u0d4d\u0d30\u0d2f\u0d3f\u0d15\u0d4d\u0d15\u0d41\u0d28\u0d4d\u0d28\u0d24\u0d3f\u0d28\u0d4d \u0d2e\u0d41\u0d2e\u0d4d\u0d2a\u0d4d \u0d15\u0d23\u0d15\u0d4d\u0d15\u0d41\u0d15\u0d7e D365-\u0d7d \u0d2a\u0d30\u0d3f\u0d36\u0d4b\u0d27\u0d3f\u0d15\u0d4d\u0d15\u0d41\u0d15.",
                    "actions": [
                        {
                            "label": "\u0d15\u0d3e\u0d32\u0d3e\u0d35\u0d27\u0d3f \u0d15\u0d34\u0d3f\u0d1e\u0d4d\u0d1e \u0d07\u0d7b\u0d35\u0d4b\u0d2f\u0d4d\u0d38\u0d41\u0d15\u0d7e",
                            "text": "\u0d15\u0d2e\u0d4d\u0d2a\u0d28\u0d3f {company}-\u0d28\u0d4d {currency}-\u0d7d {date} \u0d35\u0d30\u0d46\u0d2f\u0d41\u0d33\u0d4d\u0d33 \u0d15\u0d3e\u0d32\u0d3e\u0d35\u0d27\u0d3f \u0d15\u0d34\u0d3f\u0d1e\u0d4d\u0d1e \u0d35\u0d46\u0d23\u0d4d\u0d1f\u0d7c \u0d07\u0d7b\u0d35\u0d4b\u0d2f\u0d4d\u0d38\u0d41\u0d15\u0d7e \u0d15\u0d3e\u0d23\u0d3f\u0d15\u0d4d\u0d15\u0d41\u0d15."
                        },
                        {
                            "label": "\u0d09\u0d2f\u0d7c\u0d28\u0d4d\u0d28 \u0d2c\u0d3e\u0d32\u0d7b\u0d38\u0d41\u0d15\u0d7e",
                            "text": "\u0d15\u0d2e\u0d4d\u0d2a\u0d28\u0d3f {company}-\u0d28\u0d4d {currency}-\u0d7d {date} \u0d35\u0d30\u0d46\u0d2f\u0d41\u0d33\u0d4d\u0d33 \u0d0f\u0d31\u0d4d\u0d31\u0d35\u0d41\u0d02 \u0d09\u0d2f\u0d7c\u0d28\u0d4d\u0d28 5 \u0d35\u0d46\u0d23\u0d4d\u0d1f\u0d7c \u0d2c\u0d3e\u0d32\u0d7b\u0d38\u0d41\u0d15\u0d7e \u0d15\u0d3e\u0d23\u0d3f\u0d15\u0d4d\u0d15\u0d41\u0d15."
                        },
                        {
                            "label": "\u0d0f\u0d1c\u0d3f\u0d19\u0d4d",
                            "text": "\u0d15\u0d2e\u0d4d\u0d2a\u0d28\u0d3f {company}-\u0d28\u0d4d {currency}-\u0d7d {date} \u0d35\u0d30\u0d46\u0d2f\u0d41\u0d33\u0d4d\u0d33 \u0d24\u0d41\u0d31\u0d28\u0d4d\u0d28 \u0d35\u0d46\u0d23\u0d4d\u0d1f\u0d7c \u0d07\u0d7b\u0d35\u0d4b\u0d2f\u0d4d\u0d38\u0d4d \u0d0f\u0d1c\u0d3f\u0d19\u0d4d \u0d15\u0d3e\u0d23\u0d3f\u0d15\u0d4d\u0d15\u0d41\u0d15, \u0d26\u0d3f\u0d35\u0d38 \u0d2a\u0d30\u0d3f\u0d27\u0d3f\u0d15\u0d7e: "
                        }
                    ]
                }
            }
        }
    };
    // END GENERATED TEXT
    // Other profile files read their translated texts from here.
    NS.text = TEXT;

    // ----- Language --------------------------------------------------------------------------

    // The window language is one choice per browser, for every assistant on the page. An
    // administrator can switch languages off; a language that is off is never offered.
    var UI_CODES = ['ar', 'hi', 'te', 'ml', 'en'];
    var UI_LANGUAGE_KEY = 'fcc-fa-ui-language';
    // The language that the shared renderers (replies, files, cards) write their notes in.
    var renderLanguage = 'en';
    var languageListeners = [];

    function translate(code, key, params) {
        var table = TEXT.ui[code] || TEXT.ui.en;
        var text = table[key] !== undefined ? table[key] : TEXT.ui.en[key];
        return String(text === undefined ? key : text).replace(/\{(\w+)\}/g, function (all, name) {
            return params && params[name] !== undefined ? params[name] : all;
        });
    }

    function rt(key, params) {
        return translate(renderLanguage, key, params);
    }

    // The setting is a comma list such as "ar,en". Empty or unusable means every language.
    function enabledLanguages(config) {
        var asked = String(config.languages || '').split(',').map(function (code) { return code.trim().toLowerCase(); });
        var list = UI_CODES.filter(function (code) { return asked.indexOf(code) >= 0; });
        return list.length ? list : UI_CODES.slice();
    }

    function savedLanguage(enabled) {
        try {
            var saved = window.localStorage.getItem(UI_LANGUAGE_KEY);
            return enabled.indexOf(saved) >= 0 ? saved : null;
        } catch (e) {
            return null;
        }
    }

    // A starting suggestion from the D365 user language, then the browser; the user still chooses.
    function guessLanguage(enabled, userLanguage) {
        var preferred = [userLanguage || ''].concat(Array.prototype.slice.call(window.navigator.languages || []));
        for (var i = 0; i < preferred.length; i++) {
            var code = String(preferred[i]).slice(0, 2).toLowerCase();
            if (UI_CODES.indexOf(code) >= 0 && enabled.indexOf(code) >= 0) {
                return code;
            }
        }
        return enabled.indexOf('en') >= 0 ? 'en' : enabled[0];
    }

    function rememberLanguage(code) {
        try {
            window.localStorage.setItem(UI_LANGUAGE_KEY, code);
        } catch (e) {
            // Storage can be blocked; the choice then lasts until the page reloads.
        }
        languageListeners.slice().forEach(function (listener) { listener(code); });
    }

    // ----- Finance profile -------------------------------------------------------------------

    profiles.finance = {
        // These names differ between agents, so that their widgets stay apart.
        elementId: 'fcc-finance-assistant',
        className: '',
        storagePrefix: 'fcc-fa',
        // Default place of the button: 0 is the corner, each higher number is one button higher.
        slot: 0,
        imagePrefix: 'FCC_FinanceAssistant',
        authPage: 'FCC_FinanceAssistantAuth.htm',
        title: 'Finance Assistant',
        agentName: 'Finance Agent',
        // Texts in every language come from the generated TEXT table; the ones below are the English fallback.
        textKey: 'finance',
        greeting: 'Hello! I can answer questions about **open vendor invoices**: overdue invoices, vendor balances, and aging. I cannot change anything in D365.',
        placeholder: 'Ask about open vendor invoices\u2026',
        footer: 'Read-only. Check figures in D365 before relying on them.',
        // Suggested questions as [label, text]. The text is written into the box, never sent.
        // The day limits of the aging question are a finance choice, so the text ends with a space for the user.
        quickActions: function (config, date, language) {
            var set = TEXT.profiles.finance;
            return (set[language] || set.en).actions.map(function (action) {
                return [action.label, action.text.replace('{company}', config.companyId)
                    .replace('{currency}', config.currencyCode).replace('{date}', date)];
            });
        }
    };

    // ----- Configuration ---------------------------------------------------------------------

    // The user's access token is sent to this address, so only the Power Platform host is accepted.
    function isTrustedAgentUrl(value) {
        var url;
        try {
            url = new URL(value);
        } catch (e) {
            return false;
        }
        return url.protocol === 'https:' && !url.username && !url.password && !url.port &&
            url.hostname.length > AGENT_HOST_SUFFIX.length &&
            url.hostname.slice(-AGENT_HOST_SUFFIX.length) === AGENT_HOST_SUFFIX &&
            url.pathname.indexOf('/copilotstudio/') === 0;
    }

    function isValidConfig(config) {
        return !!config && GUID.test(config.tenantId) && GUID.test(config.clientId) &&
            isTrustedAgentUrl(config.agentUrl) && !!config.signInName;
    }

    // ----- Sign-in and agent connection ------------------------------------------------------

    function AssistantError(kind) {
        this.kind = kind;
    }

    // Shared by all widgets: two loads at once would leave the module loader hidden for good.
    var signInLibrary = null;

    function loadSignInLibrary(src) {
        if (window.msal) {
            return Promise.resolve();
        }
        if (!signInLibrary) {
            signInLibrary = loadScript(src).catch(function (error) {
                signInLibrary = null;
                throw error;
            });
        }
        return signInLibrary;
    }

    function loadScript(src) {
        return new Promise(function (resolve, reject) {
            var script = document.createElement('script');
            // The D365 client has a module loader. Hide it so the library sets window.msal.
            var define = window.define;
            window.define = undefined;
            function done(callback) {
                window.define = define;
                callback();
            }
            script.src = src;
            script.onload = function () { done(resolve); };
            script.onerror = function () { script.remove(); done(function () { reject(new AssistantError('load')); }); };
            document.head.appendChild(script);
        });
    }

    function createAgentTransport(config, profile) {
        var root = config.resourceRoot;
        var loading = null;
        var sdk, auth, settings, scopes, account, conversationId;
        // Raised by reset so that a late answer cannot revive an abandoned conversation.
        var epoch = 0;

        function load() {
            if (!loading) {
                loading = (async function () {
                    await loadSignInLibrary(root + 'scripts/FCC_FinanceAssistantMsal.js');
                    sdk = await import(new URL(root + 'scripts/FCC_FinanceAssistantAgentSdk.js', window.location.href).href);
                    settings = new sdk.ConnectionSettings({ directConnectUrl: config.agentUrl });
                    scopes = [sdk.ScopeHelper.getScopeFromSettings(settings)];
                    auth = new window.msal.PublicClientApplication({
                        auth: {
                            clientId: config.clientId,
                            authority: 'https://login.microsoftonline.com/' + config.tenantId,
                            redirectUri: window.location.origin + root + 'html/' + profile.authPage,
                            navigateToLoginRequestUrl: false
                        },
                        cache: { cacheLocation: 'sessionStorage' }
                    });
                    await auth.initialize();
                })().catch(function (error) {
                    loading = null;
                    throw error;
                });
            }
            return loading;
        }

        // Only the account that is signed in to D365 may be used, so that the agent reads D365
        // as the same person.
        function isOwnAccount(candidate) {
            return !!candidate &&
                String(candidate.tenantId).toLowerCase() === config.tenantId.toLowerCase() &&
                String(candidate.username).toLowerCase() === config.signInName.toLowerCase();
        }

        async function token() {
            var result = await auth.acquireTokenSilent({ scopes: scopes, account: account });
            return result.accessToken;
        }

        async function read(stream, onActivity) {
            var step = await stream.next();
            var id = '';
            while (!step.done) {
                id = (step.value.conversation && step.value.conversation.id) || id;
                onActivity(step.value);
                step = await stream.next();
            }
            return id || step.value;
        }

        return {
            // True when a token is available without asking the user anything.
            connect: async function () {
                await load();
                account = auth.getAllAccounts().filter(isOwnAccount)[0];
                if (!account) {
                    return false;
                }
                try {
                    await token();
                    return true;
                } catch (e) {
                    return false;
                }
            },
            // Must be called directly from a click, or the browser blocks the window.
            signIn: async function () {
                if (!auth) {
                    throw new AssistantError('load');
                }
                var result = await auth.loginPopup({ scopes: scopes, loginHint: config.signInName });
                if (!isOwnAccount(result.account)) {
                    await auth.clearCache({ account: result.account });
                    throw new AssistantError('account');
                }
                account = result.account;
            },
            send: async function (text, onActivity) {
                var accessToken;
                try {
                    accessToken = await token();
                } catch (e) {
                    throw new AssistantError('signin');
                }
                var client = new sdk.CopilotStudioClient(settings, accessToken);
                var started = epoch;
                var id = conversationId;
                if (!id) {
                    // The greeting that a new conversation returns is not shown; the widget has its own.
                    id = await read(client.startConversationStreaming(true), function () { });
                    if (!id) {
                        throw new AssistantError('agent');
                    }
                    if (started !== epoch) {
                        return;
                    }
                    conversationId = id;
                }
                await read(client.sendActivityStreaming(
                    { type: 'message', text: text, conversation: { id: id } }, id), onActivity);
            },
            reset: function () {
                epoch++;
                conversationId = undefined;
            }
        };
    }

    // ----- Safe rendering of replies ---------------------------------------------------------

    function element(tag, className, text) {
        var node = document.createElement(tag);
        if (className) {
            node.className = className;
        }
        if (text !== undefined) {
            node.textContent = text;
        }
        return node;
    }

    function link(text, href) {
        if (!/^https:\/\//i.test(href)) {
            // A link into the agent's own workspace means a file that did not arrive.
            return document.createTextNode(/^(sandbox|attachment|file):/i.test(href) ?
                rt('linkBroken', { text: text }) : text);
        }
        var anchor = element('a', '', text);
        anchor.href = href;
        anchor.target = '_blank';
        anchor.rel = 'noopener noreferrer';
        // The real destination is shown so that a link label cannot disguise it.
        anchor.title = href;
        return anchor;
    }

    // Bold text and links only; everything else stays plain text.
    function appendInline(parent, text) {
        var pattern = /\*\*([^*]+)\*\*|\[([^\]]+)\]\(([^)\s]+)\)/g;
        var last = 0;
        var match;
        while ((match = pattern.exec(text)) !== null) {
            parent.appendChild(document.createTextNode(text.slice(last, match.index)));
            parent.appendChild(match[1] !== undefined ? element('strong', '', match[1]) : link(match[2], match[3]));
            last = pattern.lastIndex;
        }
        parent.appendChild(document.createTextNode(text.slice(last)));
    }

    function tableCells(line) {
        return line.trim().replace(/^\||\|$/g, '').split('|').map(function (cell) { return cell.trim(); });
    }

    // Arabic runs right to left; the browser decides from the first letters of each block.
    function block(tag, className, text) {
        var node = element(tag, className, text);
        node.dir = 'auto';
        return node;
    }

    // A small subset of Markdown: headings, lists, tables, and paragraphs.
    function renderText(parent, text) {
        var lines = String(text).replace(/\r/g, '').split('\n');
        var list = null;
        for (var i = 0; i < lines.length; i++) {
            var line = lines[i];
            var item = /^\s*(?:[-*]|\d+[.)])\s+(.*)$/.exec(line);
            if (item) {
                var ordered = /^\s*\d/.test(line);
                if (!list || (list.tagName === 'OL') !== ordered) {
                    list = parent.appendChild(block(ordered ? 'ol' : 'ul'));
                    if (ordered) {
                        list.start = parseInt(line, 10);
                    }
                }
                appendInline(list.appendChild(element('li')), item[1]);
                continue;
            }
            list = null;
            if (/^\s*\|.*\|\s*$/.test(line) && /^\s*\|?[\s:|-]*-[\s:|-]*$/.test(lines[i + 1] || '')) {
                var wrapper = parent.appendChild(element('div', 'fcc-fa-table'));
                var table = wrapper.appendChild(block('table'));
                var head = table.appendChild(element('tr'));
                tableCells(line).forEach(function (cell) { appendInline(head.appendChild(element('th')), cell); });
                for (i += 2; i < lines.length && /^\s*\|/.test(lines[i]); i++) {
                    var row = table.appendChild(element('tr'));
                    tableCells(lines[i]).forEach(function (cell) { appendInline(row.appendChild(element('td')), cell); });
                }
                i--;
                continue;
            }
            var heading = /^#{1,6}\s+(.*)$/.exec(line);
            if (heading) {
                appendInline(parent.appendChild(block('p', 'fcc-fa-heading')), heading[1]);
            } else if (line.trim()) {
                appendInline(parent.appendChild(block('p')), line);
            }
        }
    }

    // Report formats only. Web pages, scripts, and programs are never offered.
    var FILE_TYPES = /\.(csv|docx|json|md|pdf|png|jpe?g|pptx|txt|xlsx)$/i;
    var MAX_FILE_CHARACTERS = 20 * 1024 * 1024;

    function safeFileName(name) {
        return String(name || '').replace(/[\\/:*?"<>|\u0000-\u001f\u007f-\u009f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g, '_').slice(-120);
    }

    // Saves a file that arrived inside the reply itself.
    function saveButton(name, data) {
        var button = element('button', 'fcc-fa-download', rt('download', { name: name }));
        // Worded now, in the language of the reply that holds the button.
        var damaged = rt('fileDamaged', { name: name });
        button.type = 'button';
        button.addEventListener('click', function () {
            var binary;
            try {
                binary = window.atob(data);
            } catch (e) {
                button.disabled = true;
                button.textContent = damaged;
                return;
            }
            var bytes = new Uint8Array(binary.length);
            for (var i = 0; i < binary.length; i++) {
                bytes[i] = binary.charCodeAt(i);
            }
            var url = window.URL.createObjectURL(new Blob([bytes], { type: 'application/octet-stream' }));
            var anchor = element('a');
            anchor.href = url;
            anchor.download = name;
            // Inside the widget, so that D365 does not treat the click as page navigation.
            button.parentNode.appendChild(anchor);
            anchor.click();
            anchor.remove();
            window.setTimeout(function () { window.URL.revokeObjectURL(url); }, 10000);
        });
        return button;
    }

    // True when the attachment is a file and something was shown for it.
    function renderFile(parent, attachment, agentName) {
        var type = String(attachment.contentType || '');
        var content = attachment.content || {};
        var address = String(attachment.contentUrl || content.downloadUrl || '');
        if (/^application\/vnd\.microsoft\.card\./.test(type) || !address) {
            return false;
        }
        var name = safeFileName(attachment.name) || 'file';
        var inline = /^data:[^,]*;base64,/i.exec(address);
        if (/^https:\/\//i.test(address)) {
            parent.appendChild(element('p')).appendChild(link(rt('download', { name: name }), address));
        } else if (inline && FILE_TYPES.test(name) && address.length <= MAX_FILE_CHARACTERS) {
            parent.appendChild(element('p')).appendChild(saveButton(name, address.slice(inline[0].length)));
        } else {
            parent.appendChild(element('p', 'fcc-fa-note', rt('fileNoDownload', { name: name, agent: agentName })));
        }
        return true;
    }

    // Shows the readable parts of a card. Forms and sign-in cards cannot be completed here.
    function renderAttachment(parent, attachment, agentName) {
        var type = String(attachment.contentType || '');
        var unsupported = false;
        if (renderFile(parent, attachment, agentName)) {
            return;
        }
        function walk(node, depth) {
            if (!node || typeof node !== 'object' || depth > 12) {
                return;
            }
            if (Array.isArray(node)) {
                node.forEach(function (child) { walk(child, depth + 1); });
                return;
            }
            if (node.type === 'TextBlock' && node.text) {
                renderText(parent, node.text);
            } else if (node.type === 'FactSet' && Array.isArray(node.facts)) {
                node.facts.forEach(function (fact) { parent.appendChild(element('p', '', fact.title + ': ' + fact.value)); });
            } else if (node.url && (node.type === 'Action.OpenUrl' || node.type === 'openUrl')) {
                parent.appendChild(element('p')).appendChild(link(node.title || rt('openLink'), node.url));
            } else if (/^(Action\.(Submit|Execute)|Input\.)/.test(node.type || '')) {
                unsupported = true;
            }
            ['body', 'items', 'columns', 'actions', 'inlines'].forEach(function (key) { walk(node[key], depth + 1); });
        }

        if (/card\.(oauth|signin)$/.test(type)) {
            unsupported = true;
        } else if (type === 'application/vnd.microsoft.card.adaptive') {
            walk(attachment.content, 0);
        } else if (/card\.(hero|thumbnail)$/.test(type) && attachment.content) {
            [attachment.content.title, attachment.content.text].forEach(function (value) {
                if (value) {
                    renderText(parent, value);
                }
            });
            (attachment.content.buttons || []).forEach(function (button) {
                if (button.type === 'openUrl') {
                    parent.appendChild(element('p')).appendChild(link(button.title || rt('openLink'), button.value));
                }
            });
        } else {
            unsupported = true;
        }
        if (unsupported) {
            // The item type is named so that a missing kind of reply can be reported and added.
            parent.appendChild(element('p', 'fcc-fa-note', rt('cardUnsupported',
                { agent: agentName, type: type.slice(0, 80) || rt('typeUnknown') })));
        }
    }

    // ----- Animation ------------------------------------------------------------------------

    function createAvatar(imageBase, animate) {
        var stage = element('div', 'fcc-fa-stage');
        var figure = stage.appendChild(element('div', 'fcc-fa-figure'));
        var images = {};
        Object.keys(FRAMES).forEach(function (name) {
            var image = figure.appendChild(element('img'));
            image.src = imageBase + FRAMES[name] + '.png';
            image.alt = '';
            image.draggable = false;
            images[name] = image;
        });
        var current = null;
        var mood = 'idle';
        var running = false;
        var timers = [];

        function show(name) {
            if (current) {
                images[current].classList.remove('fcc-fa-on');
            }
            current = name;
            images[name].classList.add('fcc-fa-on');
            stage.setAttribute('data-frame', name);
        }

        function stopTimers() {
            timers.forEach(window.clearTimeout);
            timers = [];
        }

        function later(delay, action) {
            timers.push(window.setTimeout(action, delay));
        }

        // Shows [frame, milliseconds] steps in turn, then calls done.
        function play(steps, done) {
            var step = steps.shift();
            if (!step) {
                done();
                return;
            }
            show(step[0]);
            later(step[1], function () { play(steps, done); });
        }

        function rest() {
            return mood === 'listening' ? 'open' : 'neutral';
        }

        function idle() {
            show(rest());
            if (!animate || !running) {
                return;
            }
            later(1800 + Math.random() * 2600, function () {
                var choice = Math.random();
                var blink = [['half', 70], ['full', 120], ['half', 70]];
                var steps = blink;
                if (mood !== 'listening') {
                    if (choice < 0.15) {
                        steps = [['left', 1100]];
                    } else if (choice < 0.3) {
                        steps = [['right', 1100]];
                    } else if (choice < 0.4) {
                        steps = blink.concat([[rest(), 140]], blink);
                    }
                }
                play(steps.slice(), idle);
            });
        }

        function apply() {
            stopTimers();
            stage.setAttribute('data-mood', mood);
            if (mood === 'thinking') {
                show('thinking');
            } else if (mood === 'greeting' || mood === 'happy') {
                show('laugh');
                if (running) {
                    later(mood === 'greeting' ? 1600 : 1000, function () {
                        mood = 'idle';
                        apply();
                    });
                }
            } else {
                idle();
            }
        }

        show('neutral');
        return {
            node: stage,
            set: function (next) {
                if (next !== mood || next === 'greeting') {
                    mood = next;
                    apply();
                }
            },
            // Timers run only while the picture is on screen.
            run: function (value) {
                if (value !== running) {
                    running = value;
                    stopTimers();
                    if (running) {
                        apply();
                    }
                }
            },
            dispose: stopTimers
        };
    }

    // ----- Dictation -------------------------------------------------------------------------

    // Speech-to-text built into the browser. The browser vendor's service processes the audio.
    var LANGUAGES = [
        ['ar', '\u0627\u0644\u0639\u0631\u0628\u064a\u0629 - Arabic', 'ar'],
        ['hi-IN', '\u0939\u093f\u0928\u094d\u0926\u0940 - Hindi', 'hi'],
        ['te-IN', '\u0c24\u0c46\u0c32\u0c41\u0c17\u0c41 - Telugu', 'te'],
        ['ml-IN', '\u0d2e\u0d32\u0d2f\u0d3e\u0d33\u0d02 - Malayalam', 'ml'],
        ['en', 'English', 'en']
    ];
    var DEFAULT_LANGUAGE = 'ar';
    var DICTATION_ERRORS = {
        'not-allowed': 'dictNotAllowed',
        'service-not-allowed': 'dictServiceNotAllowed',
        'audio-capture': 'dictNoMic',
        'network': 'dictNetwork',
        'language-not-supported': 'dictLanguage',
        'no-speech': 'dictNoSpeech'
    };

    function speechRecognition() {
        return window.SpeechRecognition || window.webkitSpeechRecognition;
    }

    // The user's last choice, else Malayalam when the browser lists it before any Arabic, else Arabic
    // (or the first language the administrator left on).
    function chosenLanguage(key, codes) {
        try {
            var saved = window.localStorage.getItem(key);
            if (codes.indexOf(saved) >= 0) {
                return saved;
            }
        } catch (e) {
            // Storage can be blocked; the default is used.
        }
        var preferred = window.navigator.languages || [];
        for (var i = 0; i < preferred.length; i++) {
            if (/^ar(-|$)/i.test(preferred[i]) && codes.indexOf('ar') >= 0) {
                return 'ar';
            }
            if (/^ml(-|$)/i.test(preferred[i]) && codes.indexOf('ml-IN') >= 0) {
                return 'ml-IN';
            }
        }
        return codes.indexOf(DEFAULT_LANGUAGE) >= 0 ? DEFAULT_LANGUAGE : codes[0];
    }

    // Arabic and English follow the user's own variety, such as ar-AE or en-GB, when the browser lists one.
    function recognitionLanguage(code) {
        if (code !== 'en' && code !== 'ar') {
            return code;
        }
        var own = (window.navigator.languages || []).filter(function (value) { return new RegExp('^' + code + '-', 'i').test(value); })[0];
        return own || (code === 'en' ? 'en-US' : 'ar-KW');
    }

    // Writes what is heard into the question box. It never sends anything.
    function createDictation(input, handlers) {
        var session = null;
        return {
            listening: function () {
                return !!session;
            },
            start: function (code) {
                var recognition = new (speechRecognition())();
                var before = input.value.replace(/\s+$/, '');
                recognition.lang = recognitionLanguage(code);
                recognition.continuous = true;
                recognition.interimResults = true;
                recognition.onresult = function (event) {
                    if (session !== recognition) {
                        return;
                    }
                    var heard = '';
                    for (var i = 0; i < event.results.length; i++) {
                        heard += event.results[i][0].transcript;
                    }
                    heard = heard.trim();
                    input.value = (before && heard ? before + ' ' + heard : before + heard).slice(0, input.maxLength);
                    handlers.heard();
                };
                recognition.onerror = function (event) {
                    if (session === recognition && event.error !== 'aborted') {
                        handlers.failed(event.error);
                    }
                };
                recognition.onend = function () {
                    if (session === recognition) {
                        session = null;
                        handlers.changed();
                    }
                };
                session = recognition;
                handlers.changed();
                try {
                    recognition.start();
                } catch (e) {
                    session = null;
                    handlers.changed();
                    handlers.failed('start');
                }
            },
            // Keeps the text already shown and ignores anything still on its way.
            stop: function () {
                var recognition = session;
                if (recognition) {
                    session = null;
                    recognition.abort();
                    handlers.changed();
                }
            }
        };
    }

    // ----- Moving the launcher and the window -----------------------------------------------

    function clamp(value, max) {
        return Math.min(Math.max(value, 0), Math.max(max, 0));
    }

    function readPosition(key) {
        try {
            var value = JSON.parse(window.localStorage.getItem(key));
            return value && isFinite(value.x) && isFinite(value.y) ? value : null;
        } catch (e) {
            return null;
        }
    }

    function savePosition(key, value) {
        try {
            window.localStorage.setItem(key, JSON.stringify(value));
        } catch (e) {
            // Storage can be blocked; the position then lasts until the page reloads.
        }
    }

    // Makes target movable by dragging handle or by focusing it and pressing the arrow keys.
    function movable(target, handle, key, moved) {
        var position = readPosition(key);
        var drag = null;
        var dragged = false;

        // Called when the user has moved the item.
        function keep() {
            savePosition(key, position);
            if (moved) {
                moved();
            }
        }

        function place(x, y) {
            position = {
                x: clamp(x, window.innerWidth - target.offsetWidth),
                y: clamp(y, window.innerHeight - target.offsetHeight)
            };
            target.style.left = position.x + 'px';
            target.style.top = position.y + 'px';
        }

        handle.addEventListener('pointerdown', function (event) {
            if (event.button !== 0 || (event.target !== handle && event.target.closest('button') && event.target.closest('button') !== handle)) {
                return;
            }
            var box = target.getBoundingClientRect();
            drag = { id: event.pointerId, x: event.clientX, y: event.clientY, left: box.left, top: box.top };
            dragged = false;
            handle.setPointerCapture && handle.setPointerCapture(event.pointerId);
        });
        handle.addEventListener('pointermove', function (event) {
            if (!drag || event.pointerId !== drag.id) {
                return;
            }
            var dx = event.clientX - drag.x;
            var dy = event.clientY - drag.y;
            if (dragged || Math.abs(dx) > DRAG_THRESHOLD_PX || Math.abs(dy) > DRAG_THRESHOLD_PX) {
                dragged = true;
                target.classList.add('fcc-fa-dragging');
                place(drag.left + dx, drag.top + dy);
            }
        });
        function finish(event) {
            if (!drag || event.pointerId !== drag.id) {
                return;
            }
            drag = null;
            target.classList.remove('fcc-fa-dragging');
            if (dragged) {
                keep();
            }
        }
        handle.addEventListener('pointerup', finish);
        handle.addEventListener('pointercancel', finish);
        handle.addEventListener('keydown', function (event) {
            var step = event.shiftKey ? 40 : 10;
            var move = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[event.key];
            if (move && event.target === handle) {
                event.preventDefault();
                var box = target.getBoundingClientRect();
                place(box.left + move[0], box.top + move[1]);
                keep();
            }
        });

        return {
            // Applies the saved position, or the fallback when the user has not moved the item.
            restore: function (fallbackX, fallbackY) {
                var saved = readPosition(key) || position;
                var x = saved ? saved.x : fallbackX;
                var y = saved ? saved.y : fallbackY;
                place(x, y);
                // A smaller window must not overwrite what the user chose.
                position = saved;
            },
            // Moves the item out of another's way. Remembered only when the user caused it.
            shift: function (x, y, remember) {
                var chosen = position;
                place(x, y);
                if (remember) {
                    savePosition(key, position);
                } else {
                    position = chosen;
                }
            },
            // True once after a drag, so that the click that ends it is ignored.
            consumeDrag: function () {
                var value = dragged;
                dragged = false;
                return value;
            }
        };
    }

    // ----- Resizing the window ------------------------------------------------------------------

    function readSize(key) {
        try {
            var value = JSON.parse(window.localStorage.getItem(key));
            return value && isFinite(value.width) && isFinite(value.height) ? value : null;
        } catch (e) {
            return null;
        }
    }

    // Sizes the panel from a grip in its top left corner, by dragging or with the arrow keys.
    // The opposite corner stays where it is while there is room.
    function resizable(panel, grip, key, move) {
        var size = readSize(key);
        var drag = null;

        // Never larger than the browser window.
        function bounded(value, min, max) {
            return Math.round(Math.max(Math.min(value, max), Math.min(min, max)));
        }

        function apply(value) {
            panel.style.width = value ? bounded(value.width, MIN_PANEL_WIDTH_PX, window.innerWidth) + 'px' : '';
            panel.style.height = value ? bounded(value.height, MIN_PANEL_HEIGHT_PX, window.innerHeight) + 'px' : '';
            panel.classList.toggle('fcc-fa-short', panel.offsetHeight < SHORT_PANEL_PX);
        }

        function corner() {
            var box = panel.getBoundingClientRect();
            return { right: box.right, bottom: box.bottom, width: box.width, height: box.height };
        }

        function resize(width, height, from) {
            apply({ width: width, height: height });
            move.shift(from.right - panel.offsetWidth, from.bottom - panel.offsetHeight, true);
            size = { width: panel.offsetWidth, height: panel.offsetHeight };
        }

        function keep() {
            savePosition(key, size);
        }

        grip.addEventListener('pointerdown', function (event) {
            if (event.button !== 0) {
                return;
            }
            event.preventDefault();
            drag = { id: event.pointerId, x: event.clientX, y: event.clientY, from: corner(), moved: false };
            grip.setPointerCapture && grip.setPointerCapture(event.pointerId);
        });
        grip.addEventListener('pointermove', function (event) {
            if (!drag || event.pointerId !== drag.id) {
                return;
            }
            var dx = event.clientX - drag.x;
            var dy = event.clientY - drag.y;
            if (drag.moved || dx || dy) {
                drag.moved = true;
                resize(drag.from.width - dx, drag.from.height - dy, drag.from);
            }
        });
        function finish(event) {
            if (!drag || event.pointerId !== drag.id) {
                return;
            }
            if (drag.moved) {
                keep();
            }
            drag = null;
        }
        grip.addEventListener('pointerup', finish);
        grip.addEventListener('pointercancel', finish);
        grip.addEventListener('keydown', function (event) {
            var step = event.shiftKey ? 80 : 20;
            // The arrows move the grip: left and up make the window larger.
            var change = { ArrowLeft: [step, 0], ArrowRight: [-step, 0], ArrowUp: [0, step], ArrowDown: [0, -step] }[event.key];
            if (change) {
                event.preventDefault();
                var from = corner();
                resize(from.width + change[0], from.height + change[1], from);
                keep();
            }
        });
        // Back to the standard size.
        grip.addEventListener('dblclick', function () {
            var from = corner();
            size = null;
            try {
                window.localStorage.removeItem(key);
            } catch (e) {
                // Nothing was stored.
            }
            apply(null);
            move.shift(from.right - panel.offsetWidth, from.bottom - panel.offsetHeight, true);
        });

        return {
            // Applies the chosen size. A smaller browser window does not overwrite it.
            restore: function () {
                apply(size);
            }
        };
    }

    // ----- Keeping the buttons of several assistants apart -------------------------------------

    var docked = [];

    function area(button, x, y) {
        return { x: x, y: y, width: button.offsetWidth, height: button.offsetHeight };
    }

    function collides(a, b) {
        return a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;
    }

    // Moves the widget's button, if it covers one of the others, to the nearest free place.
    function separate(widget, others, remember) {
        var button = widget.launcher;
        var now = area(button, button.offsetLeft, button.offsetTop);
        var blocks = others.map(function (other) { return area(other, other.offsetLeft, other.offsetTop); });
        function free(place) {
            return !blocks.some(function (block) { return collides(place, block); });
        }
        if (free(now)) {
            return;
        }
        var places = [];
        blocks.forEach(function (block) {
            [[block.x, block.y - now.height - LAUNCHER_GAP_PX], [block.x, block.y + block.height + LAUNCHER_GAP_PX],
                [block.x - now.width - LAUNCHER_GAP_PX, block.y], [block.x + block.width + LAUNCHER_GAP_PX, block.y]
            ].forEach(function (point) {
                var place = area(button, clamp(point[0], window.innerWidth - now.width),
                    clamp(point[1], window.innerHeight - now.height));
                if (free(place)) {
                    places.push(place);
                }
            });
        });
        function distance(place) {
            return Math.abs(place.x - now.x) + Math.abs(place.y - now.y);
        }
        places.sort(function (a, b) { return distance(a) - distance(b); });
        if (places.length) {
            widget.move.shift(places[0].x, places[0].y, remember);
        }
    }

    function visibleWidgets() {
        return docked.filter(function (widget) { return !widget.launcher.hidden; })
            .sort(function (a, b) { return a.slot - b.slot; });
    }

    // Puts every visible button in its remembered or default place; a higher slot gives way.
    function arrange() {
        var placed = [];
        visibleWidgets().forEach(function (widget) {
            widget.home();
            separate(widget, placed, false);
            placed.push(widget.launcher);
        });
    }

    // The user's choice wins: the other buttons give way to the one just moved.
    function makeRoom(mover) {
        var placed = [mover.launcher];
        visibleWidgets().forEach(function (widget) {
            if (widget !== mover) {
                separate(widget, placed, true);
                placed.push(widget.launcher);
            }
        });
    }

    // ----- Widget ----------------------------------------------------------------------------

    function today() {
        var now = new Date();
        function two(value) { return (value < 10 ? '0' : '') + value; }
        return now.getFullYear() + '-' + two(now.getMonth() + 1) + '-' + two(now.getDate());
    }

    function createWidget(config, profile, transport) {
        var root = config.resourceRoot;
        var title = profile.title;
        var imageBase = root + 'images/' + profile.imagePrefix;
        var languageKey = profile.storagePrefix + '-dictation-language';
        var dock;
        var animate = !(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
        var open = false;
        var busy = false;
        var connected = false;
        var connecting = false;
        var generation = 0;

        // Window language: the administrator's list, the browser's saved choice, else a suggestion.
        var enabled = enabledLanguages(config);
        var uiLang = savedLanguage(enabled) || (enabled.length === 1 ? enabled[0] : guessLanguage(enabled, config.userLanguage));
        var languageChosen = !!savedLanguage(enabled) || enabled.length === 1;
        var statusKey = '';
        function T(key, params) {
            return translate(uiLang, key, params);
        }
        function profileText(key) {
            var set = profile.textKey && TEXT.profiles[profile.textKey];
            var entry = set && (set[uiLang] || set.en);
            return entry && entry[key] ? entry[key] : profile[key];
        }

        var host = element('div', 'fcc-fa' + (profile.className ? ' ' + profile.className : '') +
            (animate ? ' fcc-fa-animate' : ''));
        host.id = profile.elementId;

        var launcher = host.appendChild(element('button', 'fcc-fa-launcher'));
        launcher.type = 'button';
        launcher.setAttribute('aria-expanded', 'false');
        var icon = launcher.appendChild(element('img'));
        icon.src = imageBase + 'Launcher.png';
        icon.alt = '';
        icon.draggable = false;
        launcher.appendChild(element('span', 'fcc-fa-online'));

        var panel = host.appendChild(element('section', 'fcc-fa-panel'));
        panel.setAttribute('role', 'dialog');
        panel.setAttribute('aria-label', title);
        panel.hidden = true;

        var grip = panel.appendChild(element('button', 'fcc-fa-resize'));
        grip.type = 'button';

        var header = panel.appendChild(element('header'));
        header.tabIndex = 0;
        var names = header.appendChild(element('div', 'fcc-fa-names'));
        names.appendChild(element('strong', '', title));
        var status = names.appendChild(element('span', 'fcc-fa-status'));
        status.setAttribute('role', 'status');
        function headerButton(label, text) {
            var button = header.appendChild(element('button', '', text));
            button.type = 'button';
            button.title = label;
            button.setAttribute('aria-label', label);
            return button;
        }
        // The language button is offered only when there is a choice.
        var globe = enabled.length > 1 ? headerButton('', '\ud83c\udf10') : null;
        var restart = headerButton('', '\u21bb');
        var closer = headerButton('', '\u2715');

        var avatar = createAvatar(imageBase, animate);
        panel.appendChild(avatar.node);

        var log = panel.appendChild(element('div', 'fcc-fa-log'));
        log.setAttribute('role', 'log');
        log.setAttribute('aria-live', 'polite');

        var chips = panel.appendChild(element('div', 'fcc-fa-chips'));
        var form = panel.appendChild(element('form'));
        var input = form.appendChild(element('textarea'));
        input.rows = 2;
        input.maxLength = 2000;
        input.dir = 'auto';
        var sendButton = form.appendChild(element('button', '', ''));
        sendButton.type = 'submit';
        var footer = panel.appendChild(element('footer', '', ''));

        // Offered only when the administrator allows it and the browser can do it.
        var dictation = null;
        var microphone, language, voiceNote;
        if (config.allowDictation && speechRecognition()) {
            var voice = panel.insertBefore(element('div', 'fcc-fa-voice'), form);
            microphone = voice.appendChild(element('button', 'fcc-fa-microphone', ''));
            microphone.type = 'button';
            microphone.setAttribute('aria-pressed', 'false');
            language = voice.appendChild(element('select'));
            var offeredLanguages = LANGUAGES.filter(function (entry) { return enabled.indexOf(entry[2]) >= 0; });
            offeredLanguages.forEach(function (entry) {
                var option = language.appendChild(element('option', '', entry[1]));
                option.value = entry[0];
            });
            language.value = chosenLanguage(languageKey, offeredLanguages.map(function (entry) { return entry[0]; }));
            voiceNote = panel.insertBefore(element('p', 'fcc-fa-voice-note'), form);
            voiceNote.setAttribute('role', 'status');
            dictation = createDictation(input, {
                heard: function () {
                    ready();
                },
                changed: function () {
                    var on = dictation.listening();
                    microphone.textContent = on ? T('stop') : T('speak');
                    microphone.setAttribute('aria-pressed', String(on));
                    voiceNote.textContent = on ? T('listening') : '';
                    if (!busy) {
                        avatar.set(on || input.value ? 'listening' : 'idle');
                    }
                    ready();
                },
                failed: function (code) {
                    dictation.stop();
                    voiceNote.textContent = T(DICTATION_ERRORS[code] || 'dictStopped');
                }
            });
            microphone.addEventListener('click', function () {
                if (dictation.listening()) {
                    dictation.stop();
                    input.focus();
                } else {
                    dictation.start(language.value);
                }
            });
            language.addEventListener('change', function () {
                dictation.stop();
                try {
                    window.localStorage.setItem(languageKey, language.value);
                } catch (e) {
                    // The choice then lasts until the page reloads.
                }
            });
        }

        function stopDictation() {
            if (dictation) {
                dictation.stop();
            }
        }

        var launcherMove = movable(launcher, launcher, profile.storagePrefix + '-launcher-position', function () {
            makeRoom(dock);
        });
        var panelMove = movable(panel, header, profile.storagePrefix + '-panel-position');
        var panelSize = resizable(panel, grip, profile.storagePrefix + '-panel-size', panelMove);

        // With several assistants open, the window last used is on top.
        function raise() {
            Array.prototype.forEach.call(document.querySelectorAll('.fcc-fa-front'), function (node) {
                node.classList.remove('fcc-fa-front');
            });
            panel.classList.add('fcc-fa-front');
        }
        panel.addEventListener('pointerdown', raise);
        panel.addEventListener('focusin', raise);

        function setStatus(key) {
            statusKey = key;
            status.textContent = T(key);
        }

        function setLabel(button, text) {
            button.title = text;
            button.setAttribute('aria-label', text);
        }

        // Every fixed text of the window, in the current language. Arabic mirrors the whole window.
        function applyLanguage() {
            panel.lang = uiLang;
            panel.dir = uiLang === 'ar' ? 'rtl' : 'ltr';
            launcher.title = T('dragToMove', { title: title });
            launcher.setAttribute('aria-label', T('openAria', { title: title }));
            grip.title = T('resizeTip');
            grip.setAttribute('aria-label', T('resizeAria'));
            header.setAttribute('aria-label', T('moveAria'));
            if (globe) {
                setLabel(globe, T('language'));
            }
            setLabel(restart, T('newChat'));
            setLabel(closer, T('close'));
            input.setAttribute('aria-label', T('yourQuestion'));
            input.placeholder = profileText('placeholder');
            sendButton.textContent = T('send');
            footer.textContent = profileText('footer');
            status.textContent = statusKey ? T(statusKey) : '';
            if (dictation) {
                microphone.textContent = dictation.listening() ? T('stop') : T('speak');
                language.setAttribute('aria-label', T('dictationLanguage'));
                if (dictation.listening()) {
                    voiceNote.textContent = T('listening');
                }
            }
            offered = null;
            showQuickActions();
        }

        function scroll() {
            log.scrollTop = log.scrollHeight;
        }

        function bubble(who) {
            var node = log.appendChild(element('div', 'fcc-fa-message fcc-fa-' + who));
            scroll();
            return node;
        }

        function say(text, who) {
            renderLanguage = uiLang;
            var node = bubble(who || 'agent');
            renderText(node, text);
            return node;
        }

        // The first thing in the window: the language choice, or the greeting.
        function introNode() {
            var node;
            if (!languageChosen) {
                node = pickerNode();
            } else {
                node = say(profileText('greeting'));
            }
            node.classList.add('fcc-fa-intro');
            return node;
        }

        function pickerNode() {
            var node = bubble('agent');
            node.classList.add('fcc-fa-picker');
            node.appendChild(element('p', '', enabled.map(function (code) {
                return translate(code, 'chooseLanguage');
            }).join(' \u00b7 ')));
            var row = node.appendChild(element('div', 'fcc-fa-languages'));
            enabled.forEach(function (code) {
                var choice = row.appendChild(element('button', code === uiLang ? 'fcc-fa-current' : '', TEXT.languages[code]));
                choice.type = 'button';
                choice.lang = code;
                choice.setAttribute('aria-pressed', String(languageChosen && code === uiLang));
                choice.addEventListener('click', function () {
                    rememberLanguage(code);
                });
            });
            return node;
        }

        function conversationStarted() {
            return !!log.querySelector('.fcc-fa-user');
        }

        function removeAll(selector) {
            Array.prototype.forEach.call(log.querySelectorAll(selector), function (node) { node.remove(); });
        }

        // The globe: offer the choice again, in place of the greeting until the first question.
        function showPicker() {
            removeAll('.fcc-fa-picker');
            if (conversationStarted()) {
                pickerNode();
            } else {
                removeAll('.fcc-fa-intro');
                var node = pickerNode();
                node.classList.add('fcc-fa-intro');
                log.insertBefore(node, log.firstChild);
            }
            scroll();
        }

        // Another language was chosen, here or in another assistant on the page.
        function setLanguage(code) {
            if (enabled.indexOf(code) < 0) {
                return;
            }
            uiLang = code;
            languageChosen = true;
            if (dictation) {
                // Dictation follows an explicit choice; the user can still change it.
                var spoken = LANGUAGES.filter(function (entry) { return entry[2] === code; })[0];
                dictation.stop();
                if (spoken && Array.prototype.some.call(language.options, function (option) { return option.value === spoken[0]; })) {
                    language.value = spoken[0];
                    try {
                        window.localStorage.setItem(languageKey, spoken[0]);
                    } catch (e) {
                        // The choice then lasts until the page reloads.
                    }
                }
            }
            removeAll('.fcc-fa-picker');
            applyLanguage();
            if (!conversationStarted()) {
                removeAll('.fcc-fa-intro');
                var intro = introNode();
                log.insertBefore(intro, log.firstChild);
                var prompt = log.querySelector('.fcc-fa-signprompt');
                if (prompt && !connected) {
                    prompt.remove();
                    askToSignIn();
                }
            }
        }

        function ready() {
            sendButton.disabled = busy || !connected || !input.value.trim();
            restart.disabled = busy;
        }

        function welcome() {
            log.textContent = '';
            panel.classList.remove('fcc-fa-talking');
            introNode();
        }

        function askToSignIn() {
            connected = false;
            setStatus('signInNeeded');
            var node = bubble('agent');
            node.classList.add('fcc-fa-signprompt');
            node.appendChild(element('p', '', T('signInPrompt', { name: config.signInName })));
            var button = node.appendChild(element('button', 'fcc-fa-signin', T('signIn')));
            button.type = 'button';
            button.addEventListener('click', function () {
                button.disabled = true;
                transport.signIn().then(function () {
                    node.remove();
                    onConnected();
                }, function (error) {
                    button.disabled = false;
                    say(describe(error), 'error');
                });
            });
            ready();
        }

        function onConnected() {
            connected = true;
            setStatus('ready');
            avatar.set('greeting');
            ready();
            input.focus();
        }

        function describe(error) {
            if (error && error.kind === 'account') {
                return T('errAccount', { name: config.signInName });
            }
            if (error && error.kind === 'load') {
                return T('errLoad');
            }
            if (error && error.kind === 'timeout') {
                return T('errTimeout');
            }
            if (error && /\b40[135]\b/.test(String(error.message))) {
                return T('errRefused', { agent: profile.agentName });
            }
            if (error && (error.errorCode === 'popup_window_error' || error.errorCode === 'empty_window_error')) {
                return T('errPopup');
            }
            if (error && error.errorCode === 'user_cancelled') {
                return T('errCancelled');
            }
            return T('errGeneric');
        }

        function connect() {
            if (connecting) {
                return;
            }
            connecting = true;
            setStatus('connecting');
            transport.connect().then(function (value) {
                connecting = false;
                if (value) {
                    onConnected();
                } else {
                    askToSignIn();
                }
            }, function (error) {
                connecting = false;
                setStatus('notConnected');
                var node = say(describe(error), 'error');
                var retry = node.appendChild(element('button', 'fcc-fa-signin', T('tryAgain')));
                retry.type = 'button';
                retry.addEventListener('click', function () {
                    node.remove();
                    connect();
                });
            });
        }

        function suggestions(actions) {
            var row = bubble('suggestions');
            actions.forEach(function (action) {
                var value = typeof action.value === 'string' ? action.value : action.title;
                if (!value || (action.type && action.type !== 'imBack' && action.type !== 'messageBack')) {
                    return;
                }
                var button = row.appendChild(element('button', '', action.title || value));
                button.type = 'button';
                // What is shown is what is sent.
                button.title = value;
                button.addEventListener('click', function () {
                    if (!busy) {
                        row.remove();
                        send(value);
                    }
                });
            });
            scroll();
        }

        function send(text) {
            if (busy || !connected || !text) {
                return;
            }
            var turn = ++generation;
            var streams = {};
            var answered = false;
            busy = true;
            Array.prototype.forEach.call(log.querySelectorAll('.fcc-fa-suggestions'), function (row) { row.remove(); });
            panel.classList.add('fcc-fa-talking');
            say(text, 'user');
            var waiting = bubble('agent');
            waiting.classList.add('fcc-fa-waiting');
            waiting.setAttribute('aria-label', T('working'));
            for (var i = 0; i < 3; i++) {
                waiting.appendChild(element('i'));
            }
            setStatus('thinking');
            avatar.set('thinking');
            ready();

            function onActivity(activity) {
                if (turn !== generation) {
                    return;
                }
                renderLanguage = uiLang;
                var info = (activity.entities || []).filter(function (e) { return e.type === 'streaminfo'; })[0] ||
                    activity.channelData || {};
                // Partial text of a reply that is still being written. Progress notes are not shown.
                var partial = activity.type === 'typing' && info.streamType === 'streaming' && activity.text;
                if (activity.type !== 'message' && !partial) {
                    return;
                }
                var key = info.streamId || (partial ? activity.id : null);
                var node = (key && streams[key]) || bubble('agent');
                if (key) {
                    streams[key] = node;
                }
                node.textContent = '';
                if (activity.text) {
                    renderText(node, activity.text);
                }
                (activity.attachments || []).forEach(function (attachment) {
                    renderAttachment(node, attachment, profile.agentName);
                });
                if (!node.firstChild) {
                    node.remove();
                    return;
                }
                answered = true;
                log.appendChild(waiting);
                if (!partial && activity.suggestedActions && activity.suggestedActions.actions) {
                    suggestions(activity.suggestedActions.actions);
                }
                scroll();
            }

            function finish(error) {
                if (turn !== generation) {
                    return;
                }
                window.clearTimeout(timer);
                generation++;
                busy = false;
                waiting.remove();
                setStatus('ready');
                if (error) {
                    avatar.set('idle');
                    if (error.kind === 'signin') {
                        askToSignIn();
                    } else {
                        say(describe(error), 'error');
                    }
                } else {
                    if (!answered) {
                        say(T('noReply'), 'error');
                    }
                    avatar.set(answered ? 'happy' : 'idle');
                }
                ready();
            }

            // A request is never repeated automatically.
            var timer = window.setTimeout(function () {
                transport.reset();
                finish(new AssistantError('timeout'));
            }, TURN_TIMEOUT_MS);
            transport.send(text, onActivity).then(function () { finish(); }, finish);
        }

        // Which questions are offered depends on the agent and, for some, on the user's roles.
        var offered = null;
        function showQuickActions() {
            var actions = profile.quickActions(config, today(), uiLang);
            var labels = actions.map(function (entry) { return entry[0]; }).join('|');
            if (labels === offered) {
                return;
            }
            offered = labels;
            chips.textContent = '';
            chips.hidden = !actions.length;
            actions.forEach(function (entry) {
                var chip = chips.appendChild(element('button', '', entry[0]));
                chip.type = 'button';
                chip.addEventListener('click', function () {
                    // Written at the time of the click, for the current company and date.
                    var current = profile.quickActions(config, today(), uiLang).filter(function (action) {
                        return action[0] === entry[0];
                    })[0] || entry;
                    stopDictation();
                    input.value = current[1];
                    input.focus();
                    input.setSelectionRange(input.value.length, input.value.length);
                    avatar.set('listening');
                    ready();
                });
            });
        }

        function defaultPanelPosition() {
            var box = launcher.getBoundingClientRect();
            // Beside the launcher, with the same bottom edge.
            var x = box.left > window.innerWidth / 2 ? box.right - panel.offsetWidth : box.left;
            return [x, box.bottom - panel.offsetHeight];
        }

        function defaultLauncherPosition() {
            return [window.innerWidth - launcher.offsetWidth - 24,
                window.innerHeight - launcher.offsetHeight - 80 -
                    profile.slot * (launcher.offsetHeight + LAUNCHER_GAP_PX + 4)];
        }

        function show(value) {
            open = value;
            if (value) {
                var fallback;
                panel.hidden = false;
                panelSize.restore();
                // Measured before the launcher is hidden.
                fallback = defaultPanelPosition();
                launcher.hidden = true;
                panelMove.restore(fallback[0], fallback[1]);
                raise();
                launcher.setAttribute('aria-expanded', 'true');
                avatar.run(!document.hidden);
                if (connected) {
                    if (!busy) {
                        avatar.set('greeting');
                    }
                    input.focus();
                } else {
                    if (!connecting) {
                        // Remove an earlier sign-in or error prompt before asking again.
                        welcome();
                        connect();
                    }
                    header.focus();
                }
            } else {
                stopDictation();
                panel.hidden = true;
                launcher.hidden = false;
                layout();
                launcher.setAttribute('aria-expanded', 'false');
                avatar.run(false);
                launcher.focus();
            }
        }

        function layout() {
            if (open) {
                var box = panel.getBoundingClientRect();
                panelSize.restore();
                panelMove.restore(box.left, box.top);
            } else {
                arrange();
            }
        }

        function visibility() {
            if (document.hidden) {
                stopDictation();
            }
            avatar.run(open && !document.hidden);
        }

        launcher.addEventListener('click', function () {
            if (!launcherMove.consumeDrag()) {
                show(true);
            }
        });
        closer.addEventListener('click', function () { show(false); });
        if (globe) {
            globe.addEventListener('click', showPicker);
        }
        restart.addEventListener('click', function () {
            stopDictation();
            generation++;
            transport.reset();
            welcome();
            avatar.set('greeting');
            if (!connected) {
                connect();
            }
            input.focus();
        });
        form.addEventListener('submit', function (event) {
            event.preventDefault();
            var text = input.value.trim();
            if (!busy && connected && text) {
                stopDictation();
                input.value = '';
                send(text);
            }
        });
        input.addEventListener('input', function () {
            // Typing takes over, so that dictation cannot overwrite the correction.
            stopDictation();
            if (!busy) {
                avatar.set(input.value ? 'listening' : 'idle');
            }
            ready();
        });
        input.addEventListener('keydown', function (event) {
            if (event.key === 'Enter' && !event.shiftKey && !event.isComposing) {
                event.preventDefault();
                form.requestSubmit();
            }
        });
        // D365 has page-wide keyboard shortcuts that must not react to typing in the assistant.
        ['keydown', 'keyup', 'keypress'].forEach(function (type) {
            host.addEventListener(type, function (event) {
                if (type === 'keydown' && event.key === 'Escape' && open) {
                    show(false);
                }
                event.stopPropagation();
            });
        });
        window.addEventListener('resize', layout);
        document.addEventListener('visibilitychange', visibility);

        languageListeners.push(setLanguage);
        document.body.appendChild(host);
        dock = {
            slot: profile.slot,
            launcher: launcher,
            move: launcherMove,
            home: function () {
                var fallback = defaultLauncherPosition();
                launcherMove.restore(fallback[0], fallback[1]);
            }
        };
        docked.push(dock);
        applyLanguage();
        welcome();
        ready();
        layout();

        return {
            node: host,
            update: function (next) {
                config.companyId = next.companyId;
                config.currencyCode = next.currencyCode;
                config.roles = next.roles;
                showQuickActions();
            },
            dispose: function () {
                stopDictation();
                generation++;
                avatar.dispose();
                languageListeners.splice(languageListeners.indexOf(setLanguage), 1);
                window.removeEventListener('resize', layout);
                document.removeEventListener('visibilitychange', visibility);
                docked.splice(docked.indexOf(dock), 1);
                host.remove();
            }
        };
    }

    // One widget per agent and page. D365 creates a control again when the home page is reopened.
    var mounted = {};

    NS.isTrustedAgentUrl = isTrustedAgentUrl;
    NS.mount = function (config, transport) {
        var name = config.profile || 'finance';
        // An unknown agent is never shown as another one.
        var profile = Object.prototype.hasOwnProperty.call(profiles, name) ? profiles[name] : null;
        config.resourceRoot = config.resourceRoot || '/resources/';
        if (!profile || !isValidConfig(config)) {
            return null;
        }
        var next = [config.tenantId, config.clientId, config.agentUrl, config.signInName, !!config.allowDictation,
            enabledLanguages(config).join(',')].join('|');
        var current = mounted[name];
        if (current && current.identity === next && current.widget.node.isConnected) {
            current.widget.update(config);
        } else {
            if (current) {
                current.widget.dispose();
            }
            current = mounted[name] = {
                identity: next,
                widget: createWidget(config, profile, transport || createAgentTransport(config, profile))
            };
        }
        return current.widget;
    };

    // ----- D365 extensible control -----------------------------------------------------------

    // One control serves every agent; its Profile property names the agent (empty means Finance).
    function register() {
        var $dyn = window.$dyn;
        if (!$dyn || !$dyn.controls || $dyn.controls.FCC_FinanceAssistantControl) {
            return;
        }
        $dyn.controls.FCC_FinanceAssistantControl = function (data) {
            $dyn.ui.Control.apply(this, arguments);
            NS.mount({
                profile: $dyn.value(data.Profile) || 'finance',
                roles: $dyn.value(data.Roles) || '',
                tenantId: $dyn.value(data.TenantId),
                clientId: $dyn.value(data.ClientId),
                agentUrl: $dyn.value(data.AgentUrl),
                signInName: $dyn.value(data.SignInName),
                allowDictation: !!$dyn.value(data.AllowDictation),
                languages: data.Languages ? $dyn.value(data.Languages) : '',
                userLanguage: data.UserLanguage ? $dyn.value(data.UserLanguage) : '',
                companyId: $dyn.value(data.CompanyId),
                currencyCode: $dyn.value(data.CurrencyCode)
            });
        };
        $dyn.controls.FCC_FinanceAssistantControl.prototype = $dyn.extendPrototype($dyn.ui.Control.prototype, {});
    }

    register();
})(window, document);
