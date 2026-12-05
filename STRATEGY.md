# Strategy

## The joke
A WhatsApp chat with "Mom", nine short bubbles, one escalating mix-up:

1. Mom: "honey, I just got a new phone"
2. Me: "nice! how is it?"
3. Mom: "i don't know, i texted you from your dad's phone"
4. Me: "mom... this IS your number"
5. Mom: "no it isn't"
6. Me: "yes it is. it says Mom at the top"
7. Mom: "then who have i been texting all week"
8. Me: "..."
9. Mom: "he seems nice"

Setup and punchline are both visible on first look, no explaining needed.
The humour is situational (the wrong number / the stranger all week), not a
caption laid on top — which is what the judge brief rewards first after
genuineness.

## Beating the judge brief
- **Genuine phone screen first:** full-bleed 540x960 screenshot, status bar
  (9:41, signal, 5G, battery), WhatsApp teal header with back chevron,
  avatar, "online", video/call icons, "TODAY" date chip, per-bubble
  timestamps and blue double ticks, message input bar with mic button and
  iPhone home indicator. Nothing looks composed or captioned.
- **Laugh fastest:** the twist ("then who have i been texting all week" /
  "he seems nice") sits in the last two bubbles, readable in one glance.
- **Easy to read:** short lines, large 2x bitmap type, timestamps on their
  own dedicated row inside each bubble so they never collide with the text.

## Rendering
- Node 22 stdlib only (`fs`, `zlib`, `path`), no network, no assets.
- Embedded 5x7 bitmap font (A-Z, a-z, 0-9, common punctuation), drawn
  pixel by pixel at 2x scale into a 540x960 RGB buffer.
- Hand-rolled PNG encoder: raw scanlines (filter 0), `zlib.deflateSync`
  level 9, correct CRC32 chunk framing.
- Deterministic: fixed time, fixed LCG seed for the chat-background dot
  pattern. Two runs produce byte-identical output (verified by sha256).
- Output: 540x960, 9,105 bytes — well inside the 1024x1024 / 1 MiB gate.

## Revision pass
First render showed timestamps overlapping message text. Fixed by giving
every bubble a dedicated 16px meta row for time + ticks, and redrew the
header video/call icons as outlines so they read as icons instead of blobs.
