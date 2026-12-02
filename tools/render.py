"""Діаграми й скріншоти: python tools/render.py [diagrams] (потрібні playwright і Chrome)."""
import pathlib
import sys
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(__file__).resolve().parent.parent
SH = ROOT / 'docs/screenshots'
sys.stdout.reconfigure(encoding='utf-8')
errors = []
with sync_playwright() as p:
    b = p.chromium.launch(channel='chrome')
    if 'diagrams' in sys.argv:
        pg = b.new_page(viewport={'width': 1300, 'height': 900}, device_scale_factor=2)
        pg.set_content('<body style="background:#fff"><div id="o"></div><script src="https://cdnjs.cloudflare.com/ajax/libs/mermaid/10.9.1/mermaid.min.js"></script></body>')
        pg.wait_for_function('window.mermaid')
        pg.evaluate("mermaid.initialize({startOnLoad:false,theme:'neutral',flowchart:{useMaxWidth:false},sequence:{useMaxWidth:false},class:{useMaxWidth:false}})")
        for f in sorted((ROOT / 'docs/diagrams').glob('*.mmd')):
            pg.evaluate("async s=>{const r=await mermaid.render('g'+Date.now(),s);document.getElementById('o').innerHTML=r.svg}", f.read_text(encoding='utf-8'))
            pg.locator('#o svg').screenshot(path=str(f.with_suffix('.png')))
    pg = b.new_page(viewport={'width': 1280, 'height': 860})
    pg.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
    pg.on('pageerror', lambda e: errors.append(str(e)))
    pg.goto((ROOT / 'index.html').as_uri())

    def shot(n): pg.screenshot(path=str(SH / (n + '.png')), full_page=True)
    def tab(t): pg.click(f'[data-tab={t}]')
    shot('01-n5')
    pg.click('#seg-n [data-v="20"]'); shot('02-n20')
    with pg.expect_download() as dl: pg.click('#btn-csv')
    print('csv', dl.value.suggested_filename, len(pathlib.Path(dl.value.path()).read_text(encoding='utf-8').splitlines()))
    tab('all'); shot('03-all')
    pg.click('#seg-n [data-v="5"]'); tab('anim')
    for _ in range(24): pg.click('#btn-next')
    shot('04-anim-rk4')
    pg.evaluate("(()=>{const r=document.getElementById('anim-pos');r.value=r.max;r.dispatchEvent(new Event('input'))})()"); shot('05-anim-end')
    pg.select_option('#anim-method', 'heun'); pg.click('#btn-play'); pg.wait_for_timeout(1500); pg.click('#btn-play'); shot('06-anim-heun')
    tab('order'); shot('07-order')
    tab('stab'); shot('08-stability')
    tab('lotka'); shot('09-lotka')
    tab('task'); pg.click('#own summary')
    pg.fill('#in-f', 'y^2'); pg.fill('#in-exact', ''); pg.fill('#in-x1', '3'); pg.fill('#in-n', '30'); pg.click('#form .primary'); shot('10-overflow')
    pg.fill('#in-f', '2x'); pg.click('#form .primary'); print('msg', pg.inner_text('#form-msg'))
    tab('order'); print('order', pg.inner_text('#order-note'))
    m = b.new_page(viewport={'width': 375, 'height': 800}, color_scheme='dark')
    m.goto((ROOT / 'index.html').as_uri()); m.screenshot(path=str(SH / '11-mobile-dark.png'), full_page=True)
    print('overflow', m.evaluate('document.documentElement.scrollWidth'))
    b.close()
print('errors', errors)
