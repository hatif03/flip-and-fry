import { weekday } from './daily-headline';

/**
 * The chef's table (plan v5, P14): once a week, on Sunday (UTC), a restaurant at tier 7 can open a banquet instead of a dinner. Five courses
 * come one at a time to the chef's table (the VIP table if there is one), each at three times the fair price, and every course is cooked
 * at the pass by the owner: the chef team does not cook during a banquet. It has its own keys and board, like lunch.
 */
export const BANQUET_TIER = 7, BANQUET_COURSES = 5, BANQUET_PRICE = 3, BANQUET_CHAIN = 5;
export const BANQUET_STARS = ['Serve all five courses', 'Finish with a rating of 4.0 or better', 'Reach a ×5 combo at the pass'] as const;
export const banquetDay = (date: string): boolean => weekday(date) === 0;
