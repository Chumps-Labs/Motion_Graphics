# Brief: Lastgood launch video

When production breaks, somebody has to work out which code change did it. With dozens of changes shipping every day, that hunt
usually takes about three hours. Lastgood does it for you: it starts from the last version that worked, tests the changes since
then by halves, and points at the exact line that broke things. Then one click reverts it. We're launching it to software
engineers and their team leads, on X, LinkedIn, Product Hunt and Hacker News.

- **Make:** a launch video, 20 to 35 seconds, 1920×1080, 30 fps, with music and sound effects, no voiceover.
- **It should feel** calm, sharp and a little funny, like a good engineer. A viewer who has never heard of Lastgood should get it
  within 10 seconds.
- **Show the real product:** the incident page in its three states: "alert" (before the click on "Find the cause"), "found" (the
  commit and the line that broke checkout) and "fixed" (after the click on "Revert").
- **End with** the logo and "Try it at lastgood.example".
- **Facts you may use:** the alert comes at 3:12 am and checkout works again at 3:13; the error rate goes from 38.2% back to 0.0%;
  146 commits since the last good deploy; 8 checks of 5 seconds, so 40 seconds in all, instead of about 3 hours; each check halves
  what's left (146, 73, 37, 19, 10, 5, 3, 2, 1); the commit "Tidy up payment config" changed `timeout: 30_000` to `timeout: 30`.
  Don't invent customers, quotes or other numbers.
- **Brand:** green #12B76A (works), red #FF4D2E (broken), ink #0C1512, light #EEF3F0. Headlines in Instrument Sans, interface in
  Inter, code in JetBrains Mono.

Lastgood is a fictional product made for this project.
