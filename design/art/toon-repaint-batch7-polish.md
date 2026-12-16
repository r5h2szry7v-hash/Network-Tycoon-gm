# Art batch 7: polish pass (Twinkle Tangle seasons, Network Tycoon menu icons)

Dec 2026 polish pass. The code is ready: each picture switches on by itself when it lands (Tangle: list it in
`TANGLE_PAINTED` in `public/tangle/index.html`; Claude does this). Push the files to the art branch
`art/p3-og-painted-previews` in a folder `toon-polish/`, or drop them in the chat. WebP or PNG is fine; Claude resizes.

Start every prompt with the style block from `design/art/toon-style-guide.md`:
> Stylized 3D cartoon render in the style of a polished mobile casual game: chunky rounded toy-like shapes, vibrant
> saturated colours, smooth glossy materials like painted plastic or candy, a bright key light from the upper right,
> a strong warm rim light on the left edges, soft ambient occlusion, a thick soft dark outline around the object,
> clean and readable at small sizes. Friendly and cheerful. No text, no letters, no logos.

## A. Twinkle Tangle backdrops (5 pictures, 1440 × 1920, portrait 3:4)
The board sits on top: glowing lanterns joined by light strings must stay easy to see. So keep the middle of the picture
calm (open dusk sky and soft ground), put the detail around the edges and along the bottom, and leave out lanterns,
strings, people and dogs. A dusk light suits both light and dark mode (dark mode dims it a little).

**toon-polish/tangle-spring-backdrop.webp**
> [Style block] A cozy village green at dusk in spring, seen from a little above. Soft lilac-to-peach sky with a few
> chunky clouds and a pale round moon at the upper right. Low rolling hills in the distance with two or three tiny
> cottages with warm lit windows. Cherry blossom trees with puffy pink crowns at the left and right edges, petals on
> the grass, a flower border along the bottom. The centre of the picture is open sky and smooth grass with nothing
> in it. Portrait 3:4.

**toon-polish/tangle-summer-backdrop.webp**
> [Style block] A seaside fairground at dusk in summer, seen from a little above. Warm orange-to-teal sky, a calm sea
> on the horizon with a tiny lighthouse, sand dunes with tall grass at the edges, striped beach huts small in the
> distance at one side, seashells along the bottom. The centre is open sky and smooth sand with nothing in it.
> Portrait 3:4.

**toon-polish/tangle-autumn-backdrop.webp**
> [Style block] A farm at dusk in autumn, seen from a little above. Amber-to-plum sky, a red barn and a round silo
> small in the distance, orange and gold trees at the left and right edges, pumpkins and hay bales along the bottom,
> a few falling leaves. The centre is open sky and smooth field with nothing in it. Portrait 3:4.

**toon-polish/tangle-winter-backdrop.webp**
> [Style block] A snowy town square at dusk in winter, seen from a little above. Deep blue-to-rose sky with gentle
> snowfall, rooftops with thick rounded snow and warm windows small in the distance, frosted pine trees at the left
> and right edges, snow drifts along the bottom. The centre is open sky and smooth snow with nothing in it.
> Portrait 3:4.

**toon-polish/tangle-midnight-backdrop.webp**
> [Style block] A magical night sky over a sleepy hill, for a nightly puzzle. Deep indigo sky full of soft twinkling
> stars, a big glowing crescent moon at the upper right, a faint aurora ribbon, a dark rounded hill along the bottom
> with a few tiny glowing mushrooms and fireflies at the edges. The centre is open starry sky with nothing big in it.
> Portrait 3:4.

## B. Twinkle Tangle obstacles (15 pictures, 512 × 512, transparent background)
The things strings must not cross. One of each per season, centred, filling about 80% of the square, a soft contact
shadow under it, slight 3/4 view from above, matching that season's backdrop. Name them
`toon-polish/tangle-<season>-<thing>.webp` with season = spring, summer, autumn, winter, midnight and thing =
fountain, tree, gazebo.

> [Style block] A single small round stone garden fountain with water splashing up, [season detail], centred, nothing
> around it, transparent background.

> [Style block] A single small chunky tree, [season detail], centred, nothing around it, transparent background.

> [Style block] A single small round garden gazebo with a domed roof, [season detail], centred, nothing around it,
> transparent background.

Season details: spring = pink blossoms and flowers; summer = seashells and bright green leaves (tree: a palm);
autumn = orange leaves and a pumpkin; winter = thick snow and icicles (tree: a frosted pine); midnight = moonlit
blue-violet stone with tiny glowing fireflies.

## C. Network Tycoon menu icons (6 pictures, 512 × 512, transparent background)
They replace the emoji on the Tycoon menu tiles. One chunky object each, centred, filling about 80%, a soft contact
shadow. Name them `toon-polish/tycoon-icon-<name>.webp`.
- **drive:** > [Style block] A cute chunky delivery truck with a cream cab and an orange cargo box, slight 3/4 view.
- **depot:** > [Style block] A cozy little depot building with a big garage door and a green roof, slight 3/4 view.
- **grow:** > [Style block] A glowing light bulb with warm golden light and a few sparkles.
- **settings:** > [Style block] A chunky glossy silver-blue gear cog.
- **howto:** > [Style block] A chunky open storybook with a blue cover and a bookmark ribbon.
- **hall:** > [Style block] A shiny gold trophy cup with a star on it.
