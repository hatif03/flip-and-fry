import { ChefHat, Hammer, Star, Sun, Shapes, type LucideIcon } from 'lucide-react';

/**
 * How to play, for the Reddit game, in one place. The dialog renders it; the README's "How to play" is kept in step by hand.
 * Short lines, one idea each. Every symbol named here means one thing everywhere in the game.
 */
export type HelpSection = { id: string; title: string; Icon: LucideIcon; lines: string[] };

export const ONE_LINE = 'Run the pass of a rooftop restaurant: cook the orders, earn up to three stars, come back for tomorrow’s headline.';

export const HELP: HelpSection[] = [
  { id: 'day', title: 'Your day', Icon: Sun, lines: [
    'Every day has a headline that changes the night: rain, a critic, payday and more.',
    'Set up your restaurant, then tap Open to run one short service: Lunch (1 minute) or Dinner (2½ minutes).',
    'You can play again. Only your best result of the day counts.',
  ] },
  { id: 'night', title: 'The night: five jobs at the pass', Icon: ChefHat, lines: [
    'Seat: a party waits at the door. Tap a table. A ✦ table has decor nearby and tips more.',
    'Order: take their order.',
    'Cook: tap Cook. Tap Flip, Stir or Toss when the marker is in the box, then Plate it in the green.',
    'Serve: carry the dish out.',
    'Clear: wipe the table so the next party can sit.',
    'Your team does any job you leave, a few seconds later. Quick moves build your ⚡ Combo, which raises tips.',
    'Rush moves an order to the front. Free meal keeps a guest who is about to walk out (two a night).',
  ] },
  { id: 'stars', title: 'Three stars a night', Icon: Star, lines: [
    '★ 1: tonight’s goal, shown at the top of the screen.',
    '★ 2: two of the three daily challenges (dinner).',
    '★ 3: a better night than your last one.',
    'Lunch has its own three: serve 5 in profit, a rating of 4.0, a ×4 combo.',
    'A star a day grows your 🔥 streak. Every 7 days you earn a freeze that covers one missed day.',
  ] },
  { id: 'between', title: 'Between nights', Icon: Hammer, lines: [
    'Build: tables, decor and kitchen equipment. New equipment opens new dishes. Decor comes in sets of four (Garden, then Lantern, Retro and Seaside as your restaurant grows): a complete set adds 10 atmosphere.',
    'At tier 6, a staircase ($900) opens a second floor: a 10 by 10 room above your terrace. The F1 / F2 button switches floors, and Build works on both. Guests and servers climb the stairs, so a table upstairs is a longer walk.',
    'At tier 7, the chef\u2019s table: on Sundays you can open a banquet instead of a dinner. Five courses come one at a time to your VIP table at three times the fair price, and you cook every one at the pass. Serve all five for a star.',
    'From tier 4, a takeaway window: a passer-by orders every 24 seconds of service. Cook it as usual, then tap Box it at the pass, or the team boxes it after five seconds.',
    'From tier 4, a drinks bar: two seated guests in five ask for a drink ($6, no cooking). Tap Pour at the pass, or hire a bartender to pour it after three seconds.',
    'Menu: switch dishes on and set prices. Far above the fair price, guests walk away. Its recipe book counts your perfect plates: a dish you master becomes a signature that tips more.',
    'Team: hire and train chefs and servers. Past level 3 they also grow from the nights they work, and pick a trait at levels 4, 7 and 10.',
    'Garden: grow ingredients on real timers. Dishes made from them cost nothing and tip more.',
    'Goals: your restaurant’s tier and what the next one needs, what to aim for next, today’s round of three small jobs (a weekly crate for five full rounds), challenges and milestones.',
    'Your restaurant grows from a rooftop stall to a Legend in seven tiers. Each needs a level, stars from your nights and cash, and takes a builder a few hours. A bigger restaurant has more staff and busier nights, and its goals grow with it.',
    'Test Kitchen: cook by hand while the doors are shut. Each star there is a skill point for your own hands at the pass (Team → Your hands).',
    'Its daily shift is a neighbor’s catering gig: reach its target once a day for cash, XP and produce. The kitchen also has today’s headline.',
    'Each week has a festival dish: serve 15 of it for XP and a badge. Every party tier the block reaches raises the block level, which makes the party gifts bigger.',
    'Seasons last four weeks: every star from your nights and every full daily round moves you along a 30-step track toward titles and a trophy.',
    'Your trophy shelf on the back wall shows finished seasons, good night awards, signature dishes and festival weeks. Finished regulars hang their portraits on the left wall.',
    'Tap your cash for the books: the week’s takings and every night’s receipt.',
    'Wages and rent are paid at closing. Night after night at a loss, the bank takes a few pieces into storage. It never takes the restaurant.',
  ] },
  { id: 'symbols', title: 'What the symbols mean', Icon: Shapes, lines: [
    '★ Stars: the night’s score, up to three.',
    '👍 Reputation, out of 5: how often guests come.',
    '🔥 Streak: days in a row with at least one star.',
    '⚡ Combo: quick moves in a row. It raises tips.',
    '👑 VIP: an important guest. Some challenges count them. At Fine dining, ♛ marks a VIP table where they tip and wait more.',
    '✦ Cosy table: decor within two tiles. It tips more.',
    'The bar over a guest is their patience: teal is fine, gold is getting impatient, red is about to leave.',
  ] },
];
