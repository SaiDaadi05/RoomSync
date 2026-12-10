import type { Locale } from "../config";
import { en, type Messages } from "./en";
import { es } from "./es";
import { fr } from "./fr";
import { pt } from "./pt";
import { zh } from "./zh";
import { hi } from "./hi";
import { ko } from "./ko";
import { ar } from "./ar";

export const MESSAGES: Record<Locale, Partial<Messages>> = { en, es, fr, pt, zh, hi, ko, ar };
