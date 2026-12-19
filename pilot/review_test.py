"""Run with Python Playwright while preview.py is serving the pilot."""
import os
from playwright.sync_api import sync_playwright


def check(page):
    errors, requests = [], []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.on('request', lambda request: requests.append(request.url))
    page.set_default_timeout(6000)
    page.goto(os.getenv('REPLAY_URL', 'http://127.0.0.1:4173/replays/'))
    page.keyboard.press('Escape')
    assert not page.query_selector('#videoCenterPlay')
    assert not any('particles.js' in url or 'motion-library/' in url for url in requests)
    assert page.evaluate("document.body.scrollWidth <= innerWidth")
    page.click('#eventsTitle')
    page.click('#nextGoal')
    assert page.evaluate('Math.abs(t-goalEvents[0].t)<.001 && !playing')
    page.click('#goalBuildup')
    assert page.evaluate('playing && t<goalEvents[0].t && selectedGoal===0')
    page.click('#atGoal')
    page.locator('#motionLoad').wait_for(state='hidden')
    assert page.evaluate('ReplayMotion.hasClips() && !playing')
    assert sum('motion-library/' in url for url in requests) == 10
    page.click('#inlinePassReview summary')
    page.click('#replayFullscreen')
    page.locator('#replayFullscreenShell.is-fullscreen').wait_for()
    assert not page.evaluate("document.querySelector('#inlinePassReview').open")
    page.click('#replayFullscreen')
    page.locator('#replayFullscreenShell.is-fullscreen').wait_for(state='detached')
    page.evaluate("""() => {
      recordings[0].vfx={events:[]}
      syncParticles()
      $('recordedVfx').value='high'
      $('recordedVfx').dispatchEvent(new Event('change'))
    }""")
    page.locator('#replayTextureFiles:enabled').wait_for(state='attached')
    assert page.evaluate("typeof ReplayParticles === 'object'")
    assert sum('particles.js' in url for url in requests) == 1
    page.evaluate('delete recordings[0].vfx;selectMatch(0)')
    page.set_input_files('#files', {
        'name': 'broken.json', 'mimeType': 'application/json', 'buffer': b'invalid'
    })
    page.locator('#importStatus[data-state=error]').wait_for()
    assert page.evaluate("$('importBar').hidden && !$('chooseReplay').disabled")
    assert not errors, errors


if __name__ == '__main__':
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(executable_path=os.getenv('CHROMIUM'))
        for width in (1280, 390):
            tab = browser.new_page(viewport={'width': width, 'height': 850})
            check(tab)
            tab.close()
            print('Passed at', width)
        browser.close()
