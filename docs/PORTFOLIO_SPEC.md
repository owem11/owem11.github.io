# Abhishek Kumar (`owem11`) — Interactive 3D Cartridge Deck Portfolio

## 1. Core Concept & Visual Direction
- **Metaphor:** A modular, isometric compute **Cartridge Deck** (inspired by flat-shaded architectural/comic design). Projects are color-coded plug-in hardware cartridges that boot into the deck, pop out on scroll with a UI preview on their front face, and flood the viewport in their accent color to reveal a 30/70 interactive project simulator.
- **Aesthetic:** Flat cel-shaded / neo-brutalist hardware. Zero photorealistic shadows, zero heavy bloom/post-processing. Crisp `2px` dark ink outlines (`#11111F`), bold geometric typography (`Space Grotesk` or `Syne` for display, `Inter` for body, `JetBrains Mono` for specs/badges).
- **Frontend-Only:** Deployed as a static site on **GitHub Pages**. Every simulation runs 100% client-side with zero required backend or secret API keys.

## 2. Color System (`src/config/theme.ts`)
- Stage Backdrop: `#F4F1EA` (warm studio paper)
- Ink / Outlines / Dark Chrome: `#11111F`
- Card Surface: `#FFFFFF`
- Project Accents (all easily editable in `projects.ts`):
  1. `deepfake` — **Multimodal Deepfake Detection**: `#FF3358` (text: `#FFFFFF`)
  2. `nirvana` — **Nirvana Lucid Control**: `#5B3DF5` (text: `#FFFFFF`)
  3. `raycast` — **RayCasting01**: `#00B86B` (text: `#11111F` or high-contrast dark)
  4. `mediahub` — **MediaHub**: `#00A6B8` (text: `#FFFFFF`)
  5. `typing` — **typing-master**: `#E5A00D` (text: `#11111F`)
  6. `animerch` — **Animerch** (`More` bay by default): `#FF6B2B` (text: `#11111F`)
  7. `more` — **More Cartridge** (overflow bay): `#38BDF8` (text: `#11111F`)

## 3. Tech Stack
- **Vite + React + TypeScript**
- **Tailwind CSS** + `lucide-react`
- **3D:** `three`, `@react-three/fiber`, `@react-three/drei` (matching the installed React major version)
- **Scroll & Motion:** `gsap` (`ScrollTrigger`) + `lenis`
- **Optional:** `@types/three`

## 4. Non-Negotiable Architecture Rules
1. **Single Config Scaling (`src/data/projects.ts`):**
   - Adding a project means appending one object to `projects.ts`.
   - `isFeatured: true` cartridges automatically populate the 3D deck slots, the sticky top mini-deck navbar, and the scroll-timeline height.
   - `isFeatured: false` projects automatically appear inside the **`More`** cartridge section.
2. **Low GPU Performance:**
   - Use `meshBasicMaterial` or `meshToonMaterial` + drei `<Edges color="#11111F" threshold={15} />`.
   - Set `dpr={[1, 1.5]}` and `shadows={false}` on `<Canvas>`.
   - Pause simulations (`requestAnimationFrame`, timers, audio) when their section is not active/visible (via `IntersectionObserver` or active scroll index).
   - Provide a **2D / Low-Motion** toggle in the navbar (and respect `prefers-reduced-motion`).
3. **Static Texture -> Crisp DOM Handoff:**
   - Do NOT mount interactive HTML/DOM simulators inside 3D WebGL planes during scroll.
   - Map a lightweight static preview texture (`.webp` or generated offscreen `<canvas>` thumbnail) onto the front face of the 3D cartridge during the scroll pop-out transition.
   - Once transition progress crosses `0.90 -> 1.0`, fade in the full-resolution crisp React 30/70 overlay over the solid accent-color backdrop.
4. **360° Mouse Inspect Without Scroll Hijack:**
   - All `OrbitControls` MUST have `enableZoom={false}` and `enablePan={false}` so mouse-wheel scrolling always scrolls the website.
   - Cartridges must have distinct detail on all 6 faces (front label/screen, molded top spine, back spec sticker, grooved sides + LED, bottom PCB pins).
   - Provide both hero-deck 360° drag rotation and a dedicated per-cartridge **`Inspect 3D`** modal (mounted only while open).
5. **Input Isolation:**
   - Keyboard-heavy simulators (`RayCasting01`, `typing-master`) MUST only capture keyboard events when explicitly focused/clicked by the user, showing a clear `"Click to play"` / `"Click to type"` prompt when unfocused.
6. **GitHub Pages Compatibility:**
   - Configure `base` in `vite.config.ts` via `process.env.VITE_BASE_PATH || './'`.
   - Include `.github/workflows/deploy.yml` for automated Pages deployment.

## 5. Folder Structure
```text
src/
  config/
    theme.ts
  data/
    projects.ts
    profile.ts
  context/
    PortfolioContext.tsx   # activeProjectId, isDocked, is2DMode, inspectProjectId
  components/
    Navbar.tsx             # Sticky mini cartridge-deck progress bar + Contact + 2D toggle
    HeroOverlay.tsx        # Headline, bio, "Boot the rig" CTA, drag-to-rotate hint
    ProjectSection.tsx     # Reusable 30/70 layout shell (left pitch + right sim slot)
    InspectModal.tsx       # Lightweight 360° single-cartridge mouse inspector
    WebsitePreviewFrame.tsx# Reusable mock-first + optional lazy iframe website wrapper
    Footer.tsx             # About, stack summary, contact links, copy-email
  three/
    StageCanvas.tsx        # Fixed full-viewport R3F canvas
    CartridgeDeck.tsx      # Isometric base chassis, slot rails, vents, LEDs
    Cartridge.tsx          # 6-sided procedural cel-shaded cartridge + canvas textures
    cartridgeTextures.ts   # Generates crisp front-label, back-sticker & preview CanvasTextures
    SceneController.tsx    # Maps scroll progress -> camera/deck/cartridge transforms
  simulators/
    index.ts               # Registry mapping simKey -> lazy-loaded React component
    DeepfakeSim.tsx
    NirvanaSim.tsx
    RayCastSim.tsx
    MediaHubSim.tsx
    TypingSim.tsx
    AnimerchSim.tsx
    MoreBay.tsx