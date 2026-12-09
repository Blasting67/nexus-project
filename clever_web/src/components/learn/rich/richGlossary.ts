import { createContext } from 'react'
import type { RichGlossaryEntry } from '../../../data/lessons/richLessonTypes'

export const GlossaryContext = createContext<Record<string, RichGlossaryEntry>>({})

export const GLOSSARY_MARKUP = /\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g

export const glossaryKey = (label: string, key?: string) => (key || label).toLowerCase()
