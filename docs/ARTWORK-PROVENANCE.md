# Artwork provenance: the ten illustrated backgrounds

Recorded 2026-11-13. The scenes are decorative only: every word, time, count and Quran text in the app and the widget
is live text drawn over them.

## Origin

- **How they were made.** Stated by the owner on 2026-11-13: the ten images were generated with ChatGPT's
  image-generation tool, in the owner's own ChatGPT conversation. The model version is not recorded anywhere in the
  package or this repository and is not guessed here. The package's own manifest describes them as "original
  AI-generated decorative images".
- **Package.** `AyahFlow_Optimized_Backgrounds` (README, `manifest.json`, `contact_sheet.jpg`, `optimized/webp`,
  `optimized/jpeg`), delivered by the owner on 2026-11-09 and integrated unchanged (`evidence/art-backgrounds-2026-11-09/`).
- **Source originals.** The manifest lists full-resolution masters under `source/` (1672 × 941 PNG). **That folder is not
  present** in either copy of the package on this Mac, so the masters could not be hashed. Their names, dimensions and
  approximate sizes below come from the manifest. Owner action: save the ten PNG masters from the ChatGPT conversation
  (and, if possible, an export or link of that conversation) with this record.

## Files and hashes (SHA-256)

| Scene | Use (from the manifest) | Source original (not on this Mac) | App derivative `public/art/<scene>.webp`, 1200 × 675 | Widget derivative `Backgrounds.xcassets/<scene>.imageset/*.jpg`, 1200 × 675 |
| --- | --- | --- | --- | --- |
| `home_emerald` | Home hero and general section headers | 1672×941 PNG, about 1780 KB (`source/home_emerald.png`) | `4ca36eb1adb8cd84ce462d2b7041c6b66476b26fc88d6923ac63c9888edae36e` (40,406 B) = package | not packaged in the widget |
| `fajr_dawn` | Fajr prayer panel before sunrise | 1672×941 PNG, about 1708 KB (`source/fajr_dawn.png`) | `fec363d3ecdfed05e2aa91f5143806a1ce3316230b5c728ec726c4d3ead28e15` (35,676 B) = package | `9f6b64ae98953b3df7a7c223ad4d29423c8334b63e32621ff43e6cb8cd882752` (94,819 B) = package |
| `dhuhr_daylight` | Dhuhr daytime prayer panel | 1672×941 PNG, about 1757 KB (`source/dhuhr_daylight.png`) | `20f6f13a213cf0efad9e86cecb2ca1cc754394afe91cd5d7482e9461a4fdb96e` (47,918 B) = package | `2b6fa5bbf3a0f0ea44372f79f7eacff152b53efc26de2c4afa55d226612bcc48` (116,374 B) = package |
| `asr_afternoon` | Asr afternoon prayer panel | 1672×941 PNG, about 1784 KB (`source/asr_afternoon.png`) | `629167bef1b22d5c8f5f6f9b07f2bc1613c388d875099488c4dc6a9fb68c93d5` (45,022 B) = package | `72619f16fed43373c052d6797ee24ac37c1df4396e11a3ce3e6b21c099b5c4ba` (109,948 B) = package |
| `maghrib_sunset` | Maghrib evening prayer panel | 1672×941 PNG, about 1623 KB (`source/maghrib_sunset.png`) | `5b4084b2b78d0cf149ac1d8afc705b79af5e373ff3d1cfcbb11bf467e148af6c` (33,284 B) = package | `ec996a384ce5ba0b01f12463602a59809545f396c966eefb9ab617a66c32d65e` (90,325 B) = package |
| `isha_night` | Isha nighttime prayer panel | 1672×941 PNG, about 1596 KB (`source/isha_night.png`) | `0571870e0ffb9ea46403925943d34cb2e950bc04020e939266fa8b8c97d70f82` (27,972 B) = package | `61a1206c561152f2aa7b4de49ecb99e68986d96a03560a414f548a402ffcfb64` (75,163 B) = package |
| `quran_dua` | Quran du’a and verse cards | 1672×941 PNG, about 1616 KB (`source/quran_dua.png`) | `7bacb3ee66a1f531a62bfecb0587334da086b28ac6e48c186ab53858b4d2534c` (27,186 B) = package | `f187920dde89b051c2ed60d3e4e8005027c35200c77bd9a0c37a87c628841613` (76,572 B) = package |
| `dhikr_tasbih` | Dhikr / Adhkar progress panel | 1672×941 PNG, about 1792 KB (`source/dhikr_tasbih.png`) | `81a62de1edb395aef40827c30c229ef83ca4e77da9f0aa2971378752026d8379` (41,280 B) = package | `1af263abd3f26e50c876a7b32611e8a2fbb5e8c305b72839f1bbd6ef31d1a7e1` (104,938 B) = package |
| `hifz_practice` | Hifz memorization panels | 1672×941 PNG, about 1729 KB (`source/hifz_practice.png`) | `280e93699926e5476647a27d2047b46e58b56fc75704566f139a21f59556bf5a` (41,596 B) = package | not packaged in the widget |
| `daily_moments` | Leaving/entering home, driving, bedtime reminders | 1672×941 PNG, about 1628 KB (`source/daily_moments.png`) | `785f017de934da49438cd4fd7835484f9dd2dadd36a1d387126c94d31aec35ff` (28,948 B) = package | `698af8f992d58563f8cc524fb28fd7cd8d4b67f2a050dee317fe6938ed929ad1` (73,949 B) = package |

"= package" means the file in the repository is byte-identical to the one in the owner's package. Android ships the same
ten WebP files through the web assets; the Android widgets use no pictures.

## Published usage terms

OpenAI Terms of Use, https://openai.com/policies/terms-of-use/ , page marked "Published: January 1, 2026", read in a
browser on 2026-11-13 (the terms that apply are those in force for the owner's account and region when the images were
made; the owner should confirm which version that was):

- **Ownership.** Under "Ownership of content": as between the user and OpenAI, and to the extent the law allows, the user
  owns the Output, and OpenAI assigns to the user whatever right, title and interest it has in it.
- **Not exclusive.** Under "Similarity of content": output may not be unique, other users may receive similar output, and
  the assignment does not extend to other users' output.
- **Responsibility.** The user is responsible for the content, including that it does not break the law or the terms.
- **Conduct.** Among the things a user may not do: represent that output was human-generated when it was not.
- **No warranty.** The services are provided "as is"; warranties including non-infringement are disclaimed.
- The terms do not restrict commercial use of output and do not name a specific image model.

## What this does and does not establish

- It establishes that OpenAI makes no claim on the images and permits their use, including in a published app, free or paid.
- It does **not** establish copyright protection for the images (protection of AI-generated works varies by country and
  may be absent), exclusivity, or freedom from third-party claims. The scenes show generic mosques, landscapes and
  ornament, with no text, logos, people or identifiable landmarks stated in the manifest; the owner approved them by eye.
- Honest description: the app and its store listing should not describe the artwork as hand-made or human-illustrated.

## Open actions (owner)

1. Archive the ten source PNGs and the conversation reference; add their hashes here.
2. Confirm the terms version for the account's region at the time of generation.
