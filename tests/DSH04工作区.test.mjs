// DSH 0.4 里 Workspace.path 没了 —— 工作区改成「拥有一个环境」，
// 目录从 registry.environments.mainDirectory(workspace.defaultEnvironmentId) 拿。
// 但 0.3 及以前是 w.path。找本地图那段两头都得认。
// 这里直接 import 真的 归一化/工具，把「找本地图」那两个工作区形状喂进去不好做（它在 apply 闭包里），
// 所以退而求其次：验证 host.js 源码里两分支都在 —— 用源码断言代替行为断言。
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const 源 = readFileSync(new URL('../lib/host.js', import.meta.url), 'utf8')

test('找本地图：老工作区（w.path）和新工作区（defaultEnvironmentId + mainDirectory）都认', () => {
  assert.ok(/typeof w\.path === 'string'/.test(源), '得保留 w.path 分支（0.3 及以前）')
  assert.ok(/defaultEnvironmentId/.test(源) && /mainDirectory/.test(源), '得有 0.4 的新分支')
})

test('进没进：候选必须一个一个现造（issue #49 —— ctx.scope 没 inject 时读一下就抛）', () => {
  // 数组字面量形式：const 试们 = [{}, ..., { scope: ctx.scope }] —— 构造时全求值
  assert.ok(!/const 试们 = \[\{/.test(源), '不许再用数组字面量一次造全部候选')
  assert.ok(/const 造们 = \[/.test(源), '得是 thunk 列表（造们）')
})
