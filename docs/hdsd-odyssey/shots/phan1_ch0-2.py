exec(open('/tmp/g/sc2.py').read())
S='/tmp/g/od'
def sh(n): pg.wait_for_timeout(300); pg.screenshot(path=f'{S}/{n}.png')
def ent_tab(name):
    pg.evaluate("(n)=>[...document.querySelectorAll('#entityField button, .modal button')].find(b=>b.textContent.trim()===n&&b.offsetParent)?.click()",name); pg.wait_for_timeout(300)
def open_ent():
    if not pg.locator('#entityOverlay.open').count(): pg.click('#btnEntities'); pg.wait_for_timeout(300)
# --- Ch0
pg.evaluate("()=>__T17.Data.replace([],[])")
sh('c0_empty')
pg.click('#btnDataMenu'); sh('c0_menu'); pg.keyboard.press('Escape'); close_all()
# --- Ch1: types
open_ent(); ent_tab('Loại & cấp'); sh('c1_types_empty')
def add_type(name,props):
    pg.fill('#etName',name)
    for i,p in enumerate(props):
        pg.click('#etPropAdd'); pg.wait_for_timeout(100)
        pg.locator('#etProps input[type=text], #etProps input:not([type])').nth(i).fill(p)
add_type('Character',['Background','Motivation']); sh('c1_char_form')
pg.click('#etSave'); sh('c1_char_saved')

def cancel_edit(): pg.evaluate("()=>{const b=[...document.querySelectorAll('#entityTab_types button')].find(b=>b.textContent.trim()==='Hủy sửa'&&b.offsetParent);b&&b.click()}"); pg.wait_for_timeout(200)
cancel_edit()
add_type('Location',['Location Description']); pg.click('#etSave'); pg.wait_for_timeout(300); cancel_edit()
add_type('Story Arc',['Arc Objective']); pg.click('#etSave'); pg.wait_for_timeout(300); cancel_edit()
pg.evaluate("document.querySelector('#etRoles').scrollIntoView()"); pg.fill('#etRoles','Participant\nLocation\nStory Arc'); sh('c1_roles'); pg.click('#etRolesSave'); sh('c1_roles_saved')
pg.evaluate("document.querySelector('#entityTypeBody').scrollIntoView()"); sh('c1_types_done')
ent_tab('Danh sách'); pg.select_option('#enType',label='Character'); pg.wait_for_timeout(300); sh('c1_obj_form')
print(pg.evaluate("[...document.querySelectorAll('#entityTab_list label, #entityTab_list .lbl, #entityTab_list [class*=lab]')].filter(e=>e.offsetParent).map(e=>e.textContent.trim().slice(0,30))"))
def prop(label,val): pg.locator(f'#entityTab_list label:has-text("{label}") input').first.fill(val)
def color(hexv):
    pg.evaluate("(h)=>{const l=[...document.querySelectorAll('#entityTab_list label')].find(l=>l.textContent.includes('Màu riêng'));const i=l.querySelector('input[type=color]');i.value=h;i.dispatchEvent(new Event('input',{bubbles:true}));i.dispatchEvent(new Event('change',{bubbles:true}));const c=l.querySelector('input[type=checkbox]')||l.parentElement.querySelector('input[type=checkbox]');if(c&&!c.checked)c.click()}",hexv)
def mk(typ,name,short,ps,hexv):
    pg.select_option('#enType',label=typ); pg.wait_for_timeout(200)
    pg.fill('#enName',name); pg.fill('#enShort',short)
    for k,v in ps.items(): prop(k,v)
    color(hexv)
mk('Character','Odysseus','OD',{'Background':'Vua xứ Ithaca, tham gia chiến tranh thành Troy.','Motivation':'Trở về quê hương, đoàn tụ với vợ và con trai.'},'#2e9e4f')
pg.fill('#enNote','Thông minh, kiên trì, đôi khi quá tự tin.'); sh('c1_od_filled')
pg.click('#enSave'); sh('c1_od_saved')
mk('Location','Troy','TR',{'Location Description':'Thành phố nơi diễn ra cuộc chiến kéo dài mười năm.'},'#b5532f'); pg.fill('#enNote','Điểm khởi đầu hành trình trở về.'); sh('c1_troy_filled'); pg.click('#enSave'); pg.wait_for_timeout(300)
mk('Story Arc','The Journey Home','AR',{'Arc Objective':'Trở về quê hương và đoàn tụ gia đình.'},'#2f6fb5'); pg.fill('#enNote','Tuyến truyện trung tâm.'); pg.click('#enSave'); sh('c1_list3')
sh('c1_list3')
close_all()
# --- Ch2: fields
pg.click('#btnFields'); pg.wait_for_timeout(300); sh('c2_fields_empty')
def addf(label,typ,opts=None,card=False):
    pg.fill('#ffLabel',label); pg.select_option('#ffType',label=typ); pg.wait_for_timeout(150)
    if opts: pg.fill('#ffOptions',opts)
    if card and not pg.is_checked('#ffCard'): pg.check('#ffCard')
    pg.click('#ffSave'); pg.wait_for_timeout(250)
pg.fill('#ffLabel','Writing Status'); pg.select_option('#ffType',label='Danh sách chọn'); pg.fill('#ffOptions','Idea\nOutline\nDraft\nRevised\nFinal'); sh('c2_field_status')
pg.click('#ffSave'); pg.wait_for_timeout(250)
addf('Dramatic Tension','Số',card=True)
addf('Scene Type','Danh sách chọn','Present\nFlashback\nFlashforward'); sh('c2_fields_done')
close_all()
# --- E01
new(); pg.fill('#fTitle','The Fall of Troy'); pg.fill('#fContent','Thành Troy thất thủ. Odysseus chuẩn bị trở về Ithaca sau nhiều năm chiến tranh.')
pg.fill('#fDate','01/01/2000'); pg.keyboard.press('Tab'); sh('c2_e01_basic')
pg.evaluate("document.querySelector('#customFields').scrollIntoView()"); 
print(pg.evaluate("[...document.querySelectorAll('#customFields input,#customFields select')].map(e=>e.tagName[0]+':'+(e.dataset.f||e.id||e.name||'')+':'+(e.closest('label,div')?.textContent||'').trim().slice(0,22))"))
pg.locator('#customFields select').nth(0).select_option(label='Outline')
pg.locator('#customFields input').first.fill('9')
pg.locator('#customFields select').nth(1).select_option(label='Flashback'); sh('c2_e01_fields')
def link(ent,role):
    pg.select_option('#enkEntity',label=pg.evaluate("(n)=>[...document.querySelector('#enkEntity').options].find(o=>o.text.includes(n))?.text",ent)); pg.fill('#enkRole',role); pg.click('#enkAdd'); pg.wait_for_timeout(200)
pg.evaluate("document.querySelector('#enkEntity').scrollIntoView()")
link('Odysseus','Participant'); link('Troy','Location'); link('The Journey Home','Story Arc'); sh('c2_e01_links')
pg.click('#btnSave'); pg.wait_for_timeout(300)
pg.evaluate("__T17.Timeline.fitAll()"); sh('c2_timeline')
sh('c2_table')
pg.evaluate("[...document.querySelectorAll('button')].find(b=>b.textContent.trim()==='Quan hệ'&&b.offsetParent&&b.closest('.modal,#viewsField'))?.click()"); sh('c2_matrix')
pg.evaluate("document.querySelector('#viewsClose').click()"); pg.wait_for_timeout(200)
pg.click('#btnDataMenu'); pg.wait_for_timeout(200)
print(pg.evaluate("[...document.querySelectorAll('#dataMenu button,.dropdown.open button, .menu.open button')].filter(b=>b.offsetParent).map(b=>b.textContent.trim().slice(0,40))"))
