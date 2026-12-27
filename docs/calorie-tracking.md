# Calorie tracking

A food diary that is off until someone says they want it, because many people already use another app.

- `user_settings.calorie_tracking`: null = not asked yet, `'on'`, or `'off'`.
- **Not asked:** Today shows one card: "Would you like to use our calorie tracker, or are you using another one?"
- **Another one:** every trace of the feature is hidden, and a small banner says it can be turned on in Settings at any time.
- **Ours:** they set a daily goal; Today shows the calorie card and `/food` opens the diary.
- Settings always has the on/off switch. Turning it off hides the diary but deletes nothing.
- Body weight and food are never shown to gym buddies.
