// 卡死兜底（issue #47）：一轮卡在 ask_user_question 时永不结束，QQ 通道看起来「不回消息」。
//
// 这里测的是 lib/host.js 里**真的那个判据函数**（import 进来的），不是抄一份。
import test from 'node:test'
import assert from 'node:assert/strict'

const { 该掐了没 } = await import('../lib/host.js')

const 分钟 = (n) => n * 60000

test('安静超过阈值 → 判死', () => {
  const 现在 = 1000 * 分钟(100)
  const r = 该掐了没(现在 - 分钟(10), null, 现在, 分钟(6))
  assert.equal(r.掐, true)
  assert.equal(r.安静, 分钟(10))
})

test('开跑很久但一直在动 → 不判死（长任务不能误杀）', () => {
  const 现在 = 1000 * 分钟(100)
  const 起跑 = 现在 - 分钟(30)
  const 最近动 = 现在 - 分钟(1)
  assert.equal(该掐了没(起跑, 最近动, 现在, 分钟(6)).掐, false)
})

test('一直有动静的长任务：最后动比起跑晚，按最后动算安静', () => {
  const 现在 = 1000 * 分钟(100)
  const 起跑 = 现在 - 分钟(30)
  const 最近动 = 现在 - 分钟(7)
  assert.equal(该掐了没(起跑, 最近动, 现在, 分钟(6)).掐, true)
  assert.equal(该掐了没(起跑, 最近动, 现在, 分钟(8)).掐, false)
})

test('边界：正好等于阈值不算（要「超过」）', () => {
  const 现在 = 1000 * 分钟(100)
  assert.equal(该掐了没(现在 - 分钟(6), null, 现在, 分钟(6)).掐, false)
  assert.equal(该掐了没(现在 - 分钟(6) - 1, null, 现在, 分钟(6)).掐, true)
})

test('阈值 <= 0 或不是数 → 关掉，永远不判死', () => {
  const 现在 = 1000 * 分钟(100)
  assert.equal(该掐了没(现在 - 分钟(999), null, 现在, 0).掐, false)
  assert.equal(该掐了没(现在 - 分钟(999), null, 现在, -5).掐, false)
  assert.equal(该掐了没(现在 - 分钟(999), null, 现在, Number.NaN).掐, false)
})

test('时钟乱跳（现在比起跑还早）→ 不判死', () => {
  const 现在 = 1000 * 分钟(100)
  assert.equal(该掐了没(现在 + 分钟(5), null, 现在, 分钟(6)).掐, false)
})

test('坏数据也不炸', () => {
  assert.doesNotThrow(() => 该掐了没(undefined, undefined, Date.now(), 分钟(6)))
  assert.equal(该掐了没('x', {}, Date.now(), 分钟(6)).掐, false)
  assert.equal(该掐了没(null, null, null, 分钟(6)).掐, false)
})
