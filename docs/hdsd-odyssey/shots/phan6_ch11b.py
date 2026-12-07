import io,contextlib,json,os
with contextlib.redirect_stdout(io.StringIO()):
    exec(open('/tmp/g/od5.py').read())
S='/tmp/g/od6'
def sh(n): pg.wait_for_timeout(300); pg.screenshot(path=f'{S}/{n}.png')
def st(): return pg.evaluate("()=>{const D=__T17.Data;return JSON.stringify({ent:D.entities.length,notes:D.notes.length,links:D.notes.reduce((a,n)=>a+(n.entityLinks||[]).length,0),rel:D.relations.length})}")
def menu():
    close_all(); pg.evaluate("[...document.querySelectorAll('button')].find(b=>b.textContent.includes('Dữ liệu')&&b.offsetParent).click()"); pg.wait_for_timeout(400)
def views(tab):
    close_all(); pg.click('#btnViews'); pg.wait_for_timeout(400); vbtn(tab)
close_all(); print('s0',st())
menu(); pg.click('#btnDataCenter'); pg.wait_for_timeout(500)
with pg.expect_download() as dl: pg.locator('.modal-overlay.open button',has_text='Export Workspace').click()
d=dl.value; d.save_as('/tmp/g/od6/ws.json'); print('ws',d.suggested_filename,os.path.getsize('/tmp/g/od6/ws.json'))
try:
    w=json.load(open('/tmp/g/od6/ws.json')); print({k:(len(v) if hasattr(v,'__len__') else v) for k,v in w.items()})
except Exception as e: print('wsnotjson',e)
pg.wait_for_timeout(500); sh('c11_ws_export'); close_all()
views('Quan hệ'); sh('c11_matrix_before')
menu()
with pg.expect_file_chooser() as fc: pg.click('#btnImportXlsx')
fc.value.set_files('/tmp/g/od6/odyssey.xlsx'); pg.wait_for_timeout(1500)
pg.locator('.modal-overlay.open button',has_text='Xóa note thường và nhập lại').first.click(); pg.wait_for_timeout(1500); close_all(); print('s1',st())
views('Quan hệ'); sh('c11_matrix_after_xlsx'); close_all()
menu()
with pg.expect_file_chooser() as fc: pg.click('#btnImportJson')
fc.value.set_files('/tmp/g/od6/odyssey.json'); pg.wait_for_timeout(1000)
pg.locator('.modal-overlay.open button',has_text='Replace with valid rows').first.click(); pg.wait_for_timeout(1500); close_all(); print('s2',st())
views('Quan hệ'); sh('c11_matrix_restored'); close_all()
