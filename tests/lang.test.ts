import { test } from 'node:test';
import assert from 'node:assert/strict';
import { langFromPath, langPath, normalizeZhRedirect, swapLangPath } from '../src/lib/langPaths.ts';

test('langFromPath defaults to en and detects /zh prefix', () => {
  assert.equal(langFromPath('/'), 'en');
  assert.equal(langFromPath('/blog/palo-alto'), 'en');
  assert.equal(langFromPath('/zh'), 'zh');
  assert.equal(langFromPath('/zh/'), 'zh');
  assert.equal(langFromPath('/zh/blog/palo-alto'), 'zh');
  assert.equal(langFromPath('/zhang'), 'en');
});

test('normalizeZhRedirect normalizes uppercase /ZH preserving slug, query, hash', () => {
  assert.equal(normalizeZhRedirect('/ZH'), '/zh/');
  assert.equal(normalizeZhRedirect('/ZH/'), '/zh/');
  assert.equal(normalizeZhRedirect('/ZH/blog/my-post', '?cat=seller', '#faq'), '/zh/blog/my-post?cat=seller#faq');
  assert.equal(normalizeZhRedirect('/Zh/Blog', '?cat=buyer', ''), '/zh/Blog?cat=buyer');
  assert.equal(normalizeZhRedirect('/zh/blog'), null);
  assert.equal(normalizeZhRedirect('/blog'), null);
});

test('langPath and swapLangPath convert cleanly between EN and ZH', () => {
  assert.equal(langPath('/', 'en'), '/');
  assert.equal(langPath('/', 'zh'), '/zh/');
  assert.equal(langPath('/blog/abc', 'zh'), '/zh/blog/abc');
  assert.equal(langPath('/#videos', 'zh'), '/zh/#videos');
  assert.equal(swapLangPath('/blog/abc', 'zh', '?cat=seller', '#top'), '/zh/blog/abc?cat=seller#top');
  assert.equal(swapLangPath('/zh/blog/abc', 'en', '?cat=seller', ''), '/blog/abc?cat=seller');
  assert.equal(swapLangPath('/zh/', 'en'), '/');
  assert.equal(swapLangPath('/', 'zh'), '/zh/');
});
