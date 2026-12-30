import type { Hero } from './game/content.ts'
import { start } from './ui/game.ts'

// Supplied at build time so the game also works directly from the file system.
declare const HEROES: readonly Hero[]
start(HEROES)
