"use client";

import { motion, useReducedMotion } from "motion/react";
import type { ReactNode } from "react";
import type { InstallStepId } from "@/lib/pwa/install-tutorial";

const FONT = "var(--font-sans)";

function PulseRing({
  cx,
  cy,
  r,
  reduced,
  color = "var(--primary)",
}: {
  cx: number;
  cy: number;
  r: number;
  reduced: boolean;
  color?: string;
}) {
  if (reduced) {
    return (
      <circle
        cx={cx}
        cy={cy}
        r={r + 4}
        fill="none"
        stroke={color}
        strokeWidth={1.25}
        opacity={0.45}
      />
    );
  }
  return (
    <motion.circle
      cx={cx}
      cy={cy}
      fill="none"
      stroke={color}
      strokeWidth={1.5}
      initial={{ r, opacity: 0.6 }}
      animate={{ r: [r, r + 12], opacity: [0.6, 0] }}
      transition={{ duration: 1.8, repeat: Infinity, ease: "easeOut" }}
    />
  );
}

function TapDot({
  cx,
  cy,
  reduced,
  color = "var(--primary)",
}: {
  cx: number;
  cy: number;
  reduced: boolean;
  color?: string;
}) {
  if (reduced) {
    return <circle cx={cx} cy={cy} r={3.5} fill={color} />;
  }
  return (
    <motion.circle
      cx={cx}
      cy={cy}
      fill={color}
      animate={{ scale: [0.85, 1.15, 0.85], opacity: [0.75, 1, 0.75] }}
      transition={{ duration: 1.8, repeat: Infinity, ease: "easeInOut" }}
      style={{ transformOrigin: `${cx}px ${cy}px` }}
    />
  );
}

function DrawFrame({
  reduced,
  children,
}: {
  reduced: boolean;
  children: ReactNode;
}) {
  return (
    <svg
      viewBox="0 0 320 180"
      className="h-full w-full"
      aria-hidden="true"
      data-reduced-motion={reduced ? "true" : "false"}
    >
      {children}
    </svg>
  );
}

function BrandBars({
  x,
  y,
  color = "var(--primary-foreground)",
}: {
  x: number;
  y: number;
  color?: string;
}) {
  return (
    <g fill={color}>
      <rect x={x} y={y} width={2.6} height={11} rx={1.3} />
      <rect x={x + 5} y={y + 3} width={2.6} height={8} rx={1.3} />
      <rect x={x + 10} y={y + 1.5} width={2.6} height={9.5} rx={1.3} />
    </g>
  );
}

function ShareIcon({
  cx,
  cy,
  color = "var(--primary)",
}: {
  cx: number;
  cy: number;
  color?: string;
}) {
  return (
    <g
      fill="none"
      stroke={color}
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={`M${cx - 5} ${cy - 1}v-4a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v4`} />
      <path d={`M${cx} ${cy + 4}v-12`} />
      <path d={`M${cx - 3.5} ${cy - 4.5}L${cx} ${cy - 8}l3.5 3.5`} />
    </g>
  );
}

function ShareIllustration() {
  const reduced = Boolean(useReducedMotion());
  return (
    <DrawFrame reduced={reduced}>
      <rect
        x={36}
        y={6}
        width={248}
        height={168}
        rx={22}
        fill="var(--card)"
        stroke="var(--border)"
        strokeWidth={1.5}
      />
      <rect x={54} y={18} width={26} height={4} rx={2} fill="var(--border)" />
      <rect
        x={96}
        y={13}
        width={128}
        height={20}
        rx={10}
        fill="var(--secondary)"
      />
      <circle cx={108} cy={23} r={2.5} fill="var(--muted-foreground)" />
      <rect
        x={116}
        y={21}
        width={70}
        height={4}
        rx={2}
        fill="var(--muted-foreground)"
        opacity={0.45}
      />
      <rect
        x={56}
        y={50}
        width={128}
        height={10}
        rx={5}
        fill="var(--foreground)"
        opacity={0.18}
      />
      <rect x={56} y={68} width={94} height={5} rx={2.5} fill="var(--border)" />
      <rect
        x={56}
        y={84}
        width={208}
        height={32}
        rx={10}
        fill="var(--secondary)"
      />
      <rect
        x={56}
        y={84}
        width={208}
        height={32}
        rx={10}
        fill="none"
        stroke="var(--border)"
      />
      <rect
        x={52}
        y={126}
        width={216}
        height={36}
        rx={18}
        fill="var(--secondary)"
      />
      <g
        fill="none"
        stroke="var(--muted-foreground)"
        strokeWidth={1.6}
        strokeLinecap="round"
        strokeLinejoin="round"
        opacity={0.7}
      >
        <path d="M82 139l-5 5 5 5" />
        <path d="M110 139l5 5-5 5" />
        <rect x={204} y={139} width={11} height={11} rx={2} />
        <path d="M208 139v-3M212 139v-3" />
        <rect x={236} y={139} width={8} height={8} rx={1.5} />
        <rect x={241} y={143} width={8} height={8} rx={1.5} />
      </g>
      <circle cx={160} cy={144} r={14} fill="var(--accent)" />
      <ShareIcon cx={160} cy={144} />
      <PulseRing cx={160} cy={144} r={15} reduced={reduced} />
      <TapDot cx={160} cy={144} reduced={reduced} />
      <rect
        x={116}
        y={94}
        width={88}
        height={24}
        rx={12}
        fill="var(--foreground)"
      />
      <path d="M160 118l-5 6h10z" fill="var(--foreground)" />
      <text
        x={160}
        y={110}
        textAnchor="middle"
        fontFamily={FONT}
        fontSize={10.5}
        fontWeight={600}
        fill="var(--background)"
      >
        Partilhar
      </text>
    </DrawFrame>
  );
}

function AddToHomeIllustration() {
  const reduced = Boolean(useReducedMotion());
  return (
    <DrawFrame reduced={reduced}>
      <rect
        x={22}
        y={10}
        width={276}
        height={166}
        rx={20}
        fill="var(--card)"
        stroke="var(--border)"
        strokeWidth={1.5}
      />
      <rect x={144} y={19} width={32} height={4} rx={2} fill="var(--border)" />
      {[0, 1, 2, 3].map((index) => {
        const cx = 62 + index * 66;
        return (
          <g key={cx}>
            <circle cx={cx} cy={46} r={13} fill="var(--secondary)" />
            <rect
              x={cx - 12}
              y={64}
              width={24}
              height={4}
              rx={2}
              fill="var(--border)"
            />
          </g>
        );
      })}
      <line x1={38} y1={78} x2={282} y2={78} stroke="var(--border)" />
      {[90, 114].map((y) => (
        <g key={y}>
          <rect
            x={42}
            y={y}
            width={20}
            height={20}
            rx={6}
            fill="var(--secondary)"
          />
          <rect
            x={72}
            y={y + 8}
            width={indexBarWidth(y)}
            height={5}
            rx={2.5}
            fill="var(--border)"
          />
        </g>
      ))}
      <rect
        x={32}
        y={136}
        width={256}
        height={30}
        rx={11}
        fill="var(--accent)"
        stroke="var(--primary)"
        strokeWidth={1.25}
      />
      <g
        fill="none"
        stroke="var(--accent-foreground)"
        strokeWidth={1.6}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <rect x={44} y={145} width={12} height={12} rx={3} />
        <path d="M50 148v6M47 151h6" />
      </g>
      <text
        x={66}
        y={155}
        fontFamily={FONT}
        fontSize={11}
        fontWeight={600}
        fill="var(--accent-foreground)"
      >
        Adicionar à Ecrã de Início
      </text>
      <PulseRing
        cx={272}
        cy={151}
        r={5}
        reduced={reduced}
        color="var(--accent-foreground)"
      />
      <TapDot
        cx={272}
        cy={151}
        reduced={reduced}
        color="var(--accent-foreground)"
      />
    </DrawFrame>
  );
}

function indexBarWidth(y: number) {
  return y === 90 ? 112 : 88;
}

function ConfirmAddIllustration() {
  const reduced = Boolean(useReducedMotion());
  return (
    <DrawFrame reduced={reduced}>
      <rect
        x={52}
        y={16}
        width={216}
        height={148}
        rx={20}
        fill="var(--card)"
        stroke="var(--border)"
        strokeWidth={1.5}
      />
      <rect
        x={144}
        y={30}
        width={32}
        height={32}
        rx={9}
        fill="var(--primary)"
      />
      <BrandBars x={151} y={40.5} />
      <text
        x={160}
        y={78}
        textAnchor="middle"
        fontFamily={FONT}
        fontSize={10.5}
        fontWeight={600}
        fill="var(--foreground)"
      >
        Adicionar à Ecrã de Início
      </text>
      <rect
        x={72}
        y={87}
        width={176}
        height={23}
        rx={7}
        fill="var(--secondary)"
        stroke="var(--border)"
      />
      <text
        x={82}
        y={102}
        fontFamily={FONT}
        fontSize={10}
        fill="var(--foreground)"
      >
        Cântico
      </text>
      <rect
        x={72}
        y={120}
        width={82}
        height={28}
        rx={9}
        fill="var(--secondary)"
      />
      <text
        x={113}
        y={138}
        textAnchor="middle"
        fontFamily={FONT}
        fontSize={10.5}
        fontWeight={500}
        fill="var(--muted-foreground)"
      >
        Cancelar
      </text>
      <rect
        x={166}
        y={120}
        width={82}
        height={28}
        rx={9}
        fill="var(--primary)"
      />
      <text
        x={207}
        y={138}
        textAnchor="middle"
        fontFamily={FONT}
        fontSize={10.5}
        fontWeight={600}
        fill="var(--primary-foreground)"
      >
        Adicionar
      </text>
      <PulseRing cx={207} cy={134} r={16} reduced={reduced} />
      <TapDot
        cx={207}
        cy={134}
        reduced={reduced}
        color="var(--primary-foreground)"
      />
    </DrawFrame>
  );
}

function HomeScreenIllustration() {
  const reduced = Boolean(useReducedMotion());
  const columns = [66, 118, 170, 222];
  const rows = [22, 66];
  const highlighted = { x: 118, y: 66 };
  return (
    <DrawFrame reduced={reduced}>
      <rect
        x={36}
        y={4}
        width={248}
        height={172}
        rx={22}
        fill="var(--card)"
        stroke="var(--border)"
        strokeWidth={1.5}
      />
      {rows.map((y) =>
        columns.map((x) => {
          const isTarget = x === highlighted.x && y === highlighted.y;
          if (isTarget) {
            return (
              <g key={`${x}-${y}`}>
                <rect
                  x={x}
                  y={y}
                  width={34}
                  height={34}
                  rx={10}
                  fill="var(--primary)"
                />
                <BrandBars x={x + 9} y={y + 11} />
              </g>
            );
          }
          return (
            <g key={`${x}-${y}`}>
              <rect
                x={x}
                y={y}
                width={34}
                height={34}
                rx={10}
                fill="var(--secondary)"
                stroke="var(--border)"
              />
              <rect
                x={x + 11}
                y={y + 11}
                width={12}
                height={12}
                rx={4}
                fill="var(--border)"
              />
            </g>
          );
        }),
      )}
      <text
        x={135}
        y={114}
        textAnchor="middle"
        fontFamily={FONT}
        fontSize={9.5}
        fontWeight={600}
        fill="var(--foreground)"
      >
        Cântico
      </text>
      <PulseRing cx={135} cy={83} r={20} reduced={reduced} />
      <TapDot
        cx={135}
        cy={83}
        reduced={reduced}
        color="var(--primary-foreground)"
      />
      <rect
        x={58}
        y={136}
        width={204}
        height={34}
        rx={15}
        fill="var(--secondary)"
      />
      {[0, 1, 2, 3].map((index) => (
        <rect
          key={index}
          x={78 + index * 46}
          y={143}
          width={22}
          height={22}
          rx={7}
          fill="var(--card)"
          stroke="var(--border)"
        />
      ))}
    </DrawFrame>
  );
}

function OpenSafariIllustration() {
  const reduced = Boolean(useReducedMotion());
  return (
    <DrawFrame reduced={reduced}>
      <rect
        x={62}
        y={52}
        width={64}
        height={64}
        rx={18}
        fill="var(--card)"
        stroke="var(--border)"
        strokeWidth={1.5}
      />
      <g
        fill="none"
        stroke="var(--muted-foreground)"
        strokeWidth={1.6}
        opacity={0.75}
      >
        <circle cx={94} cy={84} r={16} />
        <ellipse cx={94} cy={84} rx={7} ry={16} />
        <path d="M78 84h32" />
      </g>
      <motion.path
        d="M136 84h40"
        fill="none"
        stroke="var(--primary)"
        strokeWidth={2}
        strokeLinecap="round"
        strokeDasharray="5 6"
        initial={{ strokeDashoffset: 22 }}
        animate={reduced ? undefined : { strokeDashoffset: [22, 0] }}
        transition={{ duration: 0.9, repeat: Infinity, ease: "linear" }}
      />
      <path
        d="M172 78l6 6-6 6"
        fill="none"
        stroke="var(--primary)"
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <rect
        x={194}
        y={52}
        width={64}
        height={64}
        rx={18}
        fill="var(--primary)"
      />
      <g
        fill="none"
        stroke="var(--primary-foreground)"
        strokeWidth={1.8}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <circle cx={226} cy={84} r={17} />
        <path d="M226 67l5.5 13.5L218 75z" fill="var(--primary-foreground)" />
        <path d="M226 101l-5.5-13.5L233.5 93z" />
      </g>
      <PulseRing cx={226} cy={84} r={34} reduced={reduced} />
      <text
        x={226}
        y={140}
        textAnchor="middle"
        fontFamily={FONT}
        fontSize={11}
        fontWeight={600}
        fill="var(--foreground)"
      >
        Safari
      </text>
      <text
        x={94}
        y={140}
        textAnchor="middle"
        fontFamily={FONT}
        fontSize={10}
        fill="var(--muted-foreground)"
      >
        Navegador atual
      </text>
    </DrawFrame>
  );
}

function ChromeMenuIllustration() {
  const reduced = Boolean(useReducedMotion());
  return (
    <DrawFrame reduced={reduced}>
      <rect
        x={20}
        y={10}
        width={280}
        height={44}
        rx={14}
        fill="var(--card)"
        stroke="var(--border)"
        strokeWidth={1.5}
      />
      <rect
        x={32}
        y={21}
        width={196}
        height={22}
        rx={11}
        fill="var(--secondary)"
      />
      <circle
        cx={44}
        cy={32}
        r={3}
        fill="var(--muted-foreground)"
        opacity={0.6}
      />
      <rect
        x={54}
        y={29}
        width={110}
        height={6}
        rx={3}
        fill="var(--muted-foreground)"
        opacity={0.35}
      />
      <circle cx={276} cy={23} r={2.2} fill="var(--foreground)" />
      <circle cx={276} cy={32} r={2.2} fill="var(--foreground)" />
      <circle cx={276} cy={41} r={2.2} fill="var(--foreground)" />
      <PulseRing cx={276} cy={32} r={12} reduced={reduced} />
      <TapDot cx={276} cy={32} reduced={reduced} />
      <rect
        x={20}
        y={64}
        width={280}
        height={104}
        rx={14}
        fill="var(--card)"
        stroke="var(--border)"
        strokeWidth={1.5}
      />
      <rect
        x={42}
        y={84}
        width={136}
        height={10}
        rx={5}
        fill="var(--foreground)"
        opacity={0.16}
      />
      <rect
        x={42}
        y={104}
        width={100}
        height={5}
        rx={2.5}
        fill="var(--border)"
      />
      <rect
        x={42}
        y={122}
        width={236}
        height={30}
        rx={9}
        fill="var(--secondary)"
      />
    </DrawFrame>
  );
}

function SamsungMenuIllustration() {
  const reduced = Boolean(useReducedMotion());
  return (
    <DrawFrame reduced={reduced}>
      <rect
        x={20}
        y={14}
        width={280}
        height={36}
        rx={13}
        fill="var(--card)"
        stroke="var(--border)"
        strokeWidth={1.5}
      />
      <rect
        x={34}
        y={23}
        width={182}
        height={18}
        rx={9}
        fill="var(--secondary)"
      />
      <circle
        cx={45}
        cy={32}
        r={2.5}
        fill="var(--muted-foreground)"
        opacity={0.6}
      />
      <rect
        x={54}
        y={30}
        width={92}
        height={4}
        rx={2}
        fill="var(--muted-foreground)"
        opacity={0.35}
      />
      <circle cx={276} cy={32} r={2} fill="var(--muted-foreground)" />
      <circle cx={284} cy={32} r={2} fill="var(--muted-foreground)" />
      <rect
        x={20}
        y={60}
        width={280}
        height={62}
        rx={14}
        fill="var(--card)"
        stroke="var(--border)"
        strokeWidth={1.5}
      />
      <rect
        x={42}
        y={78}
        width={128}
        height={9}
        rx={4.5}
        fill="var(--foreground)"
        opacity={0.16}
      />
      <rect x={42} y={96} width={84} height={5} rx={2.5} fill="var(--border)" />
      <rect
        x={20}
        y={132}
        width={280}
        height={36}
        rx={14}
        fill="var(--card)"
        stroke="var(--border)"
        strokeWidth={1.5}
      />
      <g
        fill="none"
        stroke="var(--muted-foreground)"
        strokeWidth={1.6}
        strokeLinecap="round"
        strokeLinejoin="round"
        opacity={0.75}
      >
        <path d="M52 144l-5 6 5 6" />
        <path d="M82 144l5 6-5 6" />
        <path d="M111 150l5-5 5 5v5h-10z" />
      </g>
      <g stroke="var(--foreground)" strokeWidth={1.8} strokeLinecap="round">
        <path d="M264 143h16" />
        <path d="M264 150h16" />
        <path d="M264 157h16" />
      </g>
      <PulseRing cx={272} cy={150} r={14} reduced={reduced} />
      <TapDot cx={272} cy={150} reduced={reduced} />
    </DrawFrame>
  );
}

function InstallMenuIllustration({
  variant,
}: {
  variant: "chrome" | "samsung";
}) {
  const reduced = Boolean(useReducedMotion());
  const label =
    variant === "samsung"
      ? "Adicionar página à ecrã inicial"
      : "Instalar aplicativo";
  return (
    <DrawFrame reduced={reduced}>
      <rect
        x={96}
        y={8}
        width={204}
        height={164}
        rx={18}
        fill="var(--card)"
        stroke="var(--border)"
        strokeWidth={1.5}
      />
      {[32, 62, 152].map((cy) => (
        <g key={cy}>
          <rect
            x={114}
            y={cy - 9}
            width={18}
            height={18}
            rx={5}
            fill="var(--secondary)"
          />
          <rect
            x={142}
            y={cy - 3}
            width={cy === 32 ? 94 : cy === 62 ? 76 : 104}
            height={6}
            rx={3}
            fill="var(--border)"
          />
        </g>
      ))}
      <rect
        x={104}
        y={77}
        width={188}
        height={30}
        rx={10}
        fill="var(--accent)"
        stroke="var(--primary)"
        strokeWidth={1.25}
      />
      <g
        fill="none"
        stroke="var(--accent-foreground)"
        strokeWidth={1.6}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {variant === "samsung" ? (
          <>
            <rect x={115} y={84} width={14} height={14} rx={3} />
            <path d="M122 87v8M118 91h8" />
          </>
        ) : (
          <>
            <path d="M122 85v8" />
            <path d="M118.5 89.5L122 93l3.5-3.5" />
            <path d="M116 93v2h12v-2" />
          </>
        )}
      </g>
      <text
        x={136}
        y={96}
        fontFamily={FONT}
        fontSize={variant === "samsung" ? 9.4 : 10.5}
        fontWeight={600}
        fill="var(--accent-foreground)"
      >
        {label}
      </text>
      <PulseRing
        cx={279}
        cy={92}
        r={5}
        reduced={reduced}
        color="var(--accent-foreground)"
      />
      <TapDot
        cx={279}
        cy={92}
        reduced={reduced}
        color="var(--accent-foreground)"
      />
      <rect
        x={114}
        y={136}
        width={18}
        height={18}
        rx={5}
        fill="var(--secondary)"
      />
      <rect x={142} y={142} width={78} height={6} rx={3} fill="var(--border)" />
    </DrawFrame>
  );
}

function ConfirmInstallIllustration() {
  const reduced = Boolean(useReducedMotion());
  return (
    <DrawFrame reduced={reduced}>
      <rect
        x={28}
        y={16}
        width={264}
        height={148}
        rx={20}
        fill="var(--card)"
        stroke="var(--border)"
        strokeWidth={1.5}
      />
      <rect x={146} y={26} width={28} height={4} rx={2} fill="var(--border)" />
      <text
        x={160}
        y={56}
        textAnchor="middle"
        fontFamily={FONT}
        fontSize={11}
        fontWeight={600}
        fill="var(--foreground)"
      >
        Instalar aplicativo?
      </text>
      <rect
        x={106}
        y={68}
        width={28}
        height={28}
        rx={8}
        fill="var(--primary)"
      />
      <BrandBars x={113} y={76.5} />
      <text
        x={144}
        y={80}
        fontFamily={FONT}
        fontSize={11}
        fontWeight={600}
        fill="var(--foreground)"
      >
        Cântico
      </text>
      <text
        x={144}
        y={94}
        fontFamily={FONT}
        fontSize={9}
        fill="var(--muted-foreground)"
      >
        Abre como app neste telemóvel
      </text>
      <rect
        x={48}
        y={114}
        width={108}
        height={30}
        rx={10}
        fill="var(--secondary)"
      />
      <text
        x={102}
        y={133}
        textAnchor="middle"
        fontFamily={FONT}
        fontSize={10.5}
        fontWeight={500}
        fill="var(--muted-foreground)"
      >
        Cancelar
      </text>
      <rect
        x={164}
        y={114}
        width={108}
        height={30}
        rx={10}
        fill="var(--primary)"
      />
      <text
        x={218}
        y={133}
        textAnchor="middle"
        fontFamily={FONT}
        fontSize={10.5}
        fontWeight={600}
        fill="var(--primary-foreground)"
      >
        Instalar
      </text>
      <PulseRing cx={218} cy={129} r={18} reduced={reduced} />
      <TapDot
        cx={218}
        cy={129}
        reduced={reduced}
        color="var(--primary-foreground)"
      />
    </DrawFrame>
  );
}

export function InstallStepArt({ stepId }: { stepId: InstallStepId }) {
  switch (stepId) {
    case "ios-open-safari":
      return <OpenSafariIllustration />;
    case "ios-share":
      return <ShareIllustration />;
    case "ios-add-to-home":
      return <AddToHomeIllustration />;
    case "ios-confirm-add":
      return <ConfirmAddIllustration />;
    case "ios-open-app":
      return <HomeScreenIllustration />;
    case "android-chrome-menu":
      return <ChromeMenuIllustration />;
    case "android-install-app":
      return <InstallMenuIllustration variant="chrome" />;
    case "android-samsung-menu":
      return <SamsungMenuIllustration />;
    case "android-samsung-add-home":
      return <InstallMenuIllustration variant="samsung" />;
    case "android-confirm-install":
      return <ConfirmInstallIllustration />;
    case "android-open-app":
      return <HomeScreenIllustration />;
  }
}
