// DSH 0.4 兼容（2026-12-29）
//
// 事故原貌：DSH 升到 0.4.0 后插件整个不激活 ——
//   dsh: warning: 1 entry did not activate memory (dsh-qq-link): pending (waiting for service: timer)
//   官方把 timer 服务键从 `timer` 迁到了 `std:timer`（升级指南 v0.4.0-alpha.2/cordis-std-timer），
//   还写旧键的插件会一直 pending。
//
// 现在的规则：
//   · inject 里不再写 timer（写哪个键都会在另一边 pending）
//   · 运行时取定时器：std:timer（0.4+）→ timer（0.3 及以前），哪个有用哪个
//   · Workspace.path 在 0.4 没了：从 registry.environments.mainDirectory(defaultEnvironmentId) 拿主目录
import test from 'node:test'
import assert from 'node:assert/strict'

const { 取定时器 } = await import('../lib/host.js')

test('0.4：std:timer 在，就用它', () => {
  const 服务 = { interval() { return '停0.4' } }
  const ctx = { get: (k) => (k === 'std:timer' ? 服务 : (k === 'timer' ? { 旧: true } : null)) }
  const 定 = 取定时器(ctx)
  assert.ok(定 === 服务, '必须优先 std:timer')
  assert.equal(定.interval(() => {}), '停0.4')
})

test('0.3 及以前：std:timer 没有、timer 在，退回用 timer', () => {
  const 旧服务 = { interval() { return '停0.3' } }
  const ctx = { get: (k) => (k === 'timer' ? 旧服务 : null) }
  const 定 = 取定时器(ctx)
  assert.ok(定 === 旧服务, '得退回旧键')
})

test('两个都没有（或 ctx 没有 get）：返回 null，不抛', () => {
  assert.equal(取定时器({ get: () => null }), null)
  assert.equal(取定时器({}), null)
  assert.equal(取定时器(null), null)
})

test('ctx.get 读某个键会抛（没 inject 的服务在有的宿主上会这样）：吞掉，返回 null', () => {
  const ctx = { get: () => { throw new Error('cannot get property without inject') } }
  assert.equal(取定时器(ctx), null)
})

test('inject 里不许再出现 timer 硬依赖（写哪个键都会在另一边 pending）', async () => {
  const 源 = await import('node:fs').then((fs) => fs.readFileSync(new URL('../lib/host.js', import.meta.url), 'utf8'))
  const m = /export const inject = \[([^\]]*)\]/.exec(源)
  assert.ok(m, '得能找到 inject 那行')
  const 键们 = m[1].split(',').map((x) => x.trim().replace(/['"]/g, '')).filter(Boolean)
  assert.ok(!键们.includes('timer'), 'inject 里不能有 timer：' + JSON.stringify(键们))
  assert.ok(!键们.includes('std:timer'), 'inject 里也不能有 std:timer（0.3 会 pending）：' + JSON.stringify(键们))
})
