import io,contextlib
with contextlib.redirect_stdout(io.StringIO()):
    exec(open('/tmp/g/od1.py').read())
close_all()
S='/tmp/g/od2'
def sh(n): pg.wait_for_timeout(300); pg.screenshot(path=f'{S}/{n}.png')
def ev(title,content,start,kind=None,end=None,st='Draft',tn='5',sc='Present',links=(),pre=None):
    new(); pg.fill('#fTitle',title); pg.fill('#fContent',content); pg.fill('#fDate',start); pg.keyboard.press('Tab')
    if kind: pg.select_option('#fTimeKind',label=kind); pg.wait_for_timeout(150)
    if end: pg.fill('#fDateEnd',end); pg.keyboard.press('Tab'); pg.wait_for_timeout(150)
    if pre: sh(pre+'_dates')
    pg.evaluate("document.querySelector('#customFields').scrollIntoView()")
    pg.locator('#customFields select').nth(0).select_option(label=st); pg.locator('#customFields input').first.fill(tn); pg.locator('#customFields select').nth(1).select_option(label=sc)
    if pre: sh(pre+'_fields')
    pg.evaluate("document.querySelector('#enkEntity').scrollIntoView()")
    for e,r in links: link(e,r)
    if pre: sh(pre+'_links')
    pg.click('#btnSave'); pg.wait_for_timeout(350)
def obj(typ,name,short,ps,hexv,note,pre):
    open_ent(); ent_tab('Danh sách'); mk(typ,name,short,ps,hexv); 
    if note: pg.fill('#enNote',note)
    sh(pre); pg.click('#enSave'); pg.wait_for_timeout(300); close_all()
# ---- Ch3
obj('Character','Calypso','CA',{'Motivation':'Giữ Odysseus ở lại Ogygia.'},'#8e44ad','','c3_ca')
obj('Location','Ogygia','OG',{'Location Description':'Hòn đảo của Calypso.'},'#b5532f','','c3_og')
ev('Odysseus on Ogygia','Odysseus sống trên đảo và mong trở về nhà.','31/12/2002','Khoảng thời gian','29/12/2009','Draft','6','Present',[('Odysseus','Participant'),('Calypso','Participant'),('Ogygia','Location'),('The Journey Home','Story Arc')],'c3_e02')
pg.evaluate("__T17.Timeline.fitAll()"); sh('c3_timeline')

# ch3 extra: Số ngày
pg.evaluate("document.querySelector('#fTimeDays').scrollIntoView({block:'center'})"); pg.fill('#fTimeDays','2190'); pg.keyboard.press('Tab'); sh('c3_days_2190'); print('end after 2190:',pg.input_value('#fDateEnd'))
pg.fill('#fDateEnd','29/12/2009'); pg.keyboard.press('Tab'); print('days restored:',pg.input_value('#fTimeDays'))
close_all()
# ---- Ch4
obj('Character','Penelope','PE',{'Background':'Vợ của Odysseus.','Motivation':'Bảo vệ gia đình và chờ chồng trở về.'},'#d6336c','','c4_pe')
obj('Location','Ithaca','IT',{'Location Description':'Quê hương của Odysseus và Penelope.'},'#b5532f','','c4_it')
ev('Penelope waits in Ithaca','Penelope chờ chồng ở Ithaca suốt nhiều năm.','01/01/2000','Khoảng thời gian','20/01/2010','Outline','5','Present',[('Penelope','Participant'),('Ithaca','Location'),('The Journey Home','Story Arc')],'c4_e03')
pg.evaluate("__T17.Timeline.fitAll()"); sh('c4_timeline')
print('days E03:',pg.evaluate("document.querySelector('#fTimeDays').value"))
pg.select_option('#densitySel','micro'); pg.evaluate("__T17.Timeline.fitAll()"); sh('c4_density'); pg.select_option('#densitySel','normal'); pg.evaluate("__T17.Timeline.fitAll()")
# ---- Ch5
obj('Character','Telemachus','TE',{'Background':'Con trai Odysseus và Penelope.','Motivation':'Tìm lại cha và bảo vệ gia đình.'},'#3b82c4','','c5_te')
ev('Father and Son Reunite','Odysseus và Telemachus gặp lại nhau ở Ithaca.','18/01/2010',None,None,'Draft','8','Present',[('Odysseus','Participant'),('Telemachus','Participant'),('Ithaca','Location'),('The Journey Home','Story Arc')],'c5_e04')
ev('Odysseus and Penelope Reunite','Odysseus và Penelope đoàn tụ.','20/01/2010',None,None,'Draft','10','Present',[('Odysseus','Participant'),('Penelope','Participant'),('Ithaca','Location'),('The Journey Home','Story Arc')],'c5_e05')
pg.evaluate("__T17.Timeline.fitAll()"); sh('c5_fit')
pg.evaluate("__T17.Timeline.fitAll()")
pg.fill('#timelineSearch','Reunite'); pg.wait_for_timeout(500); sh('c5_search'); pg.fill('#timelineSearch','')

sid=pg.evaluate("[...document.querySelectorAll('select')].find(s=>s.options[0]&&s.options[0].text==='Đối tượng: tất cả').id"); print('sel',sid)
for nm,fn in (('Penelope','pe'),('Odysseus','od')):
    pg.select_option('#'+sid,value=pg.evaluate("(n)=>__T17.Data.entities.find(e=>e.name===n).id",nm)); pg.evaluate("__T17.Timeline.fitAll()"); sh('c5_filter_'+fn)
    print(fn,pg.evaluate("document.querySelector('.statusbar, #stats, footer')?.innerText||document.body.innerText.match(/\\d+ notes[^\\n]*/)?.[0]"))
pg.select_option('#'+sid,value='')
pg.click('#btnViews'); pg.wait_for_timeout(400); sh('c5_table')
pg.evaluate("()=>{const bs=[...document.querySelectorAll('button')].filter(b=>b.textContent.trim()==='Quan hệ'&&b.offsetParent);bs[bs.length-1].click()}"); sh('c5_matrix')
pg.evaluate("document.querySelector('#viewsClose').click()")
print(len(pg.evaluate("__T17.Data.notes")), len(pg.evaluate("__T17.Data.entities")), sum(len(n.get('entityLinks') or []) for n in pg.evaluate("__T17.Data.notes")))
