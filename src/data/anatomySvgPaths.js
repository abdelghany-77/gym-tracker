// ════════════════════════════════════════════════════════════════════════════════
// High-Precision 16-Muscle Human Anatomy SVG Atlas (Front & Back Views)
// viewBox="0 0 220 420" — Symmetric athletic human silhouette & muscle contours
// Aligned 1:1 with MoveKit's 16 anatomical muscle groups (EN + AR).
// ════════════════════════════════════════════════════════════════════════════════

export const ANATOMY_VIEWBOX = "0 0 220 420";

export const ANATOMICAL_MUSCLES = [
  { id: "Chest", label: "Chest", labelAr: "الصدر", regionAr: "أعلى الجسم - أمامي", parentGroup: "Chest", views: ["front"] },
  { id: "Back", label: "Back", labelAr: "الظهر", regionAr: "أعلى الجسم - خلفي", parentGroup: "Back", views: ["back"] },
  { id: "Shoulders", label: "Shoulders", labelAr: "الأكتاف", regionAr: "أعلى الجسم", parentGroup: "Shoulders", views: ["front", "back"] },
  { id: "Trapezius", label: "Trapezius", labelAr: "الترابيس", regionAr: "أعلى الظهر والرقبة", parentGroup: "Shoulders", views: ["front", "back"] },
  { id: "Biceps", label: "Biceps", labelAr: "البايسبس", regionAr: "الذراع - أمامي", parentGroup: "Arms", views: ["front"] },
  { id: "Triceps", label: "Triceps", labelAr: "الترايسبس", regionAr: "الذراع - خلفي", parentGroup: "Arms", views: ["back"] },
  { id: "Forearms", label: "Forearms", labelAr: "عضلات الساعد", regionAr: "الذراع السفلي", parentGroup: "Forearms", views: ["front", "back"] },
  { id: "Core", label: "Core", labelAr: "عضلات الجذع", regionAr: "البطن والخصر", parentGroup: "Core", views: ["front"] },
  { id: "Lower Back", label: "Lower Back", labelAr: "أسفل الظهر", regionAr: "القطنية", parentGroup: "Back", views: ["back"] },
  { id: "Glutes", label: "Glutes", labelAr: "الأرداف", regionAr: "الحوض - خلفي", parentGroup: "Glutes", views: ["back"] },
  { id: "Quadriceps", label: "Quadriceps", labelAr: "العضلات الأمامية للفخذ", regionAr: "الفخذ - أمامي", parentGroup: "Legs", views: ["front"] },
  { id: "Hamstrings", label: "Hamstrings", labelAr: "العضلات الخلفية للفخذ", regionAr: "الفخذ - خلفي", parentGroup: "Legs", views: ["back"] },
  { id: "Adductors", label: "Adductors", labelAr: "العضلات المقربة للفخذ", regionAr: "داخل الفخذ", parentGroup: "Legs", views: ["front", "back"] },
  { id: "Calves", label: "Calves", labelAr: "السمانة", regionAr: "أسفل الساق - خلفي", parentGroup: "Legs", views: ["front", "back"] },
  { id: "Tibialis", label: "Tibialis", labelAr: "العضلة الظنبوبية الأمامية", regionAr: "أمام الساق", parentGroup: "Legs", views: ["front"] },
  { id: "Neck", label: "Neck", labelAr: "الرقبة", regionAr: "العنق", parentGroup: "Shoulders", views: ["front", "back"] },
];

export const ANATOMICAL_MUSCLE_MAP = new Map(
  ANATOMICAL_MUSCLES.map((m) => [m.id, m]),
);

// Parent app muscle group -> anatomical muscles mapping (for recovery/filters)
export const GROUP_TO_ANATOMICAL = {
  Chest: ["Chest"],
  Back: ["Back", "Lower Back"],
  Shoulders: ["Shoulders", "Trapezius", "Neck"],
  Arms: ["Biceps", "Triceps"],
  Forearms: ["Forearms"],
  Core: ["Core"],
  Glutes: ["Glutes"],
  Legs: ["Quadriceps", "Hamstrings", "Adductors", "Calves", "Tibialis"],
};

// Athletic silhouette outline (centered at x=110)
export const BODY_SILHOUETTE = {
  head: { cx: 110, cy: 30, rx: 16, ry: 20 },
  neck: "M 101 47 L 119 47 L 122 65 L 98 65 Z",
  torsoAndLimbs: [
    "M 110 64",
    // Right shoulder -> arm -> hand (viewer's right)
    "C 126 64 140 69 152 75",
    "C 162 80 168 90 170 105",
    "C 172 119 175 135 178 153",
    "L 184 185",
    "C 186 196 189 204 191 212",
    "C 192 219 187 224 182 222",
    "C 178 220 176 213 174 206",
    "L 164 176",
    "C 159 160 155 144 152 130",
    "L 145 110",
    // Right side ribcage -> waist -> hip
    "C 143 131 140 152 137 169",
    "C 136 180 140 192 142 206",
    // Right leg -> ankle -> foot
    "C 144 228 142 254 137 282",
    "C 135 296 135 312 137 328",
    "C 138 345 134 366 131 388",
    "L 133 402 C 134 409 128 412 121 412",
    "C 116 412 114 407 115 400",
    "L 117 386",
    "C 116 364 114 342 115 322",
    "C 116 306 116 292 114 280",
    "C 112 260 112 238 111 220",
    // Groin center
    "L 109 220",
    // Left leg mirror
    "C 108 238 108 260 106 280",
    "C 104 292 104 306 105 322",
    "C 106 342 104 364 103 386",
    "L 105 400 C 106 407 104 412 99 412",
    "C 92 412 86 409 87 402",
    "L 89 388",
    "C 86 366 82 345 83 328",
    "C 85 312 85 296 83 282",
    "C 78 254 76 228 78 206",
    "C 80 192 84 180 83 169",
    "C 80 152 77 131 75 110",
    "L 68 130",
    "C 65 144 61 160 56 176",
    "L 46 206",
    "C 44 213 42 220 38 222",
    "C 33 224 28 219 29 212",
    "C 31 204 34 196 36 185",
    "L 42 153",
    "C 45 135 48 119 50 105",
    "C 52 90 58 80 68 75",
    "C 80 69 94 64 110 64 Z",
  ].join(" "),
};

// Subtle anatomical guide lines for polished medical-atlas look
export const BODY_CONTOURS_FRONT = [
  "M 110 74 L 110 202", // sternum / linea alba
  "M 84 78 Q 110 85 136 78", // clavicles
  "M 93 292 L 105 292", // left knee line
  "M 115 292 L 127 292", // right knee line
];

export const BODY_CONTOURS_BACK = [
  "M 110 68 L 110 198", // spine line
  "M 93 292 L 105 292", // left knee crease
  "M 115 292 L 127 292", // right knee crease
];

// ── FRONT ANATOMY ZONES (11 Muscles) ──
export const ANATOMY_ZONES_FRONT = [
  {
    id: "Neck",
    label: "Neck",
    labelAr: "الرقبة",
    paths: [
      "M 102 48 L 109 48 L 108 66 L 99 66 Z",
      "M 118 48 L 111 48 L 112 66 L 121 66 Z",
    ],
  },
  {
    id: "Trapezius",
    label: "Trapezius",
    labelAr: "الترابيس",
    paths: [
      "M 99 60 Q 88 68 76 74 L 84 79 Q 96 74 108 71 Z",
      "M 121 60 Q 132 68 144 74 L 136 79 Q 124 74 112 71 Z",
    ],
  },
  {
    id: "Shoulders",
    label: "Shoulders",
    labelAr: "الأكتاف",
    paths: [
      "M 74 75 C 62 78 53 88 51 103 C 58 106 66 102 72 93 C 75 86 76 80 74 75 Z",
      "M 146 75 C 158 78 167 88 169 103 C 162 106 154 102 148 93 C 145 86 144 80 146 75 Z",
    ],
  },
  {
    id: "Chest",
    label: "Chest",
    labelAr: "الصدر",
    paths: [
      "M 76 81 Q 92 78 108 84 L 108 117 Q 90 121 75 110 C 72 100 72 89 76 81 Z",
      "M 144 81 Q 128 78 112 84 L 112 117 Q 130 121 145 110 C 148 100 148 89 144 81 Z",
    ],
  },
  {
    id: "Biceps",
    label: "Biceps",
    labelAr: "البايسبس",
    paths: [
      "M 52 106 C 60 107 66 104 70 100 L 66 138 C 60 144 52 143 48 136 C 47 125 49 114 52 106 Z",
      "M 168 106 C 160 107 154 104 150 100 L 154 138 C 160 144 168 143 172 136 C 173 125 171 114 168 106 Z",
    ],
  },
  {
    id: "Forearms",
    label: "Forearms",
    labelAr: "عضلات الساعد",
    paths: [
      "M 46 142 C 53 145 60 144 64 141 L 52 192 C 47 194 42 192 40 187 C 41 170 43 155 46 142 Z",
      "M 174 142 C 167 145 160 144 156 141 L 168 192 C 173 194 178 192 180 187 C 179 170 177 155 174 142 Z",
    ],
  },
  {
    id: "Core",
    label: "Core",
    labelAr: "عضلات الجذع",
    paths: [
      // Left rectus abdominis
      "M 95 121 L 108 121 L 108 198 Q 98 196 95 184 Z",
      // Right rectus abdominis
      "M 125 121 L 112 121 L 112 198 Q 122 196 125 184 Z",
      // Left obliques
      "M 79 117 L 92 123 L 92 178 C 84 175 79 162 80 146 Z",
      // Right obliques
      "M 141 117 L 128 123 L 128 178 C 136 175 141 162 140 146 Z",
    ],
  },
  {
    id: "Adductors",
    label: "Adductors",
    labelAr: "العضلات المقربة للفخذ",
    paths: [
      "M 103 206 L 108 214 L 107 268 Q 100 264 98 250 C 98 232 99 218 103 206 Z",
      "M 117 206 L 112 214 L 113 268 Q 120 264 122 250 C 122 232 121 218 117 206 Z",
    ],
  },
  {
    id: "Quadriceps",
    label: "Quadriceps",
    labelAr: "العضلات الأمامية للفخذ",
    paths: [
      "M 81 198 C 88 194 97 198 101 206 C 98 232 97 254 103 278 C 102 287 95 290 88 286 C 81 264 78 232 81 198 Z",
      "M 139 198 C 132 194 123 198 119 206 C 122 232 123 254 117 278 C 118 287 125 290 132 286 C 139 264 142 232 139 198 Z",
    ],
  },
  {
    id: "Tibialis",
    label: "Tibialis",
    labelAr: "العضلة الظنبوبية الأمامية",
    paths: [
      "M 88 308 C 93 306 97 309 98 316 L 97 374 C 94 378 89 376 87 368 C 85 346 85 324 88 308 Z",
      "M 132 308 C 127 306 123 309 122 316 L 123 374 C 126 378 131 376 133 368 C 135 346 135 324 132 308 Z",
    ],
  },
  {
    id: "Calves",
    label: "Calves",
    labelAr: "السمانة",
    paths: [
      "M 100 308 C 104 307 107 313 107 325 C 107 340 105 352 101 362 L 99 316 Z",
      "M 120 308 C 116 307 113 313 113 325 C 113 340 115 352 119 362 L 121 316 Z",
    ],
  },
];

// ── BACK ANATOMY ZONES (11 Muscles) ──
export const ANATOMY_ZONES_BACK = [
  {
    id: "Neck",
    label: "Neck",
    labelAr: "الرقبة",
    paths: [
      "M 102 48 L 109 48 L 109 64 L 100 64 Z",
      "M 118 48 L 111 48 L 111 64 L 120 64 Z",
    ],
  },
  {
    id: "Trapezius",
    label: "Trapezius",
    labelAr: "الترابيس",
    paths: [
      "M 110 61 L 122 63 L 143 76 L 126 95 L 110 116 L 94 95 L 77 76 L 98 63 Z",
    ],
  },
  {
    id: "Shoulders",
    label: "Shoulders",
    labelAr: "الأكتاف",
    paths: [
      "M 75 76 C 62 79 53 89 51 103 C 58 106 67 102 74 93 C 77 86 77 80 75 76 Z",
      "M 145 76 C 158 79 167 89 169 103 C 162 106 153 102 146 93 C 143 86 143 80 145 76 Z",
    ],
  },
  {
    id: "Back",
    label: "Back",
    labelAr: "الظهر",
    paths: [
      // Left lat + rhomboid V-taper
      "M 76 96 L 93 97 L 108 118 L 108 158 L 92 162 L 82 152 C 77 132 74 112 76 96 Z",
      // Right lat + rhomboid V-taper
      "M 144 96 L 127 97 L 112 118 L 112 158 L 128 162 L 138 152 C 143 132 146 112 144 96 Z",
    ],
  },
  {
    id: "Lower Back",
    label: "Lower Back",
    labelAr: "أسفل الظهر",
    paths: [
      "M 93 160 L 108 156 L 108 186 L 91 182 C 90 174 91 166 93 160 Z",
      "M 127 160 L 112 156 L 112 186 L 129 182 C 130 174 129 166 127 160 Z",
    ],
  },
  {
    id: "Triceps",
    label: "Triceps",
    labelAr: "الترايسبس",
    paths: [
      "M 52 106 C 60 107 67 104 71 100 L 66 138 C 60 145 52 144 48 136 C 47 124 49 114 52 106 Z",
      "M 168 106 C 160 107 153 104 149 100 L 154 138 C 160 145 168 144 172 136 C 173 124 171 114 168 106 Z",
    ],
  },
  {
    id: "Forearms",
    label: "Forearms",
    labelAr: "عضلات الساعد",
    paths: [
      "M 46 142 C 53 145 60 144 64 141 L 52 192 C 47 194 42 192 40 187 C 41 170 43 155 46 142 Z",
      "M 174 142 C 167 145 160 144 156 141 L 168 192 C 173 194 178 192 180 187 C 179 170 177 155 174 142 Z",
    ],
  },
  {
    id: "Glutes",
    label: "Glutes",
    labelAr: "الأرداف",
    paths: [
      "M 82 184 Q 96 179 108 186 L 108 220 Q 90 227 79 211 C 78 201 79 191 82 184 Z",
      "M 138 184 Q 124 179 112 186 L 112 220 Q 130 227 141 211 C 142 201 141 191 138 184 Z",
    ],
  },
  {
    id: "Adductors",
    label: "Adductors",
    labelAr: "العضلات المقربة للفخذ",
    paths: [
      "M 103 222 L 108 224 L 107 272 Q 102 269 100 256 Z",
      "M 117 222 L 112 224 L 113 272 Q 118 269 120 256 Z",
    ],
  },
  {
    id: "Hamstrings",
    label: "Hamstrings",
    labelAr: "العضلات الخلفية للفخذ",
    paths: [
      "M 81 218 Q 93 226 104 222 L 101 284 C 95 289 88 287 84 281 C 80 262 79 238 81 218 Z",
      "M 139 218 Q 127 226 116 222 L 119 284 C 125 289 132 287 136 281 C 140 262 141 238 139 218 Z",
    ],
  },
  {
    id: "Calves",
    label: "Calves",
    labelAr: "السمانة",
    paths: [
      "M 86 306 C 95 301 104 306 106 318 C 107 336 103 352 99 366 L 91 366 C 86 350 83 328 86 306 Z",
      "M 134 306 C 125 301 116 306 114 318 C 113 336 117 352 121 366 L 129 366 C 134 350 137 328 134 306 Z",
    ],
  },
];

// Normalize free-text biomechanical muscle strings into canonical MoveKit 16 anatomy IDs
export function normalizeAnatomicalMuscle(rawName) {
  if (!rawName || typeof rawName !== "string") return [];
  const s = rawName.toLowerCase();
  const hits = new Set();

  if (ANATOMICAL_MUSCLE_MAP.has(rawName)) {
    hits.add(rawName);
    return Array.from(hits);
  }

  // Specific multi-word or distinctive terms first
  if (/pectoral|pec\b|chest|sternal|clavicular|costal/.test(s)) hits.add("Chest");
  if (/erector|lower back|lumbar|multifidus|spinal erector/.test(s)) hits.add("Lower Back");
  if (/trapezius|upper trap|mid trap|lower trap|\btraps?\b/.test(s)) hits.add("Trapezius");
  if (/latissimus|\blats?\b|rhomboid|teres|infraspinatus|upper back|mid back|middle back|back\b/.test(s)) hits.add("Back");
  if (/deltoid|\bdelts?\b|shoulder|rotator cuff|supraspinatus|rear delt|front delt|side delt|lateral delt|anterior delt|posterior delt/.test(s)) hits.add("Shoulders");
  if (/bicep|brachialis/.test(s)) hits.add("Biceps");
  if (/tricep/.test(s)) hits.add("Triceps");
  if (/forearm|brachioradialis|wrist|grip|flexor|extensor/.test(s)) hits.add("Forearms");
  if (/abdomin|oblique|core\b|transverse|serratus|hip flexor|rectus abs|\babs\b/.test(s)) hits.add("Core");
  if (/glute|hip abduct/.test(s)) hits.add("Glutes");
  if (/quadricep|vastus|rectus femoris|\bquads?\b/.test(s)) hits.add("Quadriceps");
  if (/hamstring|biceps femoris|semitendinosus|semimembranosus/.test(s)) hits.add("Hamstrings");
  if (/adductor|groin|inner thigh/.test(s)) hits.add("Adductors");
  if (/gastrocnemius|soleus|calves|\bcalf\b/.test(s)) hits.add("Calves");
  if (/tibialis|\bshin\b/.test(s)) hits.add("Tibialis");
  if (/neck|sternocleidomastoid|cervical/.test(s)) hits.add("Neck");

  // Coarse fallback groups
  if (hits.size === 0) {
    if (/arm/.test(s)) {
      hits.add("Biceps");
      hits.add("Triceps");
    } else if (/leg/.test(s)) {
      hits.add("Quadriceps");
      hits.add("Hamstrings");
      hits.add("Calves");
    }
  }

  return Array.from(hits);
}
