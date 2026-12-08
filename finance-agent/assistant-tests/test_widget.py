"""Browser tests of the shared assistant widget, with the Finance and HR profiles, and of its use
of the Microsoft chat library.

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


SHARED = "FCC_FinanceAssistantControl.js"
HR_PROFILE = "FCC_HrAssistantProfile.js"
STYLES = ["FCC_FinanceAssistant.css", "FCC_HrAssistant.css"]


def serve(route):
    path = route.request.url.split("?")[0][len(SITE):]
    if path == "/":
        links = "".join("<link rel='stylesheet' href='/resources/styles/%s'>" % name for name in STYLES)
        return route.fulfill(content_type="text/html", body="<!DOCTYPE html><html><head>" + links + "</head>"
                             "<body style='background:#eef1f6;font-family:Segoe UI'><h2>D365 page</h2></body></html>")
    parts = path.strip("/").split("/")
    if len(parts) == 3 and parts[0] == "resources" and parts[1] in FOLDERS:
        file = RESOURCES / FOLDERS[parts[1]] / parts[2]
        if file.is_file():
            return route.fulfill(content_type=TYPES[file.suffix], body=file.read_bytes())
    route.fulfill(status=404, body="")


def open_page(browser, width=1280, height=800, init="", reduced=False, scripts=(SHARED,), language="en"):
    context = browser.new_context(viewport={"width": width, "height": height},
                                  reduced_motion="reduce" if reduced else "no-preference")
    page = context.new_page()
    page.errors = []
    page.on("pageerror", lambda error: page.errors.append(str(error)))
    page.route(SITE + "/**", serve)
    page.goto(SITE + "/")
    # A saved window language, so that only the language tests meet the first-open choice.
    if language:
        page.evaluate("code => localStorage.setItem('fcc-fa-ui-language', code)", language)
    if init:
        page.add_script_tag(content=init)
    load(page, scripts)
    return page


def load(page, scripts):
    for name in scripts:
        page.add_script_tag(url=SITE + "/resources/scripts/" + name)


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
    check("new chat is disabled while a request runs", page.locator("button[aria-label='New chat']").is_disabled())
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
    check("offers five languages with one Arabic", values == ["ar", "hi-IN", "te-IN", "ml-IN", "en"], values)
    check("starts in Arabic although the browser is English", page.input_value("select") == "ar")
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

    for code in ["ar", "hi-IN", "te-IN", "ml-IN"]:
        page.select_option("select", code)
        page.click(mic)
        check("listens in " + code, page.evaluate("sessions.at(-1).lang") == ("ar-KW" if code == "ar" else code))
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
    check("an Arabic browser listens in its own variety", page.input_value("select") == "ar" and (page.click(".fcc-fa-microphone") or True) and page.evaluate("sessions.at(-1).lang") == "ar-AE")
    page.context.close()

    for browser_languages, expected, name in [
            ("['ml-IN', 'en-US']", "ml-IN", "a Malayalam browser starts in Malayalam"),
            ("['en-US', 'ml']", "ml-IN", "a plain Malayalam setting starts in Malayalam"),
            ("['en-US', 'ml-IN', 'ar-AE']", "ml-IN", "the first Arabic or Malayalam setting wins"),
            ("['ar-SA', 'ml-IN']", "ar", "Arabic listed first stays Arabic"),
            ("['en-US', 'hi-IN']", "ar", "other browsers still start in Arabic")]:
        page = open_page(browser, init=ready + FAKE_SPEECH +
                         "Object.defineProperty(navigator, 'languages', { get: () => %s });" % browser_languages)
        page.evaluate(mount, allowed)
        page.click(launcher, force=True)
        check(name, page.input_value("select") == expected, page.input_value("select"))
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


HR_CONFIG = dict(CONFIG, profile="hr", clientId="33333333-3333-3333-3333-333333333333",
                 agentUrl=AGENT_URL.replace("test_agent", "hr_agent"), roles="Employee")
FINANCE = "#fcc-finance-assistant"
HR = "#fcc-hr-assistant"
EMPLOYEE_ACTIONS = ["Check my leave balance", "Show my payslips", "My benefits"]
MANAGER_ACTIONS = ["Team leave calendar", "Team skills", "Team performance summary", "Team skill assessment"]
REPORT_ACTIONS = ["Generate Excel report", "Generate PDF report", "Export CSV"]
# One fake transport per assistant, so that the sessions can be told apart.
TWO_TRANSPORTS = """
window.makeFake = () => {
    const fake = { sent: [], resets: 0 };
    fake.transport = {
        connect: async () => true,
        signIn: async () => {},
        send: (text, onActivity) => new Promise(resolve => { fake.sent.push(text); fake.reply = onActivity; fake.done = resolve; }),
        reset: () => { fake.resets++; }
    };
    return fake;
};
window.finance = makeFake();
window.hr = makeFake();
"""
MOUNT_BOTH = ("([f, h]) => { FCC_FinanceAssistant.mount(Object.assign({}, f), finance.transport);"
              " FCC_FinanceAssistant.mount(Object.assign({}, h), hr.transport); }")


def place(page, host):
    """The launcher's position, without the floating animation."""
    return page.eval_on_selector(host + " .fcc-fa-launcher",
                                 "b => ({ x: b.offsetLeft, y: b.offsetTop, width: b.offsetWidth, height: b.offsetHeight })")


def apart(page):
    a, b = place(page, FINANCE), place(page, HR)
    return (a["x"] + a["width"] <= b["x"] or b["x"] + b["width"] <= a["x"] or
            a["y"] + a["height"] <= b["y"] or b["y"] + b["height"] <= a["y"])


def move_onto(page, mover, other):
    a, b = place(page, mover), place(page, other)
    drag(page, mover + " .fcc-fa-launcher", b["x"] - a["x"] + 3, b["y"] - a["y"] + 3)


def chips(page):
    return page.locator(HR + " .fcc-fa-chips button").all_inner_texts()


def resource_tests():
    check("HR profile script is plain ASCII", (RESOURCES / "Scripts" / HR_PROFILE).read_bytes().isascii())
    markup = (RESOURCES / "Html/FCC_FinanceAssistantControl.htm").read_text()
    check("the shared control loads every profile's files",
          all("/resources/styles/" + name in markup for name in STYLES) and
          markup.index("/resources/scripts/" + SHARED) < markup.index("/resources/scripts/" + HR_PROFILE), markup)
    missing = []
    for item in RESOURCES.parent.glob("FCC_*Assistant*.xml"):
        text = item.read_text(encoding="utf-8-sig")
        uri = text.split("<RelativeUriInModelStore>")[1].split("<")[0]
        if not (RESOURCES / uri.split("ResourceContent/")[1]).is_file():
            missing.append(item.name)
    check("every assistant resource has its file", not missing, missing)
    poses = ["Launcher", "Neutral", "EyesOpen", "HalfBlink", "FullBlink", "HeadLeft", "HeadRight", "Thinking", "Laugh"]
    same = [p for p in poses if (RESOURCES / ("Images/FCC_HrAssistant%s.png" % p)).read_bytes() ==
            (RESOURCES / ("Images/FCC_FinanceAssistant%s.png" % p)).read_bytes()]
    check("HR has its own nine pictures", not same, same)


def profile_tests(browser, shots):
    both = (SHARED, HR_PROFILE)
    mount = "c => !!FCC_FinanceAssistant.mount(c, hr.transport)"

    page = open_page(browser, init=TWO_TRANSPORTS)
    check("HR is not shown without its profile", not page.evaluate(mount, HR_CONFIG) and page.locator(".fcc-fa").count() == 0)
    page.context.close()

    page = open_page(browser, init=TWO_TRANSPORTS, scripts=both)
    for name, change in [("unknown profile", {"profile": "payroll"}), ("inherited name as profile", {"profile": "toString"}),
                         ("foreign agent host", {"agentUrl": "https://example.com/copilotstudio/x"}),
                         ("missing sign-in name", {"signInName": ""})]:
        check("HR is not shown with " + name,
              not page.evaluate(mount, dict(HR_CONFIG, **change)) and page.locator(".fcc-fa").count() == 0)
    page.evaluate(mount, HR_CONFIG)
    check("HR has its own element", page.locator(HR + ".fcc-hra").count() == 1 and page.locator(FINANCE).count() == 0)
    page.wait_for_function("() => [...document.images].every(i => i.complete && i.naturalWidth > 0)")
    sources = page.eval_on_selector_all(HR + " img", "i => i.map(x => x.src.split('/').pop())")
    check("HR uses its own pictures", len(sources) == 9 and all(x.startswith("FCC_HrAssistant") for x in sources), sources)
    page.click(HR + " .fcc-fa-launcher", force=True)
    expect(page.locator(HR + " .fcc-fa-status")).to_have_text("Ready")
    texts = page.evaluate("""h => { const w = document.querySelector(h); return [
        w.querySelector('header strong').textContent, w.querySelector('.fcc-fa-log').textContent,
        w.querySelector('textarea').placeholder, w.querySelector('footer').textContent,
        w.querySelector('.fcc-fa-panel').getAttribute('aria-label'),
        w.querySelector('.fcc-fa-launcher').getAttribute('aria-label')]; }""", HR)
    check("HR has its own title, greeting, and wording",
          texts[0] == texts[4] == "HR Assistant" and "I am the HR Assistant" in texts[1] and "HR question" in texts[2]
          and "Confidential" in texts[3] and "Open HR Assistant" in texts[5] and "invoice" not in " ".join(texts), texts)

    check("an employee sees the employee suggestions only", chips(page) == EMPLOYEE_ACTIONS, chips(page))
    page.click(HR + " .fcc-fa-chips button:has-text('Check my leave balance')")
    value = page.input_value(HR + " textarea")
    check("a suggestion writes the question without sending it",
          value.startswith("Check my leave balance in company usmf as of 20") and page.evaluate("hr.sent.length") == 0, value)
    page.evaluate(mount, dict(HR_CONFIG, roles="Recruiter"))
    page.click(HR + " .fcc-fa-launcher", force=True) if page.locator(HR + " .fcc-fa-panel").is_hidden() else None
    page.click(HR + " .fcc-fa-chips button:has-text('Candidate qualifications')")
    value = page.input_value(HR + " textarea")
    check("an open choice is left to the user", value.endswith("in company usmf for "), value)

    for roles, expected in [
            ("Employee,Manager", EMPLOYEE_ACTIONS + MANAGER_ACTIONS),
            ("HRBusinessPartner", []),
            ("HRReader", ["Attrition analysis", "Workforce planning", "Talent and succession risk"] + REPORT_ACTIONS +
             ["Download workforce summary"]),
            ("Recruiter", ["Open requisitions", "Hiring pipeline", "Candidate qualifications"] + REPORT_ACTIONS),
            ("Executive", ["Headcount dashboard", "Workforce health", "Executive briefing", "Diversity metrics"] +
             REPORT_ACTIONS + ["Download workforce summary"]),
            ("Payroll", REPORT_ACTIONS), ("Compensation", REPORT_ACTIONS), ("", [])]:
        page.evaluate(mount, dict(HR_CONFIG, roles=roles, companyId="frrt"))
        check("suggestions for " + (roles or "no role"), chips(page) == expected, chips(page))
    check("no empty suggestion row", page.locator(HR + " .fcc-fa-chips").is_hidden())

    every = "Employee,Manager,HRReader,HRBusinessPartner,Recruiter,Payroll,Compensation,Executive"
    page.evaluate(mount, dict(HR_CONFIG, roles=every, companyId="frrt"))
    check("every role gets all 21 suggestions", len(chips(page)) == 21, len(chips(page)))
    check("no suggestion offers a request the read-only agent cannot make",
          not any(w in " ".join(chips(page)).lower() for w in ("apply", "approval", "reimbursement", "request")), chips(page))
    row, log = box(page, HR + " .fcc-fa-chips"), box(page, HR + " .fcc-fa-log")
    check("many suggestions leave room for the conversation", row["height"] <= 93 and log["height"] > 150, (row, log))
    page.click(HR + " .fcc-fa-chips button:has-text('Download workforce summary')")
    check("suggestions follow the current company", "company frrt" in page.input_value(HR + " textarea"))
    if shots:
        page.screenshot(path=str(shots / "9-hr.png"))

    page.fill(HR + " textarea", "report")
    page.press(HR + " textarea", "Enter")
    reply = "<img src=x onerror=\"window.hacked=1\"> [bad](javascript:window.hacked=2)"
    page.evaluate("""text => { hr.reply({ type: 'message', text, attachments: [
        { contentType: 'text/html', name: 'report.html', contentUrl: 'data:text/html;base64,PGI+' },
        { contentType: 'text/csv', name: 'team.csv', contentUrl: 'data:text/csv;base64,YQ==' },
        { contentType: 'application/vnd.microsoft.card.oauth', content: {} }] }); hr.done(); }""", reply)
    answer = page.inner_text(HR + " .fcc-fa-log")
    check("HR reply HTML stays text", page.locator(HR + " .fcc-fa-log img, " + HR + " .fcc-fa-log a").count() == 0
          and "<img src=x" in answer and page.evaluate("window.hacked") is None)
    check("HR offers the same file types only",
          page.locator(HR + " .fcc-fa-download").all_inner_texts() == ["Download team.csv"])
    check("HR names the HR Agent", "Open the HR Agent in Teams" in answer and "HR Agent in Copilot Studio" in answer
          and "Finance" not in answer, answer)
    check("no script errors with the HR profile", not page.errors, page.errors)
    page.context.close()

    # The profile script may run first, and the one control chooses the profile.
    fake_dyn = """
    window.$dyn = { controls: {}, ui: { Control: function () {} }, value: v => v,
                    extendPrototype: (base, more) => Object.assign(Object.create(base), more) };
    """
    page = open_page(browser, init=fake_dyn, scripts=(HR_PROFILE, SHARED, HR_PROFILE, SHARED))

    def data(config, **extra):
        values = {key[0].upper() + key[1:]: value for key, value in config.items() if key not in ("profile", "roles")}
        return dict(values, **extra)

    page.evaluate("d => new $dyn.controls.FCC_FinanceAssistantControl(d)", data(CONFIG))
    check("the control without a profile is the Finance Assistant",
          page.locator(FINANCE).count() == 1 and page.locator(HR).count() == 0)
    page.evaluate("d => new $dyn.controls.FCC_FinanceAssistantControl(d)", data(HR_CONFIG, Profile="hr", Roles="Manager"))
    check("the control with the HR profile adds the HR Assistant",
          page.locator(FINANCE).count() == 1 and chips(page) == MANAGER_ACTIONS and apart(page))
    page.evaluate("d => new $dyn.controls.FCC_FinanceAssistantControl(d)", data(CONFIG, Profile="", Roles=""))
    check("opening the home page again adds nothing", page.locator(".fcc-fa").count() == 2)
    check("no script errors with the shared control", not page.errors, page.errors)
    page.context.close()


def coexistence_tests(browser, shots):
    both = (SHARED, HR_PROFILE)
    pair = [CONFIG, HR_CONFIG]
    finance_button, hr_button = FINANCE + " .fcc-fa-launcher", HR + " .fcc-fa-launcher"

    page = open_page(browser, init=TWO_TRANSPORTS, scripts=both)
    page.evaluate(MOUNT_BOTH, pair)
    finance, hr = place(page, FINANCE), place(page, HR)
    check("Finance keeps the corner and HR sits above it",
          (finance["x"], finance["y"]) == (1280 - 76 - 24, 800 - 76 - 80) and hr["x"] == finance["x"] and apart(page)
          and hr["y"] < finance["y"], (finance, hr))
    colors = page.eval_on_selector_all(".fcc-fa header", "h => h.map(x => getComputedStyle(x).backgroundImage)")
    check("each assistant has its own colors", len(colors) == 2 and colors[0] != colors[1], colors)
    if shots:
        page.wait_for_function("() => [...document.images].every(i => i.complete)")
        page.screenshot(path=str(shots / "10-both.png"))

    drag(page, hr_button, -500, -200)
    moved = place(page, HR)
    check("moving HR leaves Finance alone", place(page, FINANCE) == finance and moved["x"] < finance["x"] - 400, moved)
    move_onto(page, HR, FINANCE)
    dropped = place(page, HR)
    check("HR dropped on Finance stays and Finance gives way",
          apart(page) and abs(dropped["x"] - finance["x"] - 3) < 8 and abs(dropped["y"] - finance["y"] - 3) < 8,
          (dropped, place(page, FINANCE)))
    drag(page, hr_button, -600, -300)
    move_onto(page, FINANCE, HR)
    check("Finance dropped on HR gives no overlap", apart(page))
    page.focus(finance_button)
    for _ in range(6):
        page.keyboard.press("Shift+ArrowUp")
    check("arrow keys cannot leave the buttons overlapping", apart(page), (place(page, FINANCE), place(page, HR)))
    drag(page, finance_button, -3000, -3000)
    drag(page, hr_button, -3000, -3000)
    check("no overlap in a screen corner", apart(page), (place(page, FINANCE), place(page, HR)))

    kept = (place(page, FINANCE), place(page, HR))
    keys = page.evaluate("Object.keys(localStorage).filter(k => k.endsWith('-position')).sort()")
    check("positions are stored separately", keys == ["fcc-fa-launcher-position", "fcc-hra-launcher-position"], keys)
    page.reload()
    page.add_script_tag(content=TWO_TRANSPORTS)
    load(page, both)
    page.evaluate(MOUNT_BOTH, pair[:])
    after = (place(page, FINANCE), place(page, HR))
    check("both positions are remembered", after == kept, (kept, after))

    same = json.dumps({"x": 600, "y": 300})
    page.evaluate("v => { localStorage.setItem('fcc-fa-launcher-position', v);"
                  " localStorage.setItem('fcc-hra-launcher-position', v); window.dispatchEvent(new Event('resize')); }", same)
    check("equal saved positions are shown apart, Finance in place",
          apart(page) and (place(page, FINANCE)["x"], place(page, FINANCE)["y"]) == (600, 300),
          (place(page, FINANCE), place(page, HR)))
    check("moving out of the way by itself is not saved",
          page.evaluate("localStorage.getItem('fcc-hra-launcher-position')") == same)
    for width, height in [(320, 480), (100, 400), (1280, 800)]:
        page.set_viewport_size({"width": width, "height": height})
        page.wait_for_timeout(200)
        check("no overlap at %d x %d" % (width, height), apart(page), (place(page, FINANCE), place(page, HR)))

    page.evaluate("localStorage.clear(); localStorage.setItem('fcc-fa-ui-language', 'en')")
    page.reload()
    page.add_script_tag(content=TWO_TRANSPORTS)
    load(page, both)
    page.evaluate(MOUNT_BOTH, pair)
    page.click(finance_button, force=True)
    # The HR button lies under the open Finance window, not over it.
    spot = place(page, HR)
    top = page.evaluate("p => document.elementFromPoint(p.x + 38, p.y + 38).closest('.fcc-fa').id", spot)
    check("an open window covers the other button", top == "fcc-finance-assistant", top)
    page.fill(FINANCE + " textarea", "finance question")
    page.press(FINANCE + " textarea", "Enter")
    page.evaluate("finance.reply({ type: 'message', text: 'finance answer' }); finance.done()")
    page.click(FINANCE + " button[aria-label='Close']")
    check("the buttons are apart after closing a window", apart(page))
    page.click(hr_button, force=True)
    page.fill(HR + " textarea", "hr question")
    page.press(HR + " textarea", "Enter")
    page.evaluate("hr.reply({ type: 'message', text: 'hr answer' }); hr.done()")
    page.click(finance_button, force=True)
    logs = [page.inner_text(FINANCE + " .fcc-fa-log"), page.inner_text(HR + " .fcc-fa-log")]
    check("the sessions are separate",
          page.evaluate("[finance.sent, hr.sent]") == [["finance question"], ["hr question"]]
          and "hr answer" not in logs[0] and "finance answer" not in logs[1]
          and "finance answer" in logs[0] and "hr answer" in logs[1], logs)
    front = page.eval_on_selector_all(".fcc-fa-front", "n => n.map(x => x.closest('.fcc-fa').id)")
    check("the window opened last is on top", front == ["fcc-finance-assistant"], front)
    drag(page, FINANCE + " header", -500, 0, at=(60, 20))
    page.click(HR + " .fcc-fa-log", position={"x": 5, "y": 5})
    front = page.eval_on_selector_all(".fcc-fa-front", "n => n.map(x => x.closest('.fcc-fa').id)")
    check("the window used last comes to the top", front == ["fcc-hr-assistant"], front)
    page.click(HR + " button[aria-label='New chat']")
    check("a new chat resets one session only",
          page.evaluate("[finance.resets, hr.resets]") == [0, 1] and "finance answer" in page.inner_text(FINANCE + " .fcc-fa-log"))
    page.focus(HR + " textarea")
    page.keyboard.press("Escape")
    check("Escape closes one window only",
          page.locator(HR + " .fcc-fa-panel").is_hidden() and page.locator(FINANCE + " .fcc-fa-panel").is_visible())
    page.evaluate("c => FCC_FinanceAssistant.mount(Object.assign({}, c, { clientId: '44444444-4444-4444-4444-444444444444' }),"
                  " hr.transport)", HR_CONFIG)
    check("changed HR settings replace the HR widget only",
          page.locator(".fcc-fa").count() == 2 and "finance answer" in page.inner_text(FINANCE + " .fcc-fa-log")
          and "hr answer" not in page.locator(HR + " .fcc-fa-log").text_content())
    check("no script errors with two assistants", not page.errors, page.errors)
    page.context.close()

    page = open_page(browser, init=TWO_TRANSPORTS + FAKE_SPEECH, scripts=both)
    page.evaluate(MOUNT_BOTH, [dict(CONFIG, allowDictation=True), dict(HR_CONFIG, allowDictation=False)])
    check("dictation is allowed per assistant", page.locator(FINANCE + " .fcc-fa-microphone").count() == 1
          and page.locator(HR + " .fcc-fa-microphone").count() == 0)
    page.evaluate(MOUNT_BOTH, [dict(CONFIG, allowDictation=True), dict(HR_CONFIG, allowDictation=True)])
    page.click(hr_button, force=True)
    page.select_option(HR + " select", "hi-IN")
    keys = page.evaluate("Object.keys(localStorage).filter(k => k.endsWith('-dictation-language'))")
    check("each assistant remembers its own language",
          keys == ["fcc-hra-dictation-language"] and page.input_value(FINANCE + " select") == "ar", keys)
    page.context.close()


def hr_agent_tests(browser):
    """The real transport with the HR profile; sign-in and the service are simulated."""
    both = (SHARED, HR_PROFILE)
    page = open_page(browser, init=FAKE_MSAL, scripts=both)
    calls = []

    def agent(route):
        request = route.request
        headers = {"access-control-allow-origin": SITE, "access-control-allow-headers": "*",
                   "access-control-allow-methods": "POST, OPTIONS",
                   "access-control-expose-headers": "x-ms-conversationid"}
        if request.method == "OPTIONS":
            return route.fulfill(status=204, headers=headers)
        calls.append(request.url)
        route.fulfill(status=403, headers=headers, body="")

    page.route("https://" + AGENT_HOST + "/**", agent)
    page.evaluate("c => FCC_FinanceAssistant.mount(c)", HR_CONFIG)
    page.click(HR + " .fcc-fa-launcher", force=True)
    expect(page.locator(HR + " .fcc-fa-signin")).to_be_visible(timeout=15000)
    options = page.evaluate("msalCalls[0][1]")
    check("HR signs in with its own app and return page",
          options["auth"]["clientId"] == HR_CONFIG["clientId"] and
          options["auth"]["redirectUri"] == SITE + "/resources/html/FCC_HrAssistantAuth.htm" and
          options["cache"]["cacheLocation"] == "sessionStorage", options)
    page.evaluate("window.signInAs = 'someone.else@contoso.test'")
    page.click(HR + " .fcc-fa-signin")
    expect(page.locator(HR + " .fcc-fa-error")).to_contain_text("different account")
    check("HR refuses and removes another account", page.evaluate("msalCalls.some(c => c[0] === 'clear')") and not calls)
    page.evaluate("window.signInAs = ''")
    page.click(HR + " .fcc-fa-signin")
    expect(page.locator(HR + " .fcc-fa-status")).to_have_text("Ready")
    page.fill(HR + " textarea", "My leave?")
    page.press(HR + " textarea", "Enter")
    expect(page.locator(HR + " .fcc-fa-error").last).to_contain_text("share the HR Agent with you", timeout=15000)
    check("HR talks to its own agent address", calls and all("/bots/hr_agent/" in url for url in calls), calls)
    check("no script errors with the HR transport", not page.errors, page.errors)
    page.context.close()

    # Both windows load the real libraries at the same moment, under a module loader.
    page = open_page(browser, scripts=both,
                     init="window.define = Object.assign(function () { throw new Error('module loader used'); }, { amd: true });")
    loads = []
    page.on("request", lambda request: loads.append(request.url) if request.url.endswith("Msal.js") else None)
    page.route("https://login.microsoftonline.com/**", lambda route: route.abort())
    page.evaluate("([f, h]) => { FCC_FinanceAssistant.mount(f); FCC_FinanceAssistant.mount(h);"
                  " document.querySelectorAll('.fcc-fa-launcher').forEach(b => b.click()); }", [CONFIG, HR_CONFIG])
    expect(page.locator(".fcc-fa-signin")).to_have_count(2, timeout=30000)
    check("two assistants load the sign-in library once and keep the module loader",
          len(loads) == 1 and page.evaluate("!!window.msal && typeof window.define === 'function' && window.define.amd"), loads)
    check("no script errors with two real sign-ins", not page.errors, page.errors)
    page.context.close()


def resize_tests(browser, shots):
    page = open_page(browser, init=FAKE_TRANSPORT)
    page.evaluate("c => { fake.connected = true; FCC_FinanceAssistant.mount(c, transport); }", CONFIG)
    page.click(".fcc-fa-launcher", force=True)
    expect(page.locator(".fcc-fa-status")).to_have_text("Ready")
    panel, grip = ".fcc-fa-panel", ".fcc-fa-resize"
    start = box(page, panel)
    check("window starts at the standard size", abs(start["width"] - 390) < 2 and abs(start["height"] - 660) < 2, start)

    drag(page, grip, -300, -60)
    large = box(page, panel)
    check("dragging the grip enlarges the window",
          abs(large["width"] - 690) < 3 and abs(large["height"] - 720) < 3, large)
    check("the opposite corner stays in place",
          abs(large["x"] + large["width"] - start["x"] - start["width"]) < 3 and
          abs(large["y"] + large["height"] - start["y"] - start["height"]) < 3, (start, large))
    check("the conversation uses the extra width", box(page, ".fcc-fa-log")["width"] > 680)
    if shots:
        page.screenshot(path=str(shots / "resize-1-large.png"))

    drag(page, grip, 900, 900)
    # The picture changes height with a short transition.
    page.wait_for_timeout(500)
    small = box(page, panel)
    check("window has a smallest size", abs(small["width"] - 320) < 2 and abs(small["height"] - 420) < 2, small)
    check("a short window keeps room for the conversation",
          box(page, ".fcc-fa-stage")["height"] <= 111 and box(page, ".fcc-fa-log")["height"] > 100,
          (box(page, ".fcc-fa-stage"), box(page, ".fcc-fa-log")))
    send = box(page, "form button")
    check("send stays inside a small window", send["y"] + send["height"] <= small["y"] + small["height"] + 1, (send, small))
    if shots:
        page.screenshot(path=str(shots / "resize-2-small.png"))

    drag(page, grip, -3000, -3000)
    full = box(page, panel)
    check("window never exceeds the browser window",
          full["width"] <= 1281 and full["height"] <= 801 and full["x"] >= 0 and full["y"] >= 0, full)

    page.dblclick(grip)
    check("double-click returns to the standard size", abs(box(page, panel)["width"] - 390) < 2)
    page.focus(grip)
    page.keyboard.press("Shift+ArrowLeft")
    page.keyboard.press("ArrowUp")
    keyed = box(page, panel)
    check("arrow keys resize the window", abs(keyed["width"] - 470) < 2 and abs(keyed["height"] - 680) < 2, keyed)
    check("resizing does not close or send", page.locator(panel).is_visible() and page.evaluate("fake.sent.length") == 0)

    page.click("[aria-label=Close]")
    page.click(".fcc-fa-launcher", force=True)
    check("size is kept after closing", abs(box(page, panel)["width"] - 470) < 2)
    page.set_viewport_size({"width": 400, "height": 500})
    page.wait_for_timeout(200)
    squeezed = box(page, panel)
    check("window fits a smaller browser", squeezed["width"] <= 401 and squeezed["height"] <= 501
          and squeezed["x"] >= 0 and squeezed["y"] >= 0, squeezed)
    page.set_viewport_size({"width": 1280, "height": 800})
    page.wait_for_timeout(200)
    check("chosen size returns in a larger browser", abs(box(page, panel)["width"] - 470) < 2, box(page, panel))

    page.reload()
    page.add_script_tag(content=FAKE_TRANSPORT)
    load(page, (SHARED,))
    page.evaluate("c => { fake.connected = true; FCC_FinanceAssistant.mount(c, transport); }", CONFIG)
    page.click(".fcc-fa-launcher", force=True)
    again = box(page, panel)
    check("size is remembered after reload", abs(again["width"] - 470) < 2 and abs(again["height"] - 680) < 2, again)
    check("no script errors while resizing", not page.errors, page.errors)
    page.context.close()


def language_tests(browser, shots):
    texts = json.loads((pathlib.Path(__file__).resolve().parents[1] / "assistant-text/strings.json").read_text(encoding="utf-8"))
    launcher, picker, choices = ".fcc-fa-launcher", ".fcc-fa-picker", ".fcc-fa-picker .fcc-fa-languages button"
    globe = "header button:has-text('\U0001F310')"
    ready = FAKE_TRANSPORT + "fake.connected = true;"
    mount = "c => FCC_FinanceAssistant.mount(c, transport)"

    def opened(config=CONFIG, language=None, init="", **options):
        page = open_page(browser, init=ready + init, language=language, **options)
        page.evaluate(mount, config)
        page.click(launcher, force=True)
        expect(page.locator(".fcc-fa-panel")).to_be_visible()
        return page

    def css(page, selector, name):
        return page.eval_on_selector(selector, "(n, p) => getComputedStyle(n)[p]", name)

    page = opened()
    shown = page.locator(choices).all_inner_texts()
    check("the first opening asks for a language, each in its own script",
          shown == list(texts["languages"].values()), shown)
    check("the choices are styled as buttons in a wrapping row",
          css(page, ".fcc-fa-languages", "display") == "flex" and css(page, choices + " >> nth=0", "borderTopStyle") == "solid")
    if shots:
        page.screenshot(path=str(shots / "11-picker.png"))
    page.context.close()

    for code in ["ar", "hi", "te", "ml", "en"]:
        page = opened()
        page.click("%s[lang=%s]" % (choices, code))
        words, profile = texts["ui"][code], texts["profiles"]["finance"][code]
        seen = [page.get_attribute("textarea", "placeholder"), page.inner_text("form button"),
                page.inner_text("footer"), page.inner_text(".fcc-fa-status")]
        check("the window is in " + code, seen == [profile["placeholder"], words["send"], profile["footer"], words["ready"]], seen)
        labels = page.locator(".fcc-fa-chips button").all_inner_texts()
        check("quick questions are in " + code, labels == [a["label"] for a in profile["actions"]], labels)
        page.click(".fcc-fa-chips button >> nth=0")
        wanted = profile["actions"][0]["text"].split("{")[0]
        check("a quick question is written in " + code, page.input_value("textarea").startswith(wanted), page.input_value("textarea"))
        check("the picker gives way to the greeting in " + code, page.locator(picker).count() == 0
              and page.locator(".fcc-fa-intro").count() == 1)
        direction = css(page, ".fcc-fa-panel", "direction")
        check("direction of " + code, direction == ("rtl" if code == "ar" else "ltr"), direction)
        if code in ("ar", "ml"):
            if shots:
                page.screenshot(path=str(shots / ("12-%s.png" % code)))
        check("no script errors in " + code, not page.errors, page.errors)
        page.context.close()

    page = opened(language="ar")
    page.fill("textarea", "")
    check("the Arabic placeholder reads right to left", css(page, "textarea", "direction") == "rtl")
    page.fill("textarea", "USMF")
    check("typed English still reads left to right", css(page, "textarea", "direction") == "ltr")
    page.press("textarea", "Enter")
    page.evaluate("fake.reply({ type: 'message', text: 'answer' }); fake.done()")
    log, user = box(page, ".fcc-fa-log"), box(page, ".fcc-fa-user")
    agent = box(page, ".fcc-fa-agent >> nth=-1")
    check("Arabic mirrors the bubbles", user["x"] - log["x"] < 20 and log["x"] + log["width"] - agent["x"] - agent["width"] < 30,
          (log, user, agent))
    check("the bubble tails are mirrored", css(page, ".fcc-fa-user", "borderBottomLeftRadius") == "3px"
          and css(page, ".fcc-fa-agent >> nth=-1", "borderBottomRightRadius") == "3px")
    grip = box(page, ".fcc-fa-resize")
    buttons = [box(page, "header button >> nth=%d" % i) for i in range(3)]
    check("no title bar button lies under the resize grip",
          all(b["x"] >= grip["x"] + grip["width"] - 1 for b in buttons), (grip, buttons))
    if shots:
        page.screenshot(path=str(shots / "13-ar-conversation.png"))
    page.click(globe)
    page.click(choices + "[lang=hi]")
    log_text = page.inner_text(".fcc-fa-log")
    check("the globe changes the language without clearing the conversation",
          "USMF" in log_text and "answer" in log_text and page.locator(picker).count() == 0
          and page.inner_text("form button") == texts["ui"]["hi"]["send"], log_text)
    page.reload()
    page.add_script_tag(content=ready)
    load(page, (SHARED,))
    page.evaluate(mount, CONFIG)
    page.click(launcher, force=True)
    check("the language choice is remembered",
          page.locator(picker).count() == 0 and page.inner_text("form button") == texts["ui"]["hi"]["send"])
    page.context.close()

    page = open_page(browser, init=ready + FAKE_SPEECH, language=None)
    page.evaluate(mount, dict(CONFIG, allowDictation=True))
    page.click(launcher, force=True)
    page.click(choices + "[lang=te]")
    check("dictation follows an explicit language choice", page.input_value("select") == "te-IN", page.input_value("select"))
    page.context.close()

    page = open_page(browser, init=ready + FAKE_SPEECH, language="hi")
    page.evaluate(mount, dict(CONFIG, allowDictation=True, languages="ar,en"))
    page.click(launcher, force=True)
    shown = page.locator(choices).all_inner_texts()
    options = page.eval_on_selector_all("select option", "o => o.map(x => x.value)")
    check("a disabled language is not offered, also when it was saved",
          shown == [texts["languages"]["ar"], texts["languages"]["en"]] and options == ["ar", "en"], (shown, options))
    page.context.close()

    page = opened(dict(CONFIG, languages="ml"), language="hi")
    check("one language only has no picker and no globe",
          page.locator(picker).count() == 0 and page.locator(globe).count() == 0
          and page.inner_text("form button") == texts["ui"]["ml"]["send"])
    page.context.close()

    for user_language, browser_languages, expected, name in [
            ("hi", "['en-US']", "hi", "the D365 language is suggested before the browser's"),
            ("ar-sa", "['en-US']", "ar", "a regional D365 language suggests its language"),
            ("fr", "['te-IN']", "te", "an unsupported D365 language leaves the browser's suggestion")]:
        page = opened(dict(CONFIG, userLanguage=user_language),
                      init="Object.defineProperty(navigator, 'languages', { get: () => %s });" % browser_languages)
        current = page.get_attribute(choices + ".fcc-fa-current", "lang")
        check(name, current == expected and page.locator(picker).count() == 1, current)
        page.context.close()

    page = open_page(browser, init=TWO_TRANSPORTS, scripts=(SHARED, HR_PROFILE), language="ar")
    page.evaluate("c => FCC_FinanceAssistant.mount(c, hr.transport)", HR_CONFIG)
    page.click(HR + " .fcc-fa-launcher", force=True)
    check("HR is translated",
          page.inner_text(HR + " form button") == texts["ui"]["ar"]["send"]
          and page.get_attribute(HR + " textarea", "placeholder") == texts["profiles"]["hr"]["ar"]["placeholder"])
    labels = page.locator(HR + " .fcc-fa-chips button").all_inner_texts()
    wanted = [a["label"] for a in texts["profiles"]["hr"]["ar"]["actions"][:5]]
    check("HR suggestions are in the chosen language and follow the role", labels == wanted, labels)
    page.click(HR + " .fcc-fa-chips button >> nth=1")
    value = page.input_value(HR + " textarea")
    check("a translated HR suggestion leaves the dates to the user",
          value == texts["profiles"]["hr"]["ar"]["actions"][1]["text"].replace("{company}", "usmf"), value)
    english = texts["profiles"]["hr"]["en"]["actions"]
    source = (RESOURCES / "Scripts" / HR_PROFILE).read_text(encoding="utf-8")
    check("the English HR texts match the profile file",
          all(("'%s', '%s'" % (a["label"], a["text"])) in source for a in english) and len(english) == 26)
    page.click(HR + " " + globe)
    color = css(page, HR + " .fcc-fa-languages button.fcc-fa-current", "backgroundColor")
    check("the HR picker uses the HR color", color == "rgb(109, 40, 217)", color)
    check("no script errors with HR languages", not page.errors, page.errors)
    page.context.close()


def main():
    shots = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else None
    if shots:
        shots.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(channel="msedge", headless=True)
        widget_tests(browser, shots)
        resize_tests(browser, shots)
        agent_tests(browser)
        dictation_tests(browser, shots)
        file_tests(browser, shots)
        resource_tests()
        profile_tests(browser, shots)
        coexistence_tests(browser, shots)
        hr_agent_tests(browser)
        language_tests(browser, shots)
        browser.close()
    print("%d passed, %d failed" % (passed, len(failures)))
    sys.exit(1 if failures else 0)


if __name__ == "__main__":
    main()
