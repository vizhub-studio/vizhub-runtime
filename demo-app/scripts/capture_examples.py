#!/usr/bin/env python3
"""Capture screenshots of every demo-app example and report problems.

This makes the "open every example in a real browser and look for errors"
investigation reproducible. For each example it:

  * navigates to ``?example=<id>`` on the running demo app,
  * records console errors/warnings, uncaught page errors and failed
    requests (including inside the sandboxed iframe),
  * detects broken/empty <img> elements,
  * writes a full-page screenshot and a JSON report.

It exits non-zero when a real problem is found (uncaught error, failed
request, broken image or console error), unless ``--fail-on-warnings`` is
given, in which case console warnings also fail the run.

Requirements
------------
Python 3 with the Playwright package::

    python3 -m pip install playwright

By default the script drives the system Chrome (``--channel chrome``) so
no browser download is needed. Pass ``--channel ""`` to use Playwright's
bundled Chromium instead (install it with ``playwright install chromium``).

Usage
-----
From the repository root::

    npm run capture-examples                 # headed (watch it run)
    npm run capture-examples -- --headless   # headless (CI)
    npm run capture-examples -- --example d3DemoV4 --headed
"""

from __future__ import annotations

import argparse
import glob
import json
import os
import re
import signal
import subprocess
import sys
import time
import urllib.error
import urllib.request
from pathlib import Path

try:
    from playwright.sync_api import sync_playwright
except ImportError:  # pragma: no cover - environment guard
    sys.exit(
        "Playwright (Python) is not installed.\n"
        "Install it with: python3 -m pip install playwright"
    )


REPO_ROOT = Path(__file__).resolve().parents[2]
DEMO_APP_DIR = REPO_ROOT / "demo-app"
FIXTURES_DIR = DEMO_APP_DIR / "src" / "fixtures"


def discover_example_ids() -> list[str]:
    """Return fixture ids by scanning the demo-app fixture modules."""
    ids: list[str] = []
    for path in sorted(glob.glob(str(FIXTURES_DIR / "*.ts"))):
        name = os.path.basename(path)
        if name in ("index.ts", "types.ts"):
            continue
        text = Path(path).read_text(encoding="utf-8")
        match = re.search(r'\bid:\s*"([^"]+)"', text)
        if match:
            ids.append(match.group(1))
    return ids


def is_server_up(base_url: str) -> bool:
    try:
        with urllib.request.urlopen(
            base_url, timeout=2
        ) as response:
            return 200 <= response.status < 500
    except (urllib.error.URLError, OSError):
        return False


def wait_for_server(base_url: str, timeout_s: float) -> bool:
    deadline = time.time() + timeout_s
    while time.time() < deadline:
        if is_server_up(base_url):
            return True
        time.sleep(0.25)
    return False


class DemoServer:
    """Start the demo dev server if one is not already running."""

    def __init__(self, base_url: str):
        self.base_url = base_url
        self.process: subprocess.Popen | None = None

    def __enter__(self) -> "DemoServer":
        if is_server_up(self.base_url):
            print(f"Using existing server at {self.base_url}")
            return self

        if not (DEMO_APP_DIR / "node_modules").exists():
            sys.exit(
                "demo-app dependencies are not installed. "
                f"Run `npm install` in {DEMO_APP_DIR} first."
            )

        print(
            f"No server at {self.base_url}; starting "
            "`npm run dev`..."
        )
        self.process = subprocess.Popen(
            ["npm", "run", "dev"],
            cwd=str(DEMO_APP_DIR),
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
            start_new_session=True,
        )
        if not wait_for_server(self.base_url, timeout_s=60):
            self.__exit__(None, None, None)
            sys.exit(
                f"Demo server did not come up at {self.base_url} "
                "within 60s."
            )
        print("Demo server is up.")
        return self

    def __exit__(self, *exc) -> None:
        if self.process and self.process.poll() is None:
            try:
                os.killpg(os.getpgid(self.process.pid), signal.SIGTERM)
            except (ProcessLookupError, PermissionError):
                self.process.terminate()
            try:
                self.process.wait(timeout=10)
            except subprocess.TimeoutExpired:
                self.process.kill()


def inspect_images(page) -> list[dict]:
    """Report <img> elements that are broken or empty, across iframes."""
    return page.evaluate(
        """() => {
            const docs = [document];
            for (const frame of document.querySelectorAll('iframe')) {
                try {
                    if (frame.contentDocument) {
                        docs.push(frame.contentDocument);
                    }
                } catch (err) { /* cross-origin */ }
            }
            const broken = [];
            for (const doc of docs) {
                for (const img of doc.querySelectorAll('img')) {
                    if (!img.complete || img.naturalWidth === 0) {
                        broken.push({
                            alt: img.alt,
                            src: (img.getAttribute('src') || '').slice(0, 64),
                        });
                    }
                }
            }
            return broken;
        }"""
    )


def capture(
    base_url: str,
    example_id: str,
    out_dir: Path,
    wait_ms: int,
    browser,
) -> dict:
    page = browser.new_page(viewport={"width": 1280, "height": 800})
    console: list[dict] = []
    page_errors: list[str] = []
    failed_requests: list[dict] = []

    page.on(
        "console",
        lambda msg: console.append(
            {"type": msg.type, "text": msg.text}
        ),
    )
    page.on("pageerror", lambda err: page_errors.append(str(err)))
    page.on(
        "requestfailed",
        lambda req: failed_requests.append(
            {"url": req.url, "error": req.failure or ""}
        ),
    )

    result: dict
    try:
        page.goto(
            f"{base_url}/?example={example_id}",
            wait_until="domcontentloaded",
            timeout=30_000,
        )
        # Wait until this example is the active button, then give the
        # worker/iframe build time to render.
        page.wait_for_function(
            "() => document.querySelector('#button-container button.active')",
            timeout=10_000,
        )
        page.wait_for_timeout(wait_ms)

        active = page.eval_on_selector_all(
            "#button-container button.active",
            "els => els.map(e => e.textContent)",
        )
        broken_images = inspect_images(page)

        screenshot = out_dir / f"{example_id}.png"
        page.screenshot(path=str(screenshot), full_page=True)

        result = {
            "id": example_id,
            "active": active,
            "console": console,
            "pageErrors": page_errors,
            "failedRequests": failed_requests,
            "brokenImages": broken_images,
            "screenshot": str(screenshot),
        }
    except Exception as error:  # noqa: BLE001 - report and continue
        result = {"id": example_id, "exception": str(error)}
    finally:
        page.close()

    return result


def summarize(result: dict) -> tuple[list[str], list[str]]:
    """Return (errors, warnings) for a single example result."""
    errors: list[str] = []
    warnings: list[str] = []
    if "exception" in result:
        errors.append(result["exception"])
        return errors, warnings
    errors.extend(result["pageErrors"])
    errors.extend(
        m["text"]
        for m in result["console"]
        if m["type"] == "error"
    )
    warnings.extend(
        m["text"]
        for m in result["console"]
        if m["type"] == "warning"
    )
    errors.extend(
        f"{r['url']} ({r['error']})"
        for r in result["failedRequests"]
    )
    errors.extend(
        f"broken image: {img['alt'] or img['src']}"
        for img in result["brokenImages"]
    )
    return errors, warnings


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--base-url",
        default=os.environ.get(
            "DEMO_BASE_URL", "http://localhost:3001"
        ),
        help="Base URL of the demo app (default: %(default)s)",
    )
    parser.add_argument(
        "--out",
        default=str(DEMO_APP_DIR / "screenshots"),
        help="Output directory for screenshots and report "
        "(default: %(default)s)",
    )
    parser.add_argument(
        "--example",
        action="append",
        dest="examples",
        help="Capture only this example id (repeatable).",
    )
    parser.add_argument(
        "--wait-ms",
        type=int,
        default=6000,
        help="Milliseconds to wait after load for the build to render "
        "(default: %(default)s)",
    )
    parser.add_argument(
        "--channel",
        default="chrome",
        help="Playwright browser channel, e.g. 'chrome' for system "
        "Chrome. Use '' for bundled Chromium (default: %(default)s)",
    )
    parser.add_argument(
        "--headless",
        action="store_true",
        help="Run headless instead of headed.",
    )
    parser.add_argument(
        "--fail-on-warnings",
        action="store_true",
        help="Treat console warnings as failures.",
    )
    return parser.parse_args()


def main() -> int:
    args = parse_args()
    out_dir = Path(args.out)
    out_dir.mkdir(parents=True, exist_ok=True)

    example_ids = args.examples or discover_example_ids()
    if not example_ids:
        sys.exit(f"No example fixtures found in {FIXTURES_DIR}")

    launch_kwargs: dict = {"headless": args.headless}
    if args.channel:
        launch_kwargs["channel"] = args.channel

    results: list[dict] = []
    with DemoServer(args.base_url):
        with sync_playwright() as playwright:
            browser = playwright.chromium.launch(**launch_kwargs)
            try:
                for example_id in example_ids:
                    result = capture(
                        args.base_url,
                        example_id,
                        out_dir,
                        args.wait_ms,
                        browser,
                    )
                    results.append(result)
                    errors, warnings = summarize(result)
                    status = "OK" if not errors else "FAIL"
                    print(
                        f"[{status}] {example_id}: "
                        f"{len(errors)} error(s), "
                        f"{len(warnings)} warning(s), "
                        f"{len(result.get('brokenImages', []))} "
                        "broken image(s)"
                    )
            finally:
                browser.close()

    report_path = out_dir / "report.json"
    report_path.write_text(
        json.dumps(results, indent=2), encoding="utf-8"
    )
    print(f"\nWrote report to {report_path}")

    total_errors = 0
    total_warnings = 0
    for result in results:
        errors, warnings = summarize(result)
        total_errors += len(errors)
        total_warnings += len(warnings)

    print(
        f"\n{len(results)} example(s): {total_errors} error(s), "
        f"{total_warnings} warning(s)"
    )

    if total_errors or (args.fail_on_warnings and total_warnings):
        print("\nProblems found:")
        for result in results:
            errors, warnings = summarize(result)
            for line in errors:
                print(f"  [{result['id']}] {line}")
            if args.fail_on_warnings:
                for line in warnings:
                    print(f"  [{result['id']}] warning: {line}")
        return 1

    return 0


if __name__ == "__main__":
    raise SystemExit(main())
