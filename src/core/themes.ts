import type { IEEEThemeId } from "./schema.js";

export interface PaletteSwatch {
  fill: string;
  stroke: string;
  font: string;
  groupFill: string;
  groupStroke: string;
  iconFill: string;
}

export interface IEEETheme {
  id: IEEEThemeId;
  name: string;
  description: string;
  fontFamily: string;
  titleFontSize: number;
  groupFontSize: number;
  nodeFontSize: number;
  sublabelFontSize: number;
  edgeFontSize: number;
  strokeWidth: number;
  groupStrokeWidth: number;
  edgeStrokeWidth: number;
  edgeColor: string;
  controlEdgeColor: string;
  wirelessEdgeColor: string;
  backgroundColor: string;
  accents: Record<"primary" | "secondary" | "neutral" | "highlight" | "muted", PaletteSwatch>;
}

export const IEEE_THEMES: Record<IEEEThemeId, IEEETheme> = {
  "ieee-blue-slate": {
    id: "ieee-blue-slate",
    name: "IEEE Blue-Slate (Publication)",
    description: "Muted academic navy, slate blue, and warm amber accents with high print contrast.",
    fontFamily: "Times New Roman",
    titleFontSize: 13,
    groupFontSize: 11,
    nodeFontSize: 10.5,
    sublabelFontSize: 9,
    edgeFontSize: 9.5,
    strokeWidth: 1.25,
    groupStrokeWidth: 1.15,
    edgeStrokeWidth: 1.25,
    edgeColor: "#1F2937",
    controlEdgeColor: "#4B5563",
    wirelessEdgeColor: "#1D4ED8",
    backgroundColor: "#FFFFFF",
    accents: {
      primary: {
        fill: "#EBF2FA",
        stroke: "#1E4E79",
        font: "#111827",
        groupFill: "#F5F8FC",
        groupStroke: "#5B84B1",
        iconFill: "#1E4E79",
      },
      secondary: {
        fill: "#E8F4F0",
        stroke: "#1F6F5C",
        font: "#111827",
        groupFill: "#F4FAF8",
        groupStroke: "#5A9E8E",
        iconFill: "#1F6F5C",
      },
      highlight: {
        fill: "#FDF3E7",
        stroke: "#B45309",
        font: "#111827",
        groupFill: "#FFFBF5",
        groupStroke: "#D97706",
        iconFill: "#B45309",
      },
      neutral: {
        fill: "#FFFFFF",
        stroke: "#374151",
        font: "#111827",
        groupFill: "#F9FAFB",
        groupStroke: "#6B7280",
        iconFill: "#374151",
      },
      muted: {
        fill: "#F3F4F6",
        stroke: "#6B7280",
        font: "#1F2937",
        groupFill: "#F9FAFB",
        groupStroke: "#9CA3AF",
        iconFill: "#4B5563",
      },
    },
  },

  "ieee-classic": {
    id: "ieee-classic",
    name: "IEEE Classic Navy & Gray",
    description: "Conservative IEEE Transactions look using crisp white boxes and deep navy highlights.",
    fontFamily: "Times New Roman",
    titleFontSize: 13,
    groupFontSize: 11,
    nodeFontSize: 10.5,
    sublabelFontSize: 9,
    edgeFontSize: 9.5,
    strokeWidth: 1.2,
    groupStrokeWidth: 1.1,
    edgeStrokeWidth: 1.2,
    edgeColor: "#111827",
    controlEdgeColor: "#374151",
    wirelessEdgeColor: "#0F3D6E",
    backgroundColor: "#FFFFFF",
    accents: {
      primary: {
        fill: "#EEF3F8",
        stroke: "#0F3D6E",
        font: "#111827",
        groupFill: "#F8FAFC",
        groupStroke: "#475569",
        iconFill: "#0F3D6E",
      },
      secondary: {
        fill: "#F1F5F9",
        stroke: "#334155",
        font: "#111827",
        groupFill: "#F8FAFC",
        groupStroke: "#64748B",
        iconFill: "#334155",
      },
      highlight: {
        fill: "#E2E8F0",
        stroke: "#0F172A",
        font: "#0F172A",
        groupFill: "#F1F5F9",
        groupStroke: "#334155",
        iconFill: "#0F172A",
      },
      neutral: {
        fill: "#FFFFFF",
        stroke: "#1F2937",
        font: "#111827",
        groupFill: "#FAFAFA",
        groupStroke: "#6B7280",
        iconFill: "#1F2937",
      },
      muted: {
        fill: "#F3F4F6",
        stroke: "#6B7280",
        font: "#1F2937",
        groupFill: "#FAFAFA",
        groupStroke: "#9CA3AF",
        iconFill: "#4B5563",
      },
    },
  },

  "ieee-okabe-ito": {
    id: "ieee-okabe-ito",
    name: "IEEE Colorblind-Safe (Okabe-Ito)",
    description: "Scientifically validated Okabe-Ito colorblind-safe palette for multi-subsystem figures.",
    fontFamily: "Times New Roman",
    titleFontSize: 13,
    groupFontSize: 11,
    nodeFontSize: 10.5,
    sublabelFontSize: 9,
    edgeFontSize: 9.5,
    strokeWidth: 1.25,
    groupStrokeWidth: 1.15,
    edgeStrokeWidth: 1.25,
    edgeColor: "#1A1A1A",
    controlEdgeColor: "#555555",
    wirelessEdgeColor: "#0072B2",
    backgroundColor: "#FFFFFF",
    accents: {
      primary: {
        fill: "#E6F2FA",
        stroke: "#0072B2",
        font: "#111111",
        groupFill: "#F4F9FD",
        groupStroke: "#56B4E9",
        iconFill: "#0072B2",
      },
      secondary: {
        fill: "#E6F5F0",
        stroke: "#009E73",
        font: "#111111",
        groupFill: "#F3FBF8",
        groupStroke: "#009E73",
        iconFill: "#009E73",
      },
      highlight: {
        fill: "#FEF3E2",
        stroke: "#D55E00",
        font: "#111111",
        groupFill: "#FFF9F0",
        groupStroke: "#E69F00",
        iconFill: "#D55E00",
      },
      neutral: {
        fill: "#FFFFFF",
        stroke: "#222222",
        font: "#111111",
        groupFill: "#FAFAFA",
        groupStroke: "#777777",
        iconFill: "#222222",
      },
      muted: {
        fill: "#F5EDF3",
        stroke: "#CC79A7",
        font: "#111111",
        groupFill: "#FBF7FA",
        groupStroke: "#CC79A7",
        iconFill: "#9E4F7B",
      },
    },
  },

  "ieee-monochrome": {
    id: "ieee-monochrome",
    name: "IEEE Strict Monochrome (B&W Print)",
    description: "Pure black, white, and grayscale tones guaranteed crisp in grayscale journal print.",
    fontFamily: "Times New Roman",
    titleFontSize: 13,
    groupFontSize: 11,
    nodeFontSize: 10.5,
    sublabelFontSize: 9,
    edgeFontSize: 9.5,
    strokeWidth: 1.25,
    groupStrokeWidth: 1.1,
    edgeStrokeWidth: 1.25,
    edgeColor: "#000000",
    controlEdgeColor: "#333333",
    wirelessEdgeColor: "#000000",
    backgroundColor: "#FFFFFF",
    accents: {
      primary: {
        fill: "#EAEAEA",
        stroke: "#000000",
        font: "#000000",
        groupFill: "#F7F7F7",
        groupStroke: "#333333",
        iconFill: "#111111",
      },
      secondary: {
        fill: "#F5F5F5",
        stroke: "#222222",
        font: "#000000",
        groupFill: "#FAFAFA",
        groupStroke: "#555555",
        iconFill: "#222222",
      },
      highlight: {
        fill: "#DCDCDC",
        stroke: "#000000",
        font: "#000000",
        groupFill: "#F2F2F2",
        groupStroke: "#000000",
        iconFill: "#000000",
      },
      neutral: {
        fill: "#FFFFFF",
        stroke: "#000000",
        font: "#000000",
        groupFill: "#FFFFFF",
        groupStroke: "#666666",
        iconFill: "#111111",
      },
      muted: {
        fill: "#F8F8F8",
        stroke: "#666666",
        font: "#222222",
        groupFill: "#FCFCFC",
        groupStroke: "#888888",
        iconFill: "#555555",
      },
    },
  },
};

export function getIEEETheme(id: IEEEThemeId): IEEETheme {
  return IEEE_THEMES[id] ?? IEEE_THEMES["ieee-blue-slate"];
}
