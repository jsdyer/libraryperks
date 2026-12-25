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
        assert page.locator('article').count()==5
        page.fill('#q','azzzzz')
        assert page.is_disabled('#export')
        page.click('#reset')
        page.click('#more')
        assert page.locator('article').count()==24
        page.click('[data-system=fraser-valley]')
        assert page.locator('article').count()==12
        assert '28 listings' in page.inner_text('#count')
        fits()
        page.goto(base+'#perk=fraser-valley--bchistory')
        page.wait_for_selector('#feature h2')
        assert 'Yukon' in page.inner_text('#feature')
        assert page.input_value('#want')=='news'
        page.click('#next')
        assert 'PressReader' in page.inner_text('#feature')
        page.click('#previous')
        page.click('#feature button[data-save]')
        page.click('#seeSaved')
        assert 'BC Historical Newspapers' in page.inner_text('#list')
        page.click('#discoverMode')
        page.select_option('#where','fraser-valley')
        page.select_option('#want','garage')
        assert 'Auto Repair' in page.inner_text('#feature')
        assert page.locator('#feature a').first.get_attribute('href').endswith('/auto-repair-source')
        assert page.is_disabled('#next')
        assert 'local=1' in page.url
        page.reload()
        page.wait_for_selector('#feature h2')
        assert page.is_hidden('#seeSaved')
        assert page.input_value('#where')=='fraser-valley'
        page.click('#shuffle')
        assert 'Auto Repair' not in page.inner_text('#feature')
        for j in range(page.locator('#want option').count()):
            page.select_option('#want',index=j)
            assert 'Fraser Valley' in page.text_content('#feature')
            fits()
        page.select_option('#want','cinema')
        page.click('#compareService')
        assert page.locator('#bars a').count()==6
        page.click('#gameMode')
        assert '#quiz=1' in page.url
        for j,answer in enumerate([1,0,2,1,2]):
            page.locator('.answers button').nth(answer).press('Enter')
            assert f'{j+1} of 5 points' in page.inner_text('#feedback')
            assert page.locator('.answers button:enabled').count()==0
            assert page.locator('#feedback a').first.get_attribute('href').startswith('https://')
            fits()
            page.click('#feedback>button')
        page.locator('.answers button').first.click()
        assert '0 of 5 points' in page.inner_text('#feedback')
        page.click('#directoryMode')
        page.click('#gameMode')
        assert page.locator('.wrong').count()==1
        page.goto(base+'#perk=unknown')
        page.wait_for_selector('#feature h2')
        assert page.is_visible('#shelf')
        fits()

        assert not errors,errors
        page.close()
    browser.close()
server.shutdown()
