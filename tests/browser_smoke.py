from pathlib import Path
import csv, os, threading
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from playwright.sync_api import sync_playwright

class PublicFile(SimpleHTTPRequestHandler):
    def __init__(self,*args,**kw):super().__init__(*args,directory='dist',**kw)
    def log_message(self,*args):pass

server=ThreadingHTTPServer(('127.0.0.1',0),PublicFile)
threading.Thread(target=server.serve_forever,daemon=True).start()
Path('browser-checks').mkdir(exist_ok=True)
with sync_playwright() as api:
    browser=api.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'))
    for width in [1280,390,320]:
        page=browser.new_page(viewport={'width':width,'height':860},accept_downloads=True)
        page.set_default_timeout(6000)
        errors=[]
        page.on('pageerror',lambda e:errors.append(str(e)))
        base=f'http://127.0.0.1:{server.server_port}/'
        page.goto(base+'#service=kanopy')
        page.wait_for_selector('[data-ready="yes"]')
        def fits():assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'),width
        fits()
        page.locator('.skip').focus()
        page.keyboard.press('Enter')
        assert page.evaluate('document.activeElement.id')=='q'
        assert page.input_value('#service')=='kanopy'
        page.select_option('#cost','4')
        assert page.locator('#bars a').count()==6
        assert '4 films' in page.locator('#bars a').filter(has_text='Toronto').inner_text()
        assert '2 films' in page.locator('#bars a').filter(has_text='Vancouver').inner_text()
        page.screenshot(path=f'browser-checks/{width}.png',full_page=True)
        page.locator('#bars a').first.click()
        assert page.evaluate("document.activeElement.tagName")=='ARTICLE'
        page.click('#reset')
        assert page.locator('article').count()==12
        page.fill('#q','Langley')
        assert 'Auto Repair Source' in page.inner_text('#list')
        assert 'Langley' not in page.url
        page.locator('.actions button:last-child').first.click()
        page.click('#saved')
        assert page.locator('article').count()==1
        with page.expect_download() as download:page.click('#export')
        assert len(list(csv.reader(download.value.path().open())))==2
        page.click('[data-service=ancestry]')
        assert page.locator('article').count()==4
        page.fill('#q','azzzzz')
        assert page.is_disabled('#export')
        page.click('#reset')
        page.click('#more')
        assert page.locator('article').count()==24
        page.click('[data-system=fraser-valley]')
        assert page.locator('article').count()==10
        fits()
        assert not errors,errors
        page.close()
    browser.close()
server.shutdown()
