import { describe, expect, it } from 'vitest';
import {
  parseDeepLink,
  resolveDeepLink,
  serializeDeepLink,
  FEEDS_APP_ID,
  PROJECTS_APP_ID,
} from './deepLink';

const APPS = ['about-me', 'projects', 'feeds', 'experience', 'contact', 'terminal'];
const PROJECTS = ['demoexam', 'serverless-url-shortener'];
const POSTS = ['feed-1', 'feed-2'];

describe('parseDeepLink', () => {
  it('parses the full project contract with a leading ?', () => {
    expect(parseDeepLink('?app=projects&project=demoexam')).toEqual({
      app: 'projects',
      project: 'demoexam',
    });
  });

  it('parses without a leading ? and keeps the post param', () => {
    expect(parseDeepLink('app=feeds&post=feed-1')).toEqual({ app: 'feeds', post: 'feed-1' });
  });

  it('treats an empty search as no deep link', () => {
    expect(parseDeepLink('')).toEqual({});
    expect(parseDeepLink('?')).toEqual({});
  });

  it('trims values and drops empty ones', () => {
    expect(parseDeepLink('?app=%20projects%20&project=&post=')).toEqual({ app: 'projects' });
  });

  it('ignores unrelated params and takes the first duplicate', () => {
    expect(parseDeepLink('?foo=bar')).toEqual({});
    expect(parseDeepLink('?app=projects&app=feeds')).toEqual({ app: 'projects' });
  });
});

describe('serializeDeepLink', () => {
  it('serializes app + project in contract order', () => {
    expect(serializeDeepLink({ app: 'projects', project: 'demoexam' })).toBe(
      'app=projects&project=demoexam',
    );
  });

  it('serializes app + post and URL-encodes values', () => {
    expect(serializeDeepLink({ app: 'feeds', post: 'a b&c' })).toBe('app=feeds&post=a+b%26c');
  });

  it('returns an empty string for no target or an empty app', () => {
    expect(serializeDeepLink(null)).toBe('');
    expect(serializeDeepLink(undefined)).toBe('');
    expect(serializeDeepLink({ app: '' })).toBe('');
  });

  it('round-trips through parse', () => {
    const target = { app: 'feeds', post: 'feed-2' };
    expect(parseDeepLink(serializeDeepLink(target))).toEqual(target);
  });
});

describe('resolveDeepLink', () => {
  const resolve = (search: string) => resolveDeepLink(parseDeepLink(search), APPS, PROJECTS, POSTS);

  it('opens a known app at its default view', () => {
    expect(resolve('?app=contact')).toEqual({ kind: 'app', app: 'contact' });
  });

  it('focuses a valid project', () => {
    expect(resolve('?app=projects&project=demoexam')).toEqual({
      kind: 'app',
      app: 'projects',
      project: 'demoexam',
    });
  });

  it('focuses a valid post', () => {
    expect(resolve('?app=feeds&post=feed-2')).toEqual({ kind: 'app', app: 'feeds', post: 'feed-2' });
  });

  it('falls back to the app default for a stale project id', () => {
    expect(resolve('?app=projects&project=gone')).toEqual({ kind: 'app', app: 'projects' });
  });

  it('falls back to the app default for a stale post id', () => {
    expect(resolve('?app=feeds&post=gone')).toEqual({ kind: 'app', app: 'feeds' });
  });

  it('drops a project on an app that has no project view, and vice versa', () => {
    expect(resolve('?app=contact&project=demoexam')).toEqual({ kind: 'app', app: 'contact' });
    expect(resolve('?app=projects&post=feed-1')).toEqual({ kind: 'app', app: 'projects' });
  });

  it('falls back to the lock-screen entry for an unknown app or no app', () => {
    expect(resolve('?app=nope&project=demoexam')).toEqual({ kind: 'lock' });
    expect(resolve('?project=demoexam')).toEqual({ kind: 'lock' });
  });

  it('exposes the app ids the contract binds project/post to', () => {
    expect(PROJECTS_APP_ID).toBe('projects');
    expect(FEEDS_APP_ID).toBe('feeds');
  });
});
