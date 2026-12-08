// 合并转发的展开（2026-12-08，issue #45）
//
// 事故原貌（用户报的）：
//   ① 一条 39 条的合并转发，进上下文只有 12 条 —— lib/host.js 里写死 `节点们.slice(0, 12)`，
//      跟行预算无关，把行数调到 600 也还是 12 条。
//   ② 回合没结束时，同一条转发每 2 秒重拉一遍 get_forward_msg —— 缓存只在「取不到」那两条
//      路里写过，**成功那次什么都没记**。
//
// 现在的规则：
//   ① 按行预算把所有节点都走一遍，砍了就在末尾明写「共 N 条，已显示 M 条」
//   ② 成功也缓存（记节点，不记文字 —— 文字是按当时预算截断的，下次预算变大就不对了）
import test from 'node:test'
import assert from 'node:assert/strict'

const { 转发行们 } = await import('../lib/host.js')

/** 造一条合并转发：n 个节点，每个节点一句话 */
function 造转发(id, n) {
  const messages = []
  for (let i = 1; i <= n; i++) {
    messages.push({ sender: { nickname: '甲' }, message: [{ type: 'text', data: { text: '第' + i + '句' } }] })
  }
  return { data: { id } }
}

/** 假的拉取器：记几遍、返回指定内容 */
function 假拉(内容) {
  const 记 = { 次数: 0 }
  记.拉 = async () => { 记.次数 += 1; return { messages: 内容 } }
  return 记
}

test('39 条的转发：预算够就把 39 条全展开（不再是 12 条）', async () => {
  const 节点们 = []
  for (let i = 1; i <= 39; i++) 节点们.push({ sender: { nickname: '甲' }, message: [{ type: 'text', data: { text: '第' + i + '句' } }] })
  const 器 = 假拉(节点们)
  const 行们 = await 转发行们(造转发('f-39', 39), 器.拉, [], 0, { 行: 200 })
  assert.match(行们[0], /共 39 条/, '第一行要写总条数：' + 行们[0])
  assert.ok(行们.some((x) => x.includes('第39句')), '第 39 条必须也在：' + JSON.stringify(行们.slice(-3)))
  assert.ok(!行们.some((x) => x.includes('已显示')), '预算够就不该出现「已显示」')
  assert.equal(器.次数, 1, '只该拉一次')
})

test('预算不够：末尾明写「共 N 条，已显示 M 条」', async () => {
  const 节点们 = []
  for (let i = 1; i <= 30; i++) 节点们.push({ sender: { nickname: '甲' }, message: [{ type: 'text', data: { text: '第' + i + '句' } }] })
  const 器 = 假拉(节点们)
  const 行们 = await 转发行们(造转发('f-30', 30), 器.拉, [], 0, { 行: 8 })
  const 末 = 行们[行们.length - 1]
  assert.match(末, /共 30 条，已显示 8 条/, '末尾要写清砍了多少：' + 末)
  assert.ok(行们.length <= 10, '预算 8 行，不该冒出十条以上：' + 行们.length)
})

test('同一条转发第二次展开：直接用缓存，不再拉 get_forward_msg', async () => {
  const 节点们 = [{ sender: { nickname: '乙' }, message: [{ type: 'text', data: { text: '缓存测试' } }] }]
  const 器 = 假拉(节点们)
  const 第一次 = await 转发行们(造转发('f-cache', 1), 器.拉, [], 0, { 行: 20 })
  const 第二次 = await 转发行们(造转发('f-cache', 1), 器.拉, [], 0, { 行: 20 })
  assert.equal(器.次数, 1, '第二次不该再打 NapCat（成功也要缓存）')
  assert.deepEqual(第二次, 第一次.map((x) => (x.startsWith('  ') ? x : '  ' + x)), '两次展开结果要一致')
  assert.ok(第二次.some((x) => x.includes('缓存测试')))
})

test('取不到的时候照旧缓存，不每 2 秒重试', async () => {
  const 器 = { 次数: 0, 拉: async () => { 器.次数 += 1; throw new Error('NapCat 报错') } }
  const 一 = await 转发行们(造转发('f-bad', 1), 器.拉, [], 0, { 行: 20 })
  const 二 = await 转发行们(造转发('f-bad', 1), 器.拉, [], 0, { 行: 20 })
  assert.equal(器.次数, 1, '取不到也要记住，别反复拉')
  assert.ok(一[0].includes('取不到') && 二[0].includes('取不到'), JSON.stringify([一, 二]))
})
