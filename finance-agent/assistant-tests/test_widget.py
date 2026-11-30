"""Browser tests of the Finance Assistant widget and its use of the Microsoft chat library.

The resource files are served from the repository copy of the model. Sign-in is replaced by a
fake, and the agent endpoint is simulated, so no tenant, account, or D365 is needed.

    python -m pip install playwright      (uses the installed Microsoft Edge)
    python finance-agent/assistant-tests/test_widget.py [screenshot-folder]
"""
import base64
import json
import pathlib
import sys

from playwright.sync_api import expect, sync_playwright

RESOURCES = pathlib.Path(__file__).resolve().parents[2] / (
    "metadata/FCC_KFASCustomization/FCC_KFASCustomization/AxResource/ResourceContent")
SITE = "https://d365.test"
AGENT_HOST = "0123456789abcdef.01.environment.api.powerplatform.com"
AGENT_URL = ("https://" + AGENT_HOST + "/copilotstudio/dataverse-backed/authenticated/bots/test_agent"
             "/conversations?api-version=2022-03-01-preview")
CONFIG = {
    "tenantId": "11111111-1111-1111-1111-111111111111",
    "clientId": "22222222-2222-2222-2222-222222222222",
    "agentUrl": AGENT_URL,
    "signInName": "finance.user@contoso.test",
    "companyId": "usmf",
    "currencyCode": "USD",
}
TYPES = {".js": "text/javascript", ".css": "text/css", ".png": "image/png", ".htm": "text/html"}
FOLDERS = {"scripts": "Scripts", "styles": "Styles", "images": "Images", "html": "Html"}

# A transport the test drives by hand, to look at each state of the window.
FAKE_TRANSPORT = """
window.fake = { connected: false, signedIn: 0, sent: [], resets: 0 };
window.transport = {
    connect: async () => fake.connected,
    signIn: async () => { fake.signedIn++; },
    send: (text, onActivity) => new Promise((resolve, reject) => {
        fake.sent.push(text);
        fake.reply = onActivity; fake.done = resolve; fake.fail = reject;
    }),
    reset: () => { fake.resets++; }
};
"""

# Stands in for the sign-in library only. The agent library under test is the real one.
FAKE_MSAL = """
window.msalCalls = [];
const account = { tenantId: '%(tenant)s', username: '%(user)s' };
window.msal = { PublicClientApplication: class {
    constructor(options) { msalCalls.push(['new', options]); this.accounts = []; }
    async initialize() {}
    getAllAccounts() { return this.accounts; }
    async acquireTokenSilent(request) { msalCalls.push(['silent', request.scopes]); return { accessToken: 'test-token' }; }
    async loginPopup(request) {
        msalCalls.push(['popup', request]);
        const result = window.signInAs ? { tenantId: account.tenantId, username: window.signInAs } : account;
        if (!window.signInAs) { this.accounts = [account]; }
        return { account: result };
    }
    async clearCache() { msalCalls.push(['clear']); }
} };
""" % {"tenant": CONFIG["tenantId"], "user": CONFIG["signInName"]}

failures = []
passed = 0


def check(name, condition, detail=""):
    global passed
    if condition:
        passed += 1
        print("PASS ", name)
    else:
        failures.append(name)
        print("FAIL ", name, detail)


def serve(route):
    path = route.request.url.split("?")[0][len(SITE):]
    if path == "/":
        return route.fulfill(content_type="text/html", body="<!DOCTYPE html><html><head>"
                             "<link rel='stylesheet' href='/resources/styles/FCC_FinanceAssistant.css'></head>"
                             "<body style='background:#eef1f6;font-family:Segoe UI'><h2>D365 page</h2></body></html>")
    parts = path.strip("/").split("/")
    if len(parts) == 3 and parts[0] == "resources" and parts[1] in FOLDERS:
        file = RESOURCES / FOLDERS[parts[1]] / parts[2]
        if file.is_file():
            return route.fulfill(content_type=TYPES[file.suffix], body=file.read_bytes())
    route.fulfill(status=404, body="")


def open_page(browser, width=1280, height=800, init="", reduced=False):
    context = browser.new_context(viewport={"width": width, "height": height},
                                  reduced_motion="reduce" if reduced else "no-preference")
    page = context.new_page()
    page.errors = []
    page.on("pageerror", lambda error: page.errors.append(str(error)))
    page.route(SITE + "/**", serve)
    page.goto(SITE + "/")
    if init:
        page.add_script_tag(content=init)
    page.add_script_tag(url=SITE + "/resources/scripts/FCC_FinanceAssistantControl.js")
    return page


def box(page, selector):
    return page.locator(selector).bounding_box()


def drag(page, selector, dx, dy, at=None):
    area = box(page, selector)
    x = area["x"] + (at[0] if at else area["width"] / 2)
    y = area["y"] + (at[1] if at else area["height"] / 2)
    page.mouse.move(x, y)
    page.mouse.down()
    page.mouse.move(x + dx / 2, y + dy / 2, steps=5)
    page.mouse.move(x + dx, y + dy, steps=5)
    page.mouse.up()


def frame(page):
    return page.get_attribute(".fcc-fa-stage", "data-frame")


def widget_tests(browser, shots):
    # D365 may serve the script without a character set, so the file itself must be plain ASCII.
    check("script is plain ASCII", (RESOURCES / "Scripts/FCC_FinanceAssistantControl.js").read_bytes().isascii())

    page = open_page(browser, init=FAKE_TRANSPORT)

    for name, change in [("missing tenant", {"tenantId": ""}), ("missing sign-in name", {"signInName": ""}),
                         ("foreign agent host", {"agentUrl": "https://example.com/copilotstudio/x"}),
                         ("look-alike agent host", {"agentUrl": "https://a.environment.api.powerplatform.com.evil.test/copilotstudio/x"}),
                         ("plain http", {"agentUrl": AGENT_URL.replace("https", "http")})]:
        mounted = page.evaluate("c => !!FCC_FinanceAssistant.mount(c, transport)", dict(CONFIG, **change))
        check("not shown with " + name, not mounted and page.locator(".fcc-fa").count() == 0)

    page.evaluate("c => { FCC_FinanceAssistant.mount(c, transport); FCC_FinanceAssistant.mount(Object.assign({}, c), transport); }", CONFIG)
    check("one widget after mounting twice", page.locator("#fcc-finance-assistant").count() == 1)
    launcher = ".fcc-fa-launcher"
    expect(page.locator(launcher)).to_be_visible()
    page.wait_for_function("() => [...document.images].every(i => i.complete && i.naturalWidth > 0)")
    check("all images load", True)
    start = box(page, launcher)
    check("launcher starts bottom right", start["x"] > 1100 and start["y"] > 600, start)
    if shots:
        page.screenshot(path=str(shots / "1-launcher.png"))

    drag(page, launcher, -700, -350)
    moved = box(page, launcher)
    check("launcher follows a drag", abs(moved["x"] - (start["x"] - 700)) < 8 and abs(moved["y"] - (start["y"] - 350)) < 8, (start, moved))
    check("a drag does not open the window", page.locator(".fcc-fa-panel").is_hidden())
    page.focus(launcher)
    page.keyboard.press("Shift+ArrowRight")
    check("arrow keys move the launcher", abs(box(page, launcher)["x"] - moved["x"] - 40) < 8)
    drag(page, launcher, -3000, -3000)
    corner = box(page, launcher)
    check("launcher stays on screen", corner["x"] >= 0 and corner["y"] >= -6, corner)
    drag(page, launcher, 900, 500)
    kept = box(page, launcher)
    page.reload()
    page.add_script_tag(content=FAKE_TRANSPORT)
    page.add_script_tag(url=SITE + "/resources/scripts/FCC_FinanceAssistantControl.js")
    page.evaluate("c => FCC_FinanceAssistant.mount(c, transport)", CONFIG)
    after = box(page, launcher)
    check("position is remembered after reload", abs(after["x"] - kept["x"]) < 8 and abs(after["y"] - kept["y"]) < 8, (kept, after))
    page.set_viewport_size({"width": 700, "height": 500})
    page.wait_for_timeout(100)
    small = box(page, launcher)
    check("launcher stays visible in a smaller window", small["x"] + small["width"] <= 701 and small["y"] + small["height"] <= 506, small)
    page.set_viewport_size({"width": 1280, "height": 800})
    # The widget moves itself on the resize event; wait for that before clicking it.
    page.wait_for_timeout(200)

    page.click(launcher, force=True)
    expect(page.locator(".fcc-fa-panel")).to_be_visible()
    expect(page.locator(".fcc-fa-signin")).to_be_visible()
    check("asks to sign in with the D365 account", CONFIG["signInName"] in page.inner_text(".fcc-fa-log"))
    page.fill("textarea", "hello")
    check("cannot send before sign-in", page.locator("form button").is_disabled())
    page.fill("textarea", "")
    page.click(".fcc-fa-signin")
    expect(page.locator(".fcc-fa-status")).to_have_text("Ready")
    check("greets after sign-in", frame(page) == "laugh", frame(page))
    if shots:
        page.screenshot(path=str(shots / "2-greeting.png"))

    # Fixed "random" choices (look left, blink, look right) so that the result does not vary.
    page.evaluate("(() => { const v = [0.1, 0.9, 0.2]; let i = 0; Math.random = () => v[i++ % v.length]; })()")
    seen = set()
    for _ in range(400):
        seen.add(frame(page))
        page.wait_for_timeout(50)
        if {"neutral", "full", "half", "left", "right"} <= seen:
            break
    check("blinks and looks around while waiting", {"neutral", "half", "full", "left", "right"} <= seen, seen)

    panel = box(page, ".fcc-fa-panel")
    drag(page, ".fcc-fa header", -400, -60, at=(60, 20))
    shifted = box(page, ".fcc-fa-panel")
    check("window can be dragged by its title bar", abs(shifted["x"] - (panel["x"] - 400)) < 3, (panel, shifted))

    page.click(".fcc-fa-chips button:nth-child(3)")
    value = page.input_value("textarea")
    check("aging suggestion leaves the day limits to the user",
          "company usmf in USD" in value and value.endswith("with day limits ") and page.evaluate("fake.sent.length") == 0, value)
    check("listens while the user types", frame(page) == "open", frame(page))
    page.fill("textarea", "Show overdue invoices")
    page.press("textarea", "Enter")
    check("sends exactly what was typed", page.evaluate("fake.sent") == ["Show overdue invoices"])
    check("thinks while waiting", frame(page) == "thinking" and page.inner_text(".fcc-fa-status").startswith("Thinking"))
    page.fill("textarea", "second")
    page.press("textarea", "Enter")
    check("one request at a time", page.evaluate("fake.sent.length") == 1)
    if shots:
        page.screenshot(path=str(shots / "3-thinking.png"))

    stream = {"type": "typing", "text": "Looking", "entities": [{"type": "streaminfo", "streamType": "streaming", "streamId": "s1"}]}
    page.evaluate("a => fake.reply(a)", stream)
    page.evaluate("a => fake.reply(a)", {"type": "typing", "text": "Searching sources"})
    reply = ("**2 overdue invoices**\n\n| Vendor | Amount |\n|---|---|\n| V-001 | 100.00 |\n| V-002 | 50.00 |\n\n- as of today\n\n"
             "<img src=x onerror=\"window.hacked=1\"> [bad](javascript:window.hacked=2) [docs](https://learn.microsoft.com/)")
    page.evaluate("a => fake.reply(a)", {"type": "message", "text": reply,
                                         "entities": [{"type": "streaminfo", "streamType": "final", "streamId": "s1"}],
                                         "suggestedActions": {"actions": [{"type": "imBack", "title": "More", "value": "Show more"}]}})
    page.evaluate("fake.done()")
    messages = page.locator(".fcc-fa-agent").all_inner_texts()
    check("streamed text is replaced by the final reply", not any("Looking" in m or "Searching" in m for m in messages), messages)
    check("tables are shown as tables", page.locator(".fcc-fa-table tr").count() == 3)
    check("reply HTML stays text", page.locator(".fcc-fa-log img").count() == 0 and "<img src=x" in page.inner_text(".fcc-fa-log")
          and page.evaluate("window.hacked") is None)
    links = page.eval_on_selector_all(".fcc-fa-log a", "a => a.map(x => [x.href, x.rel])")
    check("only https links are clickable", links == [["https://learn.microsoft.com/", "noopener noreferrer"]], links)
    check("smiles after answering", frame(page) == "laugh")
    if shots:
        page.wait_for_timeout(1300)
        page.screenshot(path=str(shots / "4-reply.png"))
    page.click(".fcc-fa-suggestions button")
    check("suggested reply is sent", page.evaluate("fake.sent[1]") == "Show more")
    page.evaluate("a => fake.reply(a)", {"type": "message", "attachments": [
        {"contentType": "application/vnd.microsoft.card.oauth", "content": {}}]})
    page.evaluate("fake.done()")
    check("explains cards it cannot complete", "cannot be completed here" in page.inner_text(".fcc-fa-log"))

    page.fill("textarea", "fail please")
    page.press("textarea", "Enter")
    page.evaluate("fake.fail(new Error('Request failed with status 403 Forbidden'))")
    check("explains refused access", "Access was refused" in page.inner_text(".fcc-fa-log"))
    check("does not repeat a failed request", page.evaluate("fake.sent.length") == 3)

    page.fill("textarea", "old question")
    page.press("textarea", "Enter")
    check("new chat is disabled while a request runs", page.locator(".fcc-fa header button").first.is_disabled())
    page.evaluate("fake.done()")
    page.click("button[aria-label='New chat']")
    check("new chat clears the conversation", page.locator(".fcc-fa-message").count() == 1 and page.evaluate("fake.resets") == 1)

    page.evaluate("window.pageKeys = 0; document.addEventListener('keydown', () => pageKeys++)")
    page.focus("textarea")
    page.keyboard.type("abc")
    check("typing does not reach D365 shortcuts", page.evaluate("pageKeys") == 0)
    page.keyboard.press("Escape")
    check("Escape closes the window", page.locator(".fcc-fa-panel").is_hidden() and page.locator(launcher).is_visible())
    closed = frame(page)
    page.wait_for_timeout(5000)
    check("animation stops while closed", frame(page) == closed)
    check("no script errors", not page.errors, page.errors)
    page.context.close()

    page = open_page(browser, 380, 560, init=FAKE_TRANSPORT + "fake.connected = true;")
    page.evaluate("c => FCC_FinanceAssistant.mount(c, transport)", CONFIG)
    page.click(launcher, force=True)
    area = box(page, ".fcc-fa-panel")
    send = box(page, "form button")
    check("fits a small screen", area["x"] >= 0 and area["y"] >= 0 and area["height"] <= 560 and send["y"] + send["height"] <= 560, (area, send))
    if shots:
        page.screenshot(path=str(shots / "5-small.png"))
    page.context.close()

    page = open_page(browser, init=FAKE_TRANSPORT + "fake.connected = true;", reduced=True)
    page.evaluate("c => FCC_FinanceAssistant.mount(c, transport)", CONFIG)
    page.click(launcher, force=True)
    page.wait_for_timeout(6000)
    check("respects reduced motion", frame(page) in ("neutral", "laugh") and page.locator(".fcc-fa-animate").count() == 0, frame(page))
    page.context.close()


def agent_tests(browser):
    """Real transport and real agent library; only sign-in and the service are simulated."""
    page = open_page(browser, init=FAKE_MSAL + "window.define = Object.assign(function () {}, { amd: true });")
    calls = []

    def agent(route):
        request = route.request
        headers = {"access-control-allow-origin": SITE, "access-control-allow-headers": "*",
                   "access-control-allow-methods": "POST, OPTIONS",
                   "access-control-expose-headers": "x-ms-conversationid"}
        if request.method == "OPTIONS":
            return route.fulfill(status=204, headers=headers)
        calls.append((request.url, request.headers, request.post_data_json))
        if page.refuse:
            return route.fulfill(status=403, headers=headers, body="")
        text = "Welcome" if len(calls) == 1 else "You have **3** overdue invoices."
        activity = {"type": "message", "id": str(len(calls)), "text": text, "conversation": {"id": "conversation-1"}}
        headers["x-ms-conversationid"] = "conversation-1"
        route.fulfill(status=200, headers=headers, content_type="text/event-stream",
                      body="event: activity\ndata: " + json.dumps(activity) + "\n\nevent: end\ndata: end\n\n")

    page.refuse = False
    page.route("https://" + AGENT_HOST + "/**", agent)
    page.evaluate("c => FCC_FinanceAssistant.mount(c)", CONFIG)
    page.click(".fcc-fa-launcher", force=True)
    expect(page.locator(".fcc-fa-signin")).to_be_visible(timeout=15000)
    options = page.evaluate("msalCalls[0][1]")
    check("sign-in uses the tenant and return page",
          options["auth"]["authority"].endswith(CONFIG["tenantId"]) and
          options["auth"]["redirectUri"] == SITE + "/resources/html/FCC_FinanceAssistantAuth.htm", options)

    page.evaluate("window.signInAs = 'someone.else@contoso.test'")
    page.click(".fcc-fa-signin")
    expect(page.locator(".fcc-fa-error")).to_contain_text("different account")
    check("another account is refused and removed", page.evaluate("msalCalls.some(c => c[0] === 'clear')") and not calls)
    page.evaluate("window.signInAs = ''")
    page.click(".fcc-fa-signin")
    expect(page.locator(".fcc-fa-status")).to_have_text("Ready")
    popup = page.evaluate("msalCalls.filter(c => c[0] === 'popup')[0][1]")
    check("asks for the Power Platform scope with the D365 account as hint",
          popup["scopes"] == ["https://api.powerplatform.com/.default"] and popup["loginHint"] == CONFIG["signInName"], popup)

    page.fill("textarea", "Overdue invoices?")
    page.press("textarea", "Enter")
    expect(page.locator(".fcc-fa-log")).to_contain_text("overdue invoices.", timeout=15000)
    expect(page.locator(".fcc-fa-status")).to_have_text("Ready")
    check("real library starts a conversation then sends the question", len(calls) == 2 and
          calls[1][0].split("?")[0].endswith("/conversations/conversation-1") and
          calls[1][2]["activity"]["text"] == "Overdue invoices?", calls)
    check("token is sent as a bearer header", all(c[1].get("authorization") == "Bearer test-token" for c in calls))
    check("welcome of the new conversation is not duplicated", "Welcome" not in page.inner_text(".fcc-fa-log"))
    page.fill("textarea", "And balances?")
    page.press("textarea", "Enter")
    expect(page.locator(".fcc-fa-status")).to_have_text("Ready")
    page.wait_for_timeout(200)
    check("the conversation is reused", len(calls) == 3 and "conversation-1" in calls[2][0], [c[0] for c in calls])
    page.refuse = True
    page.fill("textarea", "Again?")
    page.press("textarea", "Enter")
    expect(page.locator(".fcc-fa-error").last).to_contain_text("Access was refused", timeout=15000)
    page.wait_for_timeout(1500)
    check("a refused request is not retried", len(calls) == 4, len(calls))
    check("the page module loader is restored", page.evaluate("typeof window.define === 'function' && window.define.amd"))
    check("no script errors with the real library", not page.errors, page.errors)
    page.context.close()

    # The real sign-in library, loaded while a module loader exists, as in the D365 client.
    page = open_page(browser, init="window.define = Object.assign(function () { throw new Error('module loader used'); }, { amd: true });")
    outside = []
    page.route("https://login.microsoftonline.com/**", lambda route: (outside.append(route.request.url), route.abort()))
    page.evaluate("c => FCC_FinanceAssistant.mount(c)", CONFIG)
    page.click(".fcc-fa-launcher", force=True)
    expect(page.locator(".fcc-fa-signin")).to_be_visible(timeout=30000)
    check("real sign-in library loads and asks to sign in",
          page.evaluate("!!(window.msal && msal.PublicClientApplication) && window.define.amd === true"))
    check("no script errors with the real sign-in library", not page.errors, page.errors)
    page.context.close()


# Stands in for the browser's speech recognition, which needs a microphone and an online service.
FAKE_SPEECH = """
window.sessions = [];
window.SpeechRecognition = class {
    start() { this.started = true; sessions.push(this); }
    abort() { this.aborted = true; }
    say(...parts) { this.onresult({ results: parts.map(text => [{ transcript: text }]) }); }
};
"""


def dictation_tests(browser, shots):
    launcher = ".fcc-fa-launcher"
    mount = "c => FCC_FinanceAssistant.mount(c, transport)"
    ready = FAKE_TRANSPORT + "fake.connected = true;"
    allowed = dict(CONFIG, allowDictation=True)

    page = open_page(browser, init=ready + FAKE_SPEECH)
    page.evaluate(mount, CONFIG)
    page.click(launcher, force=True)
    check("no microphone unless the administrator allows it", page.locator(".fcc-fa-microphone").count() == 0)
    page.context.close()

    page = open_page(browser, init=ready + "window.SpeechRecognition = window.webkitSpeechRecognition = undefined;")
    page.evaluate(mount, allowed)
    page.click(launcher, force=True)
    check("no microphone in a browser without speech recognition",
          page.locator(".fcc-fa-microphone").count() == 0 and not page.errors, page.errors)
    page.context.close()

    page = open_page(browser, init=ready + FAKE_SPEECH)
    page.evaluate(mount, allowed)
    page.click(launcher, force=True)
    expect(page.locator(".fcc-fa-status")).to_have_text("Ready")
    values = page.eval_on_selector_all("select option", "o => o.map(x => x.value)")
    check("offers the six languages", values == ["ar-KW", "ar-SA", "ar-AE", "hi-IN", "te-IN", "en"], values)
    check("starts in Arabic although the browser is English", page.input_value("select") == "ar-KW")
    mic = ".fcc-fa-microphone"
    page.click(mic)
    check("listens in Arabic by default", page.evaluate("sessions.at(-1).lang") == "ar-KW")
    page.click(mic)
    page.select_option("select", "en")
    page.click(mic)
    check("English follows the browser's variety", page.evaluate("[sessions.at(-1).lang, sessions.at(-1).continuous]") == ["en-US", True])
    check("shows that it is listening and where audio goes",
          page.inner_text(mic) == "Stop" and "speech service" in page.inner_text(".fcc-fa-voice-note") and frame(page) == "open")
    page.click(mic)
    check("Stop ends listening", page.evaluate("sessions.at(-1).aborted") and page.inner_text(mic) == "Speak")

    for code in ["ar-KW", "ar-SA", "ar-AE", "hi-IN", "te-IN"]:
        page.select_option("select", code)
        page.click(mic)
        check("listens in " + code, page.evaluate("sessions.at(-1).lang") == code)
        page.click(mic)

    page.select_option("select", "te-IN")
    page.fill("textarea", "USMF")
    page.click(mic)
    spoken = "\u0c24\u0c46\u0c32\u0c41\u0c17\u0c41"
    page.evaluate("w => sessions.at(-1).say(w)", spoken)
    page.evaluate("w => sessions.at(-1).say(w, ' 2026')", spoken)
    check("adds what is heard after the typed text, without repeats", page.input_value("textarea") == "USMF " + spoken + " 2026",
          page.input_value("textarea"))
    check("dictation never sends by itself", page.evaluate("fake.sent.length") == 0)
    if shots:
        page.screenshot(path=str(shots / "6-dictation.png"))
    page.focus("textarea")
    page.keyboard.type("!")
    page.evaluate("sessions.at(-1).say('late words')")
    check("typing stops dictation and keeps the correction",
          page.evaluate("sessions.at(-1).aborted") and page.input_value("textarea").endswith("2026!"), page.input_value("textarea"))

    page.click(mic)
    page.press("textarea", "Enter")
    page.evaluate("sessions.at(-1).say('late words')")
    check("sending stops dictation and ignores late words",
          page.evaluate("[sessions.at(-1).aborted, fake.sent.length]") == [True, 1] and page.input_value("textarea") == "")
    reply = "\u0627\u0644\u0631\u0635\u064a\u062f USMF\n\n- \u0627\u0644\u0645\u0648\u0631\u062f 1\n\nTotal 10"
    page.evaluate("text => { fake.reply({ type: 'message', text }); fake.done(); }", reply)
    directions = page.eval_on_selector_all(".fcc-fa-agent:last-child > *", "n => n.map(x => getComputedStyle(x).direction)")
    check("Arabic reads right to left and English left to right", directions == ["rtl", "rtl", "ltr"], directions)

    for code, words in [("not-allowed", "microphone is blocked"), ("language-not-supported", "cannot take dictation"),
                        ("network", "speech service"), ("something-new", "Please try again")]:
        page.click(mic)
        page.evaluate("c => { const s = sessions.at(-1); s.onerror({ error: c }); s.onend(); }", code)
        check("explains the error " + code,
              words in page.inner_text(".fcc-fa-voice-note") and page.inner_text(mic) == "Speak", page.inner_text(".fcc-fa-voice-note"))

    page.click(mic)
    page.evaluate("sessions.at(-1).onend()")
    check("resets when the browser stops listening", page.inner_text(mic) == "Speak")
    for name, action in [("closing the window", lambda: page.click("button[aria-label='Close']")),
                         ("a new chat", lambda: page.click("button[aria-label='New chat']")),
                         ("a suggestion", lambda: page.click(".fcc-fa-chips button >> nth=0"))]:
        if page.locator(".fcc-fa-panel").is_hidden():
            page.click(launcher, force=True)
        page.click(mic)
        action()
        check(name + " stops dictation", page.evaluate("sessions.at(-1).aborted") is True)
    page.reload()
    page.add_script_tag(content=ready + FAKE_SPEECH)
    page.add_script_tag(url=SITE + "/resources/scripts/FCC_FinanceAssistantControl.js")
    page.evaluate(mount, allowed)
    check("remembers the language", page.input_value("select") == "te-IN")
    check("no script errors with dictation", not page.errors, page.errors)
    page.context.close()

    page = open_page(browser, init=ready + FAKE_SPEECH +
                     "Object.defineProperty(navigator, 'languages', { get: () => ['ar-AE', 'en-US'] });")
    page.evaluate(mount, allowed)
    page.click(launcher, force=True)
    check("an Arabic browser keeps its own variety", page.input_value("select") == "ar-AE")
    page.context.close()

    page = open_page(browser, 380, 560, init=ready + FAKE_SPEECH)
    page.evaluate(mount, allowed)
    page.click(launcher, force=True)
    page.click(mic)
    send = box(page, "form button")
    check("still fits a small screen while listening", send["y"] + send["height"] <= 560, send)
    if shots:
        page.screenshot(path=str(shots / "7-dictation-small.png"))
    page.context.close()


def file_tests(browser, shots):
    page = open_page(browser, init=FAKE_TRANSPORT + "fake.connected = true;")
    page.evaluate("c => FCC_FinanceAssistant.mount(c, transport)", CONFIG)
    page.click(".fcc-fa-launcher", force=True)
    expect(page.locator(".fcc-fa-status")).to_have_text("Ready")

    def reply(activity):
        page.fill("textarea", "report")
        page.press("textarea", "Enter")
        page.evaluate("a => { fake.reply(a); fake.done(); }", activity)
        return page.locator(".fcc-fa-agent").last

    csv = "Vendor,Amount\nV-001,100.00\n"
    data = "data:text/csv;base64," + base64.b64encode(csv.encode()).decode()
    message = reply({"type": "message", "text": "Your report is ready.",
                     "attachments": [{"contentType": "text/csv", "name": "overdue.csv", "contentUrl": data}]})
    with page.expect_download() as info:
        message.locator(".fcc-fa-download").click()
    saved = info.value
    check("saves a file sent inside the reply", saved.suggested_filename == "overdue.csv"
          and pathlib.Path(saved.path()).read_text() == csv, saved.suggested_filename)
    check("shows the text with the file", "Your report is ready." in message.inner_text())
    if shots:
        page.screenshot(path=str(shots / "8-download.png"))

    message = reply({"type": "message", "attachments": [
        {"contentType": "application/pdf", "name": "aging.pdf", "contentUrl": "https://files.example.com/aging.pdf"}]})
    check("links a file with an https address",
          message.locator("a").get_attribute("href") == "https://files.example.com/aging.pdf" and "Download aging.pdf" in message.inner_text())
    message = reply({"type": "message", "attachments": [
        {"contentType": "application/vnd.microsoft.teams.card.file.info", "name": "a.xlsx",
         "content": {"downloadUrl": "https://files.example.com/a.xlsx"}}]})
    check("links a Teams style file", message.locator("a").count() == 1)

    for title, name, address in [("a web page", "report.html", "data:text/html;base64,PGI+"),
                                 ("a program", "run.exe", data), ("a script address", "x.csv", "javascript:alert(1)"),
                                 ("a workspace address", "x.csv", "sandbox:/mnt/data/x.csv")]:
        message = reply({"type": "message", "attachments": [{"contentType": "text/csv", "name": name, "contentUrl": address}]})
        check("does not offer " + title, message.locator("a, button").count() == 0
              and "cannot be downloaded here" in message.inner_text(), message.inner_text())
    message = reply({"type": "message", "attachments": [
        {"contentType": "text/csv", "name": "..\\..\\a\u202etxt.csv", "contentUrl": data}]})
    label = message.locator(".fcc-fa-download").inner_text()
    check("cleans the file name", not any(c in label for c in ["\\", "/", "\u202e"]), label)
    message = reply({"type": "message", "text": "[report.xlsx](sandbox:/mnt/data/report.xlsx)"})
    check("explains a workspace link in the text", message.locator("a").count() == 0
          and "does not work here" in message.inner_text(), message.inner_text())
    message = reply({"type": "message", "attachments": [{"contentType": "application/vnd.example.thing"}]})
    check("names an unknown kind of reply", "application/vnd.example.thing" in message.inner_text())
    check("no script errors with files", not page.errors, page.errors)
    page.context.close()


def main():
    shots = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else None
    if shots:
        shots.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(channel="msedge", headless=True)
        widget_tests(browser, shots)
        agent_tests(browser)
        dictation_tests(browser, shots)
        file_tests(browser, shots)
        browser.close()
    print("%d passed, %d failed" % (passed, len(failures)))
    sys.exit(1 if failures else 0)


if __name__ == "__main__":
    main()
