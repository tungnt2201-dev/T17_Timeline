import io,contextlib
with contextlib.redirect_stdout(io.StringIO()):
    exec(open('/tmp/g/od3.py').read())
S='/tmp/g/od4'; import os; os.makedirs(S,exist_ok=True)
def sh(n): pg.wait_for_timeout(300); pg.screenshot(path=f'{S}/{n}.png')
def st(): return pg.evaluate("()=>{const D=__T17.Data;return JSON.stringify({ent:D.entities.length,notes:D.notes.length,links:D.notes.reduce((a,n)=>a+(n.entityLinks||[]).length,0),rel:(D.entityEdges||[]).length})}")
close_all(); print('start',st())
def open_note(title):
    close_all(); pg.click('#btnBrowse'); pg.wait_for_timeout(400)
    pg.locator('#browseOverlay td',has_text=title).first.dblclick(); pg.wait_for_timeout(600)
    print('opened',pg.evaluate("__T17.Editor.id"),pg.input_value('#fTitle'))
def edit_ent(name):
    close_all(); open_ent(); ent_tab('Danh sách')
    pg.evaluate("(n)=>{const r=[...document.querySelectorAll('#entityListBody tr')].find(r=>r.textContent.includes(n));[...r.querySelectorAll('button')].find(b=>b.textContent.trim()==='Sửa').click()}",name); pg.wait_for_timeout(400)
def views(tab,**kw):
    close_all(); pg.click('#btnViews'); pg.wait_for_timeout(400); vbtn(tab)
# ---- 9.1 rename
views('Quan hệ'); sh('c9_matrix_before'); close_all()
edit_ent('Penelope'); pg.fill('#enName','Queen Penelope'); sh('c9_rename_form'); pg.click('#enSave'); pg.wait_for_timeout(400); sh('c9_rename_saved')
print('pe',pg.evaluate('JSON.stringify(Object.keys(__T17.Data.entities[0]))'), pg.evaluate('Object.keys(__T17.Data).join()')[:400])
close_all()
views('Quan hệ'); sh('c9_matrix_after'); vbtn('Mindmap'); pg.select_option('#vwRoot',label=pg.evaluate("[...document.querySelector('#vwRoot').options].find(o=>o.text.includes('Queen'))?.text")); pg.wait_for_timeout(500); sh('c9_mind_queen')
close_all(); open_note('Penelope waits in Ithaca'); pg.evaluate("document.querySelector('#enkEntity').scrollIntoView()"); sh('c9_editor_e03_chips')

close_all()
def byent(n,shot):
    views('Tường thuật'); vbtn('Theo đối tượng'); pg.select_option('#vwNarr',label=n); pg.wait_for_timeout(400); sh(shot)
# ---- 9.2 E04 date
byent('Odysseus','c9_byod_before'); close_all()
open_note('Father and Son Reunite'); sh('c9_e04_open')
pg.fill('#fDate','19/01/2010'); pg.keyboard.press('Tab'); sh('c9_e04_edit'); save(); sh('c9_e04_saved')
print('E04',pg.evaluate("__T17.Data.notes.find(n=>n.title==='Father and Son Reunite').time.start"), st())
byent('Odysseus','c9_byod_after'); vbtn('Thứ tự kể'); sh('c9_narr_after'); vbtn('Bảng'); sh('c9_table_after'); close_all()
pg.evaluate("__T17.Timeline.fitAll()"); sh('c9_timeline_e04')
# ---- 9.3 TE into E03
open_note('Penelope waits in Ithaca'); pg.evaluate("document.querySelector('#enkEntity').scrollIntoView()")
link('Telemachus','Participant'); sh('c9_e03_te'); save(); print('after TE',st())
views('Quan hệ'); sh('c9_matrix_te'); vbtn('Subway'); sh('c9_subway_te')
vbtn('Mindmap'); pg.select_option('#vwRoot',label='Telemachus'); pg.wait_for_timeout(400); sh('c9_mind_te2'); close_all()
# ---- 9.4 colour OD
edit_ent('Odysseus'); sh('c9_od_edit'); color('#d9480f'); sh('c9_od_color'); pg.click('#enSave'); pg.wait_for_timeout(400); close_all()
views('Quan hệ'); sh('c9_matrix_color'); vbtn('Subway'); sh('c9_subway_color'); close_all()
pg.evaluate("__T17.Timeline.fitAll()"); sh('c9_timeline_color')

# ---- 9.5 new property
close_all(); open_ent(); ent_tab('Loại & cấp')
pg.evaluate("(n)=>{const r=[...document.querySelectorAll('#entityTypeBody tr')].find(r=>r.textContent.includes(n)&&r.textContent.includes('Không phân cấp'));[...r.querySelectorAll('button')].find(b=>b.textContent.trim()==='Sửa').click()}","Character"); pg.wait_for_timeout(400)
pg.click('#etPropAdd'); pg.wait_for_timeout(150)
pg.locator('#etProps input[type=text], #etProps input:not([type])').nth(2).fill('Costume Description'); pg.evaluate("document.querySelector('#etPropAdd').scrollIntoView({block:'center'})"); sh('c9_type_prop')
pg.click('#etSave'); pg.wait_for_timeout(400); sh('c9_type_saved')
ent_tab('Danh sách'); edit_ent('Odysseus')
pg.locator('#entityTab_list label:has-text("Costume Description") input').first.fill('Áo choàng đi biển'); sh('c9_od_costume'); pg.click('#enSave'); pg.wait_for_timeout(400); sh('c9_od_costume_saved')
print('props',pg.evaluate("JSON.stringify(__T17.Data.entities.find(e=>e.name==='Odysseus').props)"))
views('Mindmap'); pg.select_option('#vwRoot',label='Odysseus'); pg.wait_for_timeout(500); sh('c9_mind_od_costume'); close_all()
# ---- 9.6 duration
open_note('Odysseus on Ogygia'); sh('c9_e02_open')
print('E02 before',pg.evaluate("JSON.stringify(__T17.Data.notes.find(n=>n.title==='Odysseus on Ogygia').time)"))
pg.fill('#fTimeDays','2190'); pg.keyboard.press('Tab'); pg.wait_for_timeout(300); sh('c9_e02_2190'); print('end',pg.input_value('#fDateEnd'))
save(); pg.evaluate("__T17.Timeline.fitAll()"); sh('c9_timeline_2190')
open_note('Odysseus on Ogygia'); pg.fill('#fDate','10/01/2003'); pg.keyboard.press('Tab'); pg.wait_for_timeout(300); print('shift start ->',pg.input_value('#fDateEnd'),pg.input_value('#fTimeDays')); sh('c9_e02_shift')

pg.fill('#fTimeDays','2190'); pg.keyboard.press('Tab'); pg.wait_for_timeout(300); print('start 10/01/2003 + 2190d -> end',pg.input_value('#fDateEnd')); sh('c9_e02_shift2')
save(); pg.evaluate("__T17.Timeline.fitAll()"); sh('c9_timeline_shift')
print('E02 now',pg.evaluate("JSON.stringify(__T17.Data.notes.find(n=>n.title==='Odysseus on Ogygia').time)"),'E03',pg.evaluate("JSON.stringify(__T17.Data.notes.find(n=>n.title==='Penelope waits in Ithaca').time)"))
# restore E02
open_note('Odysseus on Ogygia'); pg.fill('#fDate','31/12/2002'); pg.keyboard.press('Tab'); pg.fill('#fDateEnd','29/12/2009'); pg.keyboard.press('Tab'); pg.wait_for_timeout(300); print('restored days',pg.input_value('#fTimeDays')); sh('c9_e02_restored'); save()
print('E02 restored',pg.evaluate("JSON.stringify(__T17.Data.notes.find(n=>n.title==='Odysseus on Ogygia').time)"))
open_note('Penelope waits in Ithaca')
print(pg.evaluate("[...document.querySelectorAll('#enkEntity ~ *, .ent-chip, [class*=chip]')].filter(e=>e.offsetParent&&e.textContent.includes('Telemachus')).slice(0,3).map(e=>e.tagName+'.'+e.className+':'+e.outerHTML.slice(0,200))"))

# ---- 9.7 reload
close_all(); pg.reload(); 
for _ in range(100):
    try:
        if pg.evaluate("!!(globalThis.__T17&&__T17.ready&&__T17.Instance.settled)"): break
    except Exception: pass
    pg.wait_for_timeout(100)
pg.wait_for_timeout(500); print('after reload',st()); pg.evaluate("__T17.Timeline.fitAll()"); sh('c9_reload')
print('names',pg.evaluate("__T17.Data.entities.map(e=>e.name+'/'+e.shortName+'/'+e.id.slice(0,6)).join(' | ')"))
# ---- 9.8 reverts
edit_ent('Queen Penelope'); pg.fill('#enName','Penelope'); pg.click('#enSave'); pg.wait_for_timeout(300)
edit_ent('Odysseus'); color('#2e9e4f'); pg.click('#enSave'); pg.wait_for_timeout(300); close_all()
open_note('Father and Son Reunite'); pg.fill('#fDate','18/01/2010'); pg.keyboard.press('Tab'); save()
open_note('Penelope waits in Ithaca'); pg.evaluate("document.querySelector('#enkEntity').scrollIntoView()")
pg.locator('#enkChips .en-chip',has_text='Telemachus').locator('button').click(); pg.wait_for_timeout(200); sh('c9_unlink_te'); save()
print('final',st(),pg.evaluate("JSON.stringify(__T17.Data.notes.map(n=>n.title.slice(0,6)+n.time.start+(n.time.end||'')))"))
pg.evaluate("__T17.Timeline.fitAll()"); sh('c9_final')
print('od',pg.evaluate("JSON.stringify(__T17.Data.entities.map(e=>e.name+e.color))"))
