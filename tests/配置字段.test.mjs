// 配置字段的来回（2026-12-08）
//
// 为什么要单独测这个：归一化会把不认识的字段**直接扔掉** —— 以前就出过
// 「设置页勾上 → 保存 → 弹回去，配置文件里也从来写不进去」的毛病。
// 这里把新加的两样都走一遍保存/读取：
//   · issue #42 的 `只收不发`（按绑定行）
//   · PR #43 的 `插话打断`（全局开关）
import test from 'node:test'
import assert from 'node:assert/strict'

const { 归一化, 该发这一行 } = await import('../lib/host.js')

const 私聊行 = { 类型: '私聊', 号码: '10001', 会话: 'session-a', 称呼: '对方' }
const 群行 = { 类型: '群', 号码: '20002', 会话: 'session-a', 称呼: '群里的人', 只收不发: true }

test('绑定行的「只收不发」存得住（不会被归一化扔掉）', () => {
  const 读回来 = 归一化({ 绑定: [私聊行, 群行] })
  assert.equal(读回来.绑定.length, 2)
  assert.equal(读回来.绑定[0].只收不发, false, '没写的行默认 false')
  assert.equal(读回来.绑定[1].只收不发, true, '写了的行要留下来')
  assert.equal(读回来.绑定[1].号码, '20002', '别的字段别被带坏')
})

test('插话打断默认关，开了存得住', () => {
  assert.equal(归一化({}).插话打断, false, '默认必须是关的（别人的行为一个字都不变）')
  assert.equal(归一化({ 插话打断: true }).插话打断, true)
  assert.equal(归一化({ 插话打断: 'true' }).插话打断, true, '前端存成字符串也认')
})

test('该发这一行的三种状态', () => {
  assert.equal(该发这一行({ 开: true }), true, '普通行：发')
  assert.equal(该发这一行({}), true, '没写字段：按发')
  assert.equal(该发这一行({ 开: true, 只收不发: true }), false, '只收不发：不发')
  assert.equal(该发这一行({ 开: false }), false, '整个静音：不发')
  assert.equal(该发这一行({ 开: false, 只收不发: true }), false)
  assert.equal(该发这一行(null), false)
})

test('两行同一个会话：一行只收不发，另一行照发', () => {
  const 行们 = 归一化({ 绑定: [私聊行, 群行] }).绑定
  const 要发 = 行们.filter(该发这一行)
  assert.equal(要发.length, 1)
  assert.equal(要发[0].类型, '私聊', '留下发的应该是私聊那条')
})
