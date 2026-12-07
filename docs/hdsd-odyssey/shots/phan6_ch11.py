import io,contextlib,json,os
with contextlib.redirect_stdout(io.StringIO()):
    exec(open('/tmp/g/od5.py').read())
S='/tmp/g/od6'; os.makedirs(S,exist_ok=True)
def sh(n): pg.wait_for_timeout(300); pg.screenshot(path=f'{S}/{n}.png')
def st(): return pg.evaluate("()=>{const D=__T17.Data;return JSON.stringify({ent:D.entities.length,notes:D.notes.length,links:D.notes.reduce((a,n)=>a+(n.entityLinks||[]).length,0),edges:(D.entityEdges||[]).length,rel:D.relations.length,rules:D.rules.length,narr:JSON.stringify(D.narrative||D.narr||null).length})}")
def menu():
    close_all(); pg.evaluate("[...document.querySelectorAll('button')].find(b=>b.textContent.includes('Dữ liệu')&&b.offsetParent).click()"); pg.wait_for_timeout(400)
close_all(); print('state',st())
print('keys',pg.evaluate("Object.keys(__T17.Data).join()")[:600])
menu(); sh('c11_menu')
with pg.expect_download() as dl: pg.click('#btnExportJson')
d=dl.value; d.save_as('/tmp/g/od6/odyssey.json'); print('json',d.suggested_filename, os.path.getsize('/tmp/g/od6/odyssey.json'))
j=json.load(open('/tmp/g/od6/odyssey.json')); print({k:(len(v) if hasattr(v,'__len__') else v) for k,v in j.items()})
pg.wait_for_timeout(400); sh('c11_after_export')
close_all(); pg.click('#btnDataMenu') if False else None
menu()
with pg.expect_download() as dl: pg.click('#btnExportXlsx')
d=dl.value; d.save_as('/tmp/g/od6/odyssey.xlsx'); print('xlsx',d.suggested_filename, os.path.getsize('/tmp/g/od6/odyssey.xlsx'))
pg.wait_for_timeout(500); sh('c11_after_xlsx')
import openpyxl
wb=openpyxl.load_workbook('/tmp/g/od6/odyssey.xlsx'); print([(w.title,w.max_row,w.max_column) for w in wb])

close_all(); menu(); pg.click('#btnDataCenter'); pg.wait_for_timeout(600); sh('c11_datacenter'); close_all()
# ---- simulate loss: delete E05 and an entity
open_note('Odysseus and Penelope Reunite'); pg.evaluate("[...document.querySelectorAll('button')].find(b=>b.textContent.trim()==='Xóa'&&b.offsetParent).click()"); pg.wait_for_timeout(500)
print('dlg1',getattr(builtins,'LASTDLG',None)); close_all(); pg.evaluate("__T17.Timeline.fitAll()"); sh('c11_lost'); print('after delete',st())
menu(); sh('c11_menu2')
builtins.DLG=builtins.DLG if hasattr(builtins,'DLG') else None

def delent(n):
    close_all(); open_ent(); ent_tab('Danh sách')
    pg.evaluate("(n)=>{const r=[...document.querySelectorAll('#entityListBody tr')].find(r=>r.textContent.includes(n));[...r.querySelectorAll('button')].find(b=>b.textContent.trim()==='Delete'||b.textContent.trim()==='Xóa').click()}",n); pg.wait_for_timeout(500); close_all()
def imp(btn,shot):
    menu()
    with pg.expect_file_chooser() as fc: pg.click('#btnImportJson')
    fc.value.set_files('/tmp/g/od6/odyssey.json'); pg.wait_for_timeout(1000); sh(shot)
    pg.locator('.modal-overlay.open button',has_text=btn).first.click(); pg.wait_for_timeout(1200); close_all()
delent('Telemachus'); print('lost2',st()); sh('c11_lost2')
imp('Merge valid rows','c11_preview'); print('after merge',st()); print('NARR',pg.evaluate("JSON.stringify((__T17.Data.narrative||__T17.Data.narr),(k,v)=>typeof v==='string'&&v.length>12?v.slice(0,8):v)")[:700]); print([e['name'] for e in json.loads(pg.evaluate("JSON.stringify(__T17.Data.entities)"))])
print('notes',pg.evaluate("__T17.Data.notes.map(n=>n.title.slice(0,8)).join('|')"))
delent('Calypso'); print('lost3',st())
imp('Replace with valid rows','c11_preview2'); print('after replace',st()); print([e['name'] for e in json.loads(pg.evaluate("JSON.stringify(__T17.Data.entities)"))])
pg.evaluate("__T17.Timeline.fitAll()"); sh('c11_replaced')

menu(); sh('c11_menu3')
with pg.expect_file_chooser() as fc: pg.click('#btnImportXlsx')
fc.value.set_files('/tmp/g/od6/odyssey.xlsx'); pg.wait_for_timeout(1500); sh('c11_xl_preview')
print('btns',pg.evaluate("[...document.querySelectorAll('.modal-overlay.open button')].filter(e=>e.offsetParent).map(e=>e.textContent.trim())"))
pg.locator('.modal-overlay.open button',has_text='Xóa note thường và nhập lại').first.click(); pg.wait_for_timeout(1500); close_all(); print('after xlsx replace',st())
print('ents',pg.evaluate("__T17.Data.entities.length"),'notes',pg.evaluate("__T17.Data.notes.map(n=>n.title.slice(0,8)+':'+n.time.start+(n.time.end||'')).join('|')"))
pg.evaluate("__T17.Timeline.fitAll()"); sh('c11_xl_replaced')
open_note('Odysseus on Ogygia'); pg.evaluate("document.querySelector('#enkEntity').scrollIntoView()"); sh('c11_xl_nolinks')
imp('Replace with valid rows','c11_preview3'); print('final',st())
