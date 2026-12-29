"""Twenty controlled CPU encounters in one browser tab. Run beside test.py."""
from statistics import mean
from test import launch, page, sync_playwright


def stats(rows):
    gaps = [b[1] - a[1] for a, b in zip(rows, rows[1:])]
    assert gaps, 'Missing animation'
    return 1000 / mean(gaps), max(gaps)


def run(tab):
    tab.evaluate("""() => {
        window.samples = []
        const original = paint
        paint = function(...args) {
            original(...args)
            samples.push([action,performance.now()])
        }
    }""")
    passed = True
    for i in range(20):
        mode = 'Classic' if i % 2 == 0 else 'Adventure'
        tab.evaluate("""mode => {
            state = Rules.create({mode,difficulty:'Medium',seats:['human','human']})
            state.players[0].square = mode==='Classic'?83:82
            refresh()
            fig.click()
            Rules.die = () => 1
        }""", mode)
        tab.wait_for_timeout(1320 if i == 0 else 570)
        tab.evaluate("()=>{samples.length=0;document.querySelector('#roll').click()}")
        tab.wait_for_function("!busy && state.revision===1")
        assert tab.evaluate("state.players[0].square===40")
        rows = [r for r in tab.evaluate("samples") if r[0] in ('walk','strike','swallow')]
        assert {r[0] for r in rows} == {'walk','strike','swallow'}
        fps, gap = stats(rows)
        close, _ = stats([r for r in rows if r[0] != 'swallow'])
        strike, _ = stats([r for r in rows if r[0] == 'strike'])
        print(i+1, mode, f'overall {fps:.2f} close {close:.2f} strike {strike:.2f} max gap {gap:.1f} ms', flush=True)
        passed &= min(close, strike, fps) >= 25 and gap <= 100
    return passed


if __name__ == '__main__':
    with sync_playwright() as p:
        browser = launch(p)
        ok = run(page(browser))
        browser.close()
        raise SystemExit(0 if ok else 1)
