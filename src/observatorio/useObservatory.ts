'use client'

import { useEffect, useMemo, useState } from 'react'
import {
  census,
  dictionaries,
  Filters,
  evaluate,
  readQuery,
  writeQuery,
  toggle,
  normalize,
  slug,
} from './engine'
import { View, fields } from './schema'
import { compare } from './Comparison'

const defaultComparisons = ['El Alto', 'Cordillera', 'La Paz']
  .map((name) => dictionaries[2].findIndex((v) => v === name))
  .filter((i) => i >= 0)

export default function useObservatory() {
  const [filters, setFilters] = useState<Filters>({}),
    [query, setQuery] = useState('')
  const [theme, setTheme] = useState(0),
    [view, setView] = useState<View>('graficos')
  const [comparisonIds, setComparisonIds] = useState<number[]>(defaultComparisons),
    [metric, setMetric] = useState(16)
  const [ready, setReady] = useState(false)
  useEffect(() => {
    function load() {
      const parsed = readQuery(window.location.search)
      setFilters(parsed.filters)
      setQuery(parsed.query)
      setTheme(parsed.theme)
      setView(parsed.view)
      const params = new URLSearchParams(window.location.search),
        metric = fields.findIndex((f) => f.key === params.get('indicador'))
      setMetric(metric >= 0 ? metric : 16)
      const named = params.getAll('comparar')
      const ids = named
        .map((name) =>
          dictionaries[2].findIndex((v) => normalize(v) === normalize(name) || slug(v) === normalize(name)),
        )
        .filter((i) => i >= 0)
      setComparisonIds(params.has('comparar') ? [...new Set(ids)] : defaultComparisons)
      setReady(true)
    }
    load()
    window.addEventListener('popstate', load)
    const scroll = new URLSearchParams(window.location.search).size
      ? requestAnimationFrame(() => document.getElementById('resultados')?.scrollIntoView())
      : 0
    return () => {
      window.removeEventListener('popstate', load)
      cancelAnimationFrame(scroll)
    }
  }, [])
  const search = useMemo(() => {
    const params = new URLSearchParams(writeQuery(filters, query, theme, view))
    if (view === 'comparar') {
      params.set('indicador', fields[metric].key)
      if (!comparisonIds.length) params.append('comparar', '')
      else comparisonIds.forEach((id) => params.append('comparar', dictionaries[2][id]))
    }
    return params.toString()
  }, [filters, query, theme, view, comparisonIds, metric])
  useEffect(() => {
    if (!ready) return
    const url = new URL(window.location.href)
    url.search = search
    try {
      window.history.replaceState(null, '', url.href)
    } catch {
      /* La consulta sigue disponible en Compartir. */
    }
  }, [search, ready])
  const result = useMemo(() => evaluate(filters, query), [filters, query])
  const comparisons = useMemo(
    () => (view === 'comparar' ? compare(filters, query, comparisonIds) : []),
    [filters, query, comparisonIds, view],
  )
  const pick = (field: number, id: number) => setFilters((current) => toggle(current, field, id))
  function clear() {
    setFilters({})
    setQuery('')
  }
  function shareUrl() {
    const url = new URL(window.location.href)
    url.search = search
    url.hash = 'resultados'
    return url.href
  }
  return {
    filters,
    setFilters,
    query,
    setQuery,
    theme,
    setTheme,
    view,
    setView,
    result,
    comparisons,
    comparisonIds,
    setComparisonIds,
    metric,
    setMetric,
    pick,
    clear,
    shareUrl,
    ready,
  }
}
