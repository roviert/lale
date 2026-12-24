import type { DeckTone } from "@/data/cards";

interface DeckToneClasses {
  chip: string;
  bar: string;
  text: string;
}

export const DECK_TONE_CLASSES: Record<DeckTone, DeckToneClasses> = {
  coral: {
    chip: "bg-deck-coral/10 text-deck-coral",
    bar: "bg-deck-coral",
    text: "text-deck-coral",
  },
  amber: {
    chip: "bg-deck-amber/10 text-deck-amber",
    bar: "bg-deck-amber",
    text: "text-deck-amber",
  },
  teal: {
    chip: "bg-deck-teal/10 text-deck-teal",
    bar: "bg-deck-teal",
    text: "text-deck-teal",
  },
  plum: {
    chip: "bg-deck-plum/10 text-deck-plum",
    bar: "bg-deck-plum",
    text: "text-deck-plum",
  },
  sky: {
    chip: "bg-deck-sky/10 text-deck-sky",
    bar: "bg-deck-sky",
    text: "text-deck-sky",
  },
};
