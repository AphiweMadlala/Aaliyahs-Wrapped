/* ============================================================
   STATISTICS
   Panels with a `heading` appear in the order listed here.
   Numbers live only here, so change them in one place.
   For a guessing game, `ranking` is first place to third, and
   `shown` is the order the answer buttons appear in.
   ============================================================ */
window.STATS = [
  /* Aaliyah's messages, both Instagram accounts */
  { id: "aaliyah_messages", label: "Sent by Aaliyah, both Instagram accounts", theme: "p-foot",
    value: 117389, omit: true },   /* no panel of its own; still feeds the message total below */

  /* 2. The word game */
  { id: "word_game", label: "Most used words", theme: "p-joke",
    heading: "What’s your vocabulary looking like?",
    description: "I have analysed your messages and there are 3 that have been abused throughout the year, one was a surprise. Which one do you think took the cake?",
    ranking: ["real", "twin", "love"], shown: ["love", "real", "twin"] },

  /* 3. The emoji game */
  { id: "emoji_game", label: "Most used emojis", theme: "p-laugh emoji",
    heading: "Let’s talk emojis",
    description: "So there were also 3 that stood out and I am sure you can guess them but there is a clear winner, which one do you think it is?",
    ranking: ["😭", "✌🏻", "🙏"], shown: ["🙏", "😭", "✌🏻"] },

  /* 4. The record day: messages from BOTH of you */
  { id: "busiest_day_messages", label: "Our most active day", theme: "p-busy",
    heading: "THE ONE DAY WE COULDNT STFU", value: 2893, unit: "messages.",
    description: "Our most active day was honestly impressive and quite recent.",
    date: "18 November 2026", iso: "2026-11-18" },

  /* 5. The streak */
  { id: "days_communicated", label: "Days of talking", theme: "p-total",
    heading: "Now let’s talk consistency", value: 178, unit: "days.",
    description: "178 days, yes you read it right 178 days of talking." },

  /* 6. The night owls: combined messages */
  { id: "after_10pm_percent", label: "Share of our messages after 10pm", theme: "p-night",
    heading: "Our daily nightshift", value: 37, suffix: "%",
    description: "Our bedtime was merely a suggestion, 37% of our messages were after 10pm." },

  /* 7. Message total: {n} is filled from the stat named in `from` */
  { id: "message_total", label: "Aaliyah's combined total", theme: "p-nick",
    heading: "Now the part you’ve been wondering", from: "aaliyah_messages",
    description: "You sent a combined {n} messages on both your accounts, that takes some effort" },

  /* ---- Not supplied yet, so hidden. To bring one back, give it a
     value and set omit to false. ---- */
  ...[
    ["total_messages", "Total messages exchanged"],
    ["my_messages", "Sent by Aphiwe"],
    ["total_photos_shared", "Photos and media shared"],
    ["voice_notes", "Voice notes"],
    ["total_i_love_yous", "Times we said “I love you”"],
    ["after_midnight_messages", "Messages after midnight"],
    ["busiest_month", "Busiest month"],
    ["busiest_weekday", "Busiest day of the week"],
    ["longest_conversation", "Longest conversation"],
    ["most_used_nickname", "Most used nickname"],
    ["running_joke", "The joke that kept coming back"],
    ["top_laugh", "Most common way of laughing"]
  ].map(([id, label]) => ({ id, label, token: "[" + id.toUpperCase() + "]", value: null, omit: true }))
];

/* Set to false to hide missing statistics, examples and milestones.
   Photo placeholders stay until each photo is added. */
window.SETTINGS = { showPlaceholders: true };
