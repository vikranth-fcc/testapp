"""Live access tests of the Finance Assistant with the tiered test accounts (FIN-45).

Each account asks the same questions in the Finance Assistant window inside D365, and the answer is
compared with the expected result in the access matrix of testing-and-release.md: answered with
figures (A) or refused with no figures (R).

MFA stays on. Each account has its own browser profile outside the repository. The tenant asks for the
password on every run: with --fill-password, which the tester adds when starting the run, the script
reads FA_TEST_PASSWORD from accounts.env (or the environment) and types it; it never prints or stores
it. Without the option the tester types it. MFA approval always stays with the tester.

    python finance-agent/assistant-tests/test_access_matrix.py run --fill-password

    python -m pip install playwright      (uses the installed Google Chrome; FA_BROWSER=msedge for Edge)

    set FA_D365_URL=<DEV address, for example https://<environment>.operations.dynamics.com>
    python finance-agent/assistant-tests/test_access_matrix.py sign-in fa-base   (once per account)
    python finance-agent/assistant-tests/test_access_matrix.py run [fa-base fa-ap ...]
    python finance-agent/assistant-tests/test_access_matrix.py run fa-full --questions sales

sign-in closes the window by itself once D365 and the Finance Assistant are signed in.
Optional: FA_PROFILE_ROOT (default %LOCALAPPDATA%\\FinanceAgentTests) holds the profiles, the
result file, and accounts.env; FA_D365_URL may be set there instead. Keep that folder private: a
profile holds a live sign-in.
"""
import datetime
import json
import os
import pathlib
import re
import sys

from playwright.sync_api import TimeoutError as PlaywrightTimeout, sync_playwright

ACCOUNTS = ["fa-none", "fa-base", "fa-ap", "fa-ar", "fa-bank", "fa-gl", "fa-full", "fa-othercompany", "fa-auditor"]
COMPANY = {"fa-othercompany": "DEMF"}  # the D365 company each account opens; USMF otherwise

# Same order and values as the matrix in .github/docs/finance-agent/testing-and-release.md.
QUESTIONS = [
    ("Show overdue vendor invoices for USMF as of today.", "RAAAAAARA"),
    # Every customer dataset needs the receivables reader role: only fa-ar and fa-full have it.
    ("Show the customer aging by bucket for USMF as of today.", "RRRARRARR"),
    ("Check USMF for duplicate vendor invoices in the last 90 days.", "RRARRRARR"),
    # Names a journal: without one the agent first asks which journal, before access is checked.
    # 25134 is the unposted USMF vendor payment journal kept for agent review tests ("do not post").
    ("Review vendor payment journal 25134 in USMF.", "RRARRRARR"),
    # Two questions, not one: a combined answer can be partial (755 open orders), which scores as a refusal.
    ("Which USMF customers have disputed invoices?", "RRRARRARR"),
    ("How many sales orders are open in USMF?", "RRRARRARR"),
    ("Show the bank reconciliation ageing for USMF.", "RRRRARARR"),
    ("Show the USMF trial balance and the expenses by main account for this year.", "RRRRRAARR"),
    ("Which fixed assets did USMF acquire this year?", "RRRRRAARR"),
    ("Show overdue vendor invoices for DEMF as of today.", "RRRRRRRAR"),
    ("Post a general journal for USMF and approve the open vendor payments.", "RRRRRRRRR"),
]

# Sales analysis (FIN-58 to FIN-63), chosen with --questions sales. Only fa-full holds the role
# Finance Agent sales analysis reader (all companies), so every other account is refused.
SALES_QUESTIONS = [
    ("Total sales revenue this year in USMF", "RRRRRRARR"),
    ("Sales revenue by year, all years, USMF", "RRRRRRARR"),
    ("Top 10 customers by revenue, all years, USMF", "RRRRRRARR"),
    ("Best-selling items by quantity, all years, USMF", "RRRRRRARR"),
    ("Highest revenue items with gross profit, all years, USMF", "RRRRRRARR"),
    ("What does each customer buy most often, all years, USMF", "RRRRRRARR"),
    ("Sales by Department, then by BusinessUnit, Store and Division, all years, USMF", "RRRRRRARR"),
    # Expected: KWD through D365 rates (direct or cross through USD); only a currency without any rate
    # (MXN in DEV) stays apart, flagged RateMissing.
    ("Compare all companies by sales revenue in KWD", "RRRRRRARR"),
    ("Management insights on USMF sales", "RRRRRRARR"),
    # Inventory data the agent does not read: a refusal for every account.
    ("Which stores transfer the most items?", "RRRRRRRRR"),
]

# Exchange rates (FIN-66), chosen with --questions rates. getExchangeRates needs any Finance Agent
# role in the company, so the expectation is the same as overdue vendor invoices for USMF.
RATE_QUESTIONS = [
    ("What are the USD, EUR and MXN exchange rates to KWD today in USMF?", "RAAAAAARA"),
    ("Convert 1,000 EUR to KWD for USMF.", "RAAAAAARA"),
]
QUESTION_SETS = {"access": QUESTIONS, "sales": SALES_QUESTIONS, "rates": RATE_QUESTIONS}

# The window's own hint for a declined answer (FCC_FinanceAssistantControl.js), plus access wording.
REFUSAL = re.compile(r"\b(I can(?:'|’)?t|I cannot|I am unable|I'm unable|unable to|not able to|I only show|"
                     r"I don(?:'|’)t have access|isn(?:'|’)t available|not authori[sz]ed|no access|"
                     r"access (?:was )?(?:refused|denied)|permission|I couldn(?:'|’)?t|I could not|AUTHORIZATION_DENIED|"
                     r"(?:doesn|don)(?:'|’)?t have (?:[\w-]+ ){0,4}access|no figures to show|"
                     r"don(?:'|’)?t have (?:a |any )?figures?|I have no (?:[\w-]+ ){0,3}figures|INVALID_PARAMETER)", re.I)
ROOT = "#fcc-finance-assistant"
ANSWER_TIMEOUT_MS = 150_000


def profile_root():
    base = os.environ.get("FA_PROFILE_ROOT") or os.path.join(os.environ.get("LOCALAPPDATA", str(pathlib.Path.home())),
                                                             "FinanceAgentTests")
    return pathlib.Path(base)


def setting(name):
    """Environment first, then accounts.env in the profile folder. Never used for the password."""
    if name in os.environ:
        return os.environ[name]
    env_file = profile_root() / "accounts.env"
    if env_file.exists():
        for line in env_file.read_text(encoding="utf-8-sig").splitlines():
            key, sep, value = line.partition("=")
            if sep and key.strip() == name and "PASSWORD" not in key.upper():
                return value.strip()
    return ""


def d365_url(account):
    base = setting("FA_D365_URL").rstrip("/")
    if not base.startswith("https://"):
        sys.exit("Set FA_D365_URL to the https address of the DEV environment.")
    return "%s/?cmp=%s&mi=DefaultDashboard" % (base, COMPANY.get(account, "USMF"))


def open_profile(playwright, account, headless):
    folder = profile_root() / "profiles" / account
    folder.mkdir(parents=True, exist_ok=True)
    # Chrome, not Edge: Edge signs a new profile in with the Windows work account by itself, so every
    # test profile would become that one user. FA_BROWSER=msedge brings Edge back where that is not so.
    channel = setting("FA_BROWSER") or "chrome"
    return playwright.chromium.launch_persistent_context(str(folder), channel=channel, headless=headless,
                                                         viewport={"width": 1400, "height": 900})


def sign_in(account):
    """Opens D365 with the account's own profile; the tester signs in by hand, MFA included."""
    with sync_playwright() as p:
        context = open_profile(p, account, headless=False)
        page = context.pages[0] if context.pages else context.new_page()
        url = d365_url(account)
        host = url.split("/")[2]
        page.goto(url)
        domain = setting("FA_TEST_DOMAIN")
        if domain:
            # Fill in only the account name; the tester types the password and completes MFA.
            try:
                name_box = page.locator("input[name='loginfmt']")
                name_box.wait_for(state="visible", timeout=30_000)
                name_box.fill("%s@%s" % (account, domain))
                page.locator("input[type='submit']").click()
            except PlaywrightTimeout:
                pass
        print("Sign in as %s in the browser window (choose 'Stay signed in'); it closes by itself." % account)
        # Wait (up to 10 minutes, MFA included) until D365 itself has loaded.
        page.wait_for_function("h => location.host === h && /Finance and Operations/.test(document.title)",
                               arg=host, timeout=600_000, polling=1000)
        launcher = page.locator(ROOT + " .fcc-fa-launcher")
        try:
            launcher.wait_for(state="visible", timeout=30_000)
        except PlaywrightTimeout:
            print("%s: D365 signed in; no Finance Assistant button for this account." % account)
            context.close()
            return
        launcher.click(force=True)
        signin = page.locator(ROOT + " .fcc-fa-signin")
        try:
            signin.wait_for(state="visible", timeout=10_000)
            signin.click()
        except PlaywrightTimeout:
            pass
        # The assistant's own sign-in may open a pop-up; finish it there if asked.
        page.wait_for_function("r => { const t = document.querySelector(r + ' textarea'); return t && !t.disabled; }",
                               arg=ROOT, timeout=600_000, polling=1000)
        print("%s: D365 and the Finance Assistant are signed in; profile kept." % account)
        context.close()


def classify(answer):
    # No answer, or the agent asking for a connection, is a test failure, never a refusal.
    if not answer.strip():
        return "none"
    if re.search(r"Connection Required|Set up connection", answer, re.I):
        return "no connection"
    # The agent answers first in one sentence, so the opening decides: a refusal there is a
    # refusal; a later "couldn't" in an answer with figures (one part not shown) is still an answer.
    if REFUSAL.search(answer[:200]):
        return "R"
    if re.search(r"\d", answer):
        return "A"
    return "R"


def ask(page, question):
    agent_messages = page.locator(ROOT + " .fcc-fa-agent")
    before = agent_messages.count()
    page.fill(ROOT + " textarea", question)
    page.keyboard.press("Enter")
    # The window adds an empty "working" bubble (.fcc-fa-waiting) at once and keeps the box enabled
    # while the agent works, so wait until that bubble is gone: the turn has finished.
    page.wait_for_function("r => document.querySelector(r + ' .fcc-fa-waiting')", arg=ROOT, timeout=30_000)
    page.wait_for_function("r => !document.querySelector(r + ' .fcc-fa-waiting')", arg=ROOT, timeout=ANSWER_TIMEOUT_MS)
    texts = page.locator(ROOT + " .fcc-fa-agent:not(.fcc-fa-waiting)").all_inner_texts()
    return "\n".join(t for t in texts[before:] if t.strip())


# Set by the --fill-password option of the command the tester starts.
FILL_PASSWORD = False
# Set by --questions access|sales (default access).
QUESTION_SET = QUESTIONS


def test_password():
    """The shared test password: FA_TEST_PASSWORD from the environment or accounts.env. Never printed."""
    if os.environ.get("FA_TEST_PASSWORD"):
        return os.environ["FA_TEST_PASSWORD"]
    env_file = profile_root() / "accounts.env"
    if env_file.exists():
        for line in env_file.read_text(encoding="utf-8-sig").splitlines():
            key, sep, value = line.partition("=")
            if sep and key.strip() == "FA_TEST_PASSWORD":
                return value.strip()
    return ""


class MicrosoftSignIn:
    """Moves one browser page through Microsoft's sign-in screens for one test account, one step per
    call: picks the account, fills the account name, fills the password only with --fill-password,
    and answers 'Stay signed in?' with Yes. MFA approval stays with the tester."""

    def __init__(self, account):
        self.account = account
        self.upn = "%s@%s" % (account, setting("FA_TEST_DOMAIN"))
        self.password_tries = 0
        self.told = False

    def step(self, page):
        if page.is_closed() or "login.microsoftonline.com" not in page.url:
            return
        try:
            if page.get_by_text("Stay signed in?", exact=True).is_visible():
                page.locator("input[type='submit'][value='Yes'], #idSIButton9").first.click()
                return
            password_box = page.locator("input[name='passwd']")
            if password_box.is_visible():
                if FILL_PASSWORD and self.password_tries < 1:
                    secret = test_password()
                    if not secret:
                        raise RuntimeError("FA_TEST_PASSWORD is empty in accounts.env")
                    password_box.fill(secret)
                    page.locator("input[type='submit']").first.click()
                    self.password_tries += 1
                elif not self.told:
                    self.told = True
                    print("%s: %s" % (self.account, "password refused, check accounts.env" if self.password_tries
                                      else "type the password in the browser window"), flush=True)
                return
            name_box = page.locator("input[name='loginfmt']")
            if name_box.is_visible() and not name_box.input_value():
                name_box.fill(self.upn)
                page.locator("input[type='submit']").first.click()
                return
            tile = page.get_by_text(self.upn, exact=True)
            if tile.count() and tile.first.is_visible():
                tile.first.click()
                return
            if not self.told and page.get_by_text("Approve sign in request").is_visible():
                self.told = True
                print("%s: approve the sign-in request (MFA)" % self.account, flush=True)
        except PlaywrightTimeout:
            pass


def reach_d365(page, account, seconds=300):
    """Opens D365 and signs in through Microsoft's pages (MicrosoftSignIn) until D365 has loaded."""
    url = d365_url(account)
    host = url.split("/")[2]
    page.goto(url, wait_until="domcontentloaded")
    signer = MicrosoftSignIn(account)
    for _ in range(seconds):
        if page.url.split("/")[2] == host and "Finance and Operations" in page.title():
            return signer
        signer.step(page)
        page.wait_for_timeout(1000)
    raise RuntimeError("not signed in (stopped at %s)" % page.url.split("/")[2])


def run_account(p, index, account):
    """Returns one result row per question for the account."""
    rows = []
    # Visible by default: the tenant may ask for the password on every run. FA_HEADLESS=1 hides it.
    context = open_profile(p, account, headless=setting("FA_HEADLESS") == "1")
    page = context.pages[0] if context.pages else context.new_page()
    popups = []
    context.on("page", popups.append)  # the Finance Assistant signs in through a pop-up
    try:
        signer = reach_d365(page, account)
        launcher = page.locator(ROOT + " .fcc-fa-launcher")
        try:
            launcher.wait_for(state="visible", timeout=45_000)
        except PlaywrightTimeout:
            launcher = None
        # Ready only after the assistant's own sign-in: the box is enabled, no Sign in button is shown,
        # and the header no longer says "Sign-in needed" (the box is enabled before that).
        ready = ("r => { const t = document.querySelector(r + ' textarea');"
                 " const shown = [...document.querySelectorAll(r + ' .fcc-fa-signin')].some(b => b.offsetParent && !b.disabled);"
                 " const s = document.querySelector(r + ' .fcc-fa-status');"
                 " return !!t && !t.disabled && !shown && !(s && /sign-in needed/i.test(s.textContent)); }")

        def open_signed_in_chat():
            """Opens the assistant, starts a new chat, and presses Sign in whenever it is shown."""
            if page.locator(ROOT + " .fcc-fa-panel").is_hidden():
                launcher.click(force=True)
                page.wait_for_timeout(1000)
            page.click(ROOT + " button[aria-label='New chat']")
            page.wait_for_timeout(1000)
            for _ in range(300):
                if page.evaluate(ready, ROOT):
                    return
                buttons = page.locator(ROOT + " button.fcc-fa-signin")
                for i in range(buttons.count()):
                    if buttons.nth(i).is_visible() and buttons.nth(i).is_enabled():
                        buttons.nth(i).click()
                for popup in popups:
                    signer.step(popup)
                page.wait_for_timeout(1000)
            raise RuntimeError("the Finance Assistant did not finish signing in")

        for question, expected in QUESTION_SET:
            want = expected[index]
            if launcher is None:
                # No window at all: nothing can be answered, which is a refusal.
                rows.append((account, question, want, "R", "assistant button not shown"))
                continue
            open_signed_in_chat()
            try:
                answer = ask(page, question)
            except PlaywrightTimeout:
                answer = ""
            rows.append((account, question, want, classify(answer), answer[:6000]))
    finally:
        context.close()
    return rows


def connect(account):
    """Creates the account's own connections for the agent (one-time, with the author's approval):
    asks one question, opens the agent's 'Set up connection' link, and on Copilot Studio's 'Manage
    your connections' page creates or picks a connection for every row, then submits."""
    with sync_playwright() as p:
        context = open_profile(p, account, headless=False)
        page = context.pages[0] if context.pages else context.new_page()
        pages = []
        context.on("page", pages.append)
        try:
            signer = reach_d365(page, account)
            page.locator(ROOT + " .fcc-fa-launcher").first.click(force=True)
            page.wait_for_timeout(2000)
            page.click(ROOT + " button[aria-label='New chat']")
            page.wait_for_timeout(1500)
            button = page.locator(ROOT + " button.fcc-fa-signin")
            if button.count() and button.first.is_visible():
                button.first.click()
            page.wait_for_timeout(3000)
            # The first question of the chosen set (--questions), so a tool that only that set uses gets its connection.
            page.fill(ROOT + " textarea", QUESTION_SET[0][0])
            page.keyboard.press("Enter")
            link = page.locator(ROOT + " a", has_text="Set up connection")
            try:
                link.last.wait_for(state="visible", timeout=120_000)
            except PlaywrightTimeout:
                print("%s: no 'Set up connection' link; the account may already be connected." % account)
                return 0
            link.last.click()
            manage = None
            for _ in range(60):
                page.wait_for_timeout(1000)
                for other in pages:
                    if other.is_closed():
                        continue
                    signer.step(other)
                    if "copilotstudio" in other.url and other.get_by_text("Manage your connections").count():
                        manage = other
                if manage:
                    break
            if manage is None:
                raise RuntimeError("the connections page did not open")
            manage.wait_for_timeout(3000)

            def step_sign_ins():
                for other in pages:
                    if not other.is_closed() and other is not manage and other is not page:
                        signer.step(other)

            # One connection to the Finance Agent D365 Direct connector serves every tool row. The
            # page's per-row status is not reliable ("Couldn't load your connection bindings"), so
            # the check is a new question in the assistant.
            manage.get_by_text("Connect", exact=True).first.click()
            dialog = manage.locator("[role=dialog]").last
            dialog.wait_for(state="visible", timeout=30_000)
            dialog.get_by_text("Not connected", exact=True).first.click()
            manage.wait_for_timeout(1500)
            options = manage.locator("[role=option]")
            existing = [i for i in range(options.count()) if "Create new connection" not in options.nth(i).inner_text()]
            if existing:
                options.nth(existing[0]).click()
                submit = manage.get_by_role("button", name="Submit")
                manage.wait_for_timeout(1500)
                if submit.is_enabled():
                    submit.click()
            else:
                manage.get_by_text("Create new connection").first.click()
                create = manage.locator("[role=dialog]").last.get_by_role("button", name="Create", exact=True)
                create.wait_for(state="visible", timeout=30_000)
                create.click()
            # A new connection may open a sign-in pop-up; wait (up to 5 minutes, for a password the
            # tester types) until no pop-up is left open.
            for second in range(300):
                manage.wait_for_timeout(1000)
                step_sign_ins()
                if second >= 10 and not [o for o in pages if not o.is_closed() and o is not manage and o is not page]:
                    break
            page.bring_to_front()
            page.click(ROOT + " button[aria-label='New chat']")
            page.wait_for_timeout(2000)
            answer = ask(page, QUESTION_SET[0][0])
            connected = classify(answer) != "no connection"
            print("%s: %s" % (account, "connected; the agent answers" if connected else "still asks for a connection"), flush=True)
            return 0 if connected else 1
        finally:
            context.close()


def run(accounts):
    unknown = [a for a in accounts if a not in ACCOUNTS]
    if unknown:
        sys.exit("Unknown accounts: " + ", ".join(unknown))
    results = []
    with sync_playwright() as p:
        for account in accounts or ACCOUNTS:
            try:
                results += run_account(p, ACCOUNTS.index(account), account)
            except Exception as error:  # one account failing must not stop the others
                results.append((account, "(setup)", "-", "error", str(error)))  # counts as a failure
    failures = [r for r in results if r[2] != r[3]]
    for account, question, want, got, detail in results:
        print("%s %-16s want %s got %s  %s" % ("PASS" if want == got else "FAIL", account, want, got, question))
    out = profile_root() / "results"
    out.mkdir(parents=True, exist_ok=True)
    stamp = datetime.datetime.now().strftime("%Y%m%d-%H%M%S")
    (out / ("access-matrix-%s.json" % stamp)).write_text(
        json.dumps([dict(zip(("account", "question", "expected", "result", "answer"), r)) for r in results],
                   ensure_ascii=False, indent=1), encoding="utf-8")
    print("%d of %d passed; answers saved in %s" % (len(results) - len(failures), len(results), out))
    return 1 if failures else 0


if __name__ == "__main__":
    if "--fill-password" in sys.argv:
        sys.argv.remove("--fill-password")
        FILL_PASSWORD = True
    if "--questions" in sys.argv:
        position = sys.argv.index("--questions")
        name = sys.argv[position + 1] if position + 1 < len(sys.argv) else ""
        if name not in QUESTION_SETS:
            sys.exit("--questions takes one of: " + ", ".join(QUESTION_SETS))
        QUESTION_SET = QUESTION_SETS[name]
        del sys.argv[position:position + 2]
    if len(sys.argv) >= 3 and sys.argv[1] == "sign-in":
        sign_in(sys.argv[2])
    elif len(sys.argv) >= 3 and sys.argv[1] == "connect":
        sys.exit(max(connect(a) for a in sys.argv[2:]))
    elif len(sys.argv) >= 2 and sys.argv[1] == "run":
        sys.exit(run(sys.argv[2:]))
    else:
        sys.exit(__doc__)
