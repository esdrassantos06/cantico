import {
  AVATAR_DEFAULTS,
  avatarColor,
  parseAvatarConfig,
  type AvatarConfig,
} from "@/lib/avatar/config";
import { cn } from "@/lib/utils";

type InstrumentPalette = {
  body: string;
  dark: string;
  neck: string;
  pickguard: string;
};

const INSTRUMENT_PALETTES: Record<string, InstrumentPalette> = {
  wood: {
    body: "#c58b4a",
    dark: "#8f5a2b",
    neck: "#5b3a22",
    pickguard: "#7c4520",
  },
  sunburst: {
    body: "#9b4d22",
    dark: "#5b2a12",
    neck: "#3f2415",
    pickguard: "#f1e3cc",
  },
  black: {
    body: "#1f2937",
    dark: "#0f172a",
    neck: "#111827",
    pickguard: "#f8fafc",
  },
  teal: {
    body: "#0f766e",
    dark: "#0b5f57",
    neck: "#1f3d3a",
    pickguard: "#f1e3cc",
  },
  cream: {
    body: "#efe9dc",
    dark: "#d6cbb6",
    neck: "#5b3a22",
    pickguard: "#5b3a22",
  },
};

function Face({ config, skin }: { config: AvatarConfig; skin: string }) {
  const browTilt = config.eyes === "focused" ? 3 : 0;
  return (
    <>
      <circle cx="62" cy="98" r="8" fill={skin} />
      <circle cx="158" cy="98" r="8" fill={skin} />
      <circle cx="62" cy="98" r="4" fill="#000" opacity="0.06" />
      <circle cx="158" cy="98" r="4" fill="#000" opacity="0.06" />
      {config.head === "round" ? (
        <circle cx="110" cy="92" r="46" fill={skin} />
      ) : config.head === "oval" ? (
        <ellipse cx="110" cy="93" rx="42" ry="49" fill={skin} />
      ) : (
        <rect x="68" y="49" width="84" height="89" rx="27" fill={skin} />
      )}
      <path
        d={`M85 ${76 - browTilt} Q91 ${72 + browTilt} 97 ${76}`}
        fill="none"
        stroke="#3f2d25"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
      <path
        d={`M123 ${76} Q129 ${72 + browTilt} 135 ${76 - browTilt}`}
        fill="none"
        stroke="#3f2d25"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
      {config.eyes === "happy" ? (
        <>
          <path
            d="M84 93 Q90 86 96 93"
            fill="none"
            stroke="#241c18"
            strokeWidth="3.2"
            strokeLinecap="round"
          />
          <path
            d="M124 93 Q130 86 136 93"
            fill="none"
            stroke="#241c18"
            strokeWidth="3.2"
            strokeLinecap="round"
          />
        </>
      ) : config.eyes === "focused" ? (
        <>
          <rect x="85" y="89" width="9" height="4.5" rx="2.2" fill="#241c18" />
          <rect x="125" y="91" width="9" height="4.5" rx="2.2" fill="#241c18" />
        </>
      ) : (
        <>
          <circle cx="90" cy="92" r="3.7" fill="#241c18" />
          <circle cx="130" cy="92" r="3.7" fill="#241c18" />
          <circle cx="91.3" cy="90.8" r="1.1" fill="#fff" />
          <circle cx="131.3" cy="90.8" r="1.1" fill="#fff" />
        </>
      )}
      <path
        d="M110 96 Q107 104 111 105"
        fill="none"
        stroke="#241c18"
        strokeWidth="1.7"
        strokeLinecap="round"
        opacity="0.4"
      />
      <path
        d="M98 114 Q110 123 122 114"
        fill="none"
        stroke="#3f2d25"
        strokeWidth="3"
        strokeLinecap="round"
      />
      <circle cx="77" cy="108" r="7" fill="#e85d75" opacity="0.17" />
      <circle cx="143" cy="108" r="7" fill="#e85d75" opacity="0.17" />
    </>
  );
}

function Makeup({ config }: { config: AvatarConfig }) {
  if (config.makeup === "none") return null;
  const hasBlush = config.makeup === "natural" || config.makeup === "glam";
  const hasLiner = config.makeup === "eyeliner" || config.makeup === "glam";
  const lipColor =
    config.makeup === "natural"
      ? "#c76b78"
      : config.makeup === "lipstick"
        ? "#a61e4d"
        : config.makeup === "red-lip" || config.makeup === "glam"
          ? "#c1121f"
          : null;
  return (
    <>
      {hasBlush ? (
        <>
          <circle cx="77" cy="110" r="8" fill="#e85d75" opacity="0.3" />
          <circle cx="143" cy="110" r="8" fill="#e85d75" opacity="0.3" />
        </>
      ) : null}
      {hasLiner ? (
        <>
          <path
            d="M82 91 Q90 84 98 91 M82 91 L77 87"
            fill="none"
            stroke="#241c18"
            strokeWidth="1.9"
            strokeLinecap="round"
          />
          <path
            d="M122 91 Q130 84 138 91 M138 91 L143 87"
            fill="none"
            stroke="#241c18"
            strokeWidth="1.9"
            strokeLinecap="round"
          />
        </>
      ) : null}
      {lipColor ? (
        <path
          d="M99 115 Q104 112 110 114 Q116 112 121 115 Q116 122 110 122 Q104 122 99 115 Z"
          fill={lipColor}
          opacity={config.makeup === "natural" ? 0.55 : 0.86}
        />
      ) : null}
    </>
  );
}

function fullBeardPath(head: AvatarConfig["head"]): string {
  if (head === "round") {
    return "M66 92 C66 113 77 128 93 135 C98 137 104 138 110 138 C116 138 122 137 127 135 C143 128 154 113 154 92 C151 103 146 111 139 117 C136 110 131 106 125 109 C123 112 122 120 119 123 Q110 126 101 123 C98 120 97 112 95 109 C89 106 84 110 81 117 C74 111 69 103 66 92 Z";
  }
  if (head === "oval") {
    return "M68 93 C68 116 78 131 93 138 C98 140.5 104 142 110 142 C116 142 122 140.5 127 138 C142 131 152 116 152 93 C149 105 144 114 137 120 C134 112 129 107 124 110 C122 113 121 121 118 125 Q110 128 102 125 C99 121 98 113 96 110 C91 107 86 112 83 120 C76 114 71 105 68 93 Z";
  }
  return "M68 94 L68 111 C68 124 79 138 95 138 L125 138 C141 138 152 124 152 111 L152 94 C149 104 144 112 138 117 C135 110 130 106 124 109 C122 112 121 120 118 123 Q110 126 102 123 C99 120 98 112 96 109 C90 106 85 110 82 117 C76 112 71 104 68 94 Z";
}

function FacialHair({ config }: { config: AvatarConfig }) {
  if (config.facialHair === "none") return null;
  const color = avatarColor("hairColor", config.hairColor);
  const mustache = (
    <path
      d="M93 112 Q101 104 110 109 Q119 104 127 112 Q119 119 110 115 Q101 119 93 112 Z"
      fill={color}
    />
  );
  const goatee = (
    <path
      d="M98 124 Q110 119 122 124 Q124 136 110 145 Q96 136 98 124 Z"
      fill={color}
    />
  );
  if (config.facialHair === "stubble") {
    return (
      <>
        <path d={fullBeardPath(config.head)} fill={color} opacity="0.28" />
        <path
          d="M95 112 Q102 107 110 111 Q118 107 125 112 Q118 116 110 114 Q102 116 95 112 Z"
          fill={color}
          opacity="0.32"
        />
      </>
    );
  }
  if (config.facialHair === "full") {
    return (
      <>
        <path d={fullBeardPath(config.head)} fill={color} />
        {mustache}
      </>
    );
  }
  if (config.facialHair === "trimmed") {
    return (
      <>
        <path
          d="M66 100 Q68 122 82 133 Q94 141 110 143 Q126 141 138 133 Q152 122 154 100 Q148 120 138 126 Q126 136 110 138 Q94 136 82 126 Q72 120 66 100 Z"
          fill={color}
        />
        {mustache}
      </>
    );
  }
  if (config.facialHair === "mustache") return mustache;
  if (config.facialHair === "handlebar") {
    return (
      <>
        {mustache}
        <path
          d="M93 112 Q82 104 75 112 Q72 120 82 119"
          fill="none"
          stroke={color}
          strokeWidth="4"
          strokeLinecap="round"
        />
        <path
          d="M127 112 Q138 104 145 112 Q148 120 138 119"
          fill="none"
          stroke={color}
          strokeWidth="4"
          strokeLinecap="round"
        />
      </>
    );
  }
  if (config.facialHair === "mustache-goatee") {
    return (
      <>
        {mustache}
        {goatee}
      </>
    );
  }
  if (config.facialHair === "goatee") return goatee;
  return null;
}

function Hair({
  config,
  hairBack = false,
}: {
  config: AvatarConfig;
  hairBack?: boolean;
}) {
  const color = avatarColor("hairColor", config.hairColor);
  if (config.hair === "bald") return null;

  if (hairBack) {
    if (config.hair === "long") {
      return (
        <path
          d="M62 88 Q58 44 110 42 Q162 44 158 88 L166 138 Q170 162 154 178 Q142 186 130 176 L90 176 Q78 186 66 178 Q50 162 54 138 Z"
          fill={color}
        />
      );
    }
    if (config.hair === "wavy") {
      return (
        <path
          d="M62 88 Q58 42 110 42 Q162 42 158 88 Q172 102 162 118 Q174 132 160 146 Q166 162 148 172 Q110 180 72 172 Q54 162 60 146 Q46 132 58 118 Q48 102 62 88 Z"
          fill={color}
        />
      );
    }
    if (config.hair === "bob") {
      return (
        <path
          d="M61 90 Q58 43 110 42 Q162 43 159 90 L164 120 Q166 134 150 136 L70 136 Q54 134 56 120 Z"
          fill={color}
        />
      );
    }
    if (config.hair === "ponytail") {
      return (
        <>
          <path
            d="M151 63 Q184 62 187 97 Q189 126 164 136 Q145 142 139 126 Q158 122 162 104 Q166 86 147 75 Z"
            fill={color}
          />
          <circle cx="153" cy="68" r="6.5" fill="#e0a43b" />
        </>
      );
    }
    if (config.hair === "bun") {
      return <circle cx="110" cy="37" r="18" fill={color} />;
    }
    if (config.hair === "curly") {
      return (
        <>
          <circle cx="74" cy="60" r="17" fill={color} />
          <circle cx="94" cy="44" r="18" fill={color} />
          <circle cx="120" cy="42" r="19" fill={color} />
          <circle cx="145" cy="58" r="17" fill={color} />
          <circle cx="64" cy="82" r="13" fill={color} />
          <circle cx="156" cy="82" r="13" fill={color} />
        </>
      );
    }
    if (config.hair === "afro") {
      return (
        <>
          <circle cx="110" cy="58" r="38" fill={color} />
          <circle cx="82" cy="48" r="24" fill={color} />
          <circle cx="138" cy="48" r="24" fill={color} />
          <circle cx="68" cy="72" r="22" fill={color} />
          <circle cx="152" cy="72" r="22" fill={color} />
          <circle cx="62" cy="96" r="16" fill={color} />
          <circle cx="158" cy="96" r="16" fill={color} />
          <path d="M69 90 Q70 54 110 52 Q150 54 151 90 Z" fill={color} />
        </>
      );
    }
    if (config.hair === "braids") {
      return (
        <>
          <path d="M71 90 Q72 46 110 44 Q148 46 149 90 Z" fill={color} />
          {[0, 1].map((side) => {
            const direction = side === 0 ? -1 : 1;
            const x = 110 + direction * 49;
            return (
              <g key={side}>
                <circle cx={x} cy="103" r="10" fill={color} />
                <circle cx={x + direction * 4} cy="117" r="9" fill={color} />
                <circle cx={x + direction * 5} cy="130" r="8" fill={color} />
                <circle cx={x + direction * 2} cy="143" r="7" fill={color} />
                <circle
                  cx={x + direction * 4}
                  cy="153"
                  r="3.5"
                  fill="#e0a43b"
                />
              </g>
            );
          })}
        </>
      );
    }
    return null;
  }

  if (config.hair === "buzz") {
    return (
      <>
        <path
          d="M63 88 Q66 39 110 39 Q154 39 157 88 Q142 72 110 72 Q78 72 63 88 Z"
          fill={color}
          opacity="0.88"
        />
        <path
          d="M78 62 Q96 52 124 55"
          fill="none"
          stroke="#fff"
          strokeOpacity="0.12"
          strokeWidth="3"
          strokeLinecap="round"
        />
      </>
    );
  }
  if (config.hair === "fade") {
    return (
      <>
        <path
          d="M66 84 Q68 44 110 44 Q152 44 154 84 Q144 68 110 68 Q76 68 66 84 Z"
          fill={color}
        />
        <path d="M66 86 Q68 74 76 70 L76 88 Z" fill={color} opacity="0.28" />
        <path
          d="M154 86 Q152 74 144 70 L144 88 Z"
          fill={color}
          opacity="0.28"
        />
        <path
          d="M84 58 Q102 50 126 54"
          fill="none"
          stroke="#fff"
          strokeOpacity="0.13"
          strokeWidth="3"
          strokeLinecap="round"
        />
      </>
    );
  }
  if (config.hair === "curly") {
    return (
      <>
        <circle cx="76" cy="58" r="15" fill={color} />
        <circle cx="96" cy="46" r="16" fill={color} />
        <circle cx="122" cy="46" r="16" fill={color} />
        <circle cx="144" cy="60" r="15" fill={color} />
        <circle cx="86" cy="72" r="10" fill={color} />
        <circle cx="134" cy="72" r="10" fill={color} />
        <circle cx="94" cy="52" r="4" fill="#fff" opacity="0.12" />
      </>
    );
  }
  if (config.hair === "afro") {
    return (
      <>
        <path
          d="M66 88 Q66 58 110 53 Q154 58 154 88 Q144 72 124 68 Q110 74 96 68 Q80 72 66 88 Z"
          fill={color}
        />
        <path
          d="M88 62 Q100 58 112 60"
          fill="none"
          stroke="#fff"
          strokeOpacity="0.14"
          strokeWidth="3"
          strokeLinecap="round"
        />
      </>
    );
  }
  if (config.hair === "braids") {
    return (
      <>
        <path
          d="M64 88 Q66 43 110 42 Q154 43 156 88 Q146 66 128 62 Q119 72 110 62 Q101 72 92 62 Q76 68 64 88 Z"
          fill={color}
        />
        <path
          d="M104 51 Q99 60 84 65 M116 51 Q121 60 136 65 M107 46 Q110 43 113 46"
          fill="none"
          stroke="#fff"
          strokeOpacity="0.22"
          strokeWidth="2"
          strokeLinecap="round"
        />
      </>
    );
  }
  if (config.hair === "mohawk") {
    return (
      <>
        <path
          d="M66 86 Q68 48 110 46 Q152 48 154 86 Q140 72 110 72 Q80 72 66 86 Z"
          fill={color}
          opacity="0.22"
        />
        <path
          d="M103 68 Q97 46 104 30 Q112 22 118 35 Q128 38 125 52 Q122 61 119 68 Q111 63 103 68 Z"
          fill={color}
        />
        <path
          d="M108 38 Q112 32 116 39"
          fill="none"
          stroke="#fff"
          strokeOpacity="0.2"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
      </>
    );
  }
  if (config.hair === "sidepart") {
    return (
      <>
        <path
          d="M64 88 Q62 44 108 42 Q146 40 156 74 Q158 86 154 93 Q148 70 132 64 Q116 78 96 70 Q78 72 64 88 Z"
          fill={color}
        />
        <path
          d="M98 62 Q88 68 78 70 M112 52 Q128 52 138 58"
          fill="none"
          stroke="#fff"
          strokeOpacity="0.18"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
      </>
    );
  }
  if (config.hair === "pixie") {
    return (
      <>
        <path
          d="M64 87 Q65 43 108 42 Q145 42 153 73 Q146 66 136 63 Q122 76 104 68 Q82 68 64 87 Z"
          fill={color}
        />
        <path
          d="M112 54 Q128 53 140 60"
          fill="none"
          stroke="#fff"
          strokeOpacity="0.16"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
      </>
    );
  }
  if (config.hair === "bob") {
    return (
      <path
        d="M63 89 Q63 43 110 42 Q157 43 157 89 Q150 68 130 62 Q116 76 98 68 Q78 72 63 89 Z"
        fill={color}
      />
    );
  }
  if (config.hair === "wavy") {
    return (
      <path
        d="M63 89 Q63 42 110 42 Q157 42 157 89 Q149 72 134 64 Q122 78 110 70 Q96 82 82 68 Q70 74 63 89 Z"
        fill={color}
      />
    );
  }
  if (config.hair === "long") {
    return (
      <path
        d="M63 86 Q65 42 110 42 Q155 42 157 86 Q146 64 130 62 Q118 74 98 66 Q78 70 63 86 Z"
        fill={color}
      />
    );
  }
  if (config.hair === "ponytail") {
    return (
      <>
        <path
          d="M63 88 Q66 42 110 42 Q146 42 156 70 Q146 60 130 60 Q116 74 98 68 Q80 70 63 88 Z"
          fill={color}
        />
        <path
          d="M132 64 Q142 64 150 68"
          fill="none"
          stroke="#fff"
          strokeOpacity="0.18"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
      </>
    );
  }
  if (config.hair === "bun") {
    return (
      <path
        d="M66 86 Q68 44 110 44 Q152 44 154 86 Q143 63 110 62 Q77 63 66 86 Z"
        fill={color}
      />
    );
  }
  return (
    <path
      d="M64 88 Q66 44 110 44 Q154 44 156 88 Q146 68 132 64 Q118 75 102 68 Q80 72 64 88 Z"
      fill={color}
    />
  );
}

function Hat({ config }: { config: AvatarConfig }) {
  if (config.hat === "none") return null;
  const color = avatarColor("hatColor", config.hatColor);
  if (config.hat === "cap") {
    return (
      <>
        <path d="M68 66 Q74 35 110 35 Q146 35 152 66 Z" fill={color} />
        <path
          d="M68 64 Q52 64 42 74 Q64 75 78 70 Z"
          fill={color}
          opacity="0.86"
        />
        <path
          d="M100 36 Q110 32 120 36"
          fill="none"
          stroke="#fff"
          strokeOpacity="0.3"
          strokeWidth="3"
          strokeLinecap="round"
        />
        <circle cx="110" cy="38" r="3" fill="#fff" opacity="0.32" />
      </>
    );
  }
  if (config.hat === "beanie") {
    return (
      <>
        <path d="M68 68 Q74 29 110 29 Q146 29 152 68 Z" fill={color} />
        <rect x="63" y="62" width="94" height="15" rx="7.5" fill={color} />
        <path
          d="M64 69 H156"
          stroke="#fff"
          strokeOpacity="0.22"
          strokeWidth="2"
        />
        <path
          d="M84 54 Q110 47 136 54"
          fill="none"
          stroke="#fff"
          strokeOpacity="0.16"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
      </>
    );
  }
  if (config.hat === "bucket") {
    return (
      <>
        <path
          d="M64 64 Q68 25 110 25 Q152 25 156 64 L158 76 Q110 84 62 76 Z"
          fill={color}
        />
        <path
          d="M62 64 Q110 76 158 64 Q176 76 166 82 Q110 86 54 82 Q44 76 62 64 Z"
          fill={color}
          opacity="0.92"
        />
        <path
          d="M68 69 Q110 80 152 69"
          fill="none"
          stroke="#fff"
          strokeOpacity="0.16"
          strokeWidth="2"
        />
      </>
    );
  }
  return (
    <>
      <path d="M76 62 Q84 29 110 29 Q136 29 144 62 Z" fill={color} />
      <ellipse cx="110" cy="64" rx="72" ry="13" fill={color} />
      <ellipse cx="110" cy="62" rx="43" ry="7" fill="#fff" opacity="0.13" />
      <path
        d="M74 65 Q110 74 146 65"
        fill="none"
        stroke="#000"
        strokeOpacity="0.14"
        strokeWidth="2"
      />
    </>
  );
}

function Accessory({ config }: { config: AvatarConfig }) {
  if (config.accessory === "none") return null;
  if (config.accessory === "glasses") {
    return (
      <>
        <circle
          cx="90"
          cy="92"
          r="12"
          fill="#fff"
          fillOpacity="0.12"
          stroke="#263238"
          strokeWidth="3"
        />
        <circle
          cx="130"
          cy="92"
          r="12"
          fill="#fff"
          fillOpacity="0.12"
          stroke="#263238"
          strokeWidth="3"
        />
        <path
          d="M102 92 Q110 88 118 92 M78 88 L66 85 M142 88 L154 85"
          fill="none"
          stroke="#263238"
          strokeWidth="3"
          strokeLinecap="round"
        />
      </>
    );
  }
  if (config.accessory === "sunglasses") {
    return (
      <>
        <path
          d="M75 86 H103 V94 Q103 105 89 105 Q75 105 75 94 Z"
          fill="#1f2937"
        />
        <path
          d="M117 86 H145 V94 Q145 105 131 105 Q117 105 117 94 Z"
          fill="#1f2937"
        />
        <path
          d="M103 89 Q110 86 117 89 M75 88 L65 85 M145 88 L155 85"
          fill="none"
          stroke="#1f2937"
          strokeWidth="3"
          strokeLinecap="round"
        />
        <path
          d="M82 89 L88 98 M124 89 L130 98"
          stroke="#fff"
          strokeOpacity="0.28"
          strokeWidth="2"
          strokeLinecap="round"
        />
      </>
    );
  }
  if (config.accessory === "headphones") {
    return (
      <>
        <path
          d="M62 94 Q62 34 110 34 Q158 34 158 94"
          fill="none"
          stroke="#334155"
          strokeWidth="7"
          strokeLinecap="round"
        />
        <rect x="53" y="80" width="17" height="32" rx="8.5" fill="#334155" />
        <rect x="150" y="80" width="17" height="32" rx="8.5" fill="#334155" />
        <rect x="57" y="86" width="5" height="20" rx="2.5" fill="#64748b" />
        <rect x="158" y="86" width="5" height="20" rx="2.5" fill="#64748b" />
      </>
    );
  }
  if (config.accessory === "scarf") {
    return (
      <>
        <path
          d="M78 131 Q110 148 142 131 Q151 146 140 159 Q110 172 80 159 Q69 146 78 131 Z"
          fill="#c2410c"
        />
        <path d="M132 155 L145 196 L126 199 L118 162 Z" fill="#c2410c" />
        <path
          d="M84 142 Q110 154 136 142"
          fill="none"
          stroke="#fff"
          strokeOpacity="0.25"
          strokeWidth="3"
        />
        <path
          d="M127 184 L140 181 M130 192 L143 189"
          stroke="#fff"
          strokeOpacity="0.25"
          strokeWidth="2"
        />
      </>
    );
  }
  return (
    <>
      <path
        d="M82 148 Q110 168 138 148"
        fill="none"
        stroke="#d4a017"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
      <circle cx="110" cy="162" r="5" fill="#d4a017" />
      <circle cx="108.5" cy="160.5" r="1.5" fill="#fff" opacity="0.5" />
    </>
  );
}

function NeckAssembly({
  palette,
  scale,
  strings,
  tunersPerSide,
}: {
  palette: InstrumentPalette;
  scale: number;
  strings: number;
  tunersPerSide: number;
}) {
  const neckLength = 38 * scale;
  const headLength = 24 * scale;
  const headWidth = 17 * scale;
  return (
    <g transform="translate(121 176) rotate(-42)">
      <rect
        x="-4"
        y="-4.5"
        width={neckLength + 4}
        height="9"
        rx="2.5"
        fill={palette.neck}
      />
      {Array.from({ length: Math.floor(neckLength / 8) }).map((_, index) => (
        <path
          key={index}
          d={`M${4 + index * 8} -4 V4`}
          stroke="#fff"
          strokeOpacity="0.22"
          strokeWidth="1"
        />
      ))}
      <rect
        x={neckLength}
        y={-headWidth / 2}
        width={headLength}
        height={headWidth}
        rx={4 * scale}
        fill={palette.dark}
      />
      {Array.from({ length: tunersPerSide }).map((_, index) => {
        const x = neckLength + 5 * scale + index * (6.5 * scale);
        return (
          <g key={index}>
            <circle cx={x} cy={-headWidth / 2 - 2.2} r="2" fill="#cbd5e1" />
            <circle cx={x} cy={headWidth / 2 + 2.2} r="2" fill="#cbd5e1" />
          </g>
        );
      })}
      {Array.from({ length: strings }).map((_, index) => {
        const y = -3 + (index * 6) / Math.max(1, strings - 1);
        return (
          <path
            key={index}
            d={`M-10 ${y} L${neckLength + headLength - 5 * scale} ${y * 0.8}`}
            stroke="#e2e8f0"
            strokeWidth="0.8"
            opacity="0.82"
          />
        );
      })}
    </g>
  );
}

function Instrument({ config, skin }: { config: AvatarConfig; skin: string }) {
  if (config.instrument === "none") return null;
  const palette =
    INSTRUMENT_PALETTES[config.instrumentColor] ?? INSTRUMENT_PALETTES.wood;

  if (config.instrument === "microphone") {
    return (
      <>
        <g transform="rotate(16 147 196)">
          <rect
            x="143"
            y="171"
            width="9"
            height="54"
            rx="4.5"
            fill={palette.body}
          />
          <rect
            x="143"
            y="194"
            width="9"
            height="4"
            fill="#000"
            opacity="0.2"
          />
          <circle cx="147.5" cy="163" r="12.5" fill="#475569" />
          <path
            d="M140 157 H155 M138.5 163 H156.5 M140 169 H155"
            stroke="#cbd5e1"
            strokeWidth="1.6"
          />
          <path
            d="M143 154 Q147.5 151 152 154"
            stroke="#fff"
            strokeOpacity="0.35"
            strokeWidth="2"
            fill="none"
            strokeLinecap="round"
          />
        </g>
        <circle cx="152" cy="203" r="8" fill={skin} />
        <path
          d="M147 200 Q152 202 157 200"
          stroke="#000"
          strokeOpacity="0.12"
          strokeWidth="1.5"
          fill="none"
        />
      </>
    );
  }

  if (config.instrument === "drumsticks") {
    return (
      <>
        <path
          d="M58 218 L136 146"
          stroke={palette.dark}
          strokeWidth="6"
          strokeLinecap="round"
        />
        <path
          d="M162 218 L84 146"
          stroke={palette.body}
          strokeWidth="6"
          strokeLinecap="round"
        />
        <circle cx="68" cy="208" r="7.5" fill={skin} />
        <circle cx="152" cy="208" r="7.5" fill={skin} />
      </>
    );
  }

  if (config.instrument === "keyboard") {
    return (
      <>
        <rect x="40" y="178" width="140" height="34" rx="7" fill="#1f2937" />
        <rect
          x="45"
          y="181"
          width="130"
          height="21"
          rx="3"
          fill={palette.body}
        />
        <rect x="48" y="184" width="124" height="18" rx="2" fill="#f8fafc" />
        <g fill="#111827">
          {[1, 2, 4, 5, 6, 8, 9, 11, 12].map((index) => (
            <rect
              key={index}
              x={51 + index * 9.1}
              y="184"
              width="4.4"
              height="10"
              rx="1"
            />
          ))}
        </g>
        <g stroke="#cbd5e1" strokeWidth="0.7">
          {Array.from({ length: 12 }).map((_, index) => (
            <path key={index} d={`M${58 + index * 9.1} 184 V202`} />
          ))}
        </g>
        <rect
          x="46"
          y="207"
          width="128"
          height="3"
          rx="1.5"
          fill={palette.dark}
        />
        <circle cx="68" cy="208" r="8" fill={skin} />
        <circle cx="152" cy="208" r="8" fill={skin} />
      </>
    );
  }

  if (config.instrument === "cajon") {
    return (
      <>
        <rect
          x="72"
          y="180"
          width="76"
          height="56"
          rx="8"
          fill={palette.body}
        />
        <rect
          x="79"
          y="187"
          width="62"
          height="42"
          rx="4"
          fill={palette.dark}
          opacity="0.35"
        />
        <circle cx="110" cy="203" r="9" fill={palette.dark} />
        <circle cx="110" cy="203" r="4" fill="#1f2937" />
        <path
          d="M86 191 H134"
          stroke="#fff"
          strokeOpacity="0.24"
          strokeWidth="2"
          strokeLinecap="round"
        />
        <path
          d="M72 230 H148"
          stroke="#000"
          strokeOpacity="0.18"
          strokeWidth="4"
        />
      </>
    );
  }

  const isBass = config.instrument === "bass";
  const isAcoustic = config.instrument === "acoustic";
  const isElectric = config.instrument === "guitar";
  const neckScale = isBass ? 1.38 : isAcoustic ? 0.92 : 1;
  const strings = isBass ? 4 : 6;
  const tunersPerSide = isBass ? 2 : 3;

  return (
    <>
      {isAcoustic ? (
        <>
          <ellipse
            cx="105"
            cy="184"
            rx="18"
            ry="21"
            transform="rotate(-25 105 184)"
            fill={palette.body}
          />
          <ellipse
            cx="115"
            cy="205"
            rx="24"
            ry="26"
            transform="rotate(-25 115 205)"
            fill={palette.body}
          />
          <path
            d="M85 197 Q96 182 114 178 Q127 178 130 190 Q116 186 104 194 Q93 202 84 216 Q80 206 85 197 Z"
            fill={palette.pickguard}
            opacity="0.9"
          />
          <circle cx="109" cy="194" r="10" fill={palette.dark} />
          <circle cx="109" cy="194" r="7.2" fill="#2a1c14" />
          <circle
            cx="109"
            cy="194"
            r="10"
            fill="none"
            stroke="#fff"
            strokeOpacity="0.25"
            strokeWidth="1.2"
          />
          <rect
            x="86"
            y="211"
            width="20"
            height="5"
            rx="2"
            transform="rotate(-25 96 213)"
            fill={palette.neck}
          />
        </>
      ) : (
        <>
          <path
            d="M87 184 Q93 168 110 172 Q122 162 136 172 Q147 179 140 191 L134 197 Q143 211 126 219 Q108 227 94 215 Q83 204 94 192 Z"
            fill={palette.body}
          />
          <path
            d="M106 176 Q118 169 130 177 Q137 183 132 191 L126 195 Q133 207 121 213 Q107 219 99 210 Q93 202 101 193 Z"
            fill={palette.pickguard}
            opacity={isBass ? "0.2" : "0.92"}
          />
          <rect
            x="104"
            y="186"
            width="17"
            height="6"
            rx="2.5"
            transform="rotate(-42 112 189)"
            fill={isBass ? palette.pickguard : "#1f2937"}
          />
          <rect
            x="112"
            y="198"
            width="17"
            height="6"
            rx="2.5"
            transform="rotate(-42 120 201)"
            fill={isBass ? palette.pickguard : "#1f2937"}
          />
          <rect
            x="125"
            y="203"
            width="12"
            height="7"
            rx="2"
            transform="rotate(-42 131 206)"
            fill={palette.dark}
          />
          <circle cx="136" cy="180" r="4.5" fill={palette.dark} />
          <circle cx="137.5" cy="180" r="2" fill="#e2e8f0" opacity="0.6" />
          {isElectric ? (
            <rect
              x="140"
              y="188"
              width="5"
              height="12"
              rx="2"
              transform="rotate(-42 142 194)"
              fill="#f8fafc"
            />
          ) : null}
        </>
      )}
      <NeckAssembly
        palette={palette}
        scale={neckScale}
        strings={strings}
        tunersPerSide={tunersPerSide}
      />
      <circle cx="128" cy="204" r={isBass ? 7.5 : 7} fill={skin} />
      <path
        d="M123 202 Q128 205 133 202"
        stroke="#000"
        strokeOpacity="0.12"
        strokeWidth="1.4"
        fill="none"
        strokeLinecap="round"
      />
    </>
  );
}

function TopAndArms({ config, skin }: { config: AvatarConfig; skin: string }) {
  const topColor = avatarColor("topColor", config.topColor);
  const isVest = config.top === "vest";
  const hideLeftHand =
    config.instrument === "drumsticks" || config.instrument === "keyboard";
  const hideRightHand =
    config.instrument === "microphone" ||
    config.instrument === "drumsticks" ||
    config.instrument === "keyboard";
  return (
    <>
      <path
        d="M78 158 Q64 180 68 204"
        stroke={skin}
        strokeWidth="14"
        strokeLinecap="round"
        fill="none"
      />
      <path
        d="M142 158 Q156 180 152 204"
        stroke={skin}
        strokeWidth="14"
        strokeLinecap="round"
        fill="none"
      />
      {isVest ? null : (
        <>
          <path
            d="M78 158 Q67 172 67 188"
            stroke={topColor}
            strokeWidth="17"
            strokeLinecap="round"
            fill="none"
          />
          <path
            d="M142 158 Q153 172 153 188"
            stroke={topColor}
            strokeWidth="17"
            strokeLinecap="round"
            fill="none"
          />
        </>
      )}
      {hideLeftHand ? null : <circle cx="68" cy="208" r="8" fill={skin} />}
      {hideRightHand ? null : <circle cx="152" cy="208" r="8" fill={skin} />}

      {isVest ? (
        <>
          <path
            d="M74 151 Q110 137 146 151 L150 207 Q110 217 70 207 Z"
            fill="#f4f4f0"
          />
          <path d="M84 149 L104 147 L108 210 L72 207 Z" fill={topColor} />
          <path d="M136 149 L116 147 L112 210 L148 207 Z" fill={topColor} />
          <path
            d="M110 148 V210"
            stroke="#000"
            strokeOpacity="0.16"
            strokeWidth="2"
          />
          <circle cx="110" cy="178" r="2" fill="#fff" fillOpacity="0.45" />
          <circle cx="110" cy="194" r="2" fill="#fff" fillOpacity="0.45" />
        </>
      ) : (
        <path
          d="M72 152 Q110 137 148 152 L152 207 Q110 218 68 207 Z"
          fill={topColor}
        />
      )}

      {config.top === "tshirt" ? (
        <>
          <path
            d="M88 148 Q110 164 132 148"
            fill="none"
            stroke="#000"
            strokeOpacity="0.18"
            strokeWidth="4"
            strokeLinecap="round"
          />
          <path
            d="M140 162 Q136 182 140 200"
            fill="none"
            stroke="#fff"
            strokeOpacity="0.14"
            strokeWidth="4"
            strokeLinecap="round"
          />
        </>
      ) : null}

      {config.top === "hoodie" ? (
        <>
          <path
            d="M80 146 Q110 131 140 146 Q138 159 110 162 Q82 159 80 146 Z"
            fill={topColor}
          />
          <path
            d="M88 146 Q110 155 132 146"
            fill="none"
            stroke="#000"
            strokeOpacity="0.2"
            strokeWidth="3"
            strokeLinecap="round"
          />
          <path
            d="M88 188 Q110 181 132 188 L132 205 Q110 212 88 205 Z"
            fill="#000"
            fillOpacity="0.12"
          />
          <path
            d="M103 157 L99 177 M117 157 L121 177"
            stroke="#fff"
            strokeOpacity="0.55"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <circle cx="99" cy="178" r="1.8" fill="#fff" fillOpacity="0.7" />
          <circle cx="121" cy="178" r="1.8" fill="#fff" fillOpacity="0.7" />
        </>
      ) : null}

      {config.top === "jacket" ? (
        <>
          <path
            d="M108 148 L84 158 L95 181 L109 170 Z"
            fill="#000"
            fillOpacity="0.18"
          />
          <path
            d="M112 148 L136 158 L125 181 L111 170 Z"
            fill="#000"
            fillOpacity="0.18"
          />
          <path
            d="M110 168 V210"
            stroke="#fff"
            strokeOpacity="0.42"
            strokeWidth="2"
          />
          <path
            d="M92 194 H104 M116 194 H128"
            stroke="#000"
            strokeOpacity="0.16"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <circle cx="103" cy="181" r="2" fill="#fff" fillOpacity="0.4" />
          <circle cx="117" cy="181" r="2" fill="#fff" fillOpacity="0.4" />
        </>
      ) : null}

      {config.top === "shirt" ? (
        <>
          <path d="M96 148 L110 164 L94 171 Z" fill="#fff" fillOpacity="0.82" />
          <path
            d="M124 148 L110 164 L126 171 Z"
            fill="#fff"
            fillOpacity="0.82"
          />
          <path
            d="M110 166 V210"
            stroke="#000"
            strokeOpacity="0.12"
            strokeWidth="1.5"
          />
          {[176, 188, 200].map((y) => (
            <circle key={y} cx="110" cy={y} r="1.8" fill="#1f2937" />
          ))}
        </>
      ) : null}
    </>
  );
}

function BottomAndShoes({
  config,
  skin,
}: {
  config: AvatarConfig;
  skin: string;
}) {
  const bottomColor = avatarColor("bottomColor", config.bottomColor);
  const shoeColor = avatarColor("shoeColor", config.shoeColor);
  const shoeDark = "#000";

  const shoes = (() => {
    if (config.shoes === "boots") {
      return (
        <>
          <rect x="76" y="216" width="30" height="29" rx="8" fill={shoeColor} />
          <rect
            x="112"
            y="216"
            width="30"
            height="29"
            rx="8"
            fill={shoeColor}
          />
          <path
            d="M76 235 H106 M112 235 H142"
            stroke={shoeDark}
            strokeOpacity="0.24"
            strokeWidth="3"
          />
          <path
            d="M78 222 H104 M114 222 H140"
            stroke="#fff"
            strokeOpacity="0.2"
            strokeWidth="2"
          />
          <path
            d="M84 228 H98 M120 228 H134"
            stroke="#fff"
            strokeOpacity="0.28"
            strokeWidth="1.6"
          />
        </>
      );
    }
    if (config.shoes === "sandals") {
      return (
        <>
          <rect
            x="77"
            y="235"
            width="29"
            height="9"
            rx="4.5"
            fill={shoeColor}
          />
          <rect
            x="112"
            y="235"
            width="29"
            height="9"
            rx="4.5"
            fill={shoeColor}
          />
          <path
            d="M80 235 L92 228 M104 235 L92 228 M116 235 L128 228 M140 235 L128 228"
            stroke={shoeColor}
            strokeWidth="4"
            strokeLinecap="round"
          />
        </>
      );
    }
    if (config.shoes === "dress") {
      return (
        <>
          <path
            d="M78 230 H105 L111 242 H72 Q71 236 78 230 Z"
            fill={shoeColor}
          />
          <path d="M113 230 H140 Q147 236 146 242 H112 Z" fill={shoeColor} />
          <path
            d="M74 240 H110 M114 240 H146"
            stroke="#fff"
            strokeOpacity="0.22"
            strokeWidth="1.5"
          />
        </>
      );
    }
    return (
      <>
        <path
          d="M75 229 Q75 221 84 221 H103 Q109 221 109 230 V240 H80 Q75 240 75 234 Z"
          fill={shoeColor}
        />
        <path
          d="M111 229 Q111 221 120 221 H139 Q145 221 145 230 V240 H116 Q111 240 111 234 Z"
          fill={shoeColor}
        />
        <path
          d="M75 238 H109 M111 238 H145"
          stroke={shoeDark}
          strokeOpacity="0.2"
          strokeWidth="3"
        />
        <path
          d="M84 226 L96 231 M120 226 L132 231"
          stroke={shoeDark}
          strokeOpacity="0.28"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
      </>
    );
  })();

  return (
    <>
      {config.bottom === "skirt" ? (
        <>
          <rect x="85" y="208" width="17" height="30" rx="8" fill={skin} />
          <rect x="118" y="208" width="17" height="30" rx="8" fill={skin} />
          <path
            d="M75 196 Q110 204 145 196 L157 227 Q110 237 63 227 Z"
            fill={bottomColor}
          />
          <path
            d="M95 200 L89 230 M110 201 V231 M125 200 L131 230"
            stroke="#000"
            strokeOpacity="0.14"
            strokeWidth="2"
          />
          <path
            d="M75 196 Q110 204 145 196"
            fill="none"
            stroke="#000"
            strokeOpacity="0.12"
            strokeWidth="2"
          />
        </>
      ) : config.bottom === "shorts" ? (
        <>
          <rect x="84" y="218" width="18" height="20" rx="8" fill={skin} />
          <rect x="118" y="218" width="18" height="20" rx="8" fill={skin} />
          <rect
            x="75"
            y="198"
            width="35"
            height="28"
            rx="10"
            fill={bottomColor}
          />
          <rect
            x="110"
            y="198"
            width="35"
            height="28"
            rx="10"
            fill={bottomColor}
          />
          <path
            d="M110 201 V224"
            stroke="#000"
            strokeOpacity="0.14"
            strokeWidth="2"
          />
          <path
            d="M82 204 H101 M119 204 H138"
            stroke="#fff"
            strokeOpacity="0.12"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </>
      ) : (
        <>
          <rect
            x="78"
            y="199"
            width="28"
            height="41"
            rx="9"
            fill={bottomColor}
          />
          <rect
            x="114"
            y="199"
            width="28"
            height="41"
            rx="9"
            fill={bottomColor}
          />
          <path
            d="M110 201 V231"
            stroke="#000"
            strokeOpacity="0.16"
            strokeWidth="2"
          />
          <path
            d="M85 206 V230 M135 206 V230"
            stroke="#fff"
            strokeOpacity="0.12"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
        </>
      )}
      {shoes}
    </>
  );
}

export function MusicianAvatar({
  config,
  size = 64,
  className,
  decorative = false,
  label,
  instrumentPulseKey,
}: {
  config?: Partial<AvatarConfig> | null;
  size?: number;
  className?: string;
  decorative?: boolean;
  label?: string;
  instrumentPulseKey?: number;
}) {
  const values = parseAvatarConfig(config ?? AVATAR_DEFAULTS);
  const skin = avatarColor("skin", values.skin);
  const height = Math.round((size * 260) / 220);
  return (
    <svg
      viewBox="0 0 220 260"
      width={size}
      height={height}
      role={decorative ? "presentation" : "img"}
      aria-hidden={decorative || undefined}
      aria-label={decorative ? undefined : (label ?? "Avatar de músico")}
      focusable="false"
      className={cn("shrink-0 overflow-visible", className)}
    >
      <circle cx="110" cy="126" r="106" fill="#eaf4f1" />
      <circle cx="174" cy="48" r="19" fill="#d7ebe4" opacity="0.82" />
      <circle cx="44" cy="184" r="13" fill="#d7ebe4" opacity="0.72" />
      <path
        d="M42 78 Q56 52 84 44"
        fill="none"
        stroke="#c7e2da"
        strokeWidth="5"
        strokeLinecap="round"
        opacity="0.7"
      />
      <ellipse cx="110" cy="245" rx="48" ry="7" fill="#0f172a" opacity="0.09" />
      <g data-avatar-character="true">
        <Hair config={values} hairBack />
        <BottomAndShoes config={values} skin={skin} />
        <TopAndArms config={values} skin={skin} />
        <rect x="100" y="129" width="20" height="20" rx="6" fill={skin} />
        <Face config={values} skin={skin} />
        <Makeup config={values} />
        <FacialHair config={values} />
        <Hair config={values} />
        <Hat config={values} />
        <Accessory config={values} />
        <g
          key={instrumentPulseKey}
          className={
            instrumentPulseKey && values.instrument !== "none"
              ? "avatar-instrument-play"
              : undefined
          }
        >
          <Instrument config={values} skin={skin} />
        </g>
      </g>
    </svg>
  );
}
