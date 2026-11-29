SS WAYFARER | CINEMATIC LOADING PREVIEWS

12 unique 1600 x 900 WebP images. No baked-in loading bars or UI.
Copy assets/loading/ into the project. Use loading-previews.json as a destination-to-image lookup; map its keys to the actual room identifiers in the game.
Display the destination image immediately during real loading; keep the room title and any progress indicator separate from the artwork. Preload the next image when practical, and crossfade once the destination is ready. Do not impose artificial delays or add transitions where rooms are already continuous. Use object-fit: cover with centered alignment.
These are concept-art previews, not verified screenshots of the current game. Hive Port is not included because its generation failed.
