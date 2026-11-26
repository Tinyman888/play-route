# Stage A.2 · Cinematic motion and appearance

The owner approved the Motion Design Lab at 9016c397d4630b96722c802ddae4681a8317ef61 and supplied the production reference. This stage retains the existing editor renderer and storage, and uses the same overall motion model as the lab.

| Owner settings | Production |
|---|---|
| Preset | Cinematic |
| Intensity | 100% |
| Pulse speed | 480 world px/s |
| Glow | 100% |
| Trail | 108 world px |
| Endpoint emphasis | Enabled |
| Camera | Glide |
| UI | Motion for React |
| Cable traversal | Luminous SVG/CSS trail |

The selected path is the source for native CSS stroke sweeps. A layered glow and one moving lead with eight trailing passes implement the approved style. Motion for React animates the selected port content, with separate fixed anchors, and settings section transitions. Reduced Motion removes the moving trail and easing while preserving static selection indicators. Legacy saved motion settings and explicit accessibility choices survive. Existing browsers use stored choices. New users receive Cinematic as the full-motion default.

Locate Source and Destination center their exact rendered port anchors, preserve the selected connection and use Glide. The endpoint remains marked. Fit Connection covers both equipment rectangles and the current cable path. Fit Diagram remains distinct. Pointer pan, wheel zoom and direct zoom buttons interrupt camera travel.

Settings combines Appearance, Motion & Visual Effects, Canvas & Interaction, and Preferences. The four palettes reuse theme tokens and System maps to the native OS scheme. Plus Jakarta Sans, Inter and Manrope load as bundled WOFF2 variable fonts. Latin and Latin Extended are provided locally. Other script coverage follows the system fallback. Font scaling and the patch geometry use the same scale. The device's manual dimensions remain requested minima, with automatic content sizes taking precedence where needed. Appearance and global motion use separate storage keys from project-specific cable caption visibility.

The color editor has a pointer wheel, accessible hue/saturation/brightness and RGB, HEX validation, standard colors, recent values, cancel and one saved override per action. Port accordion state is local to the Inspector and does not affect Full Mode.

[Motion React requirements](https://motion.dev/docs/react-installation) · [Motion MIT License](https://github.com/motiondivision/motion/blob/main/LICENSE.md) · [Plus Jakarta Sans](https://fontsource.org/fonts/plus-jakarta-sans) · [Inter](https://fontsource.org/fonts/inter) · [Manrope](https://fontsource.org/fonts/manrope)
Verified on the isolated production build with 39 logic tests and 34 Chrome tests. The accompanying capture covers Cinematic, both exact Locate actions, Fit Connection, four themes, three fonts, accordion state, color wheel and Reduced Motion. See [results](../app/evidence/master-scope/stage-a.json).
