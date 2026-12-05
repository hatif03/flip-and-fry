import { media, notifications, reddit } from '@devvit/web/server';
import type { PostApi } from './core/daily-post';

/** The only place the game touches Reddit's posting API, so the rest of it is tested without Reddit. */
type PostId = Parameters<typeof reddit.submitComment>[0]['id'];

export const postApi: PostApi = {
  async createPost({ title, postData, textFallback, flairText }) {
    const post = await reddit.submitCustomPost({ title, entry: 'default', postData, textFallback: { text: textFallback }, ...(flairText ? { flairText } : {}) });
    return { id: post.id };
  },
  async comment(postId, text) {
    const comment = await reddit.submitComment({ id: postId as PostId, text, runAs: 'APP' });
    return { id: comment.id, makeSticky: () => comment.distinguish(true) };
  },
  async badge(postId) { const next = new Date(); next.setUTCHours(24, 0, 0, 0); await notifications.requestShowGameBadge({ post: postId as `t3_${string}`, expiresAt: next }); },
  async highlight(postId) { await (await reddit.getPostById(postId as `t3_${string}`)).highlight(); },
};

import { context } from '@devvit/web/server';
import type { SocialApi } from './core/social';
import type { KitchenPostApi } from './core/kitchen-post';
import type { AvatarApi } from './core/avatar';
import type { MediaApi } from './core/media';
import type { NotifyApi } from './core/notify';

/** Comments and kitchen posts run as the player once Reddit approves the app (see noUserToken). Flair and follow are explicit too. */
export const mediaApi: MediaApi = { upload: async url => media.upload({ url, type: 'image' }) };
export const avatarApi: AvatarApi = { snoovatarUrl: username => reddit.getSnoovatarUrl(username) };
export const notifyApi: NotifyApi = {
  optIn: async () => (await notifications.optInCurrentUser()).success,
  optOut: async () => (await notifications.optOutCurrentUser()).success,
  isOptedIn: userId => notifications.isOptedIn(userId as `t2_${string}`),
  optedInUsers: () => notifications.listOptedInUsersIterator(),
  enqueue: async o => notifications.enqueue({ title: o.title, body: o.body, recipients: o.recipients.map(r => ({ userId: r.userId as `t2_${string}`, link: r.link as `t3_${string}`, data: r.data })) }),
  showBadge: async (postId, expiresAt) => (await notifications.requestShowGameBadge({ post: postId as `t3_${string}`, expiresAt })).success,
};

/**
 * Before Reddit approves the app, a user action runs as the app account, and for the app owner it fails: Reddit has no user token
 * ("refresh token not found in cache", seen on Reddit 5 Dec). Then the app does it, naming the player. Any other refusal (a ban,
 * a removed thread) stands.
 */
const noUserToken = (error: unknown): boolean => /refresh token/i.test(error instanceof Error ? error.message : String(error));

export const kitchenPostApi: KitchenPostApi = {
  async createAsUser({ title, postData, text, imageUrls }) {
    const post = await reddit.submitCustomPost({ title, entry: 'default', postData, runAs: 'USER', userGeneratedContent: { text, ...(imageUrls ? { imageUrls } : {}) }, textFallback: { text }, subredditName: context.subredditName })
      .catch(async (error: unknown) => { if (!noUserToken(error)) throw error; return reddit.submitCustomPost({ title, entry: 'default', postData, textFallback: { text }, subredditName: context.subredditName }); });
    return { id: post.id, url: post.url };
  },
};

export const socialApi: SocialApi = {
  async comment(parentId, text, player) {
    const credited = `u/${player}: ${text}`;
    try {
      const made = await reddit.submitComment({ id: parentId as PostId, text, runAs: 'USER' });
      if (made.authorName.toLowerCase() !== player.toLowerCase()) await made.edit({ text: credited }).catch(() => undefined); // posted as the app: say whose it is
      return { id: made.id };
    } catch (error) {
      if (!noUserToken(error)) throw error;
      return { id: (await reddit.submitComment({ id: parentId as PostId, text: credited, runAs: 'APP' })).id };
    }
  },
  async setFlair(username, text, background) {
    await reddit.setUserFlair({ subredditName: context.subredditName, username, text, backgroundColor: background, textColor: 'light' });
  },
  async subscribe() { await reddit.subscribeToCurrentSubreddit(); },
};
