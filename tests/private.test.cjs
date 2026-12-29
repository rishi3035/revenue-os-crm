const test = require('node:test')
const assert = require('node:assert/strict')
const { createService } = require('../server/private.cjs')
const { salesStages, callbackMonth } = require('../src/stages.js')

test('callback stage order and end of month dates', () => {
  for (const hmw of [false, true]) {
    const { labels, order } = salesStages(hmw)
    assert.deepEqual(order.slice(0, 3), [7, 13, 0])
    assert.equal(labels[13], 'Follow up later')
    assert.ok(order.every(i => labels[i]))
  }
  const jan = new Date(2028, 0, 31, 16, 32)
  assert.deepEqual(callbackMonth(1, jan), new Date(2028, 1, 29, 16, 32))
  assert.deepEqual(callbackMonth(2, jan), new Date(2028, 2, 31, 16, 32))
  assert.deepEqual(callbackMonth(3, jan), new Date(2028, 3, 30, 16, 32))
})

test('approval, authorization, team scope, callbacks and session revocation', async t => {
  const origin = 'https://example.org'
  const inbox = new Map()
  const admin = 'admin@example.org'
  const server = createService({ origin, admin, filename: ':memory:',
    mail: async (to, subject, body) => inbox.set(to, body) })
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve))
  t.after(() => server.close())
  const url = 'http://127.0.0.1:' + server.address().port + '/api/'
  async function post(action, data = {}, cookie = '', status = 200) {
    const r = await fetch(url + action, { method:'POST',
      headers:{origin, cookie, 'Content-Type':'application/json'}, body:JSON.stringify(data) })
    const body = await r.json()
    assert.equal(r.status, status, action + ' ' + JSON.stringify(body))
    return action === 'verify' && r.ok ? r.headers.get('set-cookie').split(';')[0] : body
  }
  const link = email => ({ token: inbox.get(email).split('#')[1].slice(0,64) })
  await post('login', {email:admin})
  const root = await post('verify',link(admin))
  await post('verify',link(admin),'',401)
  const employee = {email:'rep@example.org',name:'Rep',role:'Admin'}
  await post('request',employee)
  await post('login',employee)
  assert.equal(inbox.has(employee.email),false)
  const request = (await post('users',{},root)).find(u => u.state === 'pending')
  assert.equal(request.role,null)
  await post('approve',{...request,role:'Employee',team:'East'},root)
  const rep = await post('verify',link(employee.email))
  async function add(name,role,team) {
    const email = name + '@example.org'
    await post('create',{email,name,role,team},root)
    return post('verify',link(email))
  }
  const lead = await add('east','Team lead','East')
  const other = await add('west','Team lead','West')
  const exec = await add('chief','Executive')
  for (const cookie of [rep,lead,exec]) {
    for (const action of ['users','suspend','create','approve','delete','invite','email','restore'])
      await post(action,{id:request.id},cookie,403)
  }
  const product = 'CampusOS'
  const deal = { product, owner:request.id, name:'College', phone:'+91 1234567890',stage:13,note:'After exams' }
  await post('save',deal,rep,400)
  await post('save',{...deal,due:1},rep,400)
  await post('save',{...deal,due:Date.now()+86400000},rep)
  const board = async cookie => (await post('board',{product},cookie)).deals
  assert.equal((await board(other)).length,0)
  assert.equal((await board(exec)).length,1)
  const [saved] = await board(lead)
  assert.equal(saved.note,deal.note)
  assert.equal((await post('board',{product:'HMW'},rep)).deals.length,0)
  await post('save',{...saved,owner:(await post('board',{product},other)).me.id},other,403)
  await post('save',{...saved,stage:7},lead)
  assert.equal((await board(rep))[0].due,null)
  await post('save',saved,rep,409)
  const id = request.id
  await post('delete',{id},root,409)
  await post('email',{id,message:'Hello'},root)
  assert.equal(inbox.get(employee.email),'Hello')
  await post('invite',{id},root)
  await post('suspend',{id},root)
  await post('board',{product},rep,401)
  await post('restore',{id},root)
  await post('verify',link(employee.email),'',401)
  await post('board',{product},rep,401)
  const manager = await post('board',{product},exec)
  await post('save',{...manager.deals[0],owner:manager.me.id},exec)
  await post('delete',{id},root)
  assert.ok(!(await post('users',{},root)).some(u => u.id === id))
  await post('logout',{},root)
  await post('users',{},root,401)
})
