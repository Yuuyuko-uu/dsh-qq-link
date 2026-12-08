// 插话打断（PR #43 / 2026-12-08）：她还在答上一轮的时候你又发了一条，要不要先把那一轮掐掉。
//
// 这里测的是 lib/host.js 里**真的那个函数**（import 进来的），不是抄一份 ——
// 抄一份的话，改坏了真代码测试照样绿。
import test from 'node:test'
import assert from 'node:assert/strict'

const { 该打断吗 } = await import('../lib/host.js')

test('开关关着（默认）：再怎么忙也不打断', () => {
  const agent = { status: 'running', cancel() {} }
  assert.equal(该打断吗(agent, { 插话打断: false }), false)
  assert.equal(该打断吗(agent, {}), false)
  assert.equal(该打断吗(agent, undefined), false)
  assert.equal(该打断吗(agent, null), false)
})

test('开着 + 那一轮在跑：打断', () => {
  for (const status of ['running', 'thinking', 'busy']) {
    const agent = { status, cancel() {} }
    assert.equal(该打断吗(agent, { 插话打断: true }), true, 'status=' + status)
  }
})

test('开着 + 那一轮已经空闲：不打断', () => {
  const agent = { status: 'idle', cancel() {} }
  assert.equal(该打断吗(agent, { 插话打断: true }), false)
})

test('开着 + 宿主没给 status：退回看 phase', () => {
  assert.equal(该打断吗({ phase: 'active', cancel() {} }, { 插话打断: true }), true)
  assert.equal(该打断吗({ phase: 'idle', cancel() {} }, { 插话打断: true }), false)
  assert.equal(该打断吗({ cancel() {} }, { 插话打断: true }), false, '两个字段都没有 → 当它不忙')
})

test('agent 上没有 cancel：打断不了，也不报错', () => {
  assert.equal(该打断吗({ status: 'running' }, { 插话打断: true }), false)
  assert.equal(该打断吗(null, { 插话打断: true }), false)
  assert.equal(该打断吗(undefined, { 插话打断: true }), false)
})
