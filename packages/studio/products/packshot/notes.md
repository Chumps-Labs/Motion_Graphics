# Studio packshot

The film opens on a close view of your artwork. A narrow reflection travels across its silhouette as the camera pulls back. The full product stands on a fluted plinth, with the name and short line held for reading. Both landscape and portrait use the same eight-second camera move and original score.

## Direct the shot

Edit `scenes/direction.ts`. The name accepts 2–12 capital letters, numbers or spaces. Use 2–32 printable ASCII characters for the line. A short phrase of up to six words reads best. Use `finish` to choose the studio light, plinth and ink. The final frame preserves the product colors. Use `intensity` from 0.6 to 1.4 to adjust macro framing, camera roll and the highlight.

## Choose the photograph

Use one upright, sharp product cutout without a backdrop or baked-in shadow. A subject at least 1600 pixels on its long side helps the opening close-up. Use a still transparent PNG up to 16 MiB, 8192 pixels per side and 16,777,216 pixels total. The camera uses the visible bounds, so the padding may be uneven.

The project keeps the supplied file in `scenes/subject.png` and its measured frame in `scenes/bounds.ts`. Generate a fresh project for a different photo to measure it again. This shot uses one viewpoint and creates the light and shadow from the alpha channel. It cannot show unseen sides of an object or animate its mechanism.
