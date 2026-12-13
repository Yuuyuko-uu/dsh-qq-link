// issue #46：勾了「只收不发」的那一行，转进去的提示要整段换掉 ——
// 不能还教它写 [QQ] 块（块会发到别的聊天，等于回错人）；
// 而且要写明「没有非说不可的话就不用回」，别为了回而回。
import test from 'node:test'
import assert from 'node:assert/strict'

const { 转进来时的提示 } = await import('../lib/host.js')

const 群行 = { 类型: '群', 号码: '12345', 会话: 'session-X', 门槛: true }

test('普通行 + 只发标记内：给块提示，不给只收不发那套', () => {
  const 文 = 转进来时的提示({ 只发标记内: true }, { ...群行, 只收不发: false }, '【QQ群 12345】她：在吗')
  assert.ok(文.includes('[QQ]'), '应该有块提示')
  assert.ok(!文.includes('只收不发'), '不该出现只收不发提示')
})

test('勾了只收不发：块提示整段换掉，并写明不用回', () => {
  const 文 = 转进来时的提示({ 只发标记内: true }, { ...群行, 只收不发: true }, '【QQ群 12345】她：在吗')
  assert.ok(!文.includes('中间那段发到 QQ'), '块提示必须整段换掉（教它写块就是回错人）')
  assert.ok(文.includes('不要写'), '要明说不要写块')
  assert.ok(文.includes('不用回'), '要写明「没有非说不可的话就不用回」')
  assert.ok(文.includes('send_private_msg'), '要告诉它想回就用接口自己发')
})

test('只收不发 + 没开只发标记内：也没有块提示', () => {
  const 文 = 转进来时的提示({ 只发标记内: false }, { ...群行, 只收不发: true }, '原话')
  assert.ok(!文.includes('[QQ]…[/QQ] 中间那段'))
  assert.ok(文.includes('不用回'))
})

test('门槛提示只给「群里 + 开了门槛」的行', () => {
  const 有 = 转进来时的提示({}, { ...群行, 门槛: true }, '原话')
  const 没 = 转进来时的提示({}, { ...群行, 门槛: false }, '原话')
  const 私聊 = 转进来时的提示({}, { 类型: '私聊', 号码: '1', 门槛: true }, '原话')
  assert.ok(有.includes('qq_reply_gate'))
  assert.ok(!没.includes('qq_reply_gate'))
  assert.ok(!私聊.includes('qq_reply_gate'), '私聊不该有群门槛提示')
})

test('运行时勾掉/勾上只收不发：下一轮就是新提示（不是缓存的）', () => {
  const 行 = { ...群行, 只收不发: true }
  const 配置 = { 只发标记内: true }
  assert.ok(转进来时的提示(配置, 行, '原话').includes('不要写'))
  行.只收不发 = false
  const 后 = 转进来时的提示(配置, 行, '原话')
  assert.ok(!后.includes('不要写'), '勾掉之后应该回到块提示')
  assert.ok(后.includes('中间那段发到 QQ'))
})

test('原话原样打头，提示接在后面', () => {
  const 文 = 转进来时的提示({}, {}, '【QQ私聊】她：晚安')
  assert.ok(文.startsWith('【QQ私聊】她：晚安'))
})
