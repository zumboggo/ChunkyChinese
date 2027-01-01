# Lantern Pass

[Play Lantern Pass](https://zumboggo.github.io/ChunkyChinese/#lantern-pass)

Three flashcard reviews earn a turn. Every rating counts, including **Again**. Tap a card to see its skill and faction. Tap it again for details. The blue number is its Supply cost, the heart is its strength, and the chevrons show movement. Discard shows the next card before you commit.

![A sample turn on a 412-pixel-wide phone](lantern-pass-phone.jpg)

The screenshot shows the playable board in Chrome with a sample deck and review count.

## Collecting and upgrading

**My deck → Cards** lets you pin one upgrade with **Set goal**. The meter shows your available Ink and estimates how many reviews would cover the rest. It includes today’s bonus when relevant. Future bonuses can get you there sooner. Every rating, including Again, earns the same Ink. Changing a rating never pays twice. Your goal travels with your save. It never reserves or spends Ink.

Tap the goal on the board to return to the upgrade. Confirm the purchase between battles or at the start of turn one. Every deck shares the upgrade.

| Level | Frame | Ink for this step |
| --- | --- | ---: |
| I | Bronze | Starting level |
| II | Jade | 12 |
| III | Sapphire | 36 |
| IV | Gold | 96 |

- **Book** shows all 36 cards. Filter by faction or ownership, then tap a portrait for its ability and a combination to try.
- In **Packs**, each booster costs 18 Ink. Tap the revealed cards to compare them and keep one. You can leave before deciding. The offer stays saved and reopening it is free.
- **Decks** recommends eight-card lineups from cards you own. Save your current deck in one of three slots first if you want to return to it. Applying a suggestion leaves every saved slot intact.

## Making a pair

Play a card while a **different** friendly card of its faction is on the board, or queue both on the same turn. A gold ring around the faction symbol shows a potential pair. Each faction can activate once per round for each side. Mix all four in one deck if you like. Neutral cards keep their own skills.

| Faction | Bonus | Try it with |
| --- | --- | --- |
| Frostpeak | Freeze the nearest unfrozen enemy courier for the round. | River Heron and Snow Lynx from the starter deck |
| Reedkin | Poison the nearest enemy courier. If it already has poison, try to hatch a 1 HP Frog on an empty square beside a Reedkin. | Reed Viper and Mist Gecko |
| Clockwork | Give every friendly Clockwork courier and building 1 HP. | Tea House and Twin Mantis |
| Windborne | All friendly Windborne couriers get another step this round. Combat still ends their movement. | Cloud Hare and Lantern Moth from the starter deck |

Tap **Preview** after placing a card to check what will happen without spending a turn. The opening army moves through all its rows first. On the final row a courier with a step left attacks the gate, even when an enemy is beside it.

## Reading a replay

After you march, follow each row across the five bridges. Gold flashes mark hits. Coral numbers show damage and green numbers show healing or a power gain. A gate that reaches zero breaks, but the other army still finishes its march.

- Ice surrounds a frozen unit until it thaws. It can still defend.
- Bubbles mark poison. Vines mark growth. Watch for the −1 or +1 at the start of the next turn.
- Brass gears show which Clockwork pieces gained health. Mint trails follow Windborne couriers using their extra movement.

Open **Rules → Battle effects** to change sound or vibration on this device. Sound starts on, and vibration starts off. Some browsers do not offer vibration. Preview and flashcard study never play battle effects. Choose **Skip replay** to go straight to the saved result. Enabling reduced motion on your device skips replays automatically.

## Saves and recovery

Open Lantern Pass on the device where you already play. Sign in to ChunkyChinese and wait for **Saved** beside the daily goal. Then sign in with the same account on the other device. Tap the indicator to check the connection or choose **Sync now**.

Every completed review and committed action saves locally. The save includes your lights, Ink, banked turns, deck order, upgrades, upgrade goal, recruits, open booster, saved decks, campaign progress and current battle. Orders you are still arranging are temporary. **Local** means you are playing as a guest. **Offline** means the game will try again when your connection returns.

If both devices changed while apart, **Choose save** lets you compare them. The game keeps the one you select and stores the other as a recovery copy on the device where you made the choice. The balances stay separate. Download the previous game before another restore or conflict replaces that copy.

- For a game-only file, tap the save indicator and choose **Download game backup**. For the last recovery copy, choose **Download previous game**.
- For the game and your study data together, use **Settings → JSON backup → Export backup**.
- Import either file under **Settings → JSON backup**. A game-only file leaves your flashcard schedule alone. Older app backups without a game leave your current game intact.

## Controller targeting

Select a card with choices A–D. Left and right cycle through every legal square, including diagonally separated spell targets. Up and down jump to the closest available column in the next row that has a target. Check the coordinate above your hand, press Play/Pause to queue the order and press it again to march. Choice E undoes the last order, or discards the selected card if you have no orders.

## Artwork

The built-in image generator created the background and three portrait sheets for this game. Each sheet has twelve square cells. [Emblem.tsx](../src/lantern/Emblem.tsx) maps cards to cells. The board, labels, badges and hit targets are rendered separately.

<details>
<summary>Production images and generation prompts</summary>

### [src/lantern/art/dawn.webp](../src/lantern/art/dawn.webp)

> Production game artwork. EXACT FOUR COLUMN, THREE ROW atlas of 12 individual SQUARE portraits. Landscape 4:3 aspect. Use the provided Lantern Pass UI as STYLE REFERENCE ONLY, specifically the four paintings on the hand cards in the bottom third. No interface. Only the illustrations. Make 12 separate edge-to-edge contrasting full-bleed square illustrated panels of equal size, no spacing, gutters, borders, frames, numbers, icons, lettering, decorative corners or text. Aligned precisely every 25% horizontally, every third vertically. Each painting fills its own cell, with subject's face and defining features centered in the central 75%, usable when cropped into a circle. Warm hand-painted collectible fantasy animal portraits, charming expressive eyes, beautifully rendered simplified shapes with soft gouache texture, traditional Chinese storybook style. Close-ups of heads and shoulders large in frame. Jewel colors and warm golden rim lighting, contrasting atmospheric landscape backgrounds. Strong silhouettes legible at small size. Strictly this order from left to right:
>
> ROW ONE: Smiling red panda in dark teal scarf with bamboo behind, white hare wearing a red scarf among cherry blossoms, three-story warmly lit wooden pagoda watchtower, brown ox with big curved white horns and red-gold collar. Match these four especially closely to the reference hand.
>
> ROW TWO: green frog wearing a red silk sash playing a little drum, elegant blue-gray heron among reeds, orange market fox in a merchant scarf, golden luminous luna moth with wings outstretched on deep teal.
>
> ROW THREE: big brown mountain bear, snowy white spotted lynx with black tufted ears, upright green bamboo stockade bound with ropes, inviting one-story tea house with a green tile roof and red lanterns.

### [src/lantern/art/wild.webp](../src/lantern/art/wild.webp)

> Production game artwork. EXACT FOUR COLUMN, THREE ROW atlas of 12 individual SQUARE portraits. Landscape 4:3 aspect. Use the provided Lantern Pass UI as STYLE REFERENCE ONLY, specifically the four paintings on the hand cards in the bottom third. No interface. Only the illustrations. Make 12 separate edge-to-edge contrasting full-bleed square illustrated panels of equal size, no spacing, gutters, borders, frames, numbers, icons, lettering, decorative corners or text. Aligned precisely every 25% horizontally, every third vertically. Each painting fills its own cell, with subject's face and defining features centered in the central 75%, usable when cropped into a circle. Warm hand-painted collectible fantasy animal portraits, charming expressive eyes, beautifully rendered simplified shapes with soft gouache texture, traditional Chinese storybook style. Close-ups of heads and shoulders large in frame. Jewel colors and warm golden rim lighting, contrasting atmospheric landscape backgrounds. Strong silhouettes legible at small size. Strictly this order from left to right:
>
> ROW ONE: cute golden snub-nosed monkey, dark grey wild boar with tusks and bronze armor, red crowned white crane with black neck in blue sky, smiling river otter and splashing water.
>
> ROW TWO: emerald praying mantis with two raised scythe claws, dark badger with black eye stripe in twilight, spotted brown quail among wheat, fierce ram with huge curled horns and gold armor.
>
> ROW THREE: emerald green viper with golden eyes among reeds, snow owl with bright amber eyes and icy feathers, golden deer with plum blossoms on its antlers, luminous orange and red fire beetle with black markings in embers.

### [src/lantern/art/spirit.webp](../src/lantern/art/spirit.webp)

> Production game artwork. EXACT FOUR COLUMN, THREE ROW atlas of 12 individual SQUARE portraits. Landscape 4:3 aspect. Use the provided Lantern Pass UI as STYLE REFERENCE ONLY, specifically the four paintings on the hand cards in the bottom third. No interface. Only the illustrations. Make 12 separate edge-to-edge contrasting full-bleed square illustrated panels of equal size, no spacing, gutters, borders, frames, numbers, icons, lettering, decorative corners or text. Aligned precisely every 25% horizontally, every third vertically. Each painting fills its own cell, with subject's face and defining features centered in the central 75%, usable when cropped into a circle. Warm hand-painted collectible fantasy animal portraits, charming expressive eyes, beautifully rendered simplified shapes with soft gouache texture, traditional Chinese storybook style. Close-ups of heads and shoulders large in frame. Jewel colors and warm golden rim lighting, contrasting atmospheric landscape backgrounds. Strong silhouettes legible at small size. Strictly this order from left to right:
>
> ROW ONE: smiling turquoise gecko with yellow eyes, large gold and white koi carp leaping from water, silver desert wolf, shaggy dark mountain yak with golden bell.
>
> ROW TWO: red and gold diamond shaped Chinese paper kite flying with ribbons in blue sky, smiling bald adult wandering monk in orange robes holding a pink lotus, stout brass medieval mortar cannon on a wood base, ornate jade shrine with glowing golden sun emblem.
>
> ROW THREE: rustic reed lodge with a thatched roof by green pond, purple magic ink lightning bolt in a black storm cloud, icy blue magic snowflake in a spinning snow flurry, radiant jade-green spring of magical water and green leaves.

### [src/lantern/art/river.webp](../src/lantern/art/river.webp)

> Create the illustrated background layer only for this exact portrait mobile game. Aspect 9:20. Match the reference night landscape and top sign closely. REMOVE ALL UI, letters, tiles, cards, numbers, words, portraits, buttons, health bars and controls. Absolutely no text anywhere. Top 10 percent of canvas: cherry branches, indigo twilight mountains, glowing moon high to right, little hanging red lanterns, and a large perfectly centered Chinese dark lacquer BLANK signboard with thin golden edge, pagoda roof on top. Like the title sign in the reference, but completely empty inside so the title can be overlaid programmatically. Sign occupies central 56% of width. Warm light from temple village on the banks in far distance. Middle 82 percent: very dark midnight petrol blue mist and expansive deep dark navy river, calm nearly solid color in center for game overlay, no distracting shapes or highlights or lanterns in the middle. Bottom 8 percent: edge framing of rocks, red blossoms, softly glowing orange square paper lanterns in the bottom corners by shimmering golden reflections on the river as in the reference. Painterly, crisp, rich, utterly enchanting, dusk atmosphere. No foreground characters, no typography, no UI whatsoever.

</details>
