import { beforeEach, describe, expect, it, vi } from 'vitest';

// Reddit's side of "post as me" before the app is approved, as seen on Reddit on 5 Dec.
const reddit = vi.hoisted(() => ({ submitComment: vi.fn(), submitCustomPost: vi.fn() }));
vi.mock('@devvit/web/server', () => ({ reddit, context: { subredditName: 'flip_and_fry_dev' }, media: {}, notifications: {} }));
const { kitchenPostApi, socialApi } = await import('@/server/reddit');

const noToken = new Error('2 UNKNOWN: grpc invocation failed with status 2; failed to mint edge context: failed get refresh token: user account t2_x sampled=false: refresh token not found in cache');
const comment = (authorName: string) => ({ id: 't1_new', authorName, edit: vi.fn(async () => undefined) });
beforeEach(() => { reddit.submitComment.mockReset(); reddit.submitCustomPost.mockReset(); });

describe('posting as the player before the app is approved', () => {
  it('leaves a comment the player made alone', async () => {
    const made = comment('Ho1505'); reddit.submitComment.mockResolvedValue(made);
    expect(await socialApi.comment('t1_sticky', 'Little Rooftop · 3 stars', 'ho1505')).toEqual({ id: 't1_new' }); expect(made.edit).not.toHaveBeenCalled();
  });
  it('names the player when Reddit posted it as the app account', async () => {
    const made = comment('flip-and-fry'); reddit.submitComment.mockResolvedValue(made);
    await socialApi.comment('t1_sticky', 'Little Rooftop · 3 stars', 'mr-xeroxero'); expect(made.edit).toHaveBeenCalledWith({ text: 'u/mr-xeroxero: Little Rooftop · 3 stars' });
  });
  it('posts through the app, naming the player, when Reddit has no token for the owner', async () => {
    reddit.submitComment.mockRejectedValueOnce(noToken).mockResolvedValueOnce(comment('flip-and-fry'));
    await socialApi.comment('t1_sticky', 'Little Rooftop · 3 stars', 'ho1505');
    expect(reddit.submitComment).toHaveBeenLastCalledWith({ id: 't1_sticky', text: 'u/ho1505: Little Rooftop · 3 stars', runAs: 'APP' });
    reddit.submitCustomPost.mockRejectedValueOnce(noToken).mockResolvedValueOnce({ id: 't3_k', url: 'https://reddit.com/k' });
    expect(await kitchenPostApi.createAsUser({ title: 'Little Rooftop · a kitchen on the roof', postData: { kind: 'kitchen' }, text: 'Open for a visit (run by ho1505).' })).toEqual({ id: 't3_k', url: 'https://reddit.com/k' });
    expect(reddit.submitCustomPost.mock.calls[1][0]).not.toHaveProperty('runAs');
  });
  it('never goes around any other refusal, such as a ban', async () => {
    reddit.submitComment.mockRejectedValue(new Error('USER_BANNED')); reddit.submitCustomPost.mockRejectedValue(new Error('USER_BANNED'));
    await expect(socialApi.comment('t1_sticky', 'x', 'someone')).rejects.toThrow('USER_BANNED'); expect(reddit.submitComment).toHaveBeenCalledTimes(1);
    await expect(kitchenPostApi.createAsUser({ title: 't', postData: {}, text: 'x' })).rejects.toThrow('USER_BANNED'); expect(reddit.submitCustomPost).toHaveBeenCalledTimes(1);
  });
});
