// Finance Assistant: a movable, animated chat window in the D365 client that talks to the
// Finance Agent in Copilot Studio as the signed-in user.
//
// The widget is added to document.body so that it stays while the user moves between pages.
// Agent replies are untrusted text: they are only ever written with textContent.
(function (window, document) {
    'use strict';

    var NS = window.FCC_FinanceAssistant = window.FCC_FinanceAssistant || {};
    if (NS.mount) {
        register();
        return;
    }

    var TITLE = 'Finance Assistant';
    var AGENT_HOST_SUFFIX = '.environment.api.powerplatform.com';
    var GUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    var TURN_TIMEOUT_MS = 120000;
    var DRAG_THRESHOLD_PX = 5;
    var FRAMES = {
        neutral: 'Neutral', open: 'EyesOpen', half: 'HalfBlink', full: 'FullBlink',
        left: 'HeadLeft', right: 'HeadRight', thinking: 'Thinking', laugh: 'Laugh'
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

    function createAgentTransport(config) {
        var root = config.resourceRoot;
        var loading = null;
        var sdk, auth, settings, scopes, account, conversationId;
        // Raised by reset so that a late answer cannot revive an abandoned conversation.
        var epoch = 0;

        function load() {
            if (!loading) {
                loading = (async function () {
                    if (!window.msal) {
                        await loadScript(root + 'scripts/FCC_FinanceAssistantMsal.js');
                    }
                    sdk = await import(new URL(root + 'scripts/FCC_FinanceAssistantAgentSdk.js', window.location.href).href);
                    settings = new sdk.ConnectionSettings({ directConnectUrl: config.agentUrl });
                    scopes = [sdk.ScopeHelper.getScopeFromSettings(settings)];
                    auth = new window.msal.PublicClientApplication({
                        auth: {
                            clientId: config.clientId,
                            authority: 'https://login.microsoftonline.com/' + config.tenantId,
                            redirectUri: window.location.origin + root + 'html/FCC_FinanceAssistantAuth.htm',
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
                text + ' (this file link does not work here)' : text);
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
        var button = element('button', 'fcc-fa-download', 'Download ' + name);
        button.type = 'button';
        button.addEventListener('click', function () {
            var binary;
            try {
                binary = window.atob(data);
            } catch (e) {
                button.disabled = true;
                button.textContent = name + ' is damaged and cannot be saved';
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
    function renderFile(parent, attachment) {
        var type = String(attachment.contentType || '');
        var content = attachment.content || {};
        var address = String(attachment.contentUrl || content.downloadUrl || '');
        if (/^application\/vnd\.microsoft\.card\./.test(type) || !address) {
            return false;
        }
        var name = safeFileName(attachment.name) || 'file';
        var inline = /^data:[^,]*;base64,/i.exec(address);
        if (/^https:\/\//i.test(address)) {
            parent.appendChild(element('p')).appendChild(link('Download ' + name, address));
        } else if (inline && FILE_TYPES.test(name) && address.length <= MAX_FILE_CHARACTERS) {
            parent.appendChild(element('p')).appendChild(saveButton(name, address.slice(inline[0].length)));
        } else {
            parent.appendChild(element('p', 'fcc-fa-note', 'The agent sent a file (' + name +
                ') that cannot be downloaded here. Open the Finance Agent in Teams to get it.'));
        }
        return true;
    }

    // Shows the readable parts of a card. Forms and sign-in cards cannot be completed here.
    function renderAttachment(parent, attachment) {
        var type = String(attachment.contentType || '');
        var unsupported = false;
        if (renderFile(parent, attachment)) {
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
                parent.appendChild(element('p')).appendChild(link(node.title || 'Open', node.url));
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
                    parent.appendChild(element('p')).appendChild(link(button.title || 'Open', button.value));
                }
            });
        } else {
            unsupported = true;
        }
        if (unsupported) {
            parent.appendChild(element('p', 'fcc-fa-note',
                'Part of this reply needs a form, sign-in, or connection that cannot be completed here. ' +
                'Open the Finance Agent in Copilot Studio or Teams to complete it, then ask again. ' +
                // Named so that a missing kind of reply can be reported and added.
                '(Item type: ' + (type.slice(0, 80) || 'unknown') + ')'));
        }
    }

    // ----- Animation ------------------------------------------------------------------------

    function createAvatar(root, animate) {
        var stage = element('div', 'fcc-fa-stage');
        var figure = stage.appendChild(element('div', 'fcc-fa-figure'));
        var images = {};
        Object.keys(FRAMES).forEach(function (name) {
            var image = figure.appendChild(element('img'));
            image.src = root + 'images/FCC_FinanceAssistant' + FRAMES[name] + '.png';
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
        ['ar-KW', '\u0627\u0644\u0639\u0631\u0628\u064a\u0629 - Arabic (Kuwait)'],
        ['ar-SA', '\u0627\u0644\u0639\u0631\u0628\u064a\u0629 - Arabic (Saudi Arabia)'],
        ['ar-AE', '\u0627\u0644\u0639\u0631\u0628\u064a\u0629 - Arabic (UAE, Dubai)'],
        ['hi-IN', '\u0939\u093f\u0928\u094d\u0926\u0940 - Hindi'],
        ['te-IN', '\u0c24\u0c46\u0c32\u0c41\u0c17\u0c41 - Telugu'],
        ['en', 'English']
    ];
    var LANGUAGE_KEY = 'fcc-fa-dictation-language';
    var DEFAULT_LANGUAGE = 'ar-KW';
    var DICTATION_ERRORS = {
        'not-allowed': 'The microphone is blocked. Allow it for this site in the browser, then try again.',
        'service-not-allowed': 'The browser does not allow dictation here. Check its speech and microphone settings.',
        'audio-capture': 'No microphone was found.',
        'network': 'The browser could not reach its speech service.',
        'language-not-supported': 'This browser cannot take dictation in that language.',
        'no-speech': 'No speech was heard.'
    };

    function speechRecognition() {
        return window.SpeechRecognition || window.webkitSpeechRecognition;
    }

    // The user's last choice, else the browser's own Arabic variety, else Arabic (Kuwait).
    function chosenLanguage() {
        var codes = LANGUAGES.map(function (entry) { return entry[0]; });
        try {
            var saved = window.localStorage.getItem(LANGUAGE_KEY);
            if (codes.indexOf(saved) >= 0) {
                return saved;
            }
        } catch (e) {
            // Storage can be blocked; the default is used.
        }
        var arabic = (window.navigator.languages || []).filter(function (value) {
            return /^ar-/.test(value) && codes.indexOf(value) >= 0;
        })[0];
        return arabic || DEFAULT_LANGUAGE;
    }

    // "English" follows the user's own variety of English, such as en-IN or en-GB.
    function recognitionLanguage(code) {
        if (code !== 'en') {
            return code;
        }
        return (window.navigator.languages || []).filter(function (value) { return /^en-/i.test(value); })[0] || 'en-US';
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
    function movable(target, handle, key) {
        var position = readPosition(key);
        var drag = null;
        var dragged = false;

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
                savePosition(key, position);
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
                savePosition(key, position);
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
            // True once after a drag, so that the click that ends it is ignored.
            consumeDrag: function () {
                var value = dragged;
                dragged = false;
                return value;
            }
        };
    }

    // ----- Widget ----------------------------------------------------------------------------

    function today() {
        var now = new Date();
        function two(value) { return (value < 10 ? '0' : '') + value; }
        return now.getFullYear() + '-' + two(now.getMonth() + 1) + '-' + two(now.getDate());
    }

    function createWidget(config, transport) {
        var root = config.resourceRoot;
        var animate = !(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
        var open = false;
        var busy = false;
        var connected = false;
        var connecting = false;
        var generation = 0;

        var host = element('div', 'fcc-fa' + (animate ? ' fcc-fa-animate' : ''));
        host.id = 'fcc-finance-assistant';

        var launcher = host.appendChild(element('button', 'fcc-fa-launcher'));
        launcher.type = 'button';
        launcher.title = TITLE + ' (drag to move)';
        launcher.setAttribute('aria-label', 'Open ' + TITLE + '. Use the arrow keys to move this button.');
        launcher.setAttribute('aria-expanded', 'false');
        var icon = launcher.appendChild(element('img'));
        icon.src = root + 'images/FCC_FinanceAssistantLauncher.png';
        icon.alt = '';
        icon.draggable = false;
        launcher.appendChild(element('span', 'fcc-fa-online'));

        var panel = host.appendChild(element('section', 'fcc-fa-panel'));
        panel.setAttribute('role', 'dialog');
        panel.setAttribute('aria-label', TITLE);
        panel.hidden = true;

        var header = panel.appendChild(element('header'));
        header.tabIndex = 0;
        header.setAttribute('aria-label', 'Drag or use the arrow keys to move the window');
        var names = header.appendChild(element('div', 'fcc-fa-names'));
        names.appendChild(element('strong', '', TITLE));
        var status = names.appendChild(element('span', 'fcc-fa-status'));
        status.setAttribute('role', 'status');
        function headerButton(label, text) {
            var button = header.appendChild(element('button', '', text));
            button.type = 'button';
            button.title = label;
            button.setAttribute('aria-label', label);
            return button;
        }
        var restart = headerButton('New chat', '\u21bb');
        var closer = headerButton('Close', '\u2715');

        var avatar = createAvatar(root, animate);
        panel.appendChild(avatar.node);

        var log = panel.appendChild(element('div', 'fcc-fa-log'));
        log.setAttribute('role', 'log');
        log.setAttribute('aria-live', 'polite');

        var chips = panel.appendChild(element('div', 'fcc-fa-chips'));
        var form = panel.appendChild(element('form'));
        var input = form.appendChild(element('textarea'));
        input.rows = 2;
        input.maxLength = 2000;
        input.placeholder = 'Ask about open vendor invoices\u2026';
        input.setAttribute('aria-label', 'Your question');
        input.dir = 'auto';
        var sendButton = form.appendChild(element('button', '', 'Send'));
        sendButton.type = 'submit';
        panel.appendChild(element('footer', '', 'Read-only. Check figures in D365 before relying on them.'));

        // Offered only when the administrator allows it and the browser can do it.
        var dictation = null;
        var microphone, language, voiceNote;
        if (config.allowDictation && speechRecognition()) {
            var voice = panel.insertBefore(element('div', 'fcc-fa-voice'), form);
            microphone = voice.appendChild(element('button', 'fcc-fa-microphone', 'Speak'));
            microphone.type = 'button';
            microphone.setAttribute('aria-pressed', 'false');
            language = voice.appendChild(element('select'));
            language.setAttribute('aria-label', 'Dictation language');
            LANGUAGES.forEach(function (entry) {
                var option = language.appendChild(element('option', '', entry[1]));
                option.value = entry[0];
            });
            language.value = chosenLanguage();
            voiceNote = panel.insertBefore(element('p', 'fcc-fa-voice-note'), form);
            voiceNote.setAttribute('role', 'status');
            dictation = createDictation(input, {
                heard: function () {
                    ready();
                },
                changed: function () {
                    var on = dictation.listening();
                    microphone.textContent = on ? 'Stop' : 'Speak';
                    microphone.setAttribute('aria-pressed', String(on));
                    voiceNote.textContent = on ?
                        'Listening. Your browser\u2019s speech service processes the audio. Check the text, then select Send.' : '';
                    if (!busy) {
                        avatar.set(on || input.value ? 'listening' : 'idle');
                    }
                    ready();
                },
                failed: function (code) {
                    dictation.stop();
                    voiceNote.textContent = DICTATION_ERRORS[code] || 'Dictation stopped. Please try again.';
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
                    window.localStorage.setItem(LANGUAGE_KEY, language.value);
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

        var launcherMove = movable(launcher, launcher, 'fcc-fa-launcher-position');
        var panelMove = movable(panel, header, 'fcc-fa-panel-position');

        function setStatus(text) {
            status.textContent = text;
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
            var node = bubble(who || 'agent');
            renderText(node, text);
            return node;
        }

        function ready() {
            sendButton.disabled = busy || !connected || !input.value.trim();
            restart.disabled = busy;
        }

        function welcome() {
            log.textContent = '';
            panel.classList.remove('fcc-fa-talking');
            say('Hello! I can answer questions about **open vendor invoices**: overdue invoices, vendor balances, and aging. I cannot change anything in D365.');
        }

        function askToSignIn() {
            connected = false;
            setStatus('Sign-in needed');
            var node = bubble('agent');
            node.appendChild(element('p', '', 'Sign in with your D365 account (' + config.signInName + ') to start.'));
            var button = node.appendChild(element('button', 'fcc-fa-signin', 'Sign in'));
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
            setStatus('Ready');
            avatar.set('greeting');
            ready();
            input.focus();
        }

        function describe(error) {
            if (error && error.kind === 'account') {
                return 'That is a different account. Sign in as ' + config.signInName + ', the account you use for D365.';
            }
            if (error && error.kind === 'load') {
                return 'The assistant files could not be loaded. Close this window and open it again.';
            }
            if (error && error.kind === 'timeout') {
                return 'The agent did not answer in time. A new chat has been started; please ask again.';
            }
            if (error && /\b40[135]\b/.test(String(error.message))) {
                return 'Access was refused. Ask your administrator to share the Finance Agent with you.';
            }
            if (error && (error.errorCode === 'popup_window_error' || error.errorCode === 'empty_window_error')) {
                return 'The browser blocked the sign-in window. Allow pop-ups for this site and try again.';
            }
            if (error && error.errorCode === 'user_cancelled') {
                return 'Sign-in was cancelled.';
            }
            return 'Something went wrong and the request was not completed. Please try again.';
        }

        function connect() {
            if (connecting) {
                return;
            }
            connecting = true;
            setStatus('Connecting\u2026');
            transport.connect().then(function (value) {
                connecting = false;
                if (value) {
                    onConnected();
                } else {
                    askToSignIn();
                }
            }, function (error) {
                connecting = false;
                setStatus('Not connected');
                var node = say(describe(error), 'error');
                var retry = node.appendChild(element('button', 'fcc-fa-signin', 'Try again'));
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
            waiting.setAttribute('aria-label', 'The assistant is working');
            for (var i = 0; i < 3; i++) {
                waiting.appendChild(element('i'));
            }
            setStatus('Thinking\u2026');
            avatar.set('thinking');
            ready();

            function onActivity(activity) {
                if (turn !== generation) {
                    return;
                }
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
                (activity.attachments || []).forEach(function (attachment) { renderAttachment(node, attachment); });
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
                setStatus('Ready');
                if (error) {
                    avatar.set('idle');
                    if (error.kind === 'signin') {
                        askToSignIn();
                    } else {
                        say(describe(error), 'error');
                    }
                } else {
                    if (!answered) {
                        say('The agent sent no reply. Please rephrase and try again.', 'error');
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

        [
            ['Overdue invoices', function () { return 'Show overdue vendor invoices for company ' + config.companyId + ' in ' + config.currencyCode + ' as of ' + today() + '.'; }],
            ['Top balances', function () { return 'Show the top 5 vendor balances for company ' + config.companyId + ' in ' + config.currencyCode + ' as of ' + today() + '.'; }],
            // The day limits are a finance choice, so the user types them.
            ['Aging', function () { return 'Show open vendor invoice aging for company ' + config.companyId + ' in ' + config.currencyCode + ' as of ' + today() + ', with day limits '; }]
        ].forEach(function (entry) {
            var chip = chips.appendChild(element('button', '', entry[0]));
            chip.type = 'button';
            chip.addEventListener('click', function () {
                stopDictation();
                input.value = entry[1]();
                input.focus();
                input.setSelectionRange(input.value.length, input.value.length);
                avatar.set('listening');
                ready();
            });
        });

        function defaultPanelPosition() {
            var box = launcher.getBoundingClientRect();
            // Beside the launcher, with the same bottom edge.
            var x = box.left > window.innerWidth / 2 ? box.right - panel.offsetWidth : box.left;
            return [x, box.bottom - panel.offsetHeight];
        }

        function defaultLauncherPosition() {
            return [window.innerWidth - launcher.offsetWidth - 24, window.innerHeight - launcher.offsetHeight - 80];
        }

        function show(value) {
            open = value;
            if (value) {
                var fallback;
                panel.hidden = false;
                // Measured before the launcher is hidden.
                fallback = defaultPanelPosition();
                launcher.hidden = true;
                panelMove.restore(fallback[0], fallback[1]);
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
                panelMove.restore(box.left, box.top);
            } else {
                var fallback = defaultLauncherPosition();
                launcherMove.restore(fallback[0], fallback[1]);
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

        document.body.appendChild(host);
        welcome();
        ready();
        layout();

        return {
            node: host,
            update: function (next) {
                config.companyId = next.companyId;
                config.currencyCode = next.currencyCode;
            },
            dispose: function () {
                stopDictation();
                generation++;
                avatar.dispose();
                window.removeEventListener('resize', layout);
                document.removeEventListener('visibilitychange', visibility);
                host.remove();
            }
        };
    }

    // One widget per page. D365 creates the control again when the home page is reopened.
    var widget = null;
    var identity = '';

    NS.isTrustedAgentUrl = isTrustedAgentUrl;
    NS.mount = function (config, transport) {
        config.resourceRoot = config.resourceRoot || '/resources/';
        if (!isValidConfig(config)) {
            return null;
        }
        var next = [config.tenantId, config.clientId, config.agentUrl, config.signInName, !!config.allowDictation].join('|');
        if (widget && identity === next && widget.node.isConnected) {
            widget.update(config);
        } else {
            if (widget) {
                widget.dispose();
            }
            identity = next;
            widget = createWidget(config, transport || createAgentTransport(config));
        }
        return widget;
    };

    // ----- D365 extensible control -----------------------------------------------------------

    function register() {
        var $dyn = window.$dyn;
        if (!$dyn || !$dyn.controls || $dyn.controls.FCC_FinanceAssistantControl) {
            return;
        }
        $dyn.controls.FCC_FinanceAssistantControl = function (data) {
            $dyn.ui.Control.apply(this, arguments);
            NS.mount({
                tenantId: $dyn.value(data.TenantId),
                clientId: $dyn.value(data.ClientId),
                agentUrl: $dyn.value(data.AgentUrl),
                signInName: $dyn.value(data.SignInName),
                allowDictation: !!$dyn.value(data.AllowDictation),
                companyId: $dyn.value(data.CompanyId),
                currencyCode: $dyn.value(data.CurrencyCode)
            });
        };
        $dyn.controls.FCC_FinanceAssistantControl.prototype = $dyn.extendPrototype($dyn.ui.Control.prototype, {});
    }

    register();
})(window, document);
